from django.db import models

from config import settings
from common.models import BaseModel
from positions.models import Position
from elections.models import Election
from voter_management.models import VoterRegistration, RegistrationField
# from django.conf import settings


class Candidate(BaseModel):

    class Gender(models.TextChoices):
        MALE = "MALE", "Male"
        FEMALE = "FEMALE", "Female"
        OTHER = "OTHER", "Other"

    position = models.ForeignKey(
        Position,
        on_delete=models.CASCADE,
        related_name="candidates",
    )

    first_name = models.CharField(
        max_length=100,
    )

    last_name = models.CharField(
        max_length=100,
    )

    gender = models.CharField(
        max_length=10,
        choices=Gender.choices,
    )

    designation = models.CharField(
        max_length=150,
        blank=True,
    )

    bio = models.TextField(
        blank=True,
    )

    photo = models.ImageField(
        upload_to="candidates/photos/",
        blank=True,
        null=True,
    )

    election_symbol = models.ImageField(
        upload_to="candidates/symbols/",
        blank=True,
        null=True,
    )

    manifesto = models.TextField(
        blank=True,
    )

    total_votes = models.PositiveIntegerField(
        default=0,
    )

    class Meta:
        ordering = ["first_name", "last_name"]

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class CandidateNominationForm(BaseModel):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"
        CLOSED = "CLOSED", "Closed"

    election = models.OneToOneField(
        Election,
        on_delete=models.CASCADE,
        related_name="nomination_form",
    )

    title = models.CharField(max_length=200)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             

    description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    nomination_open = models.DateTimeField(
        null=True,
        blank=True,
    )

    nomination_close = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="created_nomination_forms",
    )

    def __str__(self):
        return self.title

class CandidateNominationField(BaseModel):

    class FieldType(models.TextChoices):
        TEXT = "TEXT", "Text"
        TEXTAREA = "TEXTAREA", "Textarea"
        NUMBER = "NUMBER", "Number"
        EMAIL = "EMAIL", "Email"
        PHONE = "PHONE", "Phone"
        DATE = "DATE", "Date"
        FILE = "FILE", "File Upload"
        IMAGE = "IMAGE", "Image Upload"
        BOOLEAN = "BOOLEAN", "Yes / No"

    nomination_form = models.ForeignKey(
        CandidateNominationForm,
        on_delete=models.CASCADE,
        related_name="fields",
    )

    field_key = models.CharField(max_length=100)

    label = models.CharField(max_length=200)

    field_type = models.CharField(
        max_length=20,
        choices=FieldType.choices,
        default=FieldType.TEXT,
    )

    is_required = models.BooleanField(default=False)

    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order"]
        constraints = [
            models.UniqueConstraint(
                fields=["nomination_form", "field_key"],
                name="unique_nomination_field_key",
            )
        ]

    def __str__(self):
        return f"{self.nomination_form.title} - {self.label}"


class CandidateNomination(BaseModel):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        WITHDRAWN = "WITHDRAWN", "Withdrawn"

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name="candidate_nominations",
    )

    position = models.ForeignKey(
        Position,
        on_delete=models.CASCADE,
        related_name="candidate_nominations",
    )

    voter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="candidate_nominations",
    )

    voter_registration = models.ForeignKey(
        VoterRegistration,
        on_delete=models.CASCADE,
        related_name="candidate_nominations",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    submitted_at = models.DateTimeField(auto_now_add=True)

    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_candidate_nominations",
    )

    approved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rejection_reason = models.TextField(
        blank=True,
        null=True,
    )

    created_candidate = models.OneToOneField(
        Candidate,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="nomination",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["election", "position", "voter"],
                name="unique_nomination_per_position",
            )
        ]

    def __str__(self):
        return (
            f"{self.voter.email} - "
            f"{self.position.title}"
        )
    

class CandidateNominationResponse(BaseModel):

    nomination = models.ForeignKey(
        CandidateNomination,
        on_delete=models.CASCADE,
        related_name="responses",
    )

    field = models.ForeignKey(
        CandidateNominationField,
        on_delete=models.CASCADE,
        related_name="responses",
    )

    value = models.JSONField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = [
            "field__display_order",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "nomination",
                    "field",
                ],
                name="unique_candidate_nomination_field_response",
            )
        ]

    def __str__(self):
        return (
            f"{self.nomination_id} - "
            f"{self.field.field_key}"
        )


# ============================================================
# Candidate Eligibility
# ============================================================




class CandidateEligibilityRule(models.Model):
    """
    Position-specific eligibility rule for a candidate.

    The rule references an existing RegistrationField so that
    candidate eligibility is evaluated using authoritative voter
    registration data rather than nomination-form responses.
    """
    
    class DataSource(models.TextChoices):
        REGISTRATION = "REGISTRATION", "Registration Form"
        OFFICIAL_DATASET = "OFFICIAL_DATASET", "Official Voter Dataset"
    class Operator(models.TextChoices):
        EQUALS = "EQUALS", "Equals"
        NOT_EQUALS = "NOT_EQUALS", "Not Equals"
        IN = "IN", "In"
        NOT_IN = "NOT_IN", "Not In"
        GREATER_THAN = "GREATER_THAN", "Greater Than"
        GREATER_THAN_OR_EQUAL = (
            "GREATER_THAN_OR_EQUAL",
            "Greater Than or Equal",
        )
        LESS_THAN = "LESS_THAN", "Less Than"
        LESS_THAN_OR_EQUAL = (
            "LESS_THAN_OR_EQUAL",
            "Less Than or Equal",
        )

    position = models.ForeignKey(
        Position,
        on_delete=models.CASCADE,
        related_name="candidate_eligibility_rules",
    )

    data_source = models.CharField(
        max_length=20,
        choices=DataSource.choices,
        default=DataSource.REGISTRATION,
    )

    registration_field = models.ForeignKey(
        RegistrationField,
        on_delete=models.CASCADE,
        related_name="candidate_eligibility_rules",
        null=True,
        blank=True,
    )

    dataset_field_key = models.CharField(
        max_length=150,
        blank=True,
        default="",
        help_text=(
            "Normalized column name in the official voter dataset. "
            "Required when data_source is OFFICIAL_DATASET."
        ),
    )

    operator = models.CharField(
        max_length=40,
        choices=Operator.choices,
    )

    expected_value = models.JSONField(
        default=dict,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return (
            f"{self.position.title} - "
            f"{self.registration_field.field_key} - "
            f"{self.operator}"
        )


class CandidateEligibility(models.Model):
    """
    Stores the evaluated candidate eligibility result for a voter
    attempting to contest a specific position.
    """

    class Status(models.TextChoices):
        ELIGIBLE = "ELIGIBLE", "Eligible"
        INELIGIBLE = "INELIGIBLE", "Ineligible"
        REVIEW_NEEDED = "REVIEW_NEEDED", "Review Needed"

    position = models.ForeignKey(
        Position,
        on_delete=models.CASCADE,
        related_name="candidate_eligibilities",
    )

    voter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="candidate_eligibilities",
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
    )

    class Meta:
        ordering = ["-evaluated_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["position", "voter"],
                name="unique_candidate_eligibility_position_voter",
            )
        ]

    def __str__(self):
        return (
            f"{self.voter} - "
            f"{self.position.title} - "
            f"{self.status}"
        )