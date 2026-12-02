from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404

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
        return [permissions.IsAuthenticated()] if self.request.method == "POST" else [permissions.AllowAny()]

    def get_queryset(self):
        queryset = Article.objects.select_related("user", "category", "stock").prefetch_related("images")
        if self.request.user.is_authenticated:
            queryset = queryset.filter(status=ArticleStatus.PUBLISHED) | queryset.filter(user=self.request.user)
        else:
            queryset = queryset.filter(status=ArticleStatus.PUBLISHED, is_available=True)
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        if category:
            queryset = queryset.filter(category_id=category)
        if search:
            queryset = queryset.filter(name__icontains=search)
        return queryset.distinct()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ArticleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ArticleSerializer
    permission_classes = (permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly)
    lookup_field = "id"

    def get_queryset(self):
        queryset = Article.objects.select_related("user", "category", "stock").prefetch_related("images")
        if self.request.user.is_authenticated:
            return queryset.filter(status=ArticleStatus.PUBLISHED) | queryset.filter(user=self.request.user)
        return queryset.filter(status=ArticleStatus.PUBLISHED, is_available=True)


class ArticleSubmitView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, id):
        article = get_object_or_404(Article, id=id, user=request.user)
        if article.status not in (ArticleStatus.DRAFT, ArticleStatus.REJECTED):
            raise ValidationError({"status": "Seul un brouillon ou un article refusé peut être soumis."})
        article.status = ArticleStatus.PENDING
        article.save(update_fields=("status", "updated_at"))
        return Response(ArticleSerializer(article, context={"request": request}).data, status=status.HTTP_200_OK)
