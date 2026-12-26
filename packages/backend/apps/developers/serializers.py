from rest_framework import serializers

from . import constants
from .services import http


class CreateApiKeySerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    scopes = serializers.ListField(child=serializers.ChoiceField(choices=constants.ApiScope.choices), allow_empty=False)
    expires_in_days = serializers.IntegerField(min_value=1, max_value=3650, required=False, allow_null=True)


class WebhookEndpointSerializer(serializers.Serializer):
    url = serializers.CharField(max_length=500)
    events = serializers.ListField(
        child=serializers.ChoiceField(choices=constants.WebhookEvent.choices), allow_empty=False
    )

    def validate_url(self, value):
        try:
            parts, port = http.parse_url(value)
            http.resolve(parts.hostname, port)
        except http.UnsafeUrlError as error:
            raise serializers.ValidationError(str(error)) from error
        return value

    def validate_events(self, value):
        return sorted(set(value))
