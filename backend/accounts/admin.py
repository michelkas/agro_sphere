from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.db import transaction
from django.utils import timezone

from .forms import UserAdminChangeForm, UserAdminCreationForm
from .models import Profiles, Role, RoleRequest, User, UserRole


class ProfileInline(admin.StackedInline):
    model = Profiles
    fk_name = "user"
    fields = (
        "active_role_display",
        "province",
        "location",
        "phone",
        "gender",
        "date_of_birth",
        "avatar",
        "conver_image",
        "bio",
        "website",
        "is_verified",
    )
    readonly_fields = ("active_role_display",)
    extra = 1
    max_num = 1
    can_delete = False

    @admin.display(description="Rôle actif")
    def active_role_display(self, obj):
        return obj.role.name if obj and obj.role_id else "—"


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    form = UserAdminChangeForm
    add_form = UserAdminCreationForm
    inlines = (ProfileInline,)
    fieldsets = UserAdmin.fieldsets + (
        ("Accès AgroSphere", {"fields": ("roles",)}),
    )
    add_fieldsets = (
        ("Compte utilisateur", {
            "classes": ("wide",),
            "fields": ("username", "email", "first_name", "last_name", "password1", "password2", "roles"),
        }),
    )
    list_display = ("username", "email", "first_name", "last_name", "roles_summary", "is_active", "is_staff")
    list_filter = ("is_active", "is_staff", "is_superuser", "groups", "user_roles__role")
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("user_roles__role")

    @admin.display(description="Rôles")
    def roles_summary(self, obj):
        role_names = sorted(assignment.role.name for assignment in obj.user_roles.all())
        return ", ".join(role_names) or "—"

    def save_related(self, request, form, formsets, change):
        with transaction.atomic():
            super().save_related(request, form, formsets, change)
            user = form.instance
            selected_roles = list(form.cleaned_data["roles"])
            selected_role_ids = {role.pk for role in selected_roles}

            UserRole.objects.filter(user=user).exclude(role_id__in=selected_role_ids).delete()
            for role in selected_roles:
                UserRole.objects.get_or_create(
                    user=user,
                    role=role,
                    defaults={"granted_by": request.user},
                )

            active_role = next((role for role in selected_roles if role.name == "buyer"), selected_roles[0])
            profile, _ = Profiles.objects.get_or_create(user=user, defaults={"role": active_role})
            if profile.role_id not in selected_role_ids:
                profile.role = active_role
                profile.save(update_fields=("role", "updated_at"))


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


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ("name", "description", "created_at", "updated_at")
    search_fields = ("name", "description")
    ordering = ("name",)
