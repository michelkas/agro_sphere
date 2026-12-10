from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.db import transaction
from django.utils import timezone

from .models import Profiles, Role, RoleRequest, User, UserRole


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    pass


@admin.register(RoleRequest)
class RoleRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "status", "created_at", "review_due_at", "reviewed_at", "reviewed_by")
    list_filter = ("status", "role", "created_at")
    search_fields = ("user__email", "user__username", "role__name", "reason")
    readonly_fields = ("status", "created_at", "updated_at", "review_due_at", "reviewed_at", "reviewed_by")
    actions = ("approve_requests", "reject_requests")
    ordering = ("review_due_at",)

    @admin.action(description="Approuver les demandes sélectionnées")
    def approve_requests(self, request, queryset):
        reviewed = 0
        with transaction.atomic():
            for role_request in queryset.select_for_update().select_related("user", "role"):
                if role_request.status != RoleRequest.Status.PENDING:
                    continue
                UserRole.objects.get_or_create(
                    user=role_request.user,
                    role=role_request.role,
                    defaults={"granted_by": request.user},
                )
                role_request.status = RoleRequest.Status.APPROVED
                role_request.reviewed_by = request.user
                role_request.reviewed_at = timezone.now()
                role_request.save(update_fields=("status", "reviewed_by", "reviewed_at", "updated_at"))
                reviewed += 1
        self.message_user(request, f"{reviewed} demande(s) approuvée(s).")

    @admin.action(description="Refuser les demandes sélectionnées")
    def reject_requests(self, request, queryset):
        reviewed = 0
        with transaction.atomic():
            for role_request in queryset.select_for_update():
                if role_request.status != RoleRequest.Status.PENDING:
                    continue
                role_request.status = RoleRequest.Status.REJECTED
                role_request.reviewed_by = request.user
                role_request.reviewed_at = timezone.now()
                role_request.save(update_fields=("status", "reviewed_by", "reviewed_at", "updated_at"))
                reviewed += 1
        self.message_user(request, f"{reviewed} demande(s) refusée(s).")


admin.site.register((Profiles, Role, UserRole))
