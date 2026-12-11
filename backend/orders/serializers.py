from rest_framework import serializers
from django.conf import settings
from django.utils import timezone

from marketplace.models import Article, Stock
from marketplace.permissions import validate_buyer_purchase
from .models import Cart, CartItem, Delivery, Order, OrderItem, Payment, PaymentMethod, PaymentTransaction


class CartItemSerializer(serializers.ModelSerializer):
    article_name = serializers.CharField(source="article.name", read_only=True)
    unit_price = serializers.DecimalField(source="article.unit_price", max_digits=10, decimal_places=2, read_only=True)
    subtotal = serializers.ReadOnlyField()
    article_image = serializers.SerializerMethodField()
    article_available = serializers.BooleanField(source="article.can_be_purchased", read_only=True)
    article_stock_quantity = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = (
            "id",
            "article",
            "article_name",
            "article_image",
            "article_available",
            "article_stock_quantity",
            "quantity",
            "unit_price",
            "subtotal",
        )
        read_only_fields = ("id", "article_name", "article_image", "article_available", "article_stock_quantity", "unit_price", "subtotal")

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None:
            fields["article"].read_only = True
        return fields

    def get_article_image(self, instance):
        article = instance.article
        image = article.image
        if not image:
            additional = article.images.filter(is_pending=False).first()
            image = additional.image if additional else None
        if not image:
            return None
        request = self.context.get("request")
        image_url = image.url
        return request.build_absolute_uri(image_url) if request else image_url

    def get_article_stock_quantity(self, instance):
        try:
            return instance.article.stock.quantity
        except Stock.DoesNotExist:
            return None

    def validate(self, attrs):
        article = attrs.get("article", getattr(self.instance, "article", None))
        quantity = attrs.get("quantity", getattr(self.instance, "quantity", 1))
        if article:
            request = self.context.get("request")
            if request and request.user.is_authenticated:
                validate_buyer_purchase(request.user, article, quantity)
            elif not article.can_be_purchased:
                raise serializers.ValidationError({"article": "Cet article n'est pas disponible à l'achat."})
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
    product_image_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            "id", "article", "seller_name", "product_name", "category_name", "unit_measure",
            "product_reference", "product_image_url", "quantity", "unit_price", "subtotal",
        )

    def get_product_image_url(self, instance):
        if not instance.product_image:
            return None
        request = self.context.get("request")
        path = f"{settings.MEDIA_URL}{instance.product_image.lstrip('/')}"
        return request.build_absolute_uri(path) if request else path


class PaymentTransactionSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    order_number = serializers.CharField(source="payment.order.order_number", read_only=True)

    class Meta:
        model = PaymentTransaction
        fields = (
            "id", "reference", "order_number", "amount", "currency", "payment_method", "provider",
            "status", "status_label", "confirmed_at", "external_reference", "created_at",
        )
        read_only_fields = fields


class PaymentSerializer(serializers.ModelSerializer):
    latest_transaction = serializers.SerializerMethodField()
    transactions = PaymentTransactionSerializer(many=True, read_only=True)
    payment_status_label = serializers.CharField(source="get_payment_status_display", read_only=True)

    class Meta:
        model = Payment
        fields = (
            "payment_method", "payment_status", "payment_status_label", "amount", "currency",
            "transaction_reference", "latest_transaction", "transactions",
        )
        read_only_fields = fields

    def get_latest_transaction(self, instance):
        prefetched = getattr(instance, "_prefetched_objects_cache", {}).get("transactions")
        transaction = prefetched[0] if prefetched else instance.transactions.first()
        return PaymentTransactionSerializer(transaction, context=self.context).data if transaction else None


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
        fields = (
            "id", "order_number", "total_amount", "status", "payment_status", "shipping_address",
            "items", "payment", "delivery", "reservation_expires_at", "cancellation_requested_at",
            "cancellation_reason", "created_at", "updated_at",
        )
        read_only_fields = fields


class SellerOrderItemSerializer(serializers.ModelSerializer):
    product_image_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            "product_name", "category_name", "unit_measure", "product_reference", "product_image_url",
            "quantity", "unit_price", "subtotal",
        )

    def get_product_image_url(self, instance):
        return OrderItemSerializer(context=self.context).get_product_image_url(instance)


class SellerOrderSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="order_number", read_only=True)
    order_uuid = serializers.UUIDField(source="pk", read_only=True)
    customer = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source="created_at", read_only=True)
    total = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()
    payment = serializers.CharField(source="payment_status", read_only=True)
    items = serializers.SerializerMethodField()
    shipping_address = serializers.CharField(read_only=True)
    payment_status = serializers.CharField(read_only=True)

    class Meta:
        model = Order
        fields = (
            "id", "order_uuid", "customer", "date", "total", "item_count", "status", "payment",
            "payment_status", "shipping_address", "items",
        )

    def _seller_items(self, instance):
        user_id = self.context["request"].user.id
        return [item for item in instance.items.all() if item.seller_id == user_id]

    def get_customer(self, instance):
        name = f"{instance.user.first_name} {instance.user.last_name}".strip()
        return name or instance.user.username

    def get_total(self, instance):
        return sum((item.subtotal for item in self._seller_items(instance)), 0)

    def get_item_count(self, instance):
        return sum(item.quantity for item in self._seller_items(instance))

    def get_items(self, instance):
        return SellerOrderItemSerializer(self._seller_items(instance), many=True, context=self.context).data


class CheckoutSerializer(serializers.Serializer):
    shipping_address = serializers.CharField(max_length=2000, allow_blank=False, trim_whitespace=True)
    payment_method = serializers.ChoiceField(choices=PaymentMethod.choices)


class PaymentAttemptSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=PaymentMethod.choices, required=False)


class SandboxScenarioSerializer(serializers.Serializer):
    scenario = serializers.ChoiceField(choices=(
        ("success", "Paiement réussi"),
        ("failed", "Paiement échoué"),
        ("cancelled", "Paiement annulé"),
        ("processing", "Paiement en attente"),
    ))


class CancellationRequestSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=500, allow_blank=False, trim_whitespace=True)
