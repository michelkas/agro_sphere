from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.conf import settings
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsActiveSeller
from marketplace.models import Article, Stock
from marketplace.permissions import IsActiveBuyer, validate_buyer_purchase
from .models import Cart, CartItem, CartStatus, Order, OrderItem, OrderStatus, Payment, PaymentMethod, PaymentStatus, PaymentTransaction
from .serializers import (
    CancellationRequestSerializer,
    CartItemSerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
    PaymentAttemptSerializer,
    PaymentTransactionSerializer,
    SandboxScenarioSerializer,
    SellerOrderSerializer,
)
from .services import (
    PaymentService,
    SandboxPaymentProvider,
    checkout_fingerprint,
    expire_due_order_reservations,
    normalize_idempotency_key,
    request_order_cancellation,
    reservation_deadline,
    transition_seller_order,
)


@transaction.atomic
def active_cart(user):
    # Serialise cart creation per user so concurrent first requests do not
    # create multiple active carts.
    get_user_model().objects.select_for_update().only("pk").get(pk=user.pk)
    cart = Cart.objects.filter(user=user, status=CartStatus.PENDING).order_by("-updated_at").first()
    if cart is None:
        cart = Cart.objects.create(user=user, status=CartStatus.PENDING)
    return cart


class CartView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def get(self, request):
        cart = active_cart(request.user)
        cart = Cart.objects.prefetch_related(
            Prefetch(
                "items",
                queryset=CartItem.objects.select_related("article", "article__category", "article__stock")
                .prefetch_related("article__images"),
            )
        ).get(pk=cart.pk)
        return Response(CartSerializer(cart, context={"request": request}).data)

    @transaction.atomic
    def delete(self, request):
        cart = active_cart(request.user)
        cart.items.all().delete()
        cart.refresh_from_db()
        return Response(CartSerializer(cart, context={"request": request}).data)


class CartItemListCreateView(generics.ListCreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user, cart__status=CartStatus.PENDING).select_related(
            "article", "article__category", "article__stock"
        ).prefetch_related("article__images")

    @transaction.atomic
    def perform_create(self, serializer):
        cart = active_cart(self.request.user)
        article_id = serializer.validated_data["article"].pk
        article = Article.objects.select_for_update().get(pk=article_id)
        stock = Stock.objects.select_for_update().filter(article_id=article.pk).first()
        requested_quantity = serializer.validated_data.get("quantity", 1)
        validate_buyer_purchase(self.request.user, article, requested_quantity, stock)
        existing = CartItem.objects.select_for_update().filter(cart=cart, article=article).first()
        if existing:
            new_quantity = existing.quantity + requested_quantity
            validate_buyer_purchase(self.request.user, article, new_quantity, stock)
            existing.quantity = new_quantity
            existing.save(update_fields=("quantity", "updated_at"))
            self._existing = existing
            self._created = False
        else:
            self._existing = serializer.save(cart=cart, article=article)
            self._created = True

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        response_status = status.HTTP_201_CREATED if self._created else status.HTTP_200_OK
        return Response(CartItemSerializer(self._existing, context=self.get_serializer_context()).data, status=response_status)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)
    lookup_field = "id"

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user, cart__status=CartStatus.PENDING).select_related(
            "article", "article__category", "article__stock"
        ).prefetch_related("article__images")

    @transaction.atomic
    def perform_update(self, serializer):
        item = serializer.instance
        article = Article.objects.select_for_update().get(pk=item.article_id)
        stock = Stock.objects.select_for_update().filter(article_id=article.pk).first()
        quantity = serializer.validated_data.get("quantity", item.quantity)
        validate_buyer_purchase(self.request.user, article, quantity, stock)
        serializer.save(article=article)


class CheckoutView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not SandboxPaymentProvider.is_available():
            raise ValidationError({"payment": "Aucun fournisseur de paiement n’est configuré dans cet environnement."})
        idempotency_key = normalize_idempotency_key(request.headers.get("Idempotency-Key"))
        shipping_address = serializer.validated_data["shipping_address"]
        payment_method = serializer.validated_data["payment_method"]
        fingerprint = checkout_fingerprint(shipping_address, payment_method)

        # Serialize checkouts for one account before checking the idempotency key.
        get_user_model().objects.select_for_update().only("pk").get(pk=request.user.pk)
        previous_order = Order.objects.filter(user=request.user, idempotency_key=idempotency_key).first()
        if previous_order:
            if previous_order.request_fingerprint != fingerprint:
                raise ValidationError({"Idempotency-Key": "Cette clé a déjà servi avec des informations différentes."})
            return Response(OrderSerializer(previous_order, context={"request": request}).data, status=status.HTTP_200_OK)

        expire_due_order_reservations()
        cart = get_object_or_404(Cart.objects.select_for_update(), user=request.user, status=CartStatus.PENDING)
        items = list(cart.items.select_related("article", "article__category", "article__user").all())
        if not items:
            raise ValidationError({"cart": "Le panier est vide."})

        locked_articles = {
            article.pk: article
            for article in Article.objects.select_for_update().select_related("user", "category").filter(
                pk__in=[item.article_id for item in items]
            )
        }
        locked_stocks = {
            stock.article_id: stock
            for stock in Stock.objects.select_for_update().filter(article_id__in=[item.article_id for item in items])
        }
        total = 0
        for item in items:
            article = locked_articles.get(item.article_id)
            if article is None:
                raise ValidationError({"items": "Un produit du panier n’est plus disponible."})
            stock = locked_stocks.get(article.id)
            if article.user_id == request.user.id:
                raise ValidationError({"items": "Vous ne pouvez pas acheter votre propre produit."})
            if not article.can_be_purchased or (stock and stock.quantity < item.quantity):
                raise ValidationError({"items": f"Stock insuffisant ou article indisponible : {article.name}."})
            total += article.discounted_price * item.quantity

        order = Order.objects.create(
            user=request.user,
            shipping_address=shipping_address,
            total_amount=total,
            idempotency_key=idempotency_key,
            request_fingerprint=fingerprint,
            reservation_expires_at=reservation_deadline(),
        )
        for item in items:
            article = locked_articles[item.article_id]
            image_name = article.image.name if article.image else ""
            seller_name = f"{article.user.first_name} {article.user.last_name}".strip() or article.user.username
            OrderItem.objects.create(
                order=order,
                article=article,
                seller=article.user,
                seller_name=seller_name,
                product_name=article.name,
                category_name=article.category.name if article.category_id else "Autres",
                unit_measure=article.unit_measure,
                product_reference=article.reference,
                product_image=image_name,
                quantity=item.quantity,
                unit_price=article.discounted_price,
                stock_reserved=article.id in locked_stocks,
            )
            stock = locked_stocks.get(article.id)
            if stock:
                stock.adjust(-item.quantity)
        Payment.objects.create(
            order=order,
            amount=total,
            currency="CDF",
            payment_method=payment_method,
            payment_status=PaymentStatus.PENDING,
        )
        cart.status = CartStatus.COMPLETED
        cart.save(update_fields=("status", "updated_at"))
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_201_CREATED)


class CheckoutPreviewView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def get(self, request):
        cart = active_cart(request.user)
        items = list(
            cart.items.select_related("article", "article__category", "article__user", "article__stock")
            .prefetch_related("article__images")
        )
        if not items:
            raise ValidationError({"cart": "Le panier est vide."})

        preview_items = []
        total = 0
        for item in items:
            article = item.article
            if article.user_id == request.user.id:
                raise ValidationError({"items": "Vous ne pouvez pas acheter votre propre produit."})
            if not article.can_be_purchased:
                raise ValidationError({"items": f"L’article « {article.name} » n’est plus disponible."})
            if hasattr(article, "stock") and article.stock.quantity < item.quantity:
                raise ValidationError({"items": f"Le stock de « {article.name} » est insuffisant."})
            unit_price = article.discounted_price
            subtotal = unit_price * item.quantity
            total += subtotal
            image_url = request.build_absolute_uri(article.image.url) if article.image else None
            preview_items.append({
                "article": article.pk,
                "product_name": article.name,
                "seller_name": f"{article.user.first_name} {article.user.last_name}".strip() or article.user.username,
                "unit_measure": article.unit_measure,
                "product_image": image_url,
                "quantity": item.quantity,
                "unit_price": unit_price,
                "subtotal": subtotal,
            })
        return Response({"items": preview_items, "total_amount": total, "currency": "CDF"})


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)
    pagination_class = None

    def get_queryset(self):
        expire_due_order_reservations()
        attempts = PaymentTransaction.objects.select_related("payment__order")
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items", Prefetch("payment__transactions", queryset=attempts)
        ).select_related("payment", "delivery")


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)
    lookup_field = "id"

    def get_queryset(self):
        expire_due_order_reservations()
        attempts = PaymentTransaction.objects.select_related("payment__order")
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items", Prefetch("payment__transactions", queryset=attempts)
        ).select_related("payment", "delivery")


class OrderCancellationView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def post(self, request, id):
        serializer = CancellationRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = get_object_or_404(Order, pk=id, user=request.user)
        order, message = request_order_cancellation(order, serializer.validated_data["reason"])
        return Response({"message": message, "order": OrderSerializer(order, context={"request": request}).data})


class OrderPaymentAttemptView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    @transaction.atomic
    def post(self, request, id):
        serializer = PaymentAttemptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        idempotency_key = normalize_idempotency_key(request.headers.get("Idempotency-Key"))
        order = get_object_or_404(Order, pk=id, user=request.user)
        if not SandboxPaymentProvider.is_available():
            raise ValidationError({"payment": "Aucun fournisseur de paiement n’est configuré dans cet environnement."})
        attempt, created = PaymentService.create_attempt(
            order,
            idempotency_key,
            serializer.validated_data.get("payment_method"),
        )
        return Response(
            PaymentTransactionSerializer(attempt).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SandboxPaymentResultView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    @transaction.atomic
    def post(self, request, transaction_id):
        serializer = SandboxScenarioSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        attempt = get_object_or_404(
            PaymentTransaction,
            pk=transaction_id,
            payment__order__user=request.user,
        )
        result, message = SandboxPaymentProvider.process(
            attempt.pk,
            serializer.validated_data["scenario"],
        )
        order = result.payment.order
        order.refresh_from_db()
        return Response({
            "message": message,
            "transaction": PaymentTransactionSerializer(result).data,
            "order": OrderSerializer(order, context={"request": request}).data,
        })


class PaymentConfigurationView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def get(self, request):
        return Response({
            "sandbox_enabled": SandboxPaymentProvider.is_available(),
            "payment_methods": [
                {"value": value, "label": label}
                for value, label in PaymentMethod.choices
            ] if SandboxPaymentProvider.is_available() else [],
            "reservation_minutes": settings.ORDER_STOCK_RESERVATION_MINUTES,
        })


class SellerOrderListView(generics.ListAPIView):
    serializer_class = SellerOrderSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)
    pagination_class = None

    def get_queryset(self):
        return Order.objects.filter(
            items__seller=self.request.user,
            payment_status__in=(PaymentStatus.SUCCESS, PaymentStatus.REFUNDED),
        ).distinct().select_related(
            "user", "payment"
        ).prefetch_related("items")


class SellerOrderStatusView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)

    def patch(self, request, order_id):
        new_status = request.data.get("status")
        if new_status not in OrderStatus.values:
            raise ValidationError({"status": "Statut de commande inconnu."})
        order = get_object_or_404(
            Order.objects.filter(items__seller=request.user).distinct(),
            pk=order_id,
        )
        order = transition_seller_order(order, request.user, new_status)
        return Response(SellerOrderSerializer(order, context={"request": request}).data)
