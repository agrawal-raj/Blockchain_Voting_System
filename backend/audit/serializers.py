from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):

    class Meta:
        model = AuditLog
        fields = "__all__"


class ElectionAuditReportSerializer(serializers.Serializer):

    election_id = serializers.UUIDField()

    election_title = serializers.CharField()

    organization = serializers.CharField()

    total_blocks = serializers.IntegerField()

    verified_blocks = serializers.IntegerField()

    invalid_blocks = serializers.IntegerField()

    verified_percentage = serializers.FloatField()

    blockchain_valid = serializers.BooleanField()

    report = serializers.JSONField()