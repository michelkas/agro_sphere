from decimal import Decimal, InvalidOperation

from django.db.models import DecimalField, ExpressionWrapper, F, Q, Value
from django.db.models.functions import Cast, Coalesce, Round
from django.db import transaction
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from datetime import timedelta
from django.utils import timezone

from accounts.permissions import IsActiveSeller
from .models import Article, ArticleStatus, Category, Favorite
from .permissions import IsActiveBuyer, validate_buyer_purchase
from .serializers import ArticleSerializer, CategorySerializer, FavoriteSerializer


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.user_id == request.user.id


def public_articles():
    return Article.objects.filter(
        status=ArticleStatus.PUBLISHED,
        is_available=True,
        category__is_active=True,
    )


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        return Category.objects.filter(is_active=True)


class ArticleListCreateView(generics.ListCreateAPIView):
    serializer_class = ArticleSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated(), IsActiveSeller()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        queryset = public_articles().select_related("user", "category", "stock").prefetch_related("images")
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        if category:
            queryset = queryset.filter(category_id=category)
        if self.request.query_params.get("new", "").lower() in ("true", "1", "yes"):
            queryset = queryset.filter(
                status=ArticleStatus.PUBLISHED,
                is_available=True,
                created_at__gte=timezone.now() - timedelta(days=7),
            )
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(category__name__icontains=search)
                | Q(description__icontains=search)
            )

        # Filtrer et trier sur le prix réellement affiché, remise comprise.
        queryset = queryset.annotate(
            effective_price=Round(
                ExpressionWrapper(
                    F("unit_price")
                    * (
                        Value(Decimal("100"))
                        - Cast(
                            Coalesce(F("discounte_percentage"), Value(0)),
                            output_field=DecimalField(max_digits=5, decimal_places=2),
                        )
                    )
                    / Value(Decimal("100")),
                    output_field=DecimalField(max_digits=12, decimal_places=4),
                ),
                precision=2,
            )
        )

        for parameter, lookup in (("min_price", "gte"), ("max_price", "lte")):
            raw_value = self.request.query_params.get(parameter)
            if raw_value:
                try:
                    price = Decimal(raw_value)
                except InvalidOperation:
                    raise ValidationError({parameter: "Saisissez un montant valide."})
                if not price.is_finite() or price < 0:
                    raise ValidationError({parameter: "Le montant doit être positif."})
                queryset = queryset.filter(**{f"effective_price__{lookup}": price})

        if self.request.query_params.get("on_sale", "").lower() in ("true", "1", "yes"):
            queryset = queryset.filter(discounte_percentage__gt=0)

        ordering = self.request.query_params.get("ordering")
        ordering_fields = {
            "recent": "-created_at",
            "price_asc": "effective_price",
            "price_desc": "-effective_price",
        }
        if ordering in ordering_fields:
            queryset = queryset.order_by(ordering_fields[ordering], "-created_at")
        return queryset.distinct()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SellerArticleListCreateView(generics.ListCreateAPIView):
    serializer_class = ArticleSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)

    def get_queryset(self):
        return Article.objects.filter(user=self.request.user).exclude(status=ArticleStatus.ARCHIVED).select_related(
            "user", "category", "stock"
        ).prefetch_related("images")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class NewArticleListCreateView(generics.ListAPIView):
    serializer_class = ArticleSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        last_week = timezone.now() - timedelta(days=7)

        queryset = public_articles().select_related("user", "category", "stock").prefetch_related("images")
        queryset = queryset.filter(created_at__gte=last_week)
        return queryset.order_by("-created_at")[:10]


class ArticleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ArticleSerializer
    lookup_field = "id"

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsActiveSeller(), IsOwnerOrReadOnly()]

    def get_queryset(self):
        queryset = Article.objects.select_related("user", "category", "stock").prefetch_related("images")
        visible = Q(status=ArticleStatus.PUBLISHED, is_available=True, category__is_active=True)
        if self.request.user.is_authenticated:
            visible |= Q(user=self.request.user)
        return queryset.filter(visible).exclude(status=ArticleStatus.ARCHIVED)

    def perform_destroy(self, instance):
        instance.status = ArticleStatus.ARCHIVED
        instance.is_available = False
        instance.pending_changes = {}
        instance.pending_image = None
        instance.save(update_fields=("status", "is_available", "pending_changes", "pending_image", "updated_at"))


class ArticleSubmitView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)

    def post(self, request, id):
        article = get_object_or_404(Article, id=id, user=request.user)
        if article.status not in (ArticleStatus.DRAFT, ArticleStatus.REJECTED):
            raise ValidationError({"status": "Seul un brouillon ou un article refusé peut être soumis."})
        serializer = ArticleSerializer(article, data={}, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        article.status = ArticleStatus.PENDING if article.category.requires_approval else ArticleStatus.PUBLISHED
        article.moderation_note = ""
        article.moderated_at = None
        article.moderated_by = None
        article.save(update_fields=("status", "moderation_note", "moderated_at", "moderated_by", "updated_at"))
        return Response(serializer.to_representation(article), status=status.HTTP_200_OK)


class FavoriteListCreateView(generics.ListCreateAPIView):
    serializer_class = FavoriteSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user).select_related(
            "article", "article__user", "article__category", "article__stock"
        ).prefetch_related("article__images")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        article = Article.objects.select_for_update().get(pk=serializer.validated_data["article"].pk)
        validate_buyer_purchase(request.user, article)
        favorite, created = Favorite.objects.get_or_create(user=request.user, article=article)
        output = self.get_serializer(favorite)
        return Response(output.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class FavoriteDetailView(generics.DestroyAPIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveBuyer)
    lookup_field = "article_id"
    lookup_url_kwarg = "article_id"

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user)
