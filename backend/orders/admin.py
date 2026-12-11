from django.contrib import admin, messages
from rest_framework.exceptions import ValidationError

from .models import Cart, CartItem, Delivery, Order, OrderItem, Payment, PaymentTransaction
from .services import admin_cancel_unpaid_order, admin_record_sandbox_refund


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = (
        "seller_name", "product_name", "category_name", "unit_measure", "product_reference",
        "quantity", "unit_price", "subtotal", "stock_reserved",
    )

    def has_add_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "user", "total_amount", "status", "payment_status", "cancellation_requested_at", "created_at")
    list_filter = ("status", "payment_status", "cancellation_requested_at", "created_at")
    search_fields = ("order_number", "user__username", "user__email", "items__seller_name", "items__product_name", "cancellation_reason")
    readonly_fields = (
        "order_number", "total_amount", "user", "status", "payment_status", "shipping_address",
        "idempotency_key", "request_fingerprint", "reservation_expires_at", "cancellation_requested_at",
        "cancellation_reason", "created_at", "updated_at",
    )
    inlines = (OrderItemInline,)
    actions = ("cancel_unpaid_orders", "record_sandbox_refunds")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    @admin.action(description="Annuler les commandes impayées sélectionnées")
    def cancel_unpaid_orders(self, request, queryset):
        changed = 0
        for order in queryset:
            try:
                admin_cancel_unpaid_order(order)
                changed += 1
            except ValidationError as error:
                self.message_user(request, f"{order.order_number} : {error}", level=messages.WARNING)
        if changed:
            self.message_user(request, f"{changed} commande(s) annulée(s), stock libéré.", level=messages.SUCCESS)

    @admin.action(description="Enregistrer les remboursements Sandbox sélectionnés")
    def record_sandbox_refunds(self, request, queryset):
        changed = 0
        for order in queryset:
            try:
                admin_record_sandbox_refund(order)
                changed += 1
            except ValidationError as error:
                self.message_user(request, f"{order.order_number} : {error}", level=messages.WARNING)
        if changed:
            self.message_user(request, f"{changed} remboursement(s) Sandbox enregistré(s).", level=messages.SUCCESS)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("order", "amount", "currency", "payment_method", "payment_status", "transaction_reference", "updated_at")
    list_filter = ("payment_status", "payment_method", "currency")
    search_fields = ("order__order_number", "order__user__username", "transaction_reference")
    readonly_fields = tuple(field.name for field in Payment._meta.fields)

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = ("reference", "payment", "amount", "currency", "payment_method", "provider", "status", "created_at", "confirmed_at")
    list_filter = ("status", "provider", "payment_method", "currency")
    search_fields = ("reference", "external_reference", "payment__order__order_number", "payment__order__user__email")
    readonly_fields = tuple(field.name for field in PaymentTransaction._meta.fields)

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser and request.method in ("GET", "HEAD", "OPTIONS")


admin.site.register((Cart, CartItem, Delivery))
