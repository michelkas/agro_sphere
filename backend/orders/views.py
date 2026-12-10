from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsActiveSeller
from marketplace.models import Article, Stock
from .models import Cart, CartItem, CartStatus, Order, OrderItem, Payment
from .serializers import CartItemSerializer, CartSerializer, CheckoutSerializer, OrderSerializer, SellerOrderSerializer


def active_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user, status=CartStatus.PENDING)
    return cart


class CartView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        cart = active_cart(request.user)
        return Response(CartSerializer(cart, context={"request": request}).data)


class CartItemListCreateView(generics.ListCreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user, cart__status=CartStatus.PENDING).select_related("article")

    def perform_create(self, serializer):
        cart = active_cart(self.request.user)
        article = serializer.validated_data["article"]
        existing = CartItem.objects.filter(cart=cart, article=article).first()
        if existing:
            new_quantity = existing.quantity + serializer.validated_data.get("quantity", 1)
            if hasattr(article, "stock") and new_quantity > article.stock.quantity:
                raise ValidationError({"quantity": "La quantité dépasse le stock disponible."})
            existing.quantity = new_quantity
            existing.save(update_fields=("quantity", "updated_at"))
            self._existing = existing
        else:
            self._existing = serializer.save(cart=cart)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(CartItemSerializer(self._existing, context=self.get_serializer_context()).data, status=status.HTTP_201_CREATED)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = (permissions.IsAuthenticated,)
    lookup_field = "id"

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user, cart__status=CartStatus.PENDING).select_related("article")


class CheckoutView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_object_or_404(Cart.objects.select_for_update(), user=request.user, status=CartStatus.PENDING)
        items = list(cart.items.select_related("article").all())
        if not items:
            raise ValidationError({"cart": "Le panier est vide."})

        locked_stocks = {
            stock.article_id: stock
            for stock in Stock.objects.select_for_update().filter(article_id__in=[item.article_id for item in items])
        }
        total = 0
        for item in items:
            article = item.article
            stock = locked_stocks.get(article.id)
            if not article.can_be_purchased or (stock and stock.quantity < item.quantity):
                raise ValidationError({"items": f"Stock insuffisant ou article indisponible : {article.name}."})
            total += article.unit_price * item.quantity

        order = Order.objects.create(user=request.user, shipping_address=serializer.validated_data["shipping_address"], total_amount=total)
        for item in items:
            article = item.article
            OrderItem.objects.create(order=order, article=article, product_name=article.name, quantity=item.quantity, unit_price=article.unit_price)
            stock = locked_stocks.get(article.id)
            if stock:
                stock.adjust(-item.quantity)
        Payment.objects.create(order=order, amount=total, payment_method=serializer.validated_data["payment_method"])
        cart.status = CartStatus.COMPLETED
        cart.save(update_fields=("status", "updated_at"))
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_201_CREATED)


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = (permissions.IsAuthenticated,)
    pagination_class = None

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items").select_related("payment", "delivery")


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = (permissions.IsAuthenticated,)
    lookup_field = "id"

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items").select_related("payment", "delivery")


class SellerOrderListView(generics.ListAPIView):
    serializer_class = SellerOrderSerializer
    permission_classes = (permissions.IsAuthenticated, IsActiveSeller)
    pagination_class = None

    def get_queryset(self):
        return Order.objects.filter(items__article__user=self.request.user).distinct().select_related(
            "user"
        ).prefetch_related("items__article__category")
