from rest_framework import serializers

from django.utils import timezone
from accounts.models import User
from .models import (
    ElectionEligibility,
    EligibilityRule,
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
            "is_verification_field",
            "display_order",
            "options",
        )

        read_only_fields = (
            "id",
        )

    def validate_field_key(self, value):
        value = str(value).strip().lower()

        if not value:
            raise serializers.ValidationError(
                "Field key is required."
            )

        if not value.replace("_", "").isalnum():
            raise serializers.ValidationError(
                "Field key may contain only letters, "
                "numbers, and underscores."
            )

        return value
    # def validate(self, attrs):

    #     if attrs.get("field_type") == (
    #         RegistrationField.FieldType.SELECT
    #     ):
    #         options = attrs.get("options", [])

    #         if not options:
    #             raise serializers.ValidationError(
    #                 {
    #                     "options": (
    #                         "Options are required for "
    #                         "SELECT fields."
    #                     )
    #                 }
    #             )

    #     return attrs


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


class VoterAccountActivationSerializer(
    serializers.Serializer
):

    registration_id = serializers.UUIDField()

    email = serializers.EmailField()

    password = serializers.CharField(
        write_only=True,
        min_length=6,
        trim_whitespace=False,
    )

    confirm_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    def validate(self, attrs):

        password = attrs["password"]
        confirm_password = attrs["confirm_password"]

        if password != confirm_password:
            raise serializers.ValidationError(
                {
                    "confirm_password":
                        "Passwords do not match."
                }
            )

        try:
            registration = (
                VoterRegistration.objects
                .select_related(
                    "verification",
                    "voter",
                )
                .prefetch_related(
                    "responses__field"
                )
                .get(
                    id=attrs["registration_id"]
                )
            )

        except VoterRegistration.DoesNotExist:
            raise serializers.ValidationError(
                {
                    "registration_id":
                        "Registration not found."
                }
            )

        if registration.status != (
            VoterRegistration.Status.VERIFIED
        ):
            raise serializers.ValidationError(
                {
                    "registration_id": (
                        "The voter registration must be "
                        "verified before account activation."
                    )
                }
            )

        verification = getattr(
            registration,
            "verification",
            None,
        )

        if verification is None:
            raise serializers.ValidationError(
                {
                    "registration_id":
                        "Verification record not found."
                }
            )

        allowed_statuses = [
            "AUTO_VERIFIED",
            "MANUAL_VERIFIED",
        ]

        if verification.status not in allowed_statuses:
            raise serializers.ValidationError(
                {
                    "registration_id": (
                        "The voter identity has not been "
                        "approved for account activation."
                    )
                }
            )

        if registration.voter_id:
            raise serializers.ValidationError(
                {
                    "registration_id":
                        "This registration already has "
                        "an activated voter account."
                }
            )

        responses = {
            response.field.field_key:
                str(response.value).strip()
            for response
            in registration.responses.all()
        }

        registered_email = (
            responses.get("email", "")
            .strip()
            .lower()
        )

        submitted_email = (
            attrs["email"]
            .strip()
            .lower()
        )

        if not registered_email:
            raise serializers.ValidationError(
                {
                    "email": (
                        "The voter registration does not "
                        "contain an email address."
                    )
                }
            )

        if submitted_email != registered_email:
            raise serializers.ValidationError(
                {
                    "email": (
                        "Email does not match the verified "
                        "voter registration."
                    )
                }
            )

        if User.objects.filter(
            email__iexact=submitted_email
        ).exists():
            raise serializers.ValidationError(
                {
                    "email": (
                        "A user account already exists "
                        "with this email."
                    )
                }
            )

        attrs["registration"] = registration
        attrs["responses"] = responses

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


class EligibilityRuleSerializer(serializers.ModelSerializer):

    class Meta:
        model = EligibilityRule

        fields = [
            "id",
            "registration_form",
            "field_key",
            "operator",
            "expected_value",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "registration_form",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):

        registration_form = (
            self.context.get("registration_form")
            or getattr(self.instance, "registration_form", None)
        )

        if registration_form is None:
            raise serializers.ValidationError(
                "Registration form is required."
            )

        if registration_form.election.is_result_published:
            raise serializers.ValidationError(
                "Eligibility rules cannot be modified "
                "after election results are published."
            )

        field_key = attrs.get(
            "field_key",
            getattr(self.instance, "field_key", None),
        )

        if not field_key:
            raise serializers.ValidationError(
                {
                    "field_key":
                        "Field key is required."
                }
            )

        field_exists = (
            registration_form.fields
            .filter(
                field_key=field_key,
                is_active=True,
            )
            .exists()
        )

        if not field_exists:
            raise serializers.ValidationError(
                {
                    "field_key": (
                        "This field does not exist in the "
                        "registration form."
                    )
                }
            )

        operator = attrs.get(
            "operator",
            getattr(self.instance, "operator", None),
        )

        expected_value = attrs.get(
            "expected_value",
            getattr(self.instance, "expected_value", None),
        )

        if operator in [
            EligibilityRule.Operator.IN,
            EligibilityRule.Operator.NOT_IN,
        ]:
            if not isinstance(expected_value, list):
                raise serializers.ValidationError(
                    {
                        "expected_value": (
                            "Expected value must be a list "
                            "for IN and NOT_IN operators."
                        )
                    }
                )

            if len(expected_value) == 0:
                raise serializers.ValidationError(
                    {
                        "expected_value": (
                            "At least one expected value "
                            "is required."
                        )
                    }
                )

        elif operator in [
            EligibilityRule.Operator.EQUALS,
            EligibilityRule.Operator.NOT_EQUALS,
        ]:
            if isinstance(expected_value, (list, dict)):
                raise serializers.ValidationError(
                    {
                        "expected_value": (
                            "Expected value must be a single "
                            "value for EQUALS and NOT_EQUALS."
                        )
                    }
                )

            if expected_value is None or str(expected_value).strip() == "":
                raise serializers.ValidationError(
                    {
                        "expected_value":
                            "Expected value is required."
                    }
                )

        return attrs

class VoterRegistrationStatusSerializer(serializers.ModelSerializer):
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
    )

    registration = serializers.SerializerMethodField()
    verification = serializers.SerializerMethodField()
    eligibility = serializers.SerializerMethodField()

    class Meta:
        model = VoterRegistration

        fields = [
            "election_id",
            "election_title",
            "organization_name",
            "registration",
            "verification",
            "eligibility",
        ]

    def get_registration(self, obj):
        return {
            "id": str(obj.id),
            "status": obj.status,
            "submitted_at": obj.submitted_at,
            "verified_at": obj.verified_at,
            "rejection_reason": obj.rejection_reason,
        }

    def get_verification(self, obj):
        verification = getattr(
            obj,
            "verification",
            None,
        )

        if verification is None:
            return None

        return {
            "status": verification.status,
            "method": verification.method,
            "verified_at": verification.verified_at,
            "notes": verification.notes,
        }

    def get_eligibility(self, obj):
        eligibility = getattr(
            obj,
            "_voter_eligibility",
            None,
        )

        if eligibility is None:
            return None

        return {
            "status": eligibility.status,
            "reason": eligibility.reason,
            "evaluated_at": eligibility.evaluated_at,
        }


class PublicRegistrationFormListSerializer(
    serializers.ModelSerializer
):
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
    )

    class Meta:
        model = RegistrationForm

        fields = (
            "id",
            "title",
            "description",
            "status",
            "registration_open",
            "registration_close",
            "election_id",
            "election_title",
            "organization_name",
        )