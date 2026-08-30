from rest_framework import serializers

from .models import BlockchainBlock


class BlockchainBlockSerializer(serializers.ModelSerializer):

    vote_id = serializers.UUIDField(
        source="vote.id",
        read_only=True,
    )

    candidate = serializers.CharField(
        source="vote.candidate",
        read_only=True,
    )

    class Meta:
        model = BlockchainBlock

        fields = (
            "id",
            "block_number",
            "vote_id",
            "candidate",
            "previous_hash",
            "current_hash",
            "merkle_root",
            "nonce",
            "created_at",
        )


class BlockchainAuditSerializer(serializers.Serializer):
    block_number = serializers.IntegerField()
    vote_id = serializers.UUIDField()
    candidate = serializers.CharField()
    verified = serializers.BooleanField()
    reason = serializers.CharField()


class ElectionAuditSummarySerializer(serializers.Serializer):
    election_id = serializers.UUIDField()
    election_title = serializers.CharField()
    organization = serializers.CharField()

    total_blocks = serializers.IntegerField()
    verified_blocks = serializers.IntegerField()
    invalid_blocks = serializers.IntegerField()

    verified_percentage = serializers.FloatField()
    blockchain_valid = serializers.BooleanField()