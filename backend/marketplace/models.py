import uuid
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models, transaction
from django.utils import timezone

from core.models import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=255, unique=True)
    image = models.ImageField(upload_to="category_images/", blank=True, null=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    requires_approval = models.BooleanField(
        "Validation administrative requise",
        default=False,
        help_text="Les nouveaux produits de cette catégorie attendront l’approbation d’un administrateur.",
    )
    publication_guidelines = models.TextField(
        "Consignes de publication",
        blank=True,
        help_text="Consignes ou justificatifs à examiner pour cette catégorie.",
    )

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
    pending_changes = models.JSONField(default=dict, blank=True)
    pending_image = models.ImageField(upload_to="article_pending_images/", blank=True, null=True)
    moderation_note = models.TextField(blank=True)
    moderated_at = models.DateTimeField(null=True, blank=True)
    moderated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="moderated_articles",
    )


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
        if self.status != ArticleStatus.PUBLISHED or not self.is_available or not self.in_stock:
            return False
        try:
            return self.category.is_active
        except Category.DoesNotExist:
            return False

    @property
    def has_pending_changes(self):
        return bool(self.pending_changes)

    def publication_errors(self):
        errors = {}
        if not self.name or not self.name.strip():
            errors["name"] = "Le nom du produit est obligatoire."
        if self.unit_price is None or self.unit_price <= 0:
            errors["unit_price"] = "Le prix doit être supérieur à zéro."
        if not self.unit_measure or not self.unit_measure.strip():
            errors["unit_measure"] = "L’unité de vente est obligatoire."
        if not self.category_id:
            errors["category"] = "Choisissez une catégorie active."
        else:
            try:
                category_is_active = self.category.is_active
            except Category.DoesNotExist:
                category_is_active = False
            if not category_is_active:
                errors["category"] = "Cette catégorie n’accepte plus de publications."
        return errors

    def _record_moderation(self, moderator, note):
        self.moderated_by = moderator
        self.moderated_at = timezone.now()
        self.moderation_note = note

    def approve(self, moderator):
        if self.status not in (ArticleStatus.PENDING, ArticleStatus.PUBLISHED, ArticleStatus.SUSPENDED):
            raise ValidationError("Seul un produit en attente ou une modification en attente peut être approuvé.")
        if self.status != ArticleStatus.PENDING and not self.has_pending_changes:
            raise ValidationError("Aucune modification n’attend une approbation.")

        for field, value in self.pending_changes.items():
            if field == "category_id":
                self.category_id = value
            elif field == "additional_images":
                continue
            elif field == "image":
                if self.pending_image:
                    self.image = self.pending_image.name
            elif field == "unit_price":
                self.unit_price = Decimal(value)
            elif field == "discounte_percentage":
                self.discounte_percentage = int(value) if value is not None else None
            else:
                setattr(self, field, value)
        if self.pending_changes.get("additional_images"):
            ArticleImage.objects.filter(article=self, is_pending=True).update(
                is_pending=False,
                updated_at=timezone.now(),
            )
        self.pending_changes = {}
        self.pending_image = None
        errors = self.publication_errors()
        if errors:
            raise ValidationError(errors)

        was_already_published = self.status == ArticleStatus.PUBLISHED
        self.status = ArticleStatus.PUBLISHED
        if not was_already_published:
            self.is_available = True
        self._record_moderation(moderator, "Votre produit a été approuvé et publié.")
        self.save()

    def reject(self, moderator, reason):
        if self.status not in (ArticleStatus.PENDING, ArticleStatus.PUBLISHED, ArticleStatus.SUSPENDED):
            raise ValidationError("Ce produit ne comporte aucune demande en attente.")
        if self.status != ArticleStatus.PENDING and not self.has_pending_changes:
            raise ValidationError("Aucune modification n’attend une décision.")
        if not reason or not reason.strip():
            raise ValidationError("Un motif est obligatoire pour refuser un produit.")

        pending_image_name = self.pending_image.name if self.pending_image else None
        pending_image_storage = self.pending_image.storage if self.pending_image else None
        if self.pending_changes.get("additional_images"):
            pending_images = list(ArticleImage.objects.filter(article=self, is_pending=True))
            ArticleImage.objects.filter(pk__in=[image.pk for image in pending_images]).delete()
            for pending_image in pending_images:
                image_name = pending_image.image.name
                image_storage = pending_image.image.storage
                transaction.on_commit(lambda name=image_name, storage=image_storage: storage.delete(name))
        self.pending_changes = {}
        self.pending_image = None
        if self.status == ArticleStatus.PENDING:
            self.status = ArticleStatus.REJECTED
        self._record_moderation(moderator, f"Votre produit a été refusé : {reason.strip()}")
        self.save()
        if pending_image_name and pending_image_storage:
            transaction.on_commit(lambda: pending_image_storage.delete(pending_image_name))

    def suspend(self, moderator, reason=""):
        if self.status != ArticleStatus.PUBLISHED:
            raise ValidationError("Seul un produit publié peut être suspendu.")
        self.status = ArticleStatus.SUSPENDED
        self.is_available = False
        note = reason.strip() or "Votre produit a été suspendu par l’équipe de modération."
        self._record_moderation(moderator, note)
        self.save()

    def reactivate(self, moderator):
        if self.status != ArticleStatus.SUSPENDED:
            raise ValidationError("Seul un produit suspendu peut être réactivé.")
        errors = self.publication_errors()
        if errors:
            raise ValidationError(errors)
        self.status = ArticleStatus.PUBLISHED
        self.is_available = True
        self._record_moderation(moderator, "Votre produit a été réactivé et est de nouveau publié.")
        self.save()

    @property
    def discounted_price(self):
        """Return the unit price after applying the discount percentage."""
        discount = Decimal(self.discounte_percentage or 0) / Decimal("100")
        return (self.unit_price * (Decimal("1") - discount)).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )

    def save(self, *args, **kwargs):
        if not self.reference:
            self.reference = uuid.uuid4().hex[:12].upper()
        if self.unit_price < 0:
            raise ValidationError({"unit_price": "Le prix ne peut pas être négatif."})
        if not 0 <= (self.discounte_percentage or 0) <= 100:
            raise ValidationError({"discounte_percentage": "La réduction doit être comprise entre 0 et 100 %."})
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.status == ArticleStatus.PUBLISHED:
            raise ValueError("Un article publié ne peut pas être supprimé ; archivez-le plutôt.")
        return super().delete(*args, **kwargs)


class Favorite(TimeStampedModel):
    """An article saved by a buyer for later viewing."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="marketplace_favorites")
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name="favorited_by")

    class Meta:
        verbose_name = "Favori"
        verbose_name_plural = "Favoris"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(fields=("user", "article"), name="unique_user_favorite_article"),
        ]

    def __str__(self):
        return f"{self.user} — {self.article.name}"


class ArticleImage(TimeStampedModel):
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="article_images/")
    is_primary = models.BooleanField(default=False)
    is_pending = models.BooleanField(default=False)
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
