from rest_framework import serializers

from django.utils import timezone
from accounts.models import User
from .models import (
    ElectionEligibility,
    RegistrationForm,
    RegistrationField,
    VoterRegistration,
    RegistrationResponse,
    OfficialVoterDataset,
    
)


class RegistrationFieldSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = RegistrationField

        fields = (
            "id",
            "field_key",
            "label",
            "field_type",
            "is_required",
            "is_identifier",
            "display_order",
            "options",
        )

        read_only_fields = (
            "id",
        )

    def validate(self, attrs):

        if attrs.get("field_type") == (
            RegistrationField.FieldType.SELECT
        ):
            options = attrs.get("options", [])

            if not options:
                raise serializers.ValidationError(
                    {
                        "options": (
                            "Options are required for "
                            "SELECT fields."
                        )
                    }
                )

        return attrs


class RegistrationFormSerializer(
    serializers.ModelSerializer
):

    fields = RegistrationFieldSerializer(
        many=True,
        required=False,
    )

    class Meta:
        model = RegistrationForm

        fields = (
            "id",
            "election",
            "title",
            "description",
            "status",
            "registration_open",
            "registration_close",
            "created_by",
            "fields",
            "created_at",
            "updated_at",
        )

        read_only_fields = (
            "id",
            "status",
            "created_by",
            "created_at",
            "updated_at",
        )

    def validate_election(self, election):

        if election.is_result_published:
            raise serializers.ValidationError(
                "Registration forms cannot be modified "
                "after election results are published."
            )

        return election

    def create(self, validated_data):
        validated_data.pop("fields", None)
        return super().create(validated_data)





class VoterRegistrationSerializer(serializers.Serializer):
    registration_form = serializers.UUIDField()
    responses = serializers.DictField()

    def validate_registration_form(self, value):
        try:
            form = RegistrationForm.objects.prefetch_related(
                "fields"
            ).get(pk=value)
        except RegistrationForm.DoesNotExist:
            raise serializers.ValidationError(
                "Registration form not found."
            )

        if form.status != RegistrationForm.Status.PUBLISHED:
            raise serializers.ValidationError(
                "Registration is not open for this form."
            )

        now = timezone.now()

        if (
            form.registration_open
            and now < form.registration_open
        ):
            raise serializers.ValidationError(
                "Registration has not opened yet."
            )

        if (
            form.registration_close
            and now > form.registration_close
        ):
            raise serializers.ValidationError(
                "Registration has closed."
            )

        return value

    def validate(self, attrs):
        form = RegistrationForm.objects.prefetch_related(
            "fields"
        ).get(pk=attrs["registration_form"])

        submitted_responses = attrs.get("responses", {})

        configured_fields = {
            field.field_key: field
            for field in form.fields.all()
        }

        # Check for unknown fields
        unknown_fields = (
            set(submitted_responses.keys())
            - set(configured_fields.keys())
        )

        if unknown_fields:
            raise serializers.ValidationError({
                "responses": (
                    "Unknown fields submitted: "
                    + ", ".join(sorted(unknown_fields))
                )
            })

        # Check required fields
        missing_fields = []

        for field_key, field in configured_fields.items():

            if not field.is_required:
                continue

            value = submitted_responses.get(field_key)

            if value is None or str(value).strip() == "":
                missing_fields.append(field_key)

        if missing_fields:
            raise serializers.ValidationError({
                "responses": (
                    "Missing required fields: "
                    + ", ".join(sorted(missing_fields))
                )
            })

        return attrs

class OfficialVoterDatasetSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = OfficialVoterDataset

        fields = (
            "id",
            "election",
            "original_filename",
            "file",
            "status",
            "total_records",
            "processed_records",
            "failed_records",
            "error_message",
            "processed_at",
            "uploaded_by",
            "created_at",
            "updated_at",
        )

        read_only_fields = (
            "id",
            "original_filename",
            "status",
            "total_records",
            "processed_records",
            "failed_records",
            "error_message",
            "processed_at",
            "uploaded_by",
            "created_at",
            "updated_at",
        )

    def validate_file(self, value):

        allowed_extensions = {
            ".csv",
            ".xlsx",
            ".xls",
        }

        filename = value.name.lower()

        if not any(
            filename.endswith(extension)
            for extension in allowed_extensions
        ):
            raise serializers.ValidationError(
                "Only CSV, XLSX, and XLS files are supported."
            )

        # 10 MB limit for the initial implementation
        max_size = 10 * 1024 * 1024

        if value.size > max_size:
            raise serializers.ValidationError(
                "Dataset file size must not exceed 10 MB."
            )

        return value



class AdminVoterSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
        ]

    def get_full_name(self, obj):
        if hasattr(obj, "get_full_name"):
            name = obj.get_full_name()
            if name:
                return name
        return obj.email


class RegistrationResponsesSerializer(serializers.ModelSerializer):
    responses = serializers.SerializerMethodField()

    class Meta:
        model = VoterRegistration
        fields = ["responses"]

    def get_responses(self, obj):
        return {
            response.field.field_key: response.value
            for response in obj.responses.select_related("field")
        }


class VoterRegistrationListSerializer(serializers.ModelSerializer):
    voter = AdminVoterSerializer(read_only=True)

    registration_status = serializers.CharField(
        source="status",
        read_only=True,
    )

    verification_status = serializers.CharField(
        source="verification.status",
        read_only=True,
    )

    verification_method = serializers.CharField(
        source="verification.method",
        read_only=True,
    )

    verified_at = serializers.DateTimeField(
        source="verification.verified_at",
        read_only=True,
    )

    notes = serializers.CharField(
        source="verification.notes",
        read_only=True,
    )

    matched_record = serializers.SerializerMethodField()

    responses = serializers.SerializerMethodField()

    class Meta:
        model = VoterRegistration
        fields = [
            "id",
            "registration_status",
            "verification_status",
            "verification_method",
            "verified_at",
            "notes",
            "matched_record",
            "voter",
            "responses",
            "submitted_at",
        ]

    def get_matched_record(self, obj):
        verification = getattr(obj, "verification", None)
        return bool(
            verification and verification.matched_record
        )

    def get_responses(self, obj):
        return {
            response.field.field_key: response.value
            for response in obj.responses.select_related("field")
        }


class VerificationSummarySerializer(serializers.Serializer):
    total_registrations = serializers.IntegerField()
    pending = serializers.IntegerField()
    auto_verified = serializers.IntegerField()
    manual_verified = serializers.IntegerField()
    review_required = serializers.IntegerField()
    rejected = serializers.IntegerField()


class ElectionEligibilitySerializer(serializers.ModelSerializer):

    voter_email = serializers.CharField(
        source="voter.email",
        read_only=True,
    )

    class Meta:
        model = ElectionEligibility
        fields = [
            "id",
            "voter",
            "voter_email",
            "status",
            "reason",
            "evaluated_at",
        ]


class EligibilityEvaluationResultSerializer(serializers.Serializer):

    processed = serializers.IntegerField()

    eligible = serializers.IntegerField()

    ineligible = serializers.IntegerField()

    errors = serializers.ListField()