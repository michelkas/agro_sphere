from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import EmailTokenObtainPairView, MeView, RegisterView, RoleListView, RoleRequestListCreateView, SwitchRoleView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("token/", EmailTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("roles/", RoleListView.as_view(), name="role-list"),
    path("role-requests/", RoleRequestListCreateView.as_view(), name="role-request-list-create"),
    path("switch-role/", SwitchRoleView.as_view(), name="switch-role"),
]
