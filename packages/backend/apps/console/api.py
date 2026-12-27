"""Contact form of the website. The only part of this app that is open to everybody."""

import logging

from django.db import transaction
from rest_framework import serializers, status
from rest_framework.parsers import FormParser, JSONParser
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import ContactMessage
from .tasks import notify_contact_message

logger = logging.getLogger(__name__)


class ContactSerializer(serializers.ModelSerializer):
    # Hidden in the page: only a robot fills it in
    website = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=200)

    class Meta:
        model = ContactMessage
        fields = ["name", "email", "company", "message", "website"]

    def create(self, validated_data):
        validated_data.pop("website", None)
        return super().create(validated_data)


def _notify(message_id: str) -> None:
    try:
        notify_contact_message.delay(message_id)
    except Exception:
        # The message is saved: the operators see it in the console
        logger.exception("Could not send the notification of contact message %s", message_id)


class ContactView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"
    parser_classes = [JSONParser, FormParser]
    renderer_classes = [JSONRenderer]

    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # The robot gets the same answer as a person, and nothing to learn from
        if not serializer.validated_data.get("website"):
            message = serializer.save()
            transaction.on_commit(lambda: _notify(str(message.pk)))
        return Response({"ok": True}, status=status.HTTP_201_CREATED)
