import json

from django.contrib import admin
from django.contrib.admin.helpers import ActionForm
from django import forms
from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.utils.html import format_html

from .models import Article, ArticleImage, ArticleStatus, Category, Stock


class ArticleModerationActionForm(ActionForm):
    moderation_reason = forms.CharField(
        label="Motif de refus ou de suspension",
        required=False,
        widget=forms.Textarea(attrs={"rows": 2}),
        help_text="Obligatoire pour refuser un produit. Facultatif pour le suspendre.",
    )


class ArticleImageInline(admin.TabularInline):
    model = ArticleImage
    extra = 0


class StockInline(admin.StackedInline):
    model = Stock
    extra = 0


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    change_form_template = "admin/marketplace/article/change_form.html"
    action_form = ArticleModerationActionForm
    actions = ("approve_articles", "reject_articles", "suspend_articles", "reactivate_articles")
    list_display = ("name", "user", "category", "unit_price", "publication_state", "is_available", "updated_at")
    list_filter = ("status", "is_available", "category")
    search_fields = ("name", "reference", "user__username")
    list_select_related = ("user", "category", "moderated_by")
    ordering = ("-updated_at",)
    readonly_fields = (
        "reference",
        "status",
        "moderation_note",
        "moderated_at",
        "moderated_by",
        "pending_changes_summary",
        "pending_image_preview",
    )
    fieldsets = (
        ("Informations du produit", {
            "fields": ("user", "name", "category", "unit_price", "discounte_percentage", "unit_measure", "description", "image", "reference"),
        }),
        ("Publication", {
            "fields": ("status", "is_available", "pending_changes_summary", "pending_image_preview"),
        }),
        ("Dernière décision de modération", {
            "fields": ("moderation_note", "moderated_at", "moderated_by"),
        }),
    )
    inlines = (ArticleImageInline, StockInline)

    def has_delete_permission(self, request, obj=None):
        return False

    def render_change_form(self, request, context, add=False, change=False, form_url="", obj=None):
        context["can_moderate_article"] = bool(obj and self.has_change_permission(request, obj))
        context["can_approve_article"] = bool(
            obj and (obj.status == ArticleStatus.PENDING or obj.has_pending_changes)
        )
        context["can_reject_article"] = context["can_approve_article"]
        context["can_suspend_article"] = bool(obj and obj.status == ArticleStatus.PUBLISHED)
        context["can_reactivate_article"] = bool(obj and obj.status == ArticleStatus.SUSPENDED)
        context["has_article_moderation_actions"] = any(
            context[key]
            for key in (
                "can_approve_article",
                "can_reject_article",
                "can_suspend_article",
                "can_reactivate_article",
            )
        )
        return super().render_change_form(request, context, add, change, form_url, obj)

    def save_model(self, request, obj, form, change):
        if request.POST.get("_moderation_action"):
            return
        super().save_model(request, obj, form, change)

    def save_related(self, request, form, formsets, change):
        if request.POST.get("_moderation_action"):
            return
        super().save_related(request, form, formsets, change)

    def log_change(self, request, obj, message):
        if request.POST.get("_moderation_action"):
            return
        super().log_change(request, obj, message)

    def construct_change_message(self, request, form, formsets, add=False):
        if request.POST.get("_moderation_action"):
            return []
        return super().construct_change_message(request, form, formsets, add)

    def response_change(self, request, obj):
        action = request.POST.get("_moderation_action")
        if not action:
            return super().response_change(request, obj)
        if action not in {"approve", "reject", "suspend", "reactivate"}:
            self.message_user(request, "Action de modération inconnue.", level=messages.ERROR)
            return HttpResponseRedirect(reverse("admin:marketplace_article_change", args=(obj.pk,)))
        if not self.has_change_permission(request, obj):
            raise PermissionDenied

        reason = request.POST.get("moderation_reason", "").strip()
        try:
            with transaction.atomic():
                article = Article.objects.select_for_update().get(pk=obj.pk)
                self._apply_moderation_action(article, action, request.user, reason)
        except ValidationError as error:
            self.message_user(request, "; ".join(error.messages), level=messages.ERROR)
        else:
            self.message_user(
                request,
                f"Action effectuée : {self._moderation_action_label(action)}.",
                level=messages.SUCCESS,
            )
        return HttpResponseRedirect(reverse("admin:marketplace_article_change", args=(obj.pk,)))

    @admin.display(description="État de publication", ordering="status")
    def publication_state(self, article):
        if article.has_pending_changes:
            return f"{article.get_status_display()} — modification à examiner"
        return article.get_status_display()

    @admin.display(description="Modifications proposées")
    def pending_changes_summary(self, article):
        if not article.pending_changes:
            return "Aucune modification en attente."
        changes = dict(article.pending_changes)
        category_id = changes.pop("category_id", None)
        if category_id is not None:
            category_name = Category.objects.filter(pk=category_id).values_list("name", flat=True).first()
            changes["catégorie"] = category_name or f"Catégorie supprimée (ID {category_id})"
        if changes.get("image"):
            changes["image"] = "Nouvelle image jointe"
        return format_html("<pre>{}</pre>", json.dumps(changes, ensure_ascii=False, indent=2))

    @admin.display(description="Aperçu de la nouvelle image")
    def pending_image_preview(self, article):
        if not article.pending_image:
            return "Aucune nouvelle image."
        return format_html('<a href="{}" target="_blank" rel="noopener">Voir l’image proposée</a>', article.pending_image.url)

    @staticmethod
    def _moderation_action_label(action):
        return {
            "approve": "approbation",
            "reject": "refus",
            "suspend": "suspension",
            "reactivate": "réactivation",
        }[action]

    @staticmethod
    def _apply_moderation_action(article, action, moderator, reason):
        if action == "approve":
            article.approve(moderator)
        elif action == "reject":
            article.reject(moderator, reason)
        elif action == "suspend":
            article.suspend(moderator, reason)
        elif action == "reactivate":
            article.reactivate(moderator)
        else:
            raise ValidationError("Action de modération inconnue.")

    def _run_moderation(self, request, queryset, action):
        reviewed = 0
        errors = []
        reason = request.POST.get("moderation_reason", "").strip()
        with transaction.atomic():
            articles = queryset.select_for_update().select_related("category", "user")
            for article in articles:
                try:
                    self._apply_moderation_action(article, action, request.user, reason)
                    reviewed += 1
                except ValidationError as error:
                    errors.append(f"{article.name} : {'; '.join(error.messages)}")
        self.message_user(
            request,
            f"{reviewed} produit(s) traité(s) : {self._moderation_action_label(action)}.",
            level=messages.SUCCESS,
        )
        if errors:
            self.message_user(request, "\n".join(errors), level=messages.ERROR)

    @admin.action(description="Approuver les produits ou modifications sélectionnés", permissions=("change",))
    def approve_articles(self, request, queryset):
        self._run_moderation(request, queryset, "approve")

    @admin.action(description="Refuser les produits ou modifications sélectionnés", permissions=("change",))
    def reject_articles(self, request, queryset):
        self._run_moderation(request, queryset, "reject")

    @admin.action(description="Suspendre les produits sélectionnés", permissions=("change",))
    def suspend_articles(self, request, queryset):
        self._run_moderation(request, queryset, "suspend")

    @admin.action(description="Réactiver les produits sélectionnés", permissions=("change",))
    def reactivate_articles(self, request, queryset):
        self._run_moderation(request, queryset, "reactivate")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "requires_approval")
    list_filter = ("is_active", "requires_approval")
    search_fields = ("name",)
