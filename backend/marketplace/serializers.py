from rest_framework import serializers

from .models import Article, ArticleImage, Category, Stock


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "image", "description", "is_active", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


class ArticleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArticleImage
        fields = ("id", "image", "is_primary", "alt_text")
        read_only_fields = ("id",)


class StockSerializer(serializers.ModelSerializer):
    is_low = serializers.ReadOnlyField()
    is_available = serializers.ReadOnlyField()

    class Meta:
        model = Stock
        fields = ("quantity", "min_quantity", "is_low", "is_available")


class ArticleSerializer(serializers.ModelSerializer):
    seller = serializers.CharField(source="user.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    discount_percentage = serializers.IntegerField(
        source="discounte_percentage",
        min_value=0,
        max_value=100,
        required=False,
    )
    discounted_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    images = ArticleImageSerializer(many=True, read_only=True)
    stock = StockSerializer(read_only=True)
    in_stock = serializers.ReadOnlyField()
    can_be_purchased = serializers.ReadOnlyField()

    class Meta:
        model = Article
        fields = (
            
                "id", "user", "seller", 
                "name", "unit_price", "discount_percentage", "discounted_price", "unit_measure", 
                "category", "category_name", "description", 
                "image", "images", "status", "reference", 
                "is_available", "in_stock", "can_be_purchased", 
                "stock", "created_at", "updated_at"
                )
        read_only_fields = ("id", "user", "seller", "status", "reference", "in_stock", "can_be_purchased", "created_at", "updated_at")
