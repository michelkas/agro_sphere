from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("marketplace", "0003_alter_article_discounte_percentage"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="category",
            name="requires_approval",
            field=models.BooleanField(
                default=False,
                help_text="Les nouveaux produits de cette catégorie attendront l’approbation d’un administrateur.",
                verbose_name="Validation administrative requise",
            ),
        ),
        migrations.AddField(
            model_name="category",
            name="publication_guidelines",
            field=models.TextField(
                blank=True,
                help_text="Consignes ou justificatifs à examiner pour cette catégorie.",
                verbose_name="Consignes de publication",
            ),
        ),
        migrations.AddField(
            model_name="article",
            name="pending_changes",
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name="article",
            name="pending_image",
            field=models.ImageField(blank=True, null=True, upload_to="article_pending_images/"),
        ),
        migrations.AddField(
            model_name="article",
            name="moderation_note",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="article",
            name="moderated_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="article",
            name="moderated_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="moderated_articles",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
