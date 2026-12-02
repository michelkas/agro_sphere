from django.contrib import admin
from .models import Cart, CartItem, Delivery, Order, OrderItem, Payment


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name", "quantity", "unit_price", "subtotal")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "user", "total_amount", "status", "payment_status", "created_at")
    list_filter = ("status", "payment_status")
    search_fields = ("order_number", "user__username", "user__email")
    readonly_fields = ("order_number", "total_amount")
    inlines = (OrderItemInline,)


admin.site.register((Cart, CartItem, Payment, Delivery))
