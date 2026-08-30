from rest_framework import serializers

from .models import Candidate, CandidateNomination, CandidateNominationForm, CandidateNominationField


class CandidateSerializer(serializers.ModelSerializer):

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    class Meta:
        model = Candidate
        fields = [
            "id",
            "first_name",
            "last_name",
            "gender",
            "designation",
            "bio",
            "photo",
            "election_symbol",
            "manifesto",
            "total_votes",
            "position_title",
        ]

class CandidateNominationFieldSerializer(serializers.ModelSerializer):

    class Meta:
        model = CandidateNominationField
        fields = [
            "id",
            "field_key",
            "label",
            "field_type",
            "is_required",
            "display_order",
        ]

class CandidateNominationFormSerializer(serializers.ModelSerializer):

    fields = CandidateNominationFieldSerializer(
        many=True
    )

    class Meta:
        model = CandidateNominationForm
        fields = [
            "id",
            "election",
            "title",
            "description",
            "status",
            "nomination_open",
            "nomination_close",
            "created_by",
            "fields",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "created_by",
            "status",
        ]


class PublicCandidateNominationFormSerializer(serializers.ModelSerializer):

    fields = CandidateNominationFieldSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = CandidateNominationForm
        fields = [
            "id",
            "title",
            "description",
            "nomination_open",
            "nomination_close",
            "fields",
        ]


class CandidateNominationSubmissionSerializer(serializers.Serializer):

    position = serializers.UUIDField()

    responses = serializers.JSONField()


class CandidateNominationSerializer(serializers.ModelSerializer):

    election_title = serializers.CharField(
        source="election.title",
        read_only=True,
    )

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    class Meta:
        model = CandidateNomination
        fields = [
            "id",
            "election_title",
            "position_title",
            "status",
            "submitted_at",
            "approved_at",
            "rejection_reason",
        ]

class AdminCandidateNominationSerializer(serializers.ModelSerializer):

    voter_name = serializers.SerializerMethodField()
    voter_email = serializers.CharField(
        source="voter.email",
        read_only=True,
    )

    election_title = serializers.CharField(
        source="election.title",
        read_only=True,
    )

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    class Meta:
        model = CandidateNomination
        fields = [
            "id",
            "voter_name",
            "voter_email",
            "election_title",
            "position_title",
            "status",
            "submitted_at",
        ]

    def get_voter_name(self, obj):
        first_name = (obj.voter.first_name or "").strip()
        last_name = (obj.voter.last_name or "").strip()

        full_name = f"{first_name} {last_name}".strip()

        if full_name:
            return full_name

        return obj.voter.email


class CandidateNominationDetailSerializer(serializers.ModelSerializer):

    voter_name = serializers.SerializerMethodField()
    voter_email = serializers.CharField(
        source="voter.email",
        read_only=True,
    )

    election_title = serializers.CharField(
        source="election.title",
        read_only=True,
    )

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    # IMPORTANT: This is NOT a model field.
    responses = serializers.SerializerMethodField()

    class Meta:
        model = CandidateNomination
        fields = [
            "id",
            "voter_name",
            "voter_email",
            "election_title",
            "position_title",
            "status",
            "submitted_at",
            "approved_at",
            "rejection_reason",
            "responses",
        ]

    def get_voter_name(self, obj):
        first = (obj.voter.first_name or "").strip()
        last = (obj.voter.last_name or "").strip()
        full_name = f"{first} {last}".strip()
        return full_name if full_name else obj.voter.email

    def get_responses(self, obj):
        # Temporary until CandidateNominationResponse model is created.
        return getattr(obj, "responses", {})


class CandidateNominationDecisionSerializer(serializers.Serializer):

    reason = serializers.CharField(
        required=False,
        allow_blank=True,
    )


class CandidateManagementSerializer(serializers.ModelSerializer):

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    election_id = serializers.UUIDField(
        source="position.election.id",
        read_only=True,
    )

    election_title = serializers.CharField(
        source="position.election.title",
        read_only=True,
    )

    class Meta:
        model = Candidate
        fields = [
            "id",
            "first_name",
            "last_name",
            "gender",
            "designation",
            "bio",
            "photo",
            "election_symbol",
            "manifesto",
            "total_votes",
            "position_title",
            "election_id",
            "election_title",
            "is_active",
        ]
        read_only_fields = [
            "total_votes",
            "election_id",
            "election_title",
            "position_title",
        ]


class CandidateStatisticsSerializer(serializers.Serializer):

    total = serializers.IntegerField()
    active = serializers.IntegerField()
    inactive = serializers.IntegerField()