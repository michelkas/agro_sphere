from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from .models import Profiles, Role

User = get_user_model()


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ("id", "name", "description")
        read_only_fields = fields


class ProfileSerializer(serializers.ModelSerializer):
    role = RoleSerializer(read_only=True)
    role_id = serializers.PrimaryKeyRelatedField(source="role", queryset=Role.objects.all(), required=False, write_only=True)

    class Meta:
        model = Profiles
        fields = ("id", "role", "role_id", "province", "location", "phone", "gender", "date_of_birth", "avatar", "conver_image", "bio", "website", "is_verified")
        read_only_fields = ("id", "is_verified")


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(source="profiles", read_only=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "profile")
        read_only_fields = ("id", "email")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    profile = ProfileSerializer(required=False)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "first_name", "last_name", "profile")
        read_only_fields = ("id",)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée.")
        return value.lower()

    @transaction.atomic
    def create(self, validated_data):
        profile_data = validated_data.pop("profile", {})
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        Profiles.objects.create(user=user, **profile_data)
        return user
