import logging

from rest_framework import serializers, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import User
from .serializers import UserSerializer, sanitize_validation_payload

logger = logging.getLogger(__name__)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("first_name", "last_name", "username")
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "Administrator":
            return super().get_queryset()
        return User.objects.filter(pk=user.pk)

    def _ensure_admin(self):
        if self.request.user.role != "Administrator":
            raise PermissionDenied("Only administrators can manage users.")

    def create(self, request, *args, **kwargs):
        self._ensure_admin()
        payload = request.data.copy()
        if "password" not in payload:
            payload["password"] = "ChangeMe123!"
        serializer = self.get_serializer(data=payload)
        try:
            serializer.is_valid(raise_exception=True)
        except serializers.ValidationError:
            logger.warning(
                "User creation request rejected. actor_id=%s payload=%s",
                request.user.pk,
                sanitize_validation_payload(payload),
            )
            raise
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().destroy(request, *args, **kwargs)
