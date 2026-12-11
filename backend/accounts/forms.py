from django import forms
from django.contrib.admin.widgets import FilteredSelectMultiple
from django.contrib.auth.forms import UserChangeForm, UserCreationForm

from .models import Profiles, Role, User, UserRole


class UserRolesField(forms.ModelMultipleChoiceField):
    def __init__(self, **kwargs):
        super().__init__(
            queryset=Role.objects.none(),
            label="Rôles attribués",
            required=True,
            help_text="Attribuez au moins un rôle. Plusieurs rôles peuvent être sélectionnés pour permettre le changement d’espace.",
            widget=FilteredSelectMultiple("rôles", is_stacked=False),
            **kwargs,
        )


class UserAdminFormMixin:
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["roles"].queryset = Role.objects.order_by("name")

        if self.instance and self.instance.pk:
            assigned_role_ids = set(UserRole.objects.filter(user=self.instance).values_list("role_id", flat=True))
            try:
                active_role_id = self.instance.profiles.role_id
            except Profiles.DoesNotExist:
                active_role_id = None
            if active_role_id:
                assigned_role_ids.add(active_role_id)
            self.initial.setdefault("roles", list(assigned_role_ids))
        else:
            buyer = Role.objects.filter(name="buyer").only("id").first()
            if buyer:
                self.initial.setdefault("roles", [buyer.pk])


class UserAdminChangeForm(UserAdminFormMixin, UserChangeForm):
    roles = UserRolesField()

    class Meta(UserChangeForm.Meta):
        model = User
        fields = "__all__"


class UserAdminCreationForm(UserAdminFormMixin, UserCreationForm):
    roles = UserRolesField()

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ("username", "email", "first_name", "last_name")
