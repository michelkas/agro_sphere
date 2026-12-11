import json
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from .models import Article, ArticleImage, ArticleStatus, Category, Favorite, Stock
from .permissions import validate_buyer_purchase


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "image",
            "description",
            "is_active",
            "requires_approval",
            "publication_guidelines",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class ArticleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArticleImage
        fields = ("id", "image", "is_primary", "is_pending", "alt_text")
        read_only_fields = ("id", "is_pending")


class StockSerializer(serializers.ModelSerializer):
    is_low = serializers.ReadOnlyField()
    is_available = serializers.ReadOnlyField()

    class Meta:
        model = Stock
        fields = ("quantity", "min_quantity", "is_low", "is_available")


class ArticleSerializer(serializers.ModelSerializer):
    seller = serializers.CharField(source="user.username", read_only=True)
    is_owner = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True, default=None, allow_null=True)
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.filter(is_active=True), required=True)
    name = serializers.CharField(max_length=255, allow_blank=False, required=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"), required=True)
    unit_measure = serializers.CharField(max_length=50, allow_blank=False, required=True)
    additional_images = serializers.ListField(
        child=serializers.ImageField(),
        required=False,
        write_only=True,
    )
    discount_percentage = serializers.IntegerField(
        source="discounte_percentage",
        min_value=0,
        max_value=100,
        required=False,
    )
    discounted_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    images = serializers.SerializerMethodField()
    stock = StockSerializer(required=False)
    in_stock = serializers.ReadOnlyField()
    can_be_purchased = serializers.ReadOnlyField()
    has_pending_changes = serializers.ReadOnlyField()
    pending_changes = serializers.JSONField(read_only=True)
    moderation_note = serializers.CharField(read_only=True)
    moderated_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = Article
        fields = (
            "id",
            "user",
            "seller",
            "is_owner",
            "name",
            "unit_price",
            "discount_percentage",
            "discounted_price",
            "unit_measure",
            "category",
            "category_name",
            "description",
            "image",
            "images",
            "additional_images",
            "status",
            "reference",
            "is_available",
            "in_stock",
            "can_be_purchased",
            "stock",
            "has_pending_changes",
            "pending_changes",
            "moderation_note",
            "moderated_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "user",
            "seller",
            "status",
            "reference",
            "in_stock",
            "can_be_purchased",
            "has_pending_changes",
            "pending_changes",
            "moderation_note",
            "moderated_at",
            "created_at",
            "updated_at",
        )

    SENSITIVE_FIELDS = frozenset(
        {"name", "unit_price", "unit_measure", "category", "description", "discounte_percentage", "image"}
    )

    def to_internal_value(self, data):
        stock_value = data.get("stock") if hasattr(data, "get") else None
        if hasattr(data, "lists"):
            data = {
                key: values if key == "additional_images" else values[-1]
                for key, values in data.lists()
            }
        elif isinstance(stock_value, str):
            data = data.copy()

        stock_value = data.get("stock") if hasattr(data, "get") else None
        if isinstance(stock_value, str):
            try:
                parsed_stock = json.loads(stock_value)
            except (TypeError, ValueError):
                raise ValidationError({"stock": "Les informations de stock doivent être un objet JSON valide."})
            data["stock"] = parsed_stock
        return super().to_internal_value(data)

    def get_images(self, instance):
        images = instance.images.all()
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated or (user.pk != instance.user_id and not user.is_staff):
            images = images.filter(is_pending=False)
        return ArticleImageSerializer(images, many=True, context=self.context).data

    def get_is_owner(self, instance):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        return bool(user and user.is_authenticated and user.pk == instance.user_id)

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated or (user.pk != instance.user_id and not user.is_staff):
            representation.pop("has_pending_changes", None)
            representation.pop("pending_changes", None)
            representation.pop("moderation_note", None)
            representation.pop("moderated_at", None)
        return representation

    def validate(self, attrs):
        if self.instance:
            article = Article(
                name=self.instance.name,
                unit_price=self.instance.unit_price,
                unit_measure=self.instance.unit_measure,
                category_id=self.instance.category_id,
                discounte_percentage=self.instance.discounte_percentage,
            )
        else:
            article = Article()
        for field, value in attrs.items():
            if field not in {"stock", "additional_images"}:
                setattr(article, field, value)
        errors = article.publication_errors()
        if errors:
            raise serializers.ValidationError(errors)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        stock_data = validated_data.pop("stock", None)
        additional_images = validated_data.pop("additional_images", [])
        category = validated_data["category"]
        validated_data["status"] = ArticleStatus.PENDING if category.requires_approval else ArticleStatus.PUBLISHED
        article = Article.objects.create(**validated_data)
        if stock_data is not None:
            Stock.objects.create(article=article, **stock_data)
        ArticleImage.objects.bulk_create(
            ArticleImage(article=article, image=image)
            for image in additional_images
        )
        return article

    @transaction.atomic
    def update(self, instance, validated_data):
        stock_data = validated_data.pop("stock", None)
        additional_images = validated_data.pop("additional_images", [])
        if instance.pending_changes:
            raise serializers.ValidationError(
                {"detail": "Une modification attend déjà une décision de l’équipe de modération."}
            )

        if instance.status in (ArticleStatus.PUBLISHED, ArticleStatus.SUSPENDED):
            sensitive_updates = {}
            immediate_updates = {}
            for field, value in validated_data.items():
                if field in self.SENSITIVE_FIELDS and self._value_changed(instance, field, value):
                    sensitive_updates[field] = value
                else:
                    immediate_updates[field] = value
            if additional_images:
                sensitive_updates["additional_images"] = additional_images

            article = super().update(instance, immediate_updates)
            if sensitive_updates:
                pending_changes = {}
                for field, value in sensitive_updates.items():
                    if field == "category":
                        pending_changes["category_id"] = value.pk if value else None
                    elif field == "image":
                        article.pending_image = value
                        pending_changes["image"] = True
                    elif field == "additional_images":
                        ArticleImage.objects.bulk_create(
                            ArticleImage(article=article, image=image, is_pending=True)
                            for image in value
                        )
                        pending_changes[field] = True
                    elif field == "unit_price":
                        pending_changes[field] = str(value)
                    else:
                        pending_changes[field] = value
                article.pending_changes = pending_changes
                article.moderation_note = ""
                article.moderated_at = None
                article.moderated_by = None
                article.save()
        else:
            article = super().update(instance, validated_data)
            if additional_images:
                ArticleImage.objects.bulk_create(
                    ArticleImage(article=article, image=image)
                    for image in additional_images
                )
            if article.status in (ArticleStatus.DRAFT, ArticleStatus.REJECTED):
                article.status = (
                    ArticleStatus.PENDING if article.category.requires_approval else ArticleStatus.PUBLISHED
                )
                article.moderation_note = ""
                article.moderated_at = None
                article.moderated_by = None
                article.save(update_fields=("status", "moderation_note", "moderated_at", "moderated_by", "updated_at"))

        if stock_data is not None:
            stock, _ = Stock.objects.update_or_create(article=article, defaults=stock_data)
            article.stock = stock
        return article

    @staticmethod
    def _value_changed(instance, field, value):
        if field == "category":
            return instance.category_id != (value.pk if value else None)
        if field == "image":
            return bool(value)
        return getattr(instance, field) != value


class FavoriteSerializer(serializers.ModelSerializer):
    article = ArticleSerializer(read_only=True)
    article_id = serializers.PrimaryKeyRelatedField(
        source="article",
        queryset=Article.objects.select_related("category", "stock", "user"),
        write_only=True,
    )

    class Meta:
        model = Favorite
        fields = ("id", "article", "article_id", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_article_id(self, article):
        validate_buyer_purchase(self.context["request"].user, article)
        return article
