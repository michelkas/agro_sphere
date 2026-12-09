import uuid
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from core.models import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=255, unique=True)
    image = models.ImageField(upload_to="category_images/", blank=True, null=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Catégorie"
        verbose_name_plural = "Catégories"
        ordering = ("name",)

    def __str__(self):
        return self.name


# Keep the old import name available while the codebase migrates to the singular name.
Categories = Category


class ArticleStatus(models.TextChoices):
    DRAFT = "DRAFT", "Brouillon"
    PENDING = "PENDING", "En attente"
    PUBLISHED = "PUBLISHED", "Publié"
    REJECTED = "REJECTED", "Refusé"
    SUSPENDED = "SUSPENDED", "Suspendu"
    ARCHIVED = "ARCHIVED", "Archivé"


class Article(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="articles")
    name = models.CharField(max_length=255)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal("0.00"))])
    unit_measure = models.CharField(max_length=50, blank=True)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="articles")
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="article_images/", blank=True, null=True)
    discounte_percentage = models.PositiveIntegerField('Pourcentage de réduction',
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True, blank=True
    )
    status = models.CharField(max_length=20, choices=ArticleStatus.choices, default=ArticleStatus.DRAFT)
    reference = models.CharField(max_length=100, unique=True, editable=False)
    is_available = models.BooleanField(default=True)


    class Meta:
        verbose_name = "Article"
        verbose_name_plural = "Articles"
        ordering = ("-created_at",)
        indexes = [models.Index(fields=("status", "is_available")), models.Index(fields=("category", "status"))]

    def __str__(self):
        return self.name

    @property
    def in_stock(self):
        try:
            return self.stock.quantity > 0
        except Stock.DoesNotExist:
            # Articles without inventory tracking remain available if explicitly enabled.
            return self.is_available

    @property
    def can_be_purchased(self):
        return self.status == ArticleStatus.PUBLISHED and self.is_available and self.in_stock

    @property
    def discounted_price(self):
        """Return the unit price after applying the discount percentage."""
        discount = Decimal(self.discounte_percentage) / Decimal("100")
        return (self.unit_price * (Decimal("1") - discount)).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )

    def save(self, *args, **kwargs):
        if not self.reference:
            self.reference = uuid.uuid4().hex[:12].upper()
        if self.unit_price < 0:
            raise ValidationError({"unit_price": "Le prix ne peut pas être négatif."})
        if not 0 <= self.discounte_percentage <= 100:
            raise ValidationError({"discounte_percentage": "La réduction doit être comprise entre 0 et 100 %."})
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.status == ArticleStatus.PUBLISHED:
            raise ValueError("Un article publié ne peut pas être supprimé ; archivez-le plutôt.")
        return super().delete(*args, **kwargs)


class ArticleImage(TimeStampedModel):
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="article_images/")
    is_primary = models.BooleanField(default=False)
    alt_text = models.CharField(max_length=255, blank=True)

    class Meta:
        verbose_name = "Image d’article"
        verbose_name_plural = "Images d’articles"
        constraints = [models.UniqueConstraint(fields=("article",), condition=models.Q(is_primary=True), name="one_primary_image_per_article")]

    def __str__(self):
        return f"Image — {self.article.name}"



class Stock(TimeStampedModel):
    article = models.OneToOneField(Article, on_delete=models.CASCADE, related_name="stock")
    quantity = models.PositiveIntegerField(default=0)
    min_quantity = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "Stock"
        verbose_name_plural = "Stocks"
        constraints = [models.CheckConstraint(condition=models.Q(quantity__gte=0), name="stock_quantity_nonnegative"), models.CheckConstraint(condition=models.Q(min_quantity__gte=0), name="stock_minimum_nonnegative")]

    def __str__(self):
        return f"Stock de {self.article.name} : {self.quantity}"

    @property
    def is_low(self):
        return self.quantity <= self.min_quantity

    @property
    def is_available(self):
        return self.quantity > 0 and self.article.is_available

    def adjust(self, amount, save=True):
        """Apply a signed stock change, refusing a result below zero."""
        if not isinstance(amount, int):
            raise ValidationError("La variation de stock doit être un nombre entier.")
        new_quantity = self.quantity + amount
        if new_quantity < 0:
            raise ValidationError("Le stock ne peut pas devenir négatif.")
        self.quantity = new_quantity
        if save:
            self.save(update_fields=("quantity", "updated_at"))
        return self.quantity
