from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Profiles, Role
from marketplace.models import Article, ArticleStatus, Category, Stock
from orders.models import (
    Cart,
    CartItem,
    CartStatus,
    Delivery,
    Order,
    OrderItem,
    OrderStatus,
    Payment,
    PaymentStatus,
)


DEMO_PASSWORD = "AgroTest2026!"

CATEGORIES = {
    "Céréales": "Grains et céréales produits localement.",
    "Légumes": "Légumes frais récoltés dans la région.",
    "Fruits": "Fruits de saison issus des vergers locaux.",
    "Tubercules": "Tubercules et racines cultivés localement.",
    "Légumineuses": "Haricots et autres légumineuses du marché.",
}

USERS = [
    {
        "username": "jean.mukendi",
        "email": "jean.mukendi@agrosphere.cd",
        "first_name": "Jean",
        "last_name": "Mukendi",
        "role": "seller",
        "province": "Haut-Katanga",
        "location": "Lubumbashi, quartier Golf",
        "bio": "Producteur de céréales et de légumes à Lubumbashi.",
    },
    {
        "username": "paul.kasongo",
        "email": "paul.kasongo@agrosphere.cd",
        "first_name": "Paul",
        "last_name": "Kasongo",
        "role": "seller",
        "province": "Haut-Katanga",
        "location": "Kipushi",
        "bio": "Maraîcher et fournisseur des marchés locaux.",
    },
    {
        "username": "amina.ilunga",
        "email": "amina.ilunga@agrosphere.cd",
        "first_name": "Amina",
        "last_name": "Ilunga",
        "role": "seller",
        "province": "Lualaba",
        "location": "Kolwezi",
        "bio": "Productrice de fruits et de tubercules.",
    },
    {
        "username": "mireille.kabeya",
        "email": "mireille.kabeya@agrosphere.cd",
        "first_name": "Mireille",
        "last_name": "Kabeya",
        "role": "buyer",
        "province": "Haut-Katanga",
        "location": "Lubumbashi, centre-ville",
        "bio": "Acheteuse de produits frais du marché.",
    },
    {
        "username": "patrick.ilunga",
        "email": "patrick.ilunga@agrosphere.cd",
        "first_name": "Patrick",
        "last_name": "Ilunga",
        "role": "buyer",
        "province": "Haut-Katanga",
        "location": "Lubumbashi, Kenya",
        "bio": "À la recherche de produits agricoles locaux.",
    },
    {
        "username": "sarah.mbuyi",
        "email": "sarah.mbuyi@agrosphere.cd",
        "first_name": "Sarah",
        "last_name": "Mbuyi",
        "role": "buyer",
        "province": "Lualaba",
        "location": "Kolwezi",
        "bio": "Cliente AgroSphère.",
    },
]

PRODUCTS = [
    ("Maïs jaune local", "Céréales", "sac de 25 kg"),
    ("Tomates fraîches", "Légumes", "kg"),
    ("Avocats mûrs à point", "Fruits", "kg"),
    ("Pommes de terre", "Tubercules", "kg"),
    ("Haricots rouges", "Légumineuses", "kg"),
    ("Oignons frais", "Légumes", "kg"),
    ("Aubergines locales", "Légumes", "kg"),
    ("Poivrons verts", "Légumes", "kg"),
    ("Riz local", "Céréales", "sac de 5 kg"),
    ("Manioc frais", "Tubercules", "botte"),
    ("Patates douces", "Tubercules", "kg"),
    ("Arachides grillées", "Légumineuses", "kg"),
    ("Bananes plantain", "Fruits", "régime"),
    ("Ananas sucré", "Fruits", "pièce"),
    ("Mangues fraîches", "Fruits", "kg"),
    ("Épinards du marché", "Légumes", "botte"),
    ("Carottes fraîches", "Légumes", "kg"),
    ("Choux verts", "Légumes", "pièce"),
    ("Courges locales", "Légumes", "pièce"),
    ("Piments rouges", "Légumes", "kg"),
]

ORDERS = [
    {
        "number": "DEMO-2026-001",
        "buyer": "mireille.kabeya",
        "status": OrderStatus.PENDING,
        "payment_status": PaymentStatus.PENDING,
        "payment_method": "Mobile Money",
        "delivery_status": Delivery.Status.PENDING,
        "items": [("Tomates fraîches", 2), ("Avocats mûrs à point", 1)],
    },
    {
        "number": "DEMO-2026-002",
        "buyer": "patrick.ilunga",
        "status": OrderStatus.CONFIRMED,
        "payment_status": PaymentStatus.SUCCESS,
        "payment_method": "Airtel Money",
        "delivery_status": Delivery.Status.PENDING,
        "items": [("Maïs jaune local", 2)],
    },
    {
        "number": "DEMO-2026-003",
        "buyer": "sarah.mbuyi",
        "status": OrderStatus.PROCESSING,
        "payment_status": PaymentStatus.SUCCESS,
        "payment_method": "M-Pesa",
        "delivery_status": Delivery.Status.PENDING,
        "items": [("Pommes de terre", 2), ("Haricots rouges", 1), ("Oignons frais", 1)],
    },
    {
        "number": "DEMO-2026-004",
        "buyer": "mireille.kabeya",
        "status": OrderStatus.SHIPPED,
        "payment_status": PaymentStatus.SUCCESS,
        "payment_method": "Espèces à la livraison",
        "delivery_status": Delivery.Status.SHIPPED,
        "items": [("Mangues fraîches", 3)],
    },
    {
        "number": "DEMO-2026-005",
        "buyer": "patrick.ilunga",
        "status": OrderStatus.DELIVERED,
        "payment_status": PaymentStatus.SUCCESS,
        "payment_method": "M-Pesa",
        "delivery_status": Delivery.Status.DELIVERED,
        "items": [("Manioc frais", 1), ("Piments rouges", 1)],
    },
    {
        "number": "DEMO-2026-006",
        "buyer": "sarah.mbuyi",
        "status": OrderStatus.CANCELLED,
        "payment_status": PaymentStatus.REFUNDED,
        "payment_method": "Airtel Money",
        "delivery_status": Delivery.Status.FAILED,
        "items": [("Ananas sucré", 2)],
    },
]


class Command(BaseCommand):
    help = "Crée un jeu de données de démonstration sans dupliquer les enregistrements."

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()
        roles = {
            name: Role.objects.update_or_create(
                name=name,
                defaults={"description": f"Compte de démonstration : {name}."},
            )[0]
            for name in ("buyer", "seller")
        }

        users = {}
        for details in USERS:
            profile_data = {
                "province": details["province"],
                "location": details["location"],
                "bio": details["bio"],
                "role": roles[details["role"]],
                "is_verified": details["role"] == "seller",
            }
            user, _ = User.objects.update_or_create(
                username=details["username"],
                defaults={
                    "email": details["email"],
                    "first_name": details["first_name"],
                    "last_name": details["last_name"],
                    "is_active": True,
                },
            )
            user.set_password(DEMO_PASSWORD)
            user.save(update_fields=("password",))
            Profiles.objects.update_or_create(user=user, defaults=profile_data)
            users[user.username] = user

        categories = {
            name: Category.objects.update_or_create(
                name=name,
                defaults={"description": description, "is_active": True},
            )[0]
            for name, description in CATEGORIES.items()
        }

        articles = {}
        sellers = [users["jean.mukendi"], users["paul.kasongo"], users["amina.ilunga"]]
        for index, (name, category_name, unit_measure) in enumerate(PRODUCTS):
            price = Decimal(1200 + (index * 375) % 4300)
            article, _ = Article.objects.update_or_create(
                name=name,
                defaults={
                    "user": sellers[index % len(sellers)],
                    "unit_price": price,
                    "unit_measure": unit_measure,
                    "category": categories[category_name],
                    "description": f"{name}, produit local sélectionné auprès de producteurs de la région.",
                    "status": ArticleStatus.PUBLISHED,
                    "is_available": True,
                },
            )
            stock_quantity = 0 if index in (7, 18) else 7 + (index * 11) % 85
            Stock.objects.update_or_create(
                article=article,
                defaults={"quantity": stock_quantity, "min_quantity": 12},
            )
            articles[name] = article

        # A few non-public listings let sellers exercise their review workflow.
        for name, status_value, seller_name, category_name in (
            ("Récolte de haricots — brouillon", ArticleStatus.DRAFT, "jean.mukendi", "Légumineuses"),
            ("Miel de forêt — en attente", ArticleStatus.PENDING, "amina.ilunga", "Fruits"),
        ):
            article, _ = Article.objects.update_or_create(
                name=name,
                defaults={
                    "user": users[seller_name],
                    "unit_price": Decimal("8500.00"),
                    "unit_measure": "pot de 500 g",
                    "category": categories[category_name],
                    "description": "Article de démonstration pour tester le statut de publication.",
                    "status": status_value,
                    "is_available": True,
                },
            )
            Stock.objects.update_or_create(article=article, defaults={"quantity": 16, "min_quantity": 4})

        for order_data in ORDERS:
            order, _ = Order.objects.update_or_create(
                order_number=order_data["number"],
                defaults={
                    "user": users[order_data["buyer"]],
                    "status": order_data["status"],
                    "payment_status": order_data["payment_status"],
                    "shipping_address": users[order_data["buyer"]].profiles.location,
                },
            )
            expected_article_ids = []
            for product_name, quantity in order_data["items"]:
                article = articles[product_name]
                expected_article_ids.append(article.id)
                OrderItem.objects.update_or_create(
                    order=order,
                    article=article,
                    defaults={
                        "product_name": product_name,
                        "quantity": quantity,
                        "unit_price": article.unit_price,
                    },
                )
            order.items.exclude(article_id__in=expected_article_ids).delete()
            order.refresh_from_db()
            Payment.objects.update_or_create(
                order=order,
                defaults={
                    "amount": order.total_amount,
                    "payment_method": order_data["payment_method"],
                    "payment_status": order_data["payment_status"],
                    "transaction_reference": f"DEMO-TXN-{order_data['number'][-3:]}",
                },
            )
            Delivery.objects.update_or_create(
                order=order,
                defaults={
                    "delivery_address": order.shipping_address,
                    "delivery_person": "Équipe AgroSphère",
                    "delivery_status": order_data["delivery_status"],
                    "tracking_number": f"AGR-TRK-{order_data['number'][-3:]}",
                },
            )

        cart_products = {
            "mireille.kabeya": [("Tomates fraîches", 1), ("Bananes plantain", 2)],
            "patrick.ilunga": [("Maïs jaune local", 1)],
            "sarah.mbuyi": [("Pommes de terre", 3), ("Carottes fraîches", 2)],
        }
        for username, product_rows in cart_products.items():
            cart, _ = Cart.objects.get_or_create(user=users[username], status=CartStatus.PENDING)
            expected_ids = []
            for product_name, quantity in product_rows:
                article = articles[product_name]
                expected_ids.append(article.id)
                CartItem.objects.update_or_create(
                    cart=cart,
                    article=article,
                    defaults={"quantity": quantity},
                )
            cart.items.exclude(article_id__in=expected_ids).delete()

        self.stdout.write(
            self.style.SUCCESS(
                "Jeu de démonstration prêt : "
                f"{Category.objects.count()} catégories, "
                f"{Article.objects.count()} articles, "
                f"{Stock.objects.count()} stocks, "
                f"{Order.objects.count()} commandes et "
                f"{Cart.objects.count()} paniers."
            )
        )
