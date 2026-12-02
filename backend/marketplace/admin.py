from django.contrib import admin
from .models import Article, ArticleImage, Category, Stock


class ArticleImageInline(admin.TabularInline):
    model = ArticleImage
    extra = 0


class StockInline(admin.StackedInline):
    model = Stock
    extra = 0


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "category", "unit_price", "status", "is_available")
    list_filter = ("status", "is_available", "category")
    search_fields = ("name", "reference", "user__username")
    readonly_fields = ("reference",)
    inlines = (ArticleImageInline, StockInline)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name",)
