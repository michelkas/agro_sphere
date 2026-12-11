
from rest_framework.permissions import BasePermission
from .models import Profiles


def has_active_role(user, role_name):
    if not user or not user.is_authenticated:
        return False
    try:
        profile = user.profiles
    except Profiles.DoesNotExist:
        return False
    return bool(
        profile.role_id
        and profile.role.name == role_name
        and user.user_roles.filter(role__name=role_name).exists()
    )


class IsActiveSeller(BasePermission):
    message = "Un compte vendeur actif est nécessaire pour gérer les produits."

    def has_permission(self, request, view):
        return has_active_role(request.user, "seller")
