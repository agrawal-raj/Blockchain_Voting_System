from django.db import transaction
from django.utils import timezone

from .models import (
    Candidate,
    CandidateNominationForm,
    CandidateNominationField,
    CandidateNomination,
    CandidateNominationResponse
)
from django.utils import timezone
from voter_management.models import (
    VoterRegistration,
    ElectionEligibility,
)
from voter_management.services import (
    CandidateEligibilityEvaluationService,
)

class CandidateNominationFormService:

    @staticmethod
    @transaction.atomic
    def create_form(
        election,
        created_by,
        fields,
        **validated_data,
    ):

        form = CandidateNominationForm.objects.create(
            election=election,
            created_by=created_by,
            **validated_data,
        )

        for field in fields:
            CandidateNominationField.objects.create(
                nomination_form=form,
                **field,
            )

        return form

    @staticmethod
    @transaction.atomic
    def update_form(
        form,
        fields=None,
        **validated_data,
    ):

        if (
            form.status
            != CandidateNominationForm.Status.DRAFT
        ):
            raise ValueError(
                "Only draft nomination forms can be modified."
            )

        for key, value in validated_data.items():
            setattr(form, key, value)

        form.save()

        if fields is not None:

            form.fields.all().delete()

            for field in fields:
                CandidateNominationField.objects.create(
                    nomination_form=form,
                    **field,
                )

        return form

    @staticmethod
    @transaction.atomic
    def publish_form(form):

        if (
            form.status
            != CandidateNominationForm.Status.DRAFT
        ):
            raise ValueError(
                "Nomination form is already published."
            )

        if form.fields.count() == 0:
            raise ValueError(
                "Add at least one field before publishing."
            )

        form.status = CandidateNominationForm.Status.PUBLISHED
        form.save(update_fields=["status"])

        return form

    @staticmethod
    @transaction.atomic
    def close_form(form):

        if (
            form.status
            != CandidateNominationForm.Status.PUBLISHED
        ):
            raise ValueError(
                "Only published nomination forms can be closed."
            )

        form.status = (
            CandidateNominationForm.Status.CLOSED
        )

        form.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return form
    

class CandidateNominationService:

    @staticmethod
    @transaction.atomic
    def submit_nomination(
        voter,
        nomination_form,
        position,
        responses,
    ):

        if nomination_form.status != CandidateNominationForm.Status.PUBLISHED:
            raise ValueError(
                "Nomination form is not published."
            )

        now = timezone.now()

        if nomination_form.nomination_open and now < nomination_form.nomination_open:
            raise ValueError(
                "Nomination has not started yet."
            )

        if nomination_form.nomination_close and now > nomination_form.nomination_close:
            raise ValueError(
                "Nomination period has ended."
            )

        # Registration must exist and be verified.
        registration = VoterRegistration.objects.filter(
            election=nomination_form.election,
            voter=voter,
            status=VoterRegistration.Status.VERIFIED,
        ).first()

        if registration is None:
            raise ValueError(
                "Only verified voters can submit nominations."
            )

        # Must be eligible.
        eligible = ElectionEligibility.objects.filter(
            election=nomination_form.election,
            voter=voter,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).exists()

        if not eligible:
            raise ValueError(
                "You are not eligible for this election."
            )

        # Position must belong to election.
        if position.election_id != nomination_form.election.id:
            raise ValueError(
                "Invalid position selected."
            )
        
        
        # Evaluate candidate-specific eligibility before creating
        # the nomination record.
        try:
            candidate_eligibility = (
                CandidateEligibilityEvaluationService.evaluate(
                    position=position,
                    voter=voter,
                )
            )
        except ValueError as exc:
            raise ValueError(
                f"Unable to verify candidate eligibility: {exc}"
            ) from exc

        if (
            candidate_eligibility.status
            != candidate_eligibility.Status.ELIGIBLE
        ):
            reason = (
                candidate_eligibility.reason
                or "One or more candidate eligibility requirements were not met."
            )

            raise ValueError(
                "You are not eligible to stand for this position. "
                f"Reason: {reason}"
            )

        # Prevent duplicate nomination.
        if CandidateNomination.objects.filter(
            election=nomination_form.election,
            position=position,
            voter=voter,
        ).exists():
            raise ValueError(
                "You have already submitted nomination for this position."
            )

        nomination = CandidateNomination.objects.create(
        election=nomination_form.election,
        position=position,
        voter=voter,
        voter_registration=registration,
    )

        configured_fields = {
            field.field_key: field
            for field in nomination_form.fields.all()
        }

        # Reject unknown fields.
        unknown_fields = (
            set(responses.keys())
            - set(configured_fields.keys())
        )

        if unknown_fields:
            raise ValueError(
                "Unknown nomination fields: "
                + ", ".join(
                    sorted(unknown_fields)
                )
            )

        # Validate required fields.
        missing_fields = []

        for field_key, field in configured_fields.items():

            if not field.is_required:
                continue

            value = responses.get(field_key)

            if (
                value is None
                or (
                    isinstance(value, str)
                    and not value.strip()
                )
            ):
                missing_fields.append(
                    field_key
                )

        if missing_fields:
            raise ValueError(
                "Missing required nomination fields: "
                + ", ".join(
                    sorted(missing_fields)
                )
            )

        # Persist responses.
        for field_key, value in responses.items():

            field = configured_fields[
                field_key
            ]

            CandidateNominationResponse.objects.create(
                nomination=nomination,
                field=field,
                value=value,
            )

        return nomination

class CandidateApprovalService:

    @staticmethod
    @transaction.atomic
    def approve_nomination(
        nomination,
        admin_user,
    ):

        # Only pending nominations can be approved.
        if (
            nomination.status
            != CandidateNomination.Status.PENDING
        ):
            raise ValueError(
                "Only pending nominations can be approved."
            )

        # Election becomes read-only after
        # results are published.
        if nomination.election.is_result_published:
            raise ValueError(
                "Candidate nominations cannot be approved "
                "after election results are published."
            )

        # Prevent duplicate candidate creation.
        if nomination.created_candidate is not None:
            raise ValueError(
                "Candidate has already been created "
                "for this nomination."
            )

        candidate = Candidate.objects.create(
            position=nomination.position,

            first_name=nomination.voter.first_name,
            last_name=nomination.voter.last_name,

            gender=getattr(
                nomination.voter,
                "gender",
                Candidate.Gender.OTHER,
            ),

            designation="Election Candidate",
            bio="Approved through nomination process.",
            manifesto="",
            total_votes=0,
        )

        nomination.status = (
            CandidateNomination.Status.APPROVED
        )

        nomination.approved_by = admin_user
        nomination.approved_at = timezone.now()
        nomination.created_candidate = candidate

        nomination.save(
            update_fields=[
                "status",
                "approved_by",
                "approved_at",
                "created_candidate",
            ]
        )

        return nomination

    @staticmethod
    @transaction.atomic
    def reject_nomination(
        nomination,
        admin_user,
        reason,
    ):

        if (
            nomination.status
            != CandidateNomination.Status.PENDING
        ):
            raise ValueError(
                "Only pending nominations can be rejected."
            )

        if nomination.election.is_result_published:
            raise ValueError(
                "Candidate nominations cannot be rejected "
                "after election results are published."
            )

        reason = str(
            reason or ""
        ).strip()

        if not reason:
            raise ValueError(
                "A rejection reason is required."
            )

        nomination.status = (
            CandidateNomination.Status.REJECTED
        )

        nomination.approved_by = admin_user
        nomination.approved_at = timezone.now()
        nomination.rejection_reason = reason

        nomination.save(
            update_fields=[
                "status",
                "approved_by",
                "approved_at",
                "rejection_reason",
            ]
        )

        return nomination