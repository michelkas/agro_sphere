from rest_framework.exceptions import ValidationError
from rest_framework.permissions import BasePermission

from accounts.permissions import has_active_role
from .models import Stock


class IsActiveBuyer(BasePermission):
    message = "Un compte acheteur actif est nécessaire pour utiliser le panier et les favoris."

    def has_permission(self, request, view):
        return has_active_role(request.user, "buyer")


def validate_buyer_purchase(user, article, quantity=1, stock=None):
    """Validate purchase rules against the persisted article and inventory."""
    if article.user_id == user.pk:
        raise ValidationError("Vous ne pouvez pas acheter votre propre produit.")

    if not article.can_be_purchased:
        raise ValidationError("Cet article n'est pas disponible à l'achat.")

    if stock is None:
        try:
            stock = article.stock
        except Stock.DoesNotExist:
            stock = None

    if quantity is not None and stock is not None and quantity > stock.quantity:
        raise ValidationError({"quantity": "La quantité demandée dépasse le stock disponible."})
