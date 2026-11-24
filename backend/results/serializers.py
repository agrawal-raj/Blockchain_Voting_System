from rest_framework import serializers

from results.services import ResultService
from .models import ElectionResult

class CandidateResultSerializer(serializers.Serializer):

    id = serializers.UUIDField()

    candidate = serializers.CharField()

    votes = serializers.IntegerField()

    percentage = serializers.FloatField()


class PositionResultSerializer(serializers.Serializer):

    position = serializers.CharField()

    total_votes = serializers.IntegerField()

    winner = CandidateResultSerializer(
        allow_null=True
    )

    candidates = CandidateResultSerializer(
        many=True
    )


class ElectionResultSerializer(serializers.ModelSerializer):

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    winner_name = serializers.SerializerMethodField()

    tie = serializers.SerializerMethodField()

    class Meta:
        model = ElectionResult
        fields = [
            "id",
            "position_title",
            "winner_name",
            "winner_votes",
            "winner_percentage",
            "turnout_percentage",
            "is_published",
            "calculated_at",
            "tie",
        ]

    def get_winner_name(self, obj):
        if obj.is_tie:
            return "Tie"

        if not obj.winner:
            return None
        return (
            f"{obj.winner.first_name} "
            f"{obj.winner.last_name}"
        )

    def get_tie(self, obj):
        return ResultService.detect_tie(obj.position)


class CandidateRankingSerializer(serializers.Serializer):

    rank = serializers.IntegerField()

    candidate_id = serializers.UUIDField(
        source="candidate.id"
    )

    first_name = serializers.CharField(
        source="candidate.first_name"
    )

    last_name = serializers.CharField(
        source="candidate.last_name"
    )

    designation = serializers.CharField(
        source="candidate.designation"
    )

    total_votes = serializers.IntegerField(
        source="votes"
    )

    vote_percentage = serializers.FloatField(
        source="percentage"
    )