import uuid
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import Profiles, Role, UserRole
from marketplace.models import Article, ArticleStatus, Category, Favorite, Stock

from .models import (
    Cart,
    CartItem,
    CartStatus,
    Order,
    OrderItem,
    OrderStatus,
    Payment,
    PaymentStatus,
    PaymentTransaction,
)
from .services import expire_order_reservation


class CartAndFavoriteApiTests(APITestCase):
    cart_url = "/api/cart/"
    cart_items_url = "/api/cart/items/"
    favorites_url = "/api/marketplace/favorites/"

    def setUp(self):
        user_model = get_user_model()
        self.seller = user_model.objects.create_user(
            username="seller@example.test",
            email="seller@example.test",
            password="Strong-test-password-49",
        )
        self.buyer = user_model.objects.create_user(
            username="buyer@example.test",
            email="buyer@example.test",
            password="Strong-test-password-49",
        )
        self.other_buyer = user_model.objects.create_user(
            username="other-buyer@example.test",
            email="other-buyer@example.test",
            password="Strong-test-password-49",
        )

        self.buyer_role, _ = Role.objects.get_or_create(name="buyer")
        self.seller_role, _ = Role.objects.get_or_create(name="seller")
        Profiles.objects.create(user=self.seller, role=self.seller_role)
        UserRole.objects.create(user=self.seller, role=self.seller_role)
        Profiles.objects.create(user=self.buyer, role=self.buyer_role)
        Profiles.objects.create(user=self.other_buyer, role=self.buyer_role)
        UserRole.objects.create(user=self.buyer, role=self.buyer_role)
        UserRole.objects.create(user=self.other_buyer, role=self.buyer_role)

        self.category = Category.objects.create(name="Céréales")
        self.article = self.create_article(self.seller, "Maïs local")
        self.owned_article = self.create_article(self.buyer, "Mon produit")
        self.client.force_authenticate(user=self.buyer)

    def create_article(self, owner, name, quantity=8):
        article = Article.objects.create(
            user=owner,
            name=name,
            unit_price=Decimal("1250.00"),
            unit_measure="kg",
            category=self.category,
            description="Produit agricole de test.",
            status=ArticleStatus.PUBLISHED,
            is_available=True,
        )
        Stock.objects.create(article=article, quantity=quantity, min_quantity=1)
        return article

    @staticmethod
    def flatten_errors(data):
        if isinstance(data, dict):
            return " ".join(CartAndFavoriteApiTests.flatten_errors(value) for value in data.values())
        if isinstance(data, (list, tuple)):
            return " ".join(CartAndFavoriteApiTests.flatten_errors(value) for value in data)
        return str(data)

    def test_buyer_adds_product_and_duplicate_add_increases_quantity(self):
        response = self.client.post(self.cart_items_url, {"article": str(self.article.pk), "quantity": 2}, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["article_name"], self.article.name)
        self.assertEqual(Decimal(response.data["unit_price"]), Decimal("1250.00"))
        self.assertEqual(Decimal(response.data["subtotal"]), Decimal("2500.00"))

        duplicate = self.client.post(self.cart_items_url, {"article": str(self.article.pk), "quantity": 1}, format="json")
        self.assertEqual(duplicate.status_code, 200)
        self.assertEqual(duplicate.data["quantity"], 3)
        self.assertEqual(CartItem.objects.filter(cart__user=self.buyer, article=self.article).count(), 1)

        cart = self.client.get(self.cart_url)
        self.assertEqual(cart.status_code, 200)
        self.assertEqual(cart.data["item_count"], 3)
        self.assertEqual(Decimal(cart.data["total_amount"]), Decimal("3750.00"))

    def test_price_and_total_are_read_from_database(self):
        self.client.post(self.cart_items_url, {"article": str(self.article.pk), "quantity": 2}, format="json")
        self.article.unit_price = Decimal("1400.00")
        self.article.save(update_fields=("unit_price", "updated_at"))

        cart = self.client.get(self.cart_url)
        self.assertEqual(Decimal(cart.data["items"][0]["unit_price"]), Decimal("1400.00"))
        self.assertEqual(Decimal(cart.data["items"][0]["subtotal"]), Decimal("2800.00"))
        self.assertEqual(Decimal(cart.data["total_amount"]), Decimal("2800.00"))

    def test_quantity_updates_enforce_positive_value_and_stock(self):
        added = self.client.post(self.cart_items_url, {"article": str(self.article.pk), "quantity": 2}, format="json")
        item_url = f"{self.cart_items_url}{added.data['id']}/"

        too_many = self.client.patch(item_url, {"quantity": 9}, format="json")
        self.assertEqual(too_many.status_code, 400)

        valid = self.client.patch(item_url, {"quantity": 4}, format="json")
        self.assertEqual(valid.status_code, 200)
        self.assertEqual(valid.data["quantity"], 4)

        zero = self.client.patch(item_url, {"quantity": 0}, format="json")
        self.assertEqual(zero.status_code, 400)

    def test_buyer_cannot_buy_or_favorite_own_product(self):
        cart_response = self.client.post(
            self.cart_items_url,
            {"article": str(self.owned_article.pk), "quantity": 1},
            format="json",
        )
        favorite_response = self.client.post(
            self.favorites_url,
            {"article_id": str(self.owned_article.pk)},
            format="json",
        )

        expected = "Vous ne pouvez pas acheter votre propre produit."
        self.assertEqual(cart_response.status_code, 400)
        self.assertIn(expected, self.flatten_errors(cart_response.data))
        self.assertEqual(favorite_response.status_code, 400)
        self.assertIn(expected, self.flatten_errors(favorite_response.data))
        self.assertFalse(CartItem.objects.filter(cart__user=self.buyer).exists())
        self.assertFalse(Favorite.objects.filter(user=self.buyer).exists())

    def test_dual_role_buyer_can_purchase_other_seller_but_not_their_own(self):
        UserRole.objects.get_or_create(user=self.buyer, role=self.seller_role)
        self.assertEqual(
            self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json").status_code,
            201,
        )
        own = self.client.post(
            self.cart_items_url,
            {"article": str(self.owned_article.pk)},
            format="json",
        )
        self.assertEqual(own.status_code, 400)
        self.assertIn("Vous ne pouvez pas acheter votre propre produit.", self.flatten_errors(own.data))

    def test_seller_without_active_buyer_role_cannot_use_cart_or_favorites(self):
        self.client.force_authenticate(user=self.seller)

        self.assertEqual(self.client.get(self.cart_url).status_code, 403)
        self.assertEqual(
            self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json").status_code,
            403,
        )
        self.assertEqual(self.client.get(self.favorites_url).status_code, 403)

    def test_seller_role_must_be_switched_to_buyer_to_use_shopping_features(self):
        UserRole.objects.create(user=self.seller, role=self.buyer_role)
        self.client.force_authenticate(user=self.seller)

        self.assertEqual(self.client.get(self.cart_url).status_code, 403)
        profile = self.seller.profiles
        profile.role = self.buyer_role
        profile.save(update_fields=("role", "updated_at"))
        self.assertEqual(self.client.get(self.cart_url).status_code, 200)

    def test_cart_is_private_and_rows_can_be_removed_or_cleared(self):
        added = self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json")
        item_url = f"{self.cart_items_url}{added.data['id']}/"

        self.client.force_authenticate(user=self.other_buyer)
        self.assertEqual(self.client.get(self.cart_url).data["items"], [])
        self.assertEqual(self.client.delete(item_url).status_code, 404)

        self.client.force_authenticate(user=self.buyer)
        self.assertEqual(self.client.delete(item_url).status_code, 204)
        self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json")
        cleared = self.client.delete(self.cart_url)
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(cleared.data["items"], [])
        self.assertEqual(Decimal(cleared.data["total_amount"]), Decimal("0.00"))

    def test_favorites_are_unique_private_and_removable(self):
        payload = {"article_id": str(self.article.pk)}
        first = self.client.post(self.favorites_url, payload, format="json")
        repeated = self.client.post(self.favorites_url, payload, format="json")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(Favorite.objects.filter(user=self.buyer, article=self.article).count(), 1)
        self.assertEqual(first.data["article"]["id"], str(self.article.pk))

        self.client.force_authenticate(user=self.other_buyer)
        self.assertEqual(self.client.get(self.favorites_url).data["results"], [])
        other_favorite = self.client.post(self.favorites_url, payload, format="json")
        self.assertEqual(other_favorite.status_code, 201)
        self.client.force_authenticate(user=self.buyer)
        self.assertEqual(self.client.delete(f"{self.favorites_url}{self.article.pk}/").status_code, 204)
        self.assertTrue(Favorite.objects.filter(user=self.other_buyer, article=self.article).exists())

        self.client.force_authenticate(user=self.buyer)
        self.client.post(self.favorites_url, payload, format="json")
        deleted = self.client.delete(f"{self.favorites_url}{self.article.pk}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Favorite.objects.filter(user=self.buyer).exists())
        self.assertTrue(Favorite.objects.filter(user=self.other_buyer).exists())

    def test_shopping_endpoints_require_authentication(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(self.cart_url).status_code, 401)
        self.assertEqual(self.client.get(self.favorites_url).status_code, 401)

    def test_unavailable_article_cannot_be_added_but_can_be_removed_from_cart(self):
        added = self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json")
        self.assertEqual(added.status_code, 201)
        self.article.status = ArticleStatus.SUSPENDED
        self.article.is_available = False
        self.article.save(update_fields=("status", "is_available", "updated_at"))

        unavailable = self.client.post(self.cart_items_url, {"article": str(self.article.pk)}, format="json")
        self.assertEqual(unavailable.status_code, 400)
        self.assertFalse(self.client.get(self.cart_url).data["items"][0]["article_available"])
        self.assertEqual(self.client.delete(f"{self.cart_items_url}{added.data['id']}/").status_code, 204)

    @override_settings(DEBUG=True, PAYMENT_SANDBOX_ENABLED=True)
    def test_checkout_rejects_own_product_even_if_it_was_inserted_in_cart_directly(self):
        UserRole.objects.get_or_create(user=self.buyer, role=self.seller_role)
        cart = Cart.objects.create(user=self.buyer, status=CartStatus.PENDING)
        CartItem.objects.create(cart=cart, article=self.owned_article, quantity=1)

        response = self.client.post(
            "/api/checkout/",
            {"shipping_address": "Lubumbashi", "payment_method": "CARD"},
            format="json",
            HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()),
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("Vous ne pouvez pas acheter votre propre produit.", self.flatten_errors(response.data))
        self.assertFalse(Order.objects.filter(user=self.buyer).exists())
        self.assertEqual(self.owned_article.stock.quantity, 8)


@override_settings(DEBUG=True, PAYMENT_SANDBOX_ENABLED=True)
class OrderPaymentWorkflowTests(APITestCase):
    password = "Strong-test-password-49"

    def setUp(self):
        user_model = get_user_model()
        self.buyer_role, _ = Role.objects.get_or_create(name="buyer")
        self.seller_role, _ = Role.objects.get_or_create(name="seller")
        self.buyer = self.create_user(user_model, "workflow-buyer@example.test", self.buyer_role)
        self.other_buyer = self.create_user(user_model, "workflow-other-buyer@example.test", self.buyer_role)
        self.seller = self.create_user(user_model, "workflow-seller@example.test", self.seller_role)
        self.other_seller = self.create_user(user_model, "workflow-other-seller@example.test", self.seller_role)
        self.category = Category.objects.create(name="Commandes agricoles")
        self.article = self.create_article(self.seller, "Riz local", 8)
        self.client.force_authenticate(user=self.buyer)

    @staticmethod
    def create_user(user_model, email, role):
        user = user_model.objects.create_user(username=email, email=email, password=OrderPaymentWorkflowTests.password)
        Profiles.objects.create(user=user, role=role)
        UserRole.objects.create(user=user, role=role)
        return user

    def create_article(self, seller, name, quantity):
        article = Article.objects.create(
            user=seller,
            name=name,
            unit_price=Decimal("1250.00"),
            discounte_percentage=20,
            unit_measure="kg",
            category=self.category,
            description="Produit de test pour les commandes.",
            status=ArticleStatus.PUBLISHED,
            is_available=True,
        )
        Stock.objects.create(article=article, quantity=quantity, min_quantity=1)
        return article

    def stock_quantity(self, article=None):
        return Stock.objects.get(article=article or self.article).quantity

    def put_in_cart(self, article=None, quantity=2):
        cart = Cart.objects.create(user=self.buyer, status=CartStatus.PENDING)
        CartItem.objects.create(cart=cart, article=article or self.article, quantity=quantity)
        return cart

    def checkout(self, key=None, address="Lubumbashi, RDC", payment_method="MOBILE_MONEY"):
        key = key or str(uuid.uuid4())
        response = self.client.post(
            "/api/checkout/",
            {"shipping_address": address, "payment_method": payment_method},
            format="json",
            HTTP_IDEMPOTENCY_KEY=key,
        )
        return key, response

    def start_attempt(self, order, key=None):
        key = key or str(uuid.uuid4())
        response = self.client.post(
            f"/api/orders/{order.pk}/payment-attempts/",
            {},
            format="json",
            HTTP_IDEMPOTENCY_KEY=key,
        )
        return key, response

    def simulate(self, attempt_id, scenario):
        return self.client.post(
            f"/api/payments/transactions/{attempt_id}/sandbox/",
            {"scenario": scenario},
            format="json",
        )

    def create_pending_order(self, quantity=2):
        self.put_in_cart(quantity=quantity)
        key, response = self.checkout()
        self.assertEqual(response.status_code, 201, response.data)
        return Order.objects.get(pk=response.data["id"]), key

    def test_checkout_uses_current_discounted_prices_snapshots_and_idempotency(self):
        self.put_in_cart(quantity=2)
        key = str(uuid.uuid4())
        _, response = self.checkout(key=key)

        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get(pk=response.data["id"])
        item = order.items.get()
        self.assertEqual(order.total_amount, Decimal("2000.00"))
        self.assertEqual(item.unit_price, Decimal("1000.00"))
        self.assertEqual(item.seller_id, self.seller.pk)
        self.assertEqual(item.seller_name, self.seller.username)
        self.assertEqual(item.product_name, self.article.name)
        self.assertTrue(item.stock_reserved)
        self.assertEqual(self.stock_quantity(), 6)
        self.assertEqual(order.payment.currency, "CDF")
        self.assertEqual(Cart.objects.get(user=self.buyer).status, CartStatus.COMPLETED)

        repeated = self.client.post(
            "/api/checkout/",
            {"shipping_address": "Lubumbashi, RDC", "payment_method": "MOBILE_MONEY"},
            format="json",
            HTTP_IDEMPOTENCY_KEY=key,
        )
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(repeated.data["id"], str(order.pk))
        self.assertEqual(Order.objects.filter(user=self.buyer).count(), 1)
        self.assertEqual(self.stock_quantity(), 6)

        key_reuse = self.client.post(
            "/api/checkout/",
            {"shipping_address": "Une autre adresse", "payment_method": "MOBILE_MONEY"},
            format="json",
            HTTP_IDEMPOTENCY_KEY=key,
        )
        self.assertEqual(key_reuse.status_code, 400)

    def test_checkout_rejects_empty_cart_and_insufficient_stock(self):
        Cart.objects.create(user=self.buyer, status=CartStatus.PENDING)
        _, empty = self.checkout()
        self.assertEqual(empty.status_code, 400)
        self.assertFalse(Order.objects.filter(user=self.buyer).exists())

        Cart.objects.filter(user=self.buyer).delete()
        self.put_in_cart(quantity=9)
        _, excessive = self.checkout()
        self.assertEqual(excessive.status_code, 400)
        self.assertEqual(self.stock_quantity(), 8)

    def test_checkout_rejects_own_product_even_when_cart_was_inserted_directly(self):
        own_article = self.create_article(self.buyer, "Ma récolte", 4)
        self.put_in_cart(article=own_article, quantity=1)
        _, response = self.checkout()
        self.assertEqual(response.status_code, 400)
        self.assertIn("Vous ne pouvez pas acheter votre propre produit.", str(response.data))
        self.assertFalse(Order.objects.filter(user=self.buyer).exists())
        self.assertEqual(self.stock_quantity(own_article), 4)

    def test_successful_payment_confirms_once_and_attempt_creation_is_idempotent(self):
        order, _ = self.create_pending_order()
        attempt_key, attempt_response = self.start_attempt(order)
        self.assertEqual(attempt_response.status_code, 201)
        attempt_id = attempt_response.data["id"]
        reference = attempt_response.data["reference"]

        repeated = self.client.post(
            f"/api/orders/{order.pk}/payment-attempts/",
            {}, format="json", HTTP_IDEMPOTENCY_KEY=attempt_key,
        )
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(repeated.data["id"], attempt_id)
        self.assertEqual(PaymentTransaction.objects.filter(payment=order.payment).count(), 1)

        result = self.simulate(attempt_id, "success")
        self.assertEqual(result.status_code, 200, result.data)
        order.refresh_from_db()
        item = order.items.get()
        transaction = PaymentTransaction.objects.get(pk=attempt_id)
        self.assertEqual(order.status, OrderStatus.CONFIRMED)
        self.assertEqual(order.payment_status, PaymentStatus.SUCCESS)
        self.assertEqual(order.payment.payment_status, PaymentStatus.SUCCESS)
        self.assertEqual(transaction.reference, reference)
        self.assertIsNotNone(transaction.confirmed_at)
        self.assertFalse(item.stock_reserved)
        self.assertEqual(self.stock_quantity(), 6)

        repeated_result = self.simulate(attempt_id, "failed")
        self.assertEqual(repeated_result.status_code, 200)
        self.assertEqual(PaymentTransaction.objects.get(pk=attempt_id).status, PaymentStatus.SUCCESS)
        self.assertEqual(self.stock_quantity(), 6)

    def test_failed_and_cancelled_payments_release_stock_and_allow_retry(self):
        order, _ = self.create_pending_order()
        _, failed_attempt = self.start_attempt(order)
        self.assertEqual(failed_attempt.status_code, 201)
        failed = self.simulate(failed_attempt.data["id"], "failed")
        self.assertEqual(failed.status_code, 200, failed.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.PENDING)
        self.assertEqual(order.payment_status, PaymentStatus.FAILED)
        self.assertEqual(self.stock_quantity(), 8)
        self.assertFalse(order.items.get().stock_reserved)

        _, retry = self.start_attempt(order)
        self.assertEqual(retry.status_code, 201)
        self.assertEqual(self.stock_quantity(), 6)
        cancelled = self.simulate(retry.data["id"], "cancelled")
        self.assertEqual(cancelled.status_code, 200, cancelled.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.PENDING)
        self.assertEqual(order.payment_status, PaymentStatus.CANCELLED)
        self.assertEqual(self.stock_quantity(), 8)

    def test_processing_is_not_successful_and_can_later_be_confirmed(self):
        order, _ = self.create_pending_order()
        _, attempt = self.start_attempt(order)
        processing = self.simulate(attempt.data["id"], "processing")
        self.assertEqual(processing.status_code, 200, processing.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.PENDING)
        self.assertEqual(order.payment_status, PaymentStatus.PROCESSING)
        self.assertEqual(self.stock_quantity(), 6)

        success = self.simulate(attempt.data["id"], "success")
        self.assertEqual(success.status_code, 200, success.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.CONFIRMED)
        self.assertEqual(order.payment_status, PaymentStatus.SUCCESS)
        self.assertEqual(self.stock_quantity(), 6)

    def test_amount_tampering_cannot_be_confirmed(self):
        order, _ = self.create_pending_order()
        _, attempt = self.start_attempt(order)
        PaymentTransaction.objects.filter(pk=attempt.data["id"]).update(amount=Decimal("1.00"))
        response = self.simulate(attempt.data["id"], "success")
        self.assertEqual(response.status_code, 400)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.PENDING)
        self.assertEqual(order.payment_status, PaymentStatus.PENDING)

    def test_buyer_cancellation_releases_reservation_and_paid_order_creates_request(self):
        order, _ = self.create_pending_order()
        cancelled = self.client.post(
            f"/api/orders/{order.pk}/cancel/", {"reason": "Erreur de quantité"}, format="json"
        )
        self.assertEqual(cancelled.status_code, 200, cancelled.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.CANCELLED)
        self.assertEqual(self.stock_quantity(), 8)
        self.assertFalse(order.items.get().stock_reserved)

        self.put_in_cart()
        _, new_checkout = self.checkout()
        self.assertEqual(new_checkout.status_code, 201)
        paid_order = Order.objects.get(pk=new_checkout.data["id"])
        _, attempt = self.start_attempt(paid_order)
        self.assertEqual(self.simulate(attempt.data["id"], "success").status_code, 200)
        request = self.client.post(
            f"/api/orders/{paid_order.pk}/cancel/", {"reason": "Demande du client"}, format="json"
        )
        self.assertEqual(request.status_code, 200, request.data)
        paid_order.refresh_from_db()
        self.assertEqual(paid_order.status, OrderStatus.CONFIRMED)
        self.assertIsNotNone(paid_order.cancellation_requested_at)
        self.assertEqual(self.stock_quantity(), 6)

    def test_expiration_releases_stock_only_once(self):
        order, _ = self.create_pending_order()
        Order.objects.filter(pk=order.pk).update(reservation_expires_at=timezone.now() - timedelta(seconds=1))
        self.assertTrue(expire_order_reservation(order.pk))
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.CANCELLED)
        self.assertEqual(order.payment_status, PaymentStatus.CANCELLED)
        self.assertEqual(self.stock_quantity(), 8)
        self.assertFalse(expire_order_reservation(order.pk))
        self.assertEqual(self.stock_quantity(), 8)

    def test_order_access_and_seller_items_are_scoped(self):
        other_article = self.create_article(self.other_seller, "Haricots", 5)
        self.put_in_cart(article=self.article, quantity=1)
        CartItem.objects.create(cart=Cart.objects.get(user=self.buyer, status=CartStatus.PENDING), article=other_article, quantity=2)
        _, response = self.checkout()
        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get(pk=response.data["id"])

        self.client.force_authenticate(user=self.seller)
        self.assertEqual(self.client.get("/api/seller/orders/").data, [])
        self.client.force_authenticate(user=self.buyer)
        _, attempt = self.start_attempt(order)
        self.assertEqual(self.simulate(attempt.data["id"], "success").status_code, 200)

        other_client = self.client
        other_client.force_authenticate(user=self.other_buyer)
        self.assertEqual(other_client.get(f"/api/orders/{order.pk}/").status_code, 404)
        self.assertEqual(other_client.get("/api/orders/").data, [])

        self.client.force_authenticate(user=self.seller)
        self.assertEqual(self.client.get("/api/orders/").status_code, 403)
        seller_orders = self.client.get("/api/seller/orders/")
        self.assertEqual(seller_orders.status_code, 200)
        self.assertEqual(len(seller_orders.data), 1)
        self.assertEqual(len(seller_orders.data[0]["items"]), 1)
        self.assertEqual(seller_orders.data[0]["items"][0]["product_name"], self.article.name)
        blocked = self.client.patch(
            f"/api/seller/orders/{order.pk}/status/", {"status": "DELIVERED"}, format="json"
        )
        self.assertEqual(blocked.status_code, 400)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, PaymentStatus.SUCCESS)

    def test_paid_seller_can_only_follow_allowed_status_transitions(self):
        order, _ = self.create_pending_order()
        _, attempt = self.start_attempt(order)
        self.assertEqual(self.simulate(attempt.data["id"], "success").status_code, 200)
        self.client.force_authenticate(user=self.seller)

        forbidden = self.client.patch(
            f"/api/seller/orders/{order.pk}/status/", {"status": "DELIVERED"}, format="json"
        )
        self.assertEqual(forbidden.status_code, 400)
        processing = self.client.patch(
            f"/api/seller/orders/{order.pk}/status/", {"status": "PROCESSING"}, format="json"
        )
        self.assertEqual(processing.status_code, 200, processing.data)
        shipped = self.client.patch(
            f"/api/seller/orders/{order.pk}/status/", {"status": "SHIPPED"}, format="json"
        )
        self.assertEqual(shipped.status_code, 200, shipped.data)
        delivered = self.client.patch(
            f"/api/seller/orders/{order.pk}/status/", {"status": "DELIVERED"}, format="json"
        )
        self.assertEqual(delivered.status_code, 200, delivered.data)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.DELIVERED)
        self.assertEqual(order.payment_status, PaymentStatus.SUCCESS)

    def test_sandbox_and_checkout_are_unavailable_when_debug_is_off(self):
        order, _ = self.create_pending_order()
        _, attempt = self.start_attempt(order)
        with override_settings(DEBUG=False, PAYMENT_SANDBOX_ENABLED=False):
            config = self.client.get("/api/payments/config/")
            self.assertEqual(config.status_code, 200)
            self.assertFalse(config.data["sandbox_enabled"])
            self.assertEqual(config.data["payment_methods"], [])
            _, checkout = self.checkout()
            self.assertEqual(checkout.status_code, 400)
            disabled_attempt = self.client.post(
                f"/api/orders/{order.pk}/payment-attempts/",
                {}, format="json", HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()),
            )
            self.assertEqual(disabled_attempt.status_code, 400)
            disabled_result = self.simulate(attempt.data["id"], "success")
            self.assertEqual(disabled_result.status_code, 404)
