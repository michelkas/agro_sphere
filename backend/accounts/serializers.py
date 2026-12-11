from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password

from .models import Profiles, Role, RoleRequest, UserRole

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
    roles = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "profile", "roles")
        read_only_fields = ("id", "email")

    def get_roles(self, instance):
        assignments = UserRole.objects.filter(user=instance).select_related("role")
        return RoleSerializer([assignment.role for assignment in assignments], many=True).data


class RoleRequestSerializer(serializers.ModelSerializer):
    role = RoleSerializer(read_only=True)
    role_id = serializers.PrimaryKeyRelatedField(source="role", queryset=Role.objects.all(), write_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = RoleRequest
        fields = ("id", "role", "role_id", "reason", "status", "status_label", "review_due_at", "reviewed_at", "reviewer_note", "created_at")
        read_only_fields = ("id", "status", "status_label", "review_due_at", "reviewed_at", "reviewer_note", "created_at")

    def validate_role_id(self, role):
        user = self.context["request"].user
        if RoleRequest.objects.filter(user=user, status=RoleRequest.Status.PENDING).exists():
            raise serializers.ValidationError(
                "Une demande de rôle est déjà en cours. Attendez son approbation ou son refus avant d’en envoyer une autre."
            )
        if UserRole.objects.filter(user=user, role=role).exists():
            raise serializers.ValidationError("Ce rôle est déjà attribué à votre compte.")
        return role


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "first_name", "last_name")
        read_only_fields = ("id",)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée.")
        return value.lower()

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        buyer_role, _ = Role.objects.get_or_create(
            name="buyer",
            defaults={"description": "Compte acheteur AgroSphere"},
        )
        Profiles.objects.create(user=user, role=buyer_role)
        UserRole.objects.create(user=user, role=buyer_role)
        return user
