from django.urls import path

from .views import ArticleDetailView, ArticleListCreateView, ArticleSubmitView, CategoryListView, FavoriteDetailView, FavoriteListCreateView, NewArticleListCreateView, SellerArticleListCreateView

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("articles/mine/", SellerArticleListCreateView.as_view(), name="seller-article-list-create"),
    path("articles/", ArticleListCreateView.as_view(), name="article-list-create"),
    path("articles/<uuid:id>/", ArticleDetailView.as_view(), name="article-detail"),
    path("articles/<uuid:id>/submit/", ArticleSubmitView.as_view(), name="article-submit"),
    path("articles/new/", NewArticleListCreateView.as_view(), name="new-article-list"),
    path("favorites/", FavoriteListCreateView.as_view(), name="favorite-list-create"),
    path("favorites/<uuid:article_id>/", FavoriteDetailView.as_view(), name="favorite-detail"),
]
