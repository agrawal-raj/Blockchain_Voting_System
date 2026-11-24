from rest_framework import serializers


from .models import (
    Candidate,
    CandidateNomination,
    CandidateNominationForm,
    CandidateNominationField,
    CandidateNominationResponse,
    CandidateEligibilityRule,
    CandidateEligibility,
)

from voter_management.models import RegistrationField

# class CandidateSerializer(serializers.ModelSerializer):

#     position_title = serializers.CharField(
#         source="position.title",
#         read_only=True,
#     )

#     class Meta:
#         model = Candidate
#         fields = [
#             "id",
#             "first_name",
#             "last_name",
#             "gender",
#             "designation",
#             "bio",
#             "photo",
#             "election_symbol",
#             "manifesto",
#             "total_votes",
#             "position_title",
#         ]
class CandidateSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()

    position_name = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    # Keep this because other parts of the application
    # may already use position_title.
    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    election_name = serializers.CharField(
        source="position.election.title",
        read_only=True,
    )

    organization_name = serializers.CharField(
        source="position.election.organization.name",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = Candidate

        fields = [
            "id",

            # Required writable relationship
            "position",

            # Display-only related information
            "full_name",
            "position_name",
            "position_title",
            "election_name",
            "organization_name",

            # Candidate information
            "first_name",
            "last_name",
            "gender",
            "designation",
            "bio",
            "photo",
            "election_symbol",
            "manifesto",
            "total_votes",
        ]

        read_only_fields = [
            "id",
            "full_name",
            "position_name",
            "position_title",
            "election_name",
            "organization_name",
            "total_votes",
        ]

    def get_full_name(self, obj):

        first_name = (
            obj.first_name or ""
        ).strip()

        last_name = (
            obj.last_name or ""
        ).strip()

        return (
            f"{first_name} {last_name}"
        ).strip()
    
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


class PublicCandidateNominationFormSerializer(
    serializers.ModelSerializer
):

    fields = CandidateNominationFieldSerializer(
        many=True,
        read_only=True,
    )

    election_id = serializers.UUIDField(
        source="election.id",
        read_only=True,
    )

    election_title = serializers.CharField(
        source="election.title",
        read_only=True,
    )

    organization_name = serializers.CharField(
        source="election.organization.name",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = CandidateNominationForm

        fields = [
            "id",

            "election_id",
            "election_title",
            "organization_name",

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

    election_id = serializers.UUIDField(
        source="election.id",
        read_only=True,
    )
    
    election_title = serializers.CharField(
        source="election.title",
        read_only=True,
    )

    position_id = serializers.UUIDField(
        source="position.id",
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
            "election_id",
            "election_title",
            "position_id",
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

class CandidateNominationResponseSerializer(
    serializers.ModelSerializer
):

    field_key = serializers.CharField(
        source="field.field_key",
        read_only=True,
    )

    label = serializers.CharField(
        source="field.label",
        read_only=True,
    )

    field_type = serializers.CharField(
        source="field.field_type",
        read_only=True,
    )

    class Meta:
        model = CandidateNominationResponse

        fields = [
            "id",
            "field_key",
            "label",
            "field_type",
            "value",
        ]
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
    responses = CandidateNominationResponseSerializer(
    many=True,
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
            "approved_at",
            "rejection_reason",
            "responses",
        ]

    def get_voter_name(self, obj):
        first = (obj.voter.first_name or "").strip()
        last = (obj.voter.last_name or "").strip()
        full_name = f"{first} {last}".strip()
        return full_name if full_name else obj.voter.email

    # def get_responses(self, obj):
    #     # Temporary until CandidateNominationResponse model is created.
    #     return getattr(obj, "responses", {})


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
class CandidateNominationDecisionSerializer(serializers.Serializer):
    rejection_reason = serializers.CharField(
        required=False,
        allow_blank=False,
        trim_whitespace=True,
        max_length=2000,
    )
    # Accept the older "reason" key for compatibility.
    reason = serializers.CharField(
        required=False,
        allow_blank=False,
        trim_whitespace=True,
        max_length=2000,
    )

    def validate(self, attrs):
        reason = (
            attrs.get("rejection_reason")
            or attrs.get("reason")
            or ""
        ).strip()

        if not reason:
            raise serializers.ValidationError({
                "rejection_reason": "Please provide a rejection reason."
            })

        attrs["rejection_reason"] = reason
        return attrs

class CandidateStatisticsSerializer(serializers.Serializer):

    total = serializers.IntegerField()
    active = serializers.IntegerField()
    inactive = serializers.IntegerField()




# ============================================================
# Candidate Eligibility Serializers
# ============================================================


class CandidateEligibilityRuleSerializer(serializers.ModelSerializer):
    """
    Serializer for registration-based and official-dataset-based
    candidate eligibility rules.
    """

    registration_field = serializers.PrimaryKeyRelatedField(
        queryset=RegistrationField.objects.all(),
        required=False,
        allow_null=True,
    )

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    registration_field_key = serializers.SerializerMethodField()
    registration_field_label = serializers.SerializerMethodField()
    registration_field_type = serializers.SerializerMethodField()

    operator_display = serializers.CharField(
        source="get_operator_display",
        read_only=True,
    )

    class Meta:
        model = CandidateEligibilityRule
        fields = [
            "id",
            "position",
            "position_title",
            "data_source",
            "registration_field",
            "registration_field_key",
            "registration_field_label",
            "registration_field_type",
            "dataset_field_key",
            "operator",
            "operator_display",
            "expected_value",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "position",
            "position_title",
            "registration_field_key",
            "registration_field_label",
            "registration_field_type",
            "operator_display",
            "created_at",
            "updated_at",
        ]

    def get_registration_field_key(self, obj):
        if obj.registration_field_id:
            return obj.registration_field.field_key
        return None

    def get_registration_field_label(self, obj):
        if obj.registration_field_id:
            return obj.registration_field.label
        return None

    def get_registration_field_type(self, obj):
        if obj.registration_field_id:
            return obj.registration_field.field_type
        return None

    def validate(self, attrs):
        position = (
            self.context.get("position")
            or getattr(self.instance, "position", None)
        )

        if position is None:
            raise serializers.ValidationError({
                "position": "Position context is required."
            })

        data_source = attrs.get(
            "data_source",
            getattr(
                self.instance,
                "data_source",
                CandidateEligibilityRule.DataSource.REGISTRATION,
            ),
        )

        registration_field = attrs.get(
            "registration_field",
            getattr(self.instance, "registration_field", None),
        )

        dataset_field_key = attrs.get(
            "dataset_field_key",
            getattr(self.instance, "dataset_field_key", ""),
        )
        dataset_field_key = (dataset_field_key or "").strip()

        if data_source == CandidateEligibilityRule.DataSource.REGISTRATION:
            if registration_field is None:
                raise serializers.ValidationError({
                    "registration_field": (
                        "Select a registration field for a "
                        "registration-based rule."
                    )
                })

            if (
                registration_field.registration_form.election_id
                != position.election_id
            ):
                raise serializers.ValidationError({
                    "registration_field": (
                        "Registration field must belong to the "
                        "same election as the position."
                    )
                })

            attrs["dataset_field_key"] = ""

        elif (
            data_source
            == CandidateEligibilityRule.DataSource.OFFICIAL_DATASET
        ):
            if not dataset_field_key:
                raise serializers.ValidationError({
                    "dataset_field_key": (
                        "Enter the normalized official dataset "
                        "column name for this rule."
                    )
                })

            # Dataset-based rules do not depend on registration fields.
            attrs["registration_field"] = None
            attrs["dataset_field_key"] = dataset_field_key

        else:
            raise serializers.ValidationError({
                "data_source": "Unsupported eligibility data source."
            })

        return attrs


class CandidateEligibilitySerializer(
    serializers.ModelSerializer
):
    """
    Read-only representation of the evaluated
    candidate eligibility result.
    """

    voter_email = serializers.CharField(
        source="voter.email",
        read_only=True,
    )

    voter_name = serializers.SerializerMethodField()

    position_title = serializers.CharField(
        source="position.title",
        read_only=True,
    )

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = CandidateEligibility

        fields = [
            "id",
            "position",
            "position_title",
            "voter",
            "voter_name",
            "voter_email",
            "status",
            "status_display",
            "reason",
            "evaluated_at",
        ]

        read_only_fields = fields

    def get_voter_name(self, obj):
        first_name = (
            obj.voter.first_name or ""
        ).strip()

        last_name = (
            obj.voter.last_name or ""
        ).strip()

        full_name = (
            f"{first_name} {last_name}"
        ).strip()

        return (
            full_name
            if full_name
            else obj.voter.email
        )


class CandidateEligibilityRegistrationFieldSerializer(
    serializers.Serializer
):
    """
    Lightweight serializer used by the admin UI
    to display registration fields that can be used
    for candidate eligibility rules.
    """

    id = serializers.UUIDField()

    field_key = serializers.CharField()

    label = serializers.CharField()

    field_type = serializers.CharField()

    is_required = serializers.BooleanField()

    is_identifier = serializers.BooleanField()

    is_verification_field = serializers.BooleanField()