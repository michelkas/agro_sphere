from decimal import Decimal, InvalidOperation

from django.db.models import DecimalField, ExpressionWrapper, F, Q, Value
from django.db.models.functions import Cast, Coalesce, Round
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from datetime import timedelta
from django.utils import timezone   

from accounts.permissions import IsActiveSeller
from .models import Article, ArticleStatus, Category
from .serializers import ArticleSerializer, CategorySerializer


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.user_id == request.user.id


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
        queryset = Article.objects.select_related("user", "category", "stock").prefetch_related("images")
        public_products = queryset.filter(status=ArticleStatus.PUBLISHED, is_available=True)
        if self.request.user.is_authenticated:
            queryset = public_products | queryset.filter(user=self.request.user).exclude(status=ArticleStatus.ARCHIVED)
        else:
            queryset = public_products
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

        queryset = Article.objects.select_related("user", "category", "stock").prefetch_related("images")
        queryset = queryset.filter(status=ArticleStatus.PUBLISHED, is_available=True, created_at__gte=last_week)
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
        if self.request.user.is_authenticated:
            return queryset.filter(status=ArticleStatus.PUBLISHED) | queryset.filter(user=self.request.user)
        return queryset.filter(status=ArticleStatus.PUBLISHED, is_available=True)

    def perform_destroy(self, instance):
        instance.status = ArticleStatus.ARCHIVED
        instance.is_available = False
        instance.save(update_fields=("status", "is_available", "updated_at"))


class ArticleSubmitView(APIView):
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)

    def post(self, request, id):
        article = get_object_or_404(Article, id=id, user=request.user)
        if article.status not in (ArticleStatus.DRAFT, ArticleStatus.REJECTED):
            raise ValidationError({"status": "Seul un brouillon ou un article refusé peut être soumis."})
        article.status = ArticleStatus.PENDING
        article.save(update_fields=("status", "updated_at"))
        return Response(ArticleSerializer(article, context={"request": request}).data, status=status.HTTP_200_OK)
