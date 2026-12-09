from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="article",
            name="discounte_percentage",
            field=models.PositiveIntegerField(
                "Pourcentage de réduction",
                default=0,
                validators=[MinValueValidator(0), MaxValueValidator(100)],
            ),
        ),
    ]
