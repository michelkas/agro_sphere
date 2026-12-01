import uuid
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from core.models import TimeStampedModel


class CartStatus(models.TextChoices):
    PENDING = "PENDING", "En attente"
    COMPLETED = "COMPLETED", "Terminé"
    CANCELLED = "CANCELLED", "Annulé"
    EXPIRED = "EXPIRED", "Expiré"


class OrderStatus(models.TextChoices):
    PENDING = "PENDING", "En attente"
    CONFIRMED = "CONFIRMED", "Confirmé"
    PROCESSING = "PROCESSING", "En cours de traitement"
    SHIPPED = "SHIPPED", "Expédié"
    DELIVERED = "DELIVERED", "Livré"
    CANCELLED = "CANCELLED", "Annulé"


class PaymentStatus(models.TextChoices):
    PENDING = "PENDING", "En attente"
    PAID = "PAID", "Payé"
    FAILED = "FAILED", "Échoué"
    REFUNDED = "REFUNDED", "Remboursé"


class Cart(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="carts")
    status = models.CharField(max_length=20, choices=CartStatus.choices, default=CartStatus.PENDING)

    class Meta:
        verbose_name = "Panier"
        verbose_name_plural = "Paniers"
        ordering = ("-updated_at",)
        indexes = [models.Index(fields=("user", "status"))]

    def __str__(self):
        return f"Panier {self.id} — {self.user} — {self.get_status_display()}"

    @property
    def item_count(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def total_amount(self):
        return sum((item.subtotal for item in self.items.select_related("article")), Decimal("0.00"))

    @property
    def is_expired(self):
        return self.status == CartStatus.PENDING and self.updated_at <= timezone.now() - timedelta(days=90)

    def expire_if_stale(self):
        """Expire an inactive pending cart; call from a scheduled task or before checkout."""
        if self.is_expired:
            self.status = CartStatus.EXPIRED
            self.save(update_fields=("status", "updated_at"))
            return True
        return False


class CartItem(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    article = models.ForeignKey("marketplace.Article", on_delete=models.PROTECT, related_name="cart_items")
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])

    class Meta:
        verbose_name = "Article du panier"
        verbose_name_plural = "Articles du panier"
        constraints = [models.UniqueConstraint(fields=("cart", "article"), name="unique_article_per_cart")]

    def save(self, *args, **kwargs):
        if self.quantity < 1:
            raise ValidationError({"quantity": "La quantité doit être supérieure à zéro."})
        if self.cart.status != CartStatus.PENDING:
            raise ValidationError({"cart": "Seul un panier en attente peut être modifié."})
        super().save(*args, **kwargs)

    @property
    def subtotal(self):
        return self.article.unit_price * self.quantity

    def __str__(self):
        return f"{self.quantity} × {self.article.name}"


class Order(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders")
    order_number = models.CharField(max_length=20, unique=True, editable=False)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"), validators=[MinValueValidator(Decimal("0.00"))])
    status = models.CharField(max_length=20, choices=OrderStatus.choices, default=OrderStatus.PENDING)
    shipping_address = models.TextField()
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)

    class Meta:
        verbose_name = "Commande"
        verbose_name_plural = "Commandes"
        ordering = ("-created_at",)
        indexes = [models.Index(fields=("user", "status")), models.Index(fields=("payment_status",))]

    def __str__(self):
        return f"Commande {self.order_number} — {self.get_status_display()}"

    def recalculate_total(self, save=True):
        self.total_amount = sum((item.subtotal for item in self.items.all()), Decimal("0.00"))
        if save and self.pk:
            self.save(update_fields=("total_amount", "updated_at"))
        return self.total_amount

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = uuid.uuid4().hex[:12].upper()
        super().save(*args, **kwargs)


class OrderItem(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    # Keep historical order data when an article is later removed from the catalogue.
    article = models.ForeignKey("marketplace.Article", on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items")
    product_name = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal("0.00"))])
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"), validators=[MinValueValidator(Decimal("0.00"))])

    class Meta:
        verbose_name = "Ligne de commande"
        verbose_name_plural = "Lignes de commande"
        constraints = [models.UniqueConstraint(fields=("order", "article"), condition=models.Q(article__isnull=False), name="unique_article_per_order")]

    def __str__(self):
        return f"{self.quantity} × {self.product_name} — {self.order.order_number}"

    def save(self, *args, **kwargs):
        if self.article_id and not self.product_name:
            self.product_name = self.article.name
        if self.quantity < 1:
            raise ValidationError({"quantity": "La quantité doit être supérieure à zéro."})
        if self.unit_price < 0:
            raise ValidationError({"unit_price": "Le prix ne peut pas être négatif."})
        self.subtotal = self.quantity * self.unit_price
        if kwargs.get("update_fields") is not None:
            kwargs["update_fields"] = set(kwargs["update_fields"]) | {"subtotal", "updated_at"}
        super().save(*args, **kwargs)
        self.order.recalculate_total()

    def delete(self, *args, **kwargs):
        order = self.order
        result = super().delete(*args, **kwargs)
        order.recalculate_total()
        return result


class Payment(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="payment")
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal("0.00"))])
    payment_method = models.CharField(max_length=50)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    transaction_reference = models.CharField(max_length=100, blank=True)

    class Meta:
        verbose_name = "Paiement"
        verbose_name_plural = "Paiements"

    def __str__(self):
        return f"Paiement {self.order.order_number} — {self.get_payment_status_display()}"


class Delivery(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "En attente"
        SHIPPED = "SHIPPED", "Expédié"
        DELIVERED = "DELIVERED", "Livré"
        FAILED = "FAILED", "Échec de livraison"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="delivery")
    delivery_address = models.TextField()
    delivery_date = models.DateTimeField(blank=True, null=True)
    delivery_person = models.CharField(max_length=255, blank=True)
    delivery_status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    tracking_number = models.CharField(max_length=100, blank=True)

    class Meta:
        verbose_name = "Livraison"
        verbose_name_plural = "Livraisons"

    def __str__(self):
        return f"Livraison {self.order.order_number} — {self.get_delivery_status_display()}"
