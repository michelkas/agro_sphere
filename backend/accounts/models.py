import uuid
from django.db import models
from core.models import TimeStampedModel
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from phonenumber_field.modelfields import PhoneNumberField

class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)

class Role(TimeStampedModel):
    name = models.CharField(max_length=255, unique=True)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name


    def save(self, *args, **kwargs):
        if not self.pk:
            # Check if a role with the same name already exists
            if Role.objects.filter(name=self.name).exists():
                raise ValueError("A role with this name already exists.")
        super().save(*args, **kwargs)
    
    def get_default_role():
        default_role, created = Role.objects.get_or_create(
            name='buyer', 
            defaults={
                'description': 'Default role for new users'
                }
            )
        return default_role


class Profiles(TimeStampedModel):

    SEXE_CHOICE = [
        ("masculin" , "M"),
        ("feminin", "F")
        ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.ForeignKey(Role, on_delete=models.SET_NULL, default=Role.get_default_role, null=True, blank=True)
    province = models.CharField("province", max_length=255, blank=True, null=True)
    location = models.CharField("localisation", max_length=255, blank=True, null=True)
    phone = PhoneNumberField(region='CD', null=True, blank=True, unique=True)
    gender = models.CharField("genre", max_length=10, null=True, choices=SEXE_CHOICE, default="masculin")
    date_of_birth = models.DateField("Date de naissance", null=True, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    conver_image = models.ImageField(upload_to='cover/', blank=True, null=True)
    bio = models.TextField(blank=True, max_length = 525, null=True)
    website = models.CharField(max_length=255, blank=True, null=True)
    is_verified = models.BooleanField("vérifié", default=False)


