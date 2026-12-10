from django.urls import path

from .views import CartItemDetailView, CartItemListCreateView, CartView, CheckoutView, OrderDetailView, OrderListView, SellerOrderListView

urlpatterns = [
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemListCreateView.as_view(), name="cart-item-list-create"),
    path("cart/items/<uuid:id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    path("orders/", OrderListView.as_view(), name="order-list"),
    path("orders/<uuid:id>/", OrderDetailView.as_view(), name="order-detail"),
    path("seller/orders/", SellerOrderListView.as_view(), name="seller-order-list"),
]
