import hashlib
import json
import uuid
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from marketplace.models import Article, Stock

from .models import Order, OrderItem, OrderStatus, Payment, PaymentStatus, PaymentTransaction


def normalize_idempotency_key(value):
    if not value:
        raise ValidationError({"Idempotency-Key": "L’en-tête Idempotency-Key est obligatoire."})
    try:
        return str(uuid.UUID(str(value)))
    except (TypeError, ValueError, AttributeError):
        raise ValidationError({"Idempotency-Key": "La clé d’idempotence doit être un UUID valide."})


def checkout_fingerprint(shipping_address, payment_method):
    payload = json.dumps(
        {"shipping_address": shipping_address.strip(), "payment_method": payment_method},
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def reservation_deadline():
    minutes = max(int(getattr(settings, "ORDER_STOCK_RESERVATION_MINUTES", 30)), 1)
    return timezone.now() + timedelta(minutes=minutes)


@transaction.atomic
def reserve_order_stock(order):
    locked_order = Order.objects.select_for_update().get(pk=order.pk)
    if locked_order.status != OrderStatus.PENDING:
        raise ValidationError({"order": "Cette commande n’attend plus de paiement."})

    items = list(locked_order.items.select_for_update().all())
    if not items:
        raise ValidationError({"items": "La commande ne contient aucun produit."})

    if all(item.stock_reserved for item in items):
        return locked_order

    article_ids = [item.article_id for item in items if item.article_id]
    articles = {
        article.pk: article
        for article in Article.objects.select_for_update().filter(pk__in=article_ids)
    }
    stocks = {
        stock.article_id: stock
        for stock in Stock.objects.select_for_update().filter(article_id__in=article_ids)
    }

    for item in items:
        article = articles.get(item.article_id)
        if article is None:
            raise ValidationError({"items": f"Le produit « {item.product_name} » n’est plus disponible."})
        if article.user_id == locked_order.user_id:
            raise ValidationError({"items": "Vous ne pouvez pas acheter votre propre produit."})
        if not article.can_be_purchased:
            raise ValidationError({"items": f"Le produit « {item.product_name} » n’est plus disponible."})
        stock = stocks.get(article.pk)
        if stock and stock.quantity < item.quantity:
            raise ValidationError({"items": f"Le stock de « {item.product_name} » est insuffisant."})

    for item in items:
        stock = stocks.get(item.article_id)
        if stock:
            stock.adjust(-item.quantity)
            item.stock_reserved = True
            item.save(update_fields=("stock_reserved", "updated_at"))

    return locked_order


@transaction.atomic
def release_order_stock(order):
    locked_order = Order.objects.select_for_update().get(pk=order.pk)
    items = list(locked_order.items.select_for_update().filter(stock_reserved=True))
    article_ids = [item.article_id for item in items if item.article_id]
    stocks = {
        stock.article_id: stock
        for stock in Stock.objects.select_for_update().filter(article_id__in=article_ids)
    }
    for item in items:
        stock = stocks.get(item.article_id)
        if stock:
            stock.adjust(item.quantity)
        item.stock_reserved = False
        item.save(update_fields=("stock_reserved", "updated_at"))
    return locked_order


@transaction.atomic
def expire_order_reservation(order_id, now=None):
    now = now or timezone.now()
    order = Order.objects.select_for_update().filter(pk=order_id).first()
    if (
        not order
        or order.status != OrderStatus.PENDING
        or not order.reservation_expires_at
        or order.reservation_expires_at > now
    ):
        return False

    release_order_stock(order)
    payment = Payment.objects.select_for_update().filter(order=order).first()
    if payment:
        payment.payment_status = PaymentStatus.CANCELLED
        payment.save(update_fields=("payment_status", "updated_at"))
        PaymentTransaction.objects.filter(
            payment=payment,
            status__in=(PaymentStatus.PENDING, PaymentStatus.PROCESSING),
        ).update(status=PaymentStatus.CANCELLED, updated_at=now)
    order.status = OrderStatus.CANCELLED
    order.payment_status = PaymentStatus.CANCELLED
    order.reservation_expires_at = None
    order.save(update_fields=("status", "payment_status", "reservation_expires_at", "updated_at"))
    return True


def expire_due_order_reservations(now=None):
    now = now or timezone.now()
    expired_ids = list(
        Order.objects.filter(
            status=OrderStatus.PENDING,
            reservation_expires_at__lte=now,
        ).values_list("pk", flat=True)
    )
    return sum(expire_order_reservation(order_id, now=now) for order_id in expired_ids)


class SandboxPaymentProvider:
    SCENARIO_STATUSES = {
        "success": PaymentStatus.SUCCESS,
        "failed": PaymentStatus.FAILED,
        "cancelled": PaymentStatus.CANCELLED,
        "processing": PaymentStatus.PROCESSING,
    }

    @classmethod
    def is_available(cls):
        return bool(settings.DEBUG and getattr(settings, "PAYMENT_SANDBOX_ENABLED", False))

    @classmethod
    @transaction.atomic
    def process(cls, transaction_id, scenario):
        if not cls.is_available():
            raise NotFound("Le simulateur de paiement n’est pas disponible dans cet environnement.")
        if scenario not in cls.SCENARIO_STATUSES:
            raise ValidationError({"scenario": "Scénario de paiement inconnu."})

        payment_transaction = PaymentTransaction.objects.select_for_update().filter(pk=transaction_id).first()
        if not payment_transaction:
            raise NotFound("Transaction introuvable.")
        payment = Payment.objects.select_for_update().get(pk=payment_transaction.payment_id)
        order = Order.objects.select_for_update().get(pk=payment.order_id)

        if payment_transaction.status not in (PaymentStatus.PENDING, PaymentStatus.PROCESSING):
            return payment_transaction, "Cette transaction a déjà reçu une décision définitive."
        if order.status != OrderStatus.PENDING:
            raise ValidationError({"order": "La commande n’attend plus de paiement."})
        if (
            payment_transaction.amount != payment.amount
            or payment.amount != order.total_amount
            or payment_transaction.currency != payment.currency
        ):
            raise ValidationError({"amount": "Le montant ou la devise de la transaction ne correspond plus à la commande."})
        if order.reservation_expires_at and order.reservation_expires_at <= timezone.now():
            expire_order_reservation(order.pk)
            payment_transaction.refresh_from_db()
            return payment_transaction, "La réservation a expiré. Recommencez une commande."

        resolved_status = cls.SCENARIO_STATUSES[scenario]
        now = timezone.now()
        payment_transaction.status = resolved_status
        payment_transaction.confirmed_at = now if resolved_status == PaymentStatus.SUCCESS else None
        payment_transaction.save(update_fields=("status", "confirmed_at", "updated_at"))
        payment.transaction_reference = payment_transaction.reference
        payment.payment_status = resolved_status
        payment.save(update_fields=("transaction_reference", "payment_status", "updated_at"))
        order.payment_status = resolved_status

        if resolved_status == PaymentStatus.SUCCESS:
            order.status = OrderStatus.CONFIRMED
            order.reservation_expires_at = None
            order.items.filter(stock_reserved=True).update(stock_reserved=False, updated_at=now)
            message = "Paiement confirmé. Votre commande est maintenant confirmée."
        elif resolved_status in (PaymentStatus.FAILED, PaymentStatus.CANCELLED):
            release_order_stock(order)
            order.reservation_expires_at = None
            message = (
                "Paiement échoué. Vous pouvez réessayer."
                if resolved_status == PaymentStatus.FAILED
                else "Paiement annulé. Vous pouvez relancer le paiement."
            )
        else:
            message = "Paiement en cours de traitement. La commande attend une confirmation fiable."

        order.save(update_fields=("status", "payment_status", "reservation_expires_at", "updated_at"))
        return payment_transaction, message


class PaymentService:
    @classmethod
    @transaction.atomic
    def create_attempt(cls, order, idempotency_key, payment_method=None):
        order = Order.objects.select_for_update().get(pk=order.pk)
        payment = Payment.objects.select_for_update().get(order=order)

        existing = payment.transactions.filter(idempotency_key=idempotency_key).first()
        if existing:
            return existing, False
        if order.status != OrderStatus.PENDING:
            raise ValidationError({"order": "Seule une commande en attente peut recevoir un paiement."})
        if payment.amount != order.total_amount:
            raise ValidationError({"amount": "Le montant du paiement ne correspond pas au total de la commande."})
        if order.reservation_expires_at and order.reservation_expires_at <= timezone.now():
            expire_order_reservation(order.pk)
            raise ValidationError({"order": "La réservation a expiré. Recommencez une commande."})

        latest = payment.transactions.first()
        if latest and latest.status in (PaymentStatus.PENDING, PaymentStatus.PROCESSING):
            raise ValidationError({"payment": "Une tentative de paiement est déjà en cours."})
        if latest and latest.status == PaymentStatus.SUCCESS:
            raise ValidationError({"payment": "Cette commande est déjà payée."})

        reserve_order_stock(order)
        if payment_method:
            payment.payment_method = payment_method
        payment.payment_status = PaymentStatus.PENDING
        payment.save(update_fields=("payment_method", "payment_status", "updated_at"))

        attempt = PaymentTransaction.objects.create(
            payment=payment,
            idempotency_key=idempotency_key,
            amount=order.total_amount,
            currency=payment.currency,
            payment_method=payment.payment_method,
            provider="sandbox",
            status=PaymentStatus.PENDING,
        )
        payment.transaction_reference = attempt.reference
        payment.save(update_fields=("transaction_reference", "updated_at"))
        order.reservation_expires_at = reservation_deadline()
        order.save(update_fields=("reservation_expires_at", "updated_at"))
        return attempt, True


@transaction.atomic
def request_order_cancellation(order, reason):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status == OrderStatus.PENDING and order.payment_status in (
        PaymentStatus.PENDING,
        PaymentStatus.FAILED,
        PaymentStatus.CANCELLED,
    ):
        release_order_stock(order)
        payment = Payment.objects.select_for_update().filter(order=order).first()
        if payment:
            payment.payment_status = PaymentStatus.CANCELLED
            payment.save(update_fields=("payment_status", "updated_at"))
            PaymentTransaction.objects.filter(
                payment=payment,
                status__in=(PaymentStatus.PENDING, PaymentStatus.PROCESSING),
            ).update(status=PaymentStatus.CANCELLED, updated_at=timezone.now())
        order.status = OrderStatus.CANCELLED
        order.payment_status = PaymentStatus.CANCELLED
        order.cancellation_requested_at = timezone.now()
        order.cancellation_reason = reason
        order.reservation_expires_at = None
        order.save(update_fields=(
            "status", "payment_status", "cancellation_requested_at", "cancellation_reason",
            "reservation_expires_at", "updated_at",
        ))
        return order, "Commande annulée et réservation de stock libérée."

    if order.status in (OrderStatus.CONFIRMED, OrderStatus.PROCESSING):
        if order.cancellation_requested_at:
            raise ValidationError({"cancellation": "Une demande d’annulation est déjà en cours d’examen."})
        order.cancellation_requested_at = timezone.now()
        order.cancellation_reason = reason
        order.save(update_fields=("cancellation_requested_at", "cancellation_reason", "updated_at"))
        return order, "Votre demande d’annulation a été transmise à l’équipe AgroSphere."

    raise ValidationError({"cancellation": "Cette commande ne peut plus être annulée à cette étape."})


@transaction.atomic
def transition_seller_order(order, seller, new_status):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if not order.items.filter(seller=seller).exists():
        raise NotFound("Cette commande ne concerne pas votre boutique.")
    allowed = {
        OrderStatus.CONFIRMED: OrderStatus.PROCESSING,
        OrderStatus.PROCESSING: OrderStatus.SHIPPED,
        OrderStatus.SHIPPED: OrderStatus.DELIVERED,
    }
    if order.payment_status != PaymentStatus.SUCCESS:
        raise ValidationError({"status": "La commande doit être payée avant son traitement."})
    if allowed.get(order.status) != new_status:
        raise ValidationError({"status": "Cette transition de statut n’est pas autorisée."})
    order.status = new_status
    order.save(update_fields=("status", "updated_at"))
    return order


@transaction.atomic
def admin_cancel_unpaid_order(order):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status != OrderStatus.PENDING or order.payment_status == PaymentStatus.SUCCESS:
        raise ValidationError("Seule une commande impayée en attente peut être annulée directement.")
    release_order_stock(order)
    payment = Payment.objects.select_for_update().filter(order=order).first()
    if payment:
        payment.payment_status = PaymentStatus.CANCELLED
        payment.save(update_fields=("payment_status", "updated_at"))
        PaymentTransaction.objects.filter(
            payment=payment,
            status__in=(PaymentStatus.PENDING, PaymentStatus.PROCESSING),
        ).update(status=PaymentStatus.CANCELLED, updated_at=timezone.now())
    order.status = OrderStatus.CANCELLED
    order.payment_status = PaymentStatus.CANCELLED
    order.reservation_expires_at = None
    order.save(update_fields=("status", "payment_status", "reservation_expires_at", "updated_at"))
    return order


@transaction.atomic
def admin_record_sandbox_refund(order):
    if not SandboxPaymentProvider.is_available():
        raise ValidationError("Un remboursement réel doit être effectué auprès du prestataire avant son enregistrement.")
    order = Order.objects.select_for_update().get(pk=order.pk)
    payment = Payment.objects.select_for_update().filter(order=order).first()
    if not payment or payment.payment_status != PaymentStatus.SUCCESS:
        raise ValidationError("Seul un paiement réussi peut être remboursé.")
    if order.status not in (OrderStatus.CONFIRMED, OrderStatus.PROCESSING):
        raise ValidationError("Cette commande ne peut pas être remboursée à cette étape.")
    latest = payment.transactions.first()
    if latest:
        latest.status = PaymentStatus.REFUNDED
        latest.confirmed_at = timezone.now()
        latest.save(update_fields=("status", "confirmed_at", "updated_at"))
    payment.payment_status = PaymentStatus.REFUNDED
    payment.save(update_fields=("payment_status", "updated_at"))
    order.payment_status = PaymentStatus.REFUNDED
    order.status = OrderStatus.REFUNDED
    order.save(update_fields=("payment_status", "status", "updated_at"))
    return order
