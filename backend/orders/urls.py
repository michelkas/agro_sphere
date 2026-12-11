from django.urls import path

from .views import (
    CartItemDetailView,
    CartItemListCreateView,
    CartView,
    CheckoutView,
    CheckoutPreviewView,
    OrderCancellationView,
    OrderDetailView,
    OrderListView,
    OrderPaymentAttemptView,
    PaymentConfigurationView,
    SandboxPaymentResultView,
    SellerOrderListView,
    SellerOrderStatusView,
)

urlpatterns = [
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemListCreateView.as_view(), name="cart-item-list-create"),
    path("cart/items/<uuid:id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    path("checkout/preview/", CheckoutPreviewView.as_view(), name="checkout-preview"),
    path("orders/", OrderListView.as_view(), name="order-list"),
    path("orders/<uuid:id>/cancel/", OrderCancellationView.as_view(), name="order-cancel"),
    path("orders/<uuid:id>/payment-attempts/", OrderPaymentAttemptView.as_view(), name="order-payment-attempt"),
    path("orders/<uuid:id>/", OrderDetailView.as_view(), name="order-detail"),
    path("seller/orders/", SellerOrderListView.as_view(), name="seller-order-list"),
    path("seller/orders/<uuid:order_id>/status/", SellerOrderStatusView.as_view(), name="seller-order-status"),
    path("payments/config/", PaymentConfigurationView.as_view(), name="payment-config"),
    path("payments/transactions/<uuid:transaction_id>/sandbox/", SandboxPaymentResultView.as_view(), name="sandbox-payment-result"),
]
