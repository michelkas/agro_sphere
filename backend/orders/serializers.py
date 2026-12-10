from rest_framework import serializers

from marketplace.models import Article
from .models import Cart, CartItem, Delivery, Order, OrderItem, Payment


class CartItemSerializer(serializers.ModelSerializer):
    article_name = serializers.CharField(source="article.name", read_only=True)
    unit_price = serializers.DecimalField(source="article.unit_price", max_digits=10, decimal_places=2, read_only=True)
    subtotal = serializers.ReadOnlyField()

    class Meta:
        model = CartItem
        fields = ("id", "article", "article_name", "quantity", "unit_price", "subtotal")
        read_only_fields = ("id",)

    def validate(self, attrs):
        article = attrs.get("article", getattr(self.instance, "article", None))
        quantity = attrs.get("quantity", getattr(self.instance, "quantity", 1))
        if article and not article.can_be_purchased:
            raise serializers.ValidationError({"article": "Cet article n'est pas disponible à l'achat."})
        if article and hasattr(article, "stock") and quantity > article.stock.quantity:
            raise serializers.ValidationError({"quantity": "La quantité demandée dépasse le stock disponible."})
        return attrs


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    item_count = serializers.ReadOnlyField()
    total_amount = serializers.ReadOnlyField()

    class Meta:
        model = Cart
        fields = ("id", "status", "items", "item_count", "total_amount", "created_at", "updated_at")
        read_only_fields = fields


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("id", "article", "product_name", "quantity", "unit_price", "subtotal")


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ("payment_method", "payment_status", "amount", "transaction_reference")
        read_only_fields = ("payment_status", "amount", "transaction_reference")


class DeliverySerializer(serializers.ModelSerializer):
    class Meta:
        model = Delivery
        fields = ("delivery_address", "delivery_date", "delivery_person", "delivery_status", "tracking_number")
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)
    delivery = DeliverySerializer(read_only=True)

    class Meta:
        model = Order
        fields = ("id", "order_number", "total_amount", "status", "payment_status", "shipping_address", "items", "payment", "delivery", "created_at")
        read_only_fields = fields


class SellerOrderItemSerializer(serializers.ModelSerializer):
    category_name = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ("product_name", "category_name", "quantity", "unit_price", "subtotal")

    def get_category_name(self, instance):
        return instance.article.category.name if instance.article_id and instance.article.category_id else "Autres"


class SellerOrderSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="order_number", read_only=True)
    customer = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source="created_at", read_only=True)
    total = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()
    payment = serializers.CharField(source="payment_status", read_only=True)
    items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ("id", "customer", "date", "total", "item_count", "status", "payment", "items")

    def _seller_items(self, instance):
        user_id = self.context["request"].user.id
        return [item for item in instance.items.all() if item.article_id and item.article.user_id == user_id]

    def get_customer(self, instance):
        name = f"{instance.user.first_name} {instance.user.last_name}".strip()
        return name or instance.user.username

    def get_total(self, instance):
        return sum((item.subtotal for item in self._seller_items(instance)), 0)

    def get_item_count(self, instance):
        return sum(item.quantity for item in self._seller_items(instance))

    def get_items(self, instance):
        return SellerOrderItemSerializer(self._seller_items(instance), many=True).data


class CheckoutSerializer(serializers.Serializer):
    shipping_address = serializers.CharField()
    payment_method = serializers.CharField(max_length=50)
