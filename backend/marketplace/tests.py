import json
from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.messages.storage.fallback import FallbackStorage
from django.contrib.sessions.middleware import SessionMiddleware
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, RequestFactory
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from accounts.models import Profiles, Role, UserRole
from .models import Article, ArticleStatus, Category


class ArticlePublicationTests(APITestCase):
    list_url = "/api/marketplace/articles/"
    seller_list_url = "/api/marketplace/articles/mine/"

    def setUp(self):
        user_model = get_user_model()
        self.seller = user_model.objects.create_user(
            username="seller@example.test",
            email="seller@example.test",
            password="A-strong-test-password-49",
        )
        self.other_user = user_model.objects.create_user(
            username="buyer@example.test",
            email="buyer@example.test",
            password="A-strong-test-password-49",
        )
        self.seller_role, _ = Role.objects.get_or_create(name="seller")
        Profiles.objects.create(user=self.seller, role=self.seller_role)
        UserRole.objects.create(user=self.seller, role=self.seller_role)
        self.category = Category.objects.create(name="Produits agricoles ordinaires")
        self.review_category = Category.objects.create(
            name="Produits réglementés",
            requires_approval=True,
            publication_guidelines="Vérifier les justificatifs indiqués par la catégorie.",
        )
        self.client.force_authenticate(user=self.seller)

    def create_article(self, category=None, **overrides):
        payload = {
            "name": "Haricots rouges du village",
            "category": (category or self.category).pk,
            "unit_price": "1200.00",
            "unit_measure": "kg",
            "description": "Récolte locale de qualité.",
            "stock": {"quantity": 12, "min_quantity": 2},
        }
        payload.update(overrides)
        return self.client.post(self.seller_list_url, payload, format="json")

    def moderate_from_change_form(self, moderator, article, action, reason=""):
        request = RequestFactory().post(
            f"/admin/marketplace/article/{article.pk}/change/",
            {"_moderation_action": action, "moderation_reason": reason},
        )
        request.user = moderator
        SessionMiddleware(lambda current_request: None).process_request(request)
        request.session.save()
        request._messages = FallbackStorage(request)
        return admin.site._registry[Article].response_change(request, article)

    def test_object_action_skips_inline_change_message_construction(self):
        request = RequestFactory().post(
            "/admin/marketplace/article/example/change/",
            {"_moderation_action": "approve"},
        )

        change_message = admin.site._registry[Article].construct_change_message(
            request,
            form=None,
            formsets=[object()],
        )

        self.assertEqual(change_message, [])

    def test_regular_category_is_published_automatically(self):
        response = self.create_article()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ArticleStatus.PUBLISHED)
        self.assertFalse(response.data["has_pending_changes"])

    def test_deactivated_category_hides_product_and_disables_purchase(self):
        response = self.create_article()
        article = Article.objects.get(pk=response.data["id"])
        self.category.is_active = False
        self.category.save(update_fields=("is_active", "updated_at"))
        article.refresh_from_db()

        self.assertFalse(article.can_be_purchased)
        public_detail = self.client_class().get(f"{self.list_url}{article.pk}/")
        self.assertEqual(public_detail.status_code, 404)

    def test_review_category_waits_for_admin_and_is_hidden_from_marketplace(self):
        response = self.create_article(
            category=self.review_category,
            name="Engrais contrôlé AgroSphere",
            status=ArticleStatus.PUBLISHED,
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ArticleStatus.PENDING)

        public_response = self.client_class().get(self.list_url, {"search": "Engrais contrôlé AgroSphere"})
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(public_response.data["results"], [])

        hidden_article = Article.objects.get(pk=response.data["id"])
        detail_response = self.client_class().get(f"{self.list_url}{hidden_article.pk}/")
        self.assertEqual(detail_response.status_code, 404)
        other_user_client = self.client_class()
        other_user_client.force_authenticate(user=self.other_user)
        other_user_detail = other_user_client.get(f"{self.list_url}{hidden_article.pk}/")
        self.assertEqual(other_user_detail.status_code, 404)

        seller_response = self.client.get(self.seller_list_url)
        self.assertEqual(seller_response.status_code, 200)
        self.assertIn(str(hidden_article.pk), {item["id"] for item in seller_response.data["results"]})

    def test_publication_requires_name_category_price_and_unit(self):
        response = self.client.post(
            self.seller_list_url,
            {"name": "Produit incomplet", "category": self.category.pk, "unit_price": "0.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("unit_price", response.data)
        self.assertIn("unit_measure", response.data)

    def test_seller_cannot_change_publication_status_through_the_api(self):
        created = self.create_article()
        response = self.client.patch(
            f"{self.list_url}{created.data['id']}/",
            {"status": ArticleStatus.SUSPENDED},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], ArticleStatus.PUBLISHED)
        self.assertEqual(Article.objects.get(pk=created.data["id"]).status, ArticleStatus.PUBLISHED)

    def test_existing_product_form_multipart_payload_saves_nested_stock(self):
        response = self.client.post(
            self.seller_list_url,
            {
                "name": "Maïs en sac",
                "category": str(self.category.pk),
                "unit_price": "950.00",
                "unit_measure": "sac",
                "description": "Récolte récente.",
                "stock": json.dumps({"quantity": 9, "min_quantity": 2}),
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)
        article = Article.objects.get(pk=response.data["id"])
        self.assertEqual(article.stock.quantity, 9)
        self.assertEqual(article.stock.min_quantity, 2)

    def test_sensitive_image_change_waits_for_approval_then_replaces_live_image(self):
        def image_upload(name, color):
            buffer = BytesIO()
            Image.new("RGB", (2, 2), color=color).save(buffer, format="PNG")
            return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")

        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            created = self.client.post(
                self.seller_list_url,
                {
                    "name": "Produit avec image",
                    "category": str(self.category.pk),
                    "unit_price": "1000.00",
                    "discount_percentage": "10",
                    "unit_measure": "kg",
                    "stock": json.dumps({"quantity": 5, "min_quantity": 1}),
                    "image": image_upload("initial.png", "green"),
                    "additional_images": [
                        image_upload("additional-one.png", "blue"),
                        image_upload("additional-two.png", "yellow"),
                    ],
                },
                format="multipart",
            )
            self.assertEqual(created.status_code, 201)
            article_id = created.data["id"]
            original_image = Article.objects.get(pk=article_id).image.name
            self.assertEqual(created.data["discount_percentage"], 10)
            self.assertEqual(len(created.data["images"]), 2)

            updated = self.client.patch(
                f"{self.list_url}{article_id}/",
                {
                    "image": image_upload("proposed.png", "red"),
                    "additional_images": [
                        image_upload("proposed-additional-one.png", "purple"),
                        image_upload("proposed-additional-two.png", "orange"),
                    ],
                },
                format="multipart",
            )
            self.assertEqual(updated.status_code, 200)
            article = Article.objects.get(pk=article_id)
            self.assertTrue(article.has_pending_changes)
            self.assertEqual(article.image.name, original_image)
            self.assertTrue(article.pending_image.name.endswith("proposed.png"))
            self.assertEqual(article.images.filter(is_pending=True).count(), 2)
            public_pending_response = self.client_class().get(f"{self.list_url}{article_id}/")
            self.assertEqual(public_pending_response.status_code, 200)
            self.assertEqual(len(public_pending_response.data["images"]), 2)

            admin_user = get_user_model().objects.create_superuser(
                username="moderator@example.test",
                email="moderator@example.test",
                password="A-strong-test-password-49",
            )
            admin_client = Client()
            admin_client.force_login(admin_user)
            admin_client.post(
                "/admin/marketplace/article/",
                {"action": "approve_articles", "_selected_action": [article_id], "index": "0"},
            )
            article.refresh_from_db()
            self.assertTrue(article.image.name.endswith("proposed.png"))
            self.assertFalse(article.pending_image)
            self.assertFalse(article.has_pending_changes)
            self.assertEqual(article.images.filter(is_pending=True).count(), 0)
            self.assertEqual(article.images.count(), 4)
            public_approved_response = self.client_class().get(f"{self.list_url}{article_id}/")
            self.assertEqual(len(public_approved_response.data["images"]), 4)

    def test_sensitive_edit_keeps_live_version_until_admin_approval(self):
        created = self.create_article()
        article_id = created.data["id"]

        updated = self.client.patch(
            f"{self.list_url}{article_id}/",
            {
                "name": "Haricots rouges sélection premium",
                "unit_price": "1500.00",
                "discount_percentage": 15,
            },
            format="json",
        )

        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["status"], ArticleStatus.PUBLISHED)
        self.assertTrue(updated.data["has_pending_changes"])
        self.assertEqual(updated.data["name"], "Haricots rouges du village")
        self.assertEqual(updated.data["unit_price"], "1200.00")
        self.assertEqual(updated.data["pending_changes"]["name"], "Haricots rouges sélection premium")
        self.assertEqual(updated.data["pending_changes"]["discounte_percentage"], 15)

        public_response = self.client_class().get(f"{self.list_url}{article_id}/")
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(public_response.data["name"], "Haricots rouges du village")
        self.assertNotIn("pending_changes", public_response.data)

        blocked_update = self.client.patch(f"{self.list_url}{article_id}/", {"stock": {"quantity": 7}} , format="json")
        self.assertEqual(blocked_update.status_code, 400)

        admin_user = get_user_model().objects.create_superuser(
            username="moderator@example.test",
            email="moderator@example.test",
            password="A-strong-test-password-49",
        )
        admin_client = Client()
        admin_client.force_login(admin_user)
        change_page = admin_client.get(f"/admin/marketplace/article/{article_id}/change/")
        self.assertEqual(change_page.status_code, 200)
        self.assertContains(change_page, "Approuver et appliquer les modifications")
        self.assertContains(change_page, "Refuser")
        self.assertContains(change_page, "Suspendre le produit")
        approval_response = self.moderate_from_change_form(admin_user, Article.objects.get(pk=article_id), "approve")
        self.assertEqual(approval_response.status_code, 302)
        article = Article.objects.get(pk=article_id)
        self.assertEqual(article.status, ArticleStatus.PUBLISHED)
        self.assertEqual(article.name, "Haricots rouges sélection premium")
        self.assertEqual(str(article.unit_price), "1500.00")
        self.assertEqual(article.discounte_percentage, 15)
        self.assertFalse(article.has_pending_changes)

    def test_rejecting_a_published_revision_keeps_the_live_product(self):
        created = self.create_article()
        article_id = created.data["id"]
        self.client.patch(
            f"{self.list_url}{article_id}/",
            {"name": "Nom proposé en attente"},
            format="json",
        )
        admin_user = get_user_model().objects.create_superuser(
            username="moderator@example.test",
            email="moderator@example.test",
            password="A-strong-test-password-49",
        )
        admin_client = Client()
        admin_client.force_login(admin_user)

        response = admin_client.post(
            "/admin/marketplace/article/",
            {
                "action": "reject_articles",
                "_selected_action": [article_id],
                "moderation_reason": "Le nom doit être plus précis.",
                "index": "0",
            },
        )

        self.assertEqual(response.status_code, 302)
        article = Article.objects.get(pk=article_id)
        self.assertEqual(article.status, ArticleStatus.PUBLISHED)
        self.assertEqual(article.name, "Haricots rouges du village")
        self.assertFalse(article.has_pending_changes)
        self.assertIn("Le nom doit être plus précis", article.moderation_note)

    def test_stock_change_does_not_start_a_moderation_review(self):
        created = self.create_article()
        response = self.client.patch(
            f"{self.list_url}{created.data['id']}/",
            {"stock": {"quantity": 4, "min_quantity": 1}},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["has_pending_changes"])
        self.assertEqual(response.data["stock"]["quantity"], 4)

    def test_admin_can_approve_and_reject_with_a_reason(self):
        pending_response = self.create_article(category=self.review_category)
        pending = Article.objects.get(pk=pending_response.data["id"])
        admin_user = get_user_model().objects.create_superuser(
            username="moderator@example.test",
            email="moderator@example.test",
            password="A-strong-test-password-49",
        )
        admin_client = Client()
        admin_client.force_login(admin_user)
        admin_url = "/admin/marketplace/article/"

        approve_response = admin_client.post(
            admin_url,
            {"action": "approve_articles", "_selected_action": [str(pending.pk)], "index": "0"},
        )
        self.assertEqual(approve_response.status_code, 302)
        pending.refresh_from_db()
        self.assertEqual(pending.status, ArticleStatus.PUBLISHED)
        self.assertEqual(pending.moderated_by_id, admin_user.pk)
        self.assertIn("approuvé", pending.moderation_note)

        rejected_response = self.create_article(
            category=self.review_category,
            name="Produit refusé par l’équipe",
        )
        rejected = Article.objects.get(pk=rejected_response.data["id"])
        reject_response = admin_client.post(
            admin_url,
            {
                "action": "reject_articles",
                "_selected_action": [str(rejected.pk)],
                "moderation_reason": "Justificatif réglementaire manquant.",
                "index": "0",
            },
        )
        self.assertEqual(reject_response.status_code, 302)
        rejected.refresh_from_db()
        self.assertEqual(rejected.status, ArticleStatus.REJECTED)
        self.assertIn("Justificatif réglementaire manquant", rejected.moderation_note)
        rejected_public_detail = self.client_class().get(f"{self.list_url}{rejected.pk}/")
        self.assertEqual(rejected_public_detail.status_code, 404)
        seller_inventory = self.client.get(self.seller_list_url)
        rejected_item = next(item for item in seller_inventory.data["results"] if item["id"] == str(rejected.pk))
        self.assertIn("Justificatif réglementaire manquant", rejected_item["moderation_note"])

    def test_admin_can_suspend_and_reactivate_published_products(self):
        created = self.create_article()
        article = Article.objects.get(pk=created.data["id"])
        admin_user = get_user_model().objects.create_superuser(
            username="moderator@example.test",
            email="moderator@example.test",
            password="A-strong-test-password-49",
        )
        admin_client = Client()
        admin_client.force_login(admin_user)
        admin_url = "/admin/marketplace/article/"

        suspended_response = admin_client.post(
            admin_url,
            {
                "action": "suspend_articles",
                "_selected_action": [str(article.pk)],
                "moderation_reason": "Vérification de conformité en cours.",
                "index": "0",
            },
        )
        self.assertEqual(suspended_response.status_code, 302)
        article.refresh_from_db()
        self.assertEqual(article.status, ArticleStatus.SUSPENDED)
        self.assertFalse(article.is_available)

        public_detail = self.client_class().get(f"{self.list_url}{article.pk}/")
        self.assertEqual(public_detail.status_code, 404)

        change_page = admin_client.get(f"{admin_url}{article.pk}/change/")
        self.assertEqual(change_page.status_code, 200)
        self.assertContains(change_page, "Réactiver le produit")
        reactivated_response = self.moderate_from_change_form(admin_user, article, "reactivate")
        self.assertEqual(reactivated_response.status_code, 302)
        article.refresh_from_db()
        self.assertEqual(article.status, ArticleStatus.PUBLISHED)
        self.assertTrue(article.is_available)
