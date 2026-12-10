from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import generics, permissions, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Profiles, Role, RoleRequest, UserRole
from .serializers import RegisterSerializer, RoleRequestSerializer, RoleSerializer, UserSerializer

User = get_user_model()


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        identifier = attrs.get(self.username_field, "")
        if "@" in identifier:
            user = User.objects.filter(email__iexact=identifier).only("username").first()
            if user:
                attrs[self.username_field] = user.get_username()
        return super().validate(attrs)


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = (permissions.AllowAny,)
    parser_classes = (JSONParser, MultiPartParser, FormParser)


class MeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        buyer_role, _ = Role.objects.get_or_create(
            name="buyer",
            defaults={"description": "Compte acheteur AgroSphere"},
        )
        Profiles.objects.get_or_create(user=request.user, defaults={"role": buyer_role})
        UserRole.objects.get_or_create(user=request.user, role=buyer_role)
        return Response(UserSerializer(request.user, context={"request": request}).data)


class RoleListView(generics.ListAPIView):
    serializer_class = RoleSerializer
    permission_classes = (permissions.IsAuthenticated,)
    pagination_class = None
    queryset = Role.objects.all().order_by("name")


class RoleRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = RoleRequestSerializer
    permission_classes = (permissions.IsAuthenticated,)
    pagination_class = None

    def get_queryset(self):
        return RoleRequest.objects.filter(user=self.request.user).select_related("role")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SwitchRoleView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        serializer = serializers.PrimaryKeyRelatedField(queryset=Role.objects.all())
        role = serializer.run_validation(request.data.get("role_id"))
        if not UserRole.objects.filter(user=request.user, role=role).exists():
            return Response({"detail": "Ce rôle n’a pas été attribué à votre compte."}, status=status.HTTP_403_FORBIDDEN)
        with transaction.atomic():
            profile, _ = Profiles.objects.get_or_create(user=request.user)
            profile.role = role
            profile.save(update_fields=("role", "updated_at"))
        return Response(UserSerializer(request.user, context={"request": request}).data)
