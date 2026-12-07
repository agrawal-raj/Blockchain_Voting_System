from django.conf import settings
from django.db import models

from common.models import BaseModel
from elections.models import Election
from organizations.models import Organization


class RegistrationForm(BaseModel):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"
        CLOSED = "CLOSED", "Closed"

    election = models.OneToOneField(
        Election,
        on_delete=models.CASCADE,
        related_name="registration_form",
    )

    title = models.CharField(
        max_length=200,
    )

    description = models.TextField(
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    registration_open = models.DateTimeField(
        null=True,
        blank=True,
    )

    registration_close = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="created_registration_forms",
    )

    def __str__(self):
        return self.title


class RegistrationField(BaseModel):

    class FieldType(models.TextChoices):
        TEXT = "TEXT", "Text"
        NUMBER = "NUMBER", "Number"
        EMAIL = "EMAIL", "Email"
        PHONE = "PHONE", "Phone"
        DATE = "DATE", "Date"
        SELECT = "SELECT", "Select"
        BOOLEAN = "BOOLEAN", "Boolean"

    registration_form = models.ForeignKey(
        RegistrationForm,
        on_delete=models.CASCADE,
        related_name="fields",
    )

    field_key = models.CharField(
        max_length=100,
    )

    label = models.CharField(
        max_length=200,
    )

    field_type = models.CharField(
        max_length=20,
        choices=FieldType.choices,
        default=FieldType.TEXT,
    )

    is_required = models.BooleanField(
        default=False,
    )

    is_identifier = models.BooleanField(
        default=False,
    )

    is_verification_field = models.BooleanField(
        default=False,
    )

    display_order = models.PositiveIntegerField(
        default=0,
    )

    options = models.JSONField(
        default=list,
        blank=True,
    )

    class Meta:
        ordering = ["display_order"]
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "registration_form",
                    "field_key",
                ],
                name="unique_registration_field_key",
            ),
        ]

    def __str__(self):
        return f"{self.registration_form.title} - {self.label}"


class VoterRegistration(BaseModel):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"
        CANCELLED = "CANCELLED", "Cancelled"

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name="voter_registrations",
    )

    voter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="voter_registrations",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    submitted_at = models.DateTimeField(
        auto_now_add=True,
    )

    verified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_voter_registrations",
    )

    rejection_reason = models.TextField(
        blank=True,
        null=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "election",
                    "voter",
                ],
                name="unique_voter_registration_per_election",
            ),
        ]

    def __str__(self):
        voter_email = (
            self.voter.email
            if self.voter
            else "Unactivated voter"
        )

        return (
            f"{voter_email} - "
            f"{self.election.title}"
        )


class RegistrationResponse(BaseModel):

    registration = models.ForeignKey(
        VoterRegistration,
        on_delete=models.CASCADE,
        related_name="responses",
    )

    field = models.ForeignKey(
        RegistrationField,
        on_delete=models.CASCADE,
        related_name="responses",
    )

    value = models.TextField(
        blank=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "registration",
                    "field",
                ],
                name="unique_registration_field_response",
            ),
        ]

    def __str__(self):
        voter_email = (
            self.registration.voter.email
            if self.registration.voter
            else "Unactivated voter"
        )

        return (
            f"{voter_email} - "
            f"{self.field.field_key}"
        )


class OfficialVoterDataset(BaseModel):

    class Status(models.TextChoices):
        UPLOADED = "UPLOADED", "Uploaded"
        PROCESSING = "PROCESSING", "Processing"
        PROCESSED = "PROCESSED", "Processed"
        FAILED = "FAILED", "Failed"

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name="official_voter_datasets",
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="uploaded_voter_datasets",
    )

    file = models.FileField(
        upload_to="voter_datasets/",
    )

    original_filename = models.CharField(
        max_length=255,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.UPLOADED,
    )

    total_records = models.PositiveIntegerField(
        default=0,
    )

    processed_records = models.PositiveIntegerField(
        default=0,
    )

    failed_records = models.PositiveIntegerField(
        default=0,
    )

    error_message = models.TextField(
        blank=True,
        null=True,
    )

    processed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    def __str__(self):
        return (
            f"{self.original_filename} - "
            f"{self.election.title}"
        )


class OfficialVoterRecord(BaseModel):

    dataset = models.ForeignKey(
        OfficialVoterDataset,
        on_delete=models.CASCADE,
        related_name="records",
    )

    data = models.JSONField(
        default=dict,
    )

    row_number = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    is_matched = models.BooleanField(
        default=False,
    )

    def __str__(self):
        return (
            f"Official voter record "
            f"#{self.row_number or self.pk}"
        )


class VoterVerification(BaseModel):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        AUTO_VERIFIED = "AUTO_VERIFIED", "Auto Verified"
        REVIEW_REQUIRED = "REVIEW_REQUIRED", "Review Required"
        MANUAL_VERIFIED = "MANUAL_VERIFIED", "Manual Verified"
        REJECTED = "REJECTED", "Rejected"

    class Method(models.TextChoices):
        AUTOMATIC = "AUTOMATIC", "Automatic"
        MANUAL = "MANUAL", "Manual"

    registration = models.OneToOneField(
        VoterRegistration,
        on_delete=models.CASCADE,
        related_name="verification",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    method = models.CharField(
        max_length=20,
        choices=Method.choices,
        null=True,
        blank=True,
    )

    matched_record = models.ForeignKey(
        OfficialVoterRecord,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verifications",
    )

    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_voters",
    )

    verified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    duplicate_notification_sent_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    notes = models.TextField(
        blank=True,
        null=True,
    )

    def __str__(self):
        voter = self.registration.voter

        voter_email = (
            voter.email
            if voter
            else "Unactivated voter"
        )

        return (
            f"{voter_email} - "
            f"{self.status}"
        )

class VoterAccountActivationToken(BaseModel):
    registration = models.ForeignKey(
        VoterRegistration,
        on_delete=models.CASCADE,
        related_name="activation_tokens",
    )

    token_hash = models.CharField(
        max_length=64,
        unique=True,
        db_index=True,
    )

    expires_at = models.DateTimeField()

    used_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    invalidated_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    def __str__(self):
        return f"Activation token - {self.registration_id}"

class EligibilityRule(BaseModel):

    class Operator(models.TextChoices):
        EQUALS = "EQUALS", "Equals"
        NOT_EQUALS = "NOT_EQUALS", "Not Equals"
        IN = "IN", "In"
        NOT_IN = "NOT_IN", "Not In"

    registration_form = models.ForeignKey(
        RegistrationForm,
        on_delete=models.CASCADE,
        related_name="eligibility_rules",
    )

    field_key = models.CharField(
        max_length=100,
    )

    operator = models.CharField(
        max_length=20,
        choices=Operator.choices,
    )

    expected_value = models.JSONField(
        default=dict,
    )

    is_active = models.BooleanField(
        default=True,
    )

    class Meta:
        ordering = ["field_key"]

    def __str__(self):
        return (
            f"{self.field_key} "
            f"{self.operator}"
        )


class ElectionEligibility(BaseModel):

    class Status(models.TextChoices):
        ELIGIBLE = "ELIGIBLE", "Eligible"
        INELIGIBLE = "INELIGIBLE", "Ineligible"

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name="voter_eligibilities",
    )

    voter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="election_eligibilities",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
    )

    evaluated_at = models.DateTimeField(
        auto_now=True,
    )

    reason = models.TextField(
        blank=True,
        null=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=[
                    "election",
                    "voter",
                ],
                name="unique_voter_eligibility_per_election",
            ),
        ]

    def __str__(self):
        return (
            f"{self.voter.email} - "
            f"{self.election.title} - "
            f"{self.status}"
        )