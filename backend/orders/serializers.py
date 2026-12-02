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


class CheckoutSerializer(serializers.Serializer):
    shipping_address = serializers.CharField()
    payment_method = serializers.CharField(max_length=50)
