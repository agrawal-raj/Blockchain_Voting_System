from django.utils import timezone
from django.conf import settings
from datetime import timedelta
import hashlib
import secrets
import logging
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db.models import Count, Q
from django.db import transaction
import pandas as pd
from accounts.models import User
from common.services.email_service import EmailService
from elections.models import Election
from .models import (
    ElectionEligibility,
    EligibilityRule,
    RegistrationForm,
    RegistrationField,
    VoterRegistration,
    VoterVerification,
    RegistrationResponse,
    OfficialVoterDataset,
    OfficialVoterRecord,
    VoterAccountActivationToken,
)
from decimal import Decimal, InvalidOperation

from candidates.models import (
    CandidateEligibilityRule,
    CandidateEligibility,
)
logger = logging.getLogger(__name__)
class RegistrationFormService:

    REQUIRED_ACCOUNT_FIELDS = {
        "first_name": RegistrationField.FieldType.TEXT,
        "last_name": RegistrationField.FieldType.TEXT,
        "email": RegistrationField.FieldType.EMAIL,
        "mobile_number": RegistrationField.FieldType.PHONE,
    }


    @staticmethod
    def validate_form_configuration(form):
        fields = {
            field.field_key: field
            for field in form.fields.all()
        }

        missing_account_fields = [
            field_key
            for field_key
            in RegistrationFormService.REQUIRED_ACCOUNT_FIELDS
            if field_key not in fields
        ]

        if missing_account_fields:
            raise ValueError(
                "Registration form is missing required "
                "account fields: "
                + ", ".join(
                    sorted(missing_account_fields)
                )
                + "."
            )

        invalid_types = []

        for field_key, expected_type in (
            RegistrationFormService
            .REQUIRED_ACCOUNT_FIELDS
            .items()
        ):
            field = fields[field_key]

            if field.field_type != expected_type:
                invalid_types.append(
                    f"{field_key} must use "
                    f"{expected_type} field type"
                )

        if invalid_types:
            raise ValueError(
                "Invalid account field configuration: "
                + "; ".join(invalid_types)
                + "."
            )

        optional_account_fields = [
            field_key
            for field_key in (
                RegistrationFormService
                .REQUIRED_ACCOUNT_FIELDS
            )
            if not fields[field_key].is_required
        ]

        if optional_account_fields:
            raise ValueError(
                "Required account fields must be marked "
                "as required: "
                + ", ".join(
                    sorted(optional_account_fields)
                )
                + "."
            )

        identifier_fields = [
            field
            for field in fields.values()
            if field.is_identifier
        ]

        if not identifier_fields:
            raise ValueError(
                "At least one identifier field "
                "must be configured."
            )

        optional_identifiers = [
            field.field_key
            for field in identifier_fields
            if not field.is_required
        ]

        if optional_identifiers:
            raise ValueError(
                "Identifier fields must be marked "
                "as required: "
                + ", ".join(
                    sorted(optional_identifiers)
                )
                + "."
            )

        verification_fields = [
            field
            for field in fields.values()
            if field.is_verification_field
        ]

        optional_verification_fields = [
            field.field_key
            for field in verification_fields
            if not field.is_required
        ]

        if optional_verification_fields:
            raise ValueError(
                "Verification fields must be marked "
                "as required: "
                + ", ".join(
                    sorted(optional_verification_fields)
                )
                + "."
            )

        return True
    @staticmethod
    @transaction.atomic
    def create_form(
        *,
        election,
        title,
        description="",
        registration_open=None,
        registration_close=None,
        fields=None,
        created_by=None,
    ):

        form = RegistrationForm.objects.create(
            election=election,
            title=title,
            description=description,
            registration_open=registration_open,
            registration_close=registration_close,
            created_by=created_by,
        )

        for field_data in fields or []:

            RegistrationField.objects.create(
                registration_form=form,
                **field_data,
            )

        return form

    @staticmethod
    @transaction.atomic
    def update_form(
        *,
        form,
        title=None,
        description=None,
        registration_open=None,
        registration_close=None,
        fields=None,
    ):

        if form.status != (
            RegistrationForm.Status.DRAFT
        ):
            raise ValueError(
                "Only draft registration forms "
                "can be modified."
            )

        if title is not None:
            form.title = title

        if description is not None:
            form.description = description

        if registration_open is not None:
            form.registration_open = registration_open

        if registration_close is not None:
            form.registration_close = registration_close

        form.save()

        if fields is not None:

            form.fields.all().delete()

            for field_data in fields:

                RegistrationField.objects.create(
                    registration_form=form,
                    **field_data,
                )

        return form

    @staticmethod
    @transaction.atomic
    def publish_form(form):

        if form.status != RegistrationForm.Status.DRAFT:
            raise ValueError(
                "Only draft registration forms "
                "can be published."
            )

        if not form.fields.exists():
            raise ValueError(
                "Registration form must contain "
                "at least one field."
            )
        RegistrationFormService.validate_form_configuration(
            form
        )


        form.status = RegistrationForm.Status.PUBLISHED

        form.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return form

    @staticmethod
    @transaction.atomic
    def unpublish_form(form):

        if form.status != RegistrationForm.Status.PUBLISHED:
            raise ValueError(
                "Only published registration forms "
                "can be unpublished."
            )

        if form.election.is_result_published:
            raise ValueError(
                "Registration form cannot be unpublished "
                "after election results are published."
            )

        if VoterRegistration.objects.filter(
            election=form.election
        ).exists():
            raise ValueError(
                "This form cannot be unpublished because "
                "voter registrations have already been submitted."
            )

        form.status = RegistrationForm.Status.DRAFT

        form.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return form

    @staticmethod
    @transaction.atomic
    def close_form(form):

        if form.status != (
            RegistrationForm.Status.PUBLISHED
        ):
            raise ValueError(
                "Only published registration forms "
                "can be closed."
            )

        form.status = (
            RegistrationForm.Status.CLOSED
        )

        form.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return form


class OfficialVoterDatasetService:

    @staticmethod
    @transaction.atomic
    def create_dataset(
        *,
        election,
        uploaded_by,
        file,
    ):

        if election.is_result_published:
            raise ValueError(
                "Official voter datasets cannot be uploaded "
                "after election results are published."
            )

        existing_dataset = (
            OfficialVoterDataset.objects
            .filter(election=election)
            .exists()
        )

        if existing_dataset:
            raise ValueError(
                "An official voter dataset already exists "
                "for this election."
            )

        dataset = OfficialVoterDataset.objects.create(
            election=election,
            uploaded_by=uploaded_by,
            file=file,
            original_filename=file.name,
            status=OfficialVoterDataset.Status.UPLOADED,
        )

        return dataset

    @staticmethod
    @transaction.atomic
    def delete_dataset(dataset):
        """
        Safely delete an official voter dataset.

        Deletion is blocked when:
        - Election results are already published.
        - Dataset is currently processing.
        - Any official record from this dataset has already
          been used for voter verification.

        Voter registrations and unrelated election data are
        never deleted by this operation.
        """

        if dataset.election.is_result_published:
            raise ValueError(
                "Official voter datasets cannot be deleted "
                "after election results are published."
            )

        if dataset.status == (
            OfficialVoterDataset.Status.PROCESSING
        ):
            raise ValueError(
                "This dataset is currently being processed "
                "and cannot be deleted."
            )

        verification_used = (
            dataset.records
            .filter(
                verifications__isnull=False
            )
            .exists()
        )

        matched_records_exist = (
            dataset.records
            .filter(
                is_matched=True
            )
            .exists()
        )

        if (
            verification_used
            or matched_records_exist
        ):
            raise ValueError(
                "This official voter dataset has already been "
                "used for voter verification and cannot be deleted. "
                "Deleting it could invalidate existing verification "
                "results."
            )

        file_name = (
            dataset.file.name
            if dataset.file
            else None
        )

        storage = (
            dataset.file.storage
            if dataset.file
            else None
        )

        dataset_id = str(dataset.id)

        dataset.delete()

        if file_name and storage:

            transaction.on_commit(
                lambda: storage.delete(
                    file_name
                ),
                robust=True,
            )

        return dataset_id


class DatasetProcessingService:


    @staticmethod
    def normalize_value(value):
        if pd.isna(value):
            return ""

        return str(value).strip()


    @staticmethod
    def normalize_row(row):
        return {
            str(key).strip().lower():
                DatasetProcessingService.normalize_value(
                    value
                )
            for key, value in row.items()
        }

    @staticmethod
    @transaction.atomic
    def process_dataset(dataset):

        dataset.status = OfficialVoterDataset.Status.PROCESSING
        dataset.save(update_fields=["status"])

        OfficialVoterRecord.objects.filter(
            dataset=dataset
        ).delete()

        processed = 0
        failed = 0
        seen_identifiers = set()

        try:

            filename = dataset.file.name.lower()

            if filename.endswith(".csv"):
                dataframe = pd.read_csv(dataset.file)

            else:
                dataframe = pd.read_excel(dataset.file)

            dataframe.columns = [
                column.strip().lower()
                for column in dataframe.columns
            ]

            try:
                registration_form = (
                    RegistrationForm.objects
                    .prefetch_related("fields")
                    .get(
                        election=dataset.election
                    )
                )

            except RegistrationForm.DoesNotExist:
                raise ValueError(
                    "No registration form exists "
                    "for this election."
                )

            identifier_fields = list(
                registration_form.fields.filter(
                    is_identifier=True
                ).values_list(
                    "field_key",
                    flat=True,
                )
            )

            verification_fields = list(
                registration_form.fields.filter(
                    is_verification_field=True
                ).values_list(
                    "field_key",
                    flat=True,
                )
            )

            if not identifier_fields:
                raise ValueError(
                    "The registration form does not "
                    "have any identifier fields."
                )

            required_dataset_columns = set(
                identifier_fields
                + verification_fields
            )

            missing_columns = sorted(
                required_dataset_columns
                - set(dataframe.columns)
            )

            if missing_columns:
                dataset.status = (
                    OfficialVoterDataset.Status.FAILED
                )

                dataset.error_message = (
                    "Missing required columns: "
                    + ", ".join(missing_columns)
                )

                dataset.save(
                    update_fields=[
                        "status",
                        "error_message",
                    ]
                )

                raise ValueError(
                    dataset.error_message
                )


            total_records = len(dataframe.index)

            for _, row in dataframe.iterrows():

                data = DatasetProcessingService.normalize_row(
                    row.to_dict()
                )

                identifier = tuple(
                    str(
                        data.get(field_key, "")
                    )
                    .strip()
                    .lower()
                    for field_key in identifier_fields
                )

                if any(
                    value == ""
                    for value in identifier
                ):
                    failed += 1
                    continue

                if identifier in seen_identifiers:
                    failed += 1
                    continue

                seen_identifiers.add(identifier)

                OfficialVoterRecord.objects.create(
                    dataset=dataset,
                    data=data,
                )

                processed += 1

            dataset.status = OfficialVoterDataset.Status.PROCESSED
            dataset.total_records = total_records
            dataset.processed_records = processed
            dataset.failed_records = failed
            dataset.error_message = ""

            dataset.save(
                update_fields=[
                    "status",
                    "total_records",
                    "processed_records",
                    "failed_records",
                    "error_message",
                ]
            )

            return dataset

        except Exception as exc:

            dataset.status = OfficialVoterDataset.Status.FAILED
            dataset.error_message = str(exc)

            dataset.save(
                update_fields=[
                    "status",
                    "error_message",
                ]
            )

            raise

class VoterRegistrationService:

    @staticmethod
    @transaction.atomic
    def create_registration(
        *,
        form,
        responses,
    ):

        # Serialize registration submissions for this election so
        # simultaneous requests cannot both pass the duplicate check.
        election = Election.objects.select_for_update().get(
            pk=form.election_id
        )

        # -------------------------------------------------
        # 2. Load identifier fields
        # -------------------------------------------------

        identifier_fields = list(
            form.fields.filter(
                is_identifier=True
            ).order_by(
                "display_order"
            )
        )

        # -------------------------------------------------
        # 3. Make sure identifier fields exist
        # -------------------------------------------------

        if not identifier_fields:

            raise ValueError(
                "This registration form does not "
                "have any identifier fields configured."
            )

        # -------------------------------------------------
        # 4. Build identifier signature
        # -------------------------------------------------

        identifier_values = []

        for field in identifier_fields:

            value = responses.get(
                field.field_key
            )

            if value is None:

                raise ValueError(
                    f"Identifier field "
                    f"'{field.field_key}' is required."
                )

            normalized_value = str(
                value
            ).strip().lower()

            identifier_values.append(
                normalized_value
            )

        identifier_signature = "|".join(
            identifier_values
        )

        # -------------------------------------------------
        # 5. Check existing registrations
        # -------------------------------------------------

        existing_registrations = (
            VoterRegistration.objects
            .filter(
                election=election
            )
            .prefetch_related(
                "responses__field"
            )
        )

        duplicate_identifier_found = False

        for existing_registration in (
            existing_registrations
        ):

            existing_values = {}

            for response in (
                existing_registration
                .responses
                .all()
            ):

                existing_values[
                    response.field.field_key
                ] = (
                    str(response.value)
                    .strip()
                    .lower()
                )

            existing_signature_values = []

            for field in identifier_fields:

                existing_value = (
                    existing_values.get(
                        field.field_key
                    )
                )

                if existing_value is None:
                    break

                existing_signature_values.append(
                    existing_value
                )

            else:

                existing_signature = "|".join(
                    existing_signature_values
                )

                if existing_signature == identifier_signature:
                    duplicate_identifier_found = True
                    break

        # -------------------------------------------------
        # 6. Create registration
        # -------------------------------------------------

        registration = (
            VoterRegistration.objects.create(
                election=election,
                voter=None,
                status=(
                    VoterRegistration
                    .Status
                    .PENDING
                ),
            )
        )

        # -------------------------------------------------
        # 7. Save registration responses
        # -------------------------------------------------

        fields = {
            field.field_key: field
            for field in form.fields.all()
        }

        for field_key, value in responses.items():

            field = fields[field_key]

            RegistrationResponse.objects.create(
                registration=registration,
                field=field,
                value=str(value),
            )

        # -------------------------------------------------
        # 8. Create verification record
        # -------------------------------------------------

        VoterVerification.objects.create(
            registration=registration,
            status=(
                VoterVerification.Status.REVIEW_REQUIRED
                if duplicate_identifier_found
                else VoterVerification.Status.PENDING
            ),
            method=(
                VoterVerification.Method.AUTOMATIC
                if duplicate_identifier_found
                else None
            ),
            notes=(
                "Possible duplicate registration: matching identifier "
                "information is already associated with another "
                "registration. Admin must verify the claimant's identity."
                if duplicate_identifier_found
                else ""
            ),
        )

        # Send a duplicate-review notification only after
        # the registration transaction has committed.
        if duplicate_identifier_found:

            transaction.on_commit(
                lambda registration_id=registration.pk:
                    VoterRegistrationService
                    .send_duplicate_review_notification(
                        registration_id
                    )
            )

        return registration

    @staticmethod
    def send_duplicate_review_notification(registration_id):
        """
        Send one duplicate-review notification to the email
        address stored in the matching official voter record.

        The notification is sent only when exactly one official
        record matches the registration identifiers.
        """

        try:
            with transaction.atomic():

                verification = (
                    VoterVerification.objects
                    .select_for_update()
                    .select_related(
                        "registration__election"
                    )
                    .get(
                        registration_id=registration_id
                    )
                )

                # Only notify registrations flagged as duplicates.
                if verification.status != (
                    VoterVerification.Status.REVIEW_REQUIRED
                ):
                    return

                if not (
                    verification.notes or ""
                ).startswith(
                    "Possible duplicate registration:"
                ):
                    return

                # Prevent another successful notification.
                if verification.duplicate_notification_sent_at:
                    return

                registration = verification.registration

                # Load the configured identifier fields.
                registration_form = RegistrationForm.objects.get(
                    election=registration.election
                )

                identifier_fields = list(
                    registration_form.fields.filter(
                        is_identifier=True
                    ).order_by(
                        "display_order"
                    )
                )

                if not identifier_fields:
                    logger.warning(
                        "Duplicate notification skipped: "
                        "no identifier fields configured. "
                        "Registration ID: %s",
                        registration_id,
                    )
                    return

                # Read submitted identifier values.
                responses = {
                    response.field.field_key: (
                        str(response.value).strip().lower()
                    )
                    for response in (
                        registration.responses
                        .select_related("field")
                    )
                }

                submitted_identifiers = {}

                for field in identifier_fields:

                    value = responses.get(
                        field.field_key,
                        "",
                    )

                    if not value:
                        return

                    submitted_identifiers[
                        field.field_key
                    ] = value

                # Use the latest successfully processed dataset.
                dataset = (
                    OfficialVoterDataset.objects
                    .filter(
                        election=registration.election,
                        status=(
                            OfficialVoterDataset.Status.PROCESSED
                        ),
                        processed_records__gt=0,
                    )
                    .prefetch_related("records")
                    .order_by(
                        "-processed_at",
                        "-created_at",
                    )
                    .first()
                )

                if not dataset:
                    logger.warning(
                        "Duplicate notification skipped: "
                        "no processed official dataset. "
                        "Registration ID: %s",
                        registration_id,
                    )
                    return

                # Find exact official identifier matches.
                matching_records = []

                for record in dataset.records.all():

                    record_data = record.data or {}

                    matches = all(
                        str(
                            record_data.get(
                                field_key,
                                "",
                            )
                        ).strip().lower() == submitted_value

                        for field_key, submitted_value
                        in submitted_identifiers.items()
                    )

                    if matches:
                        matching_records.append(record)

                # Never guess if the official identity is ambiguous.
                if len(matching_records) != 1:
                    logger.warning(
                        "Duplicate notification skipped: "
                        "expected exactly one official record, "
                        "found %s. Registration ID: %s",
                        len(matching_records),
                        registration_id,
                    )
                    return

                official_record = matching_records[0]

                official_email = str(
                    (official_record.data or {}).get(
                        "email",
                        "",
                    )
                ).strip()

                if not official_email:
                    logger.warning(
                        "Duplicate notification skipped: "
                        "official email is missing. "
                        "Registration ID: %s",
                        registration_id,
                    )
                    return

                try:
                    validate_email(official_email)
                except ValidationError:
                    logger.warning(
                        "Duplicate notification skipped: "
                        "official email is invalid. "
                        "Registration ID: %s",
                        registration_id,
                    )
                    return

                # Send to the official email, never the submitted email.
                EmailService.send_duplicate_review_email(
                    email=official_email,
                    election_title=registration.election.title,
                )

                # Save only after successful email delivery.
                verification.duplicate_notification_sent_at = (
                    timezone.now()
                )

                verification.save(
                    update_fields=[
                        "duplicate_notification_sent_at",
                    ]
                )

        except Exception:
            # Email failure must not undo an already-created registration.
            logger.exception(
                "Failed to send duplicate-review notification. "
                "Registration ID: %s",
                registration_id,
            )

class AutomaticVerificationService:
    """
    Automatic verification engine for voter registrations.

    Features:
    - Idempotent verification.
    - Identifier matching.
    - Supporting identity validation.
    - Duplicate identity protection.
    """

    @staticmethod
    @transaction.atomic
    def verify_registration(registration):
        # Lock the registration first. Manual approval uses the
        # same lock order to avoid conflicting verification updates.
        registration = (
            VoterRegistration.objects
            .select_for_update()
            .select_related("election")
            .get(pk=registration.pk)
        )

        election = registration.election

        verification, _ = VoterVerification.objects.get_or_create(
            registration=registration,
            defaults={
                "status": VoterVerification.Status.PENDING,
            },
        )

        # Always use the current locked verification row.
        verification = (
            VoterVerification.objects
            .select_for_update()
            .get(pk=verification.pk)
        )

        # -------------------------------------------------
        # STEP 0 — IDEMPOTENT CHECK
        # -------------------------------------------------
        if verification.status in [
            VoterVerification.Status.AUTO_VERIFIED,
            VoterVerification.Status.MANUAL_VERIFIED,
            VoterVerification.Status.REJECTED,
        ]:
            return verification

        # A registration explicitly flagged as a possible duplicate must
        # remain in the manual-review queue; do not auto-clear that flag.
        if (
            verification.status == VoterVerification.Status.REVIEW_REQUIRED
            and (verification.notes or "").startswith(
                "Possible duplicate registration:"
            )
        ):
            return verification



        dataset = (
            OfficialVoterDataset.objects.filter(
                election=election,
                status=OfficialVoterDataset.Status.PROCESSED,
                processed_records__gt=0,
            )
            .prefetch_related("records")
            .order_by("-processed_at", "-created_at")
            .first()
        )

        if not dataset:
            raise ValueError(
                "No successfully processed official voter "
                "dataset with voter records exists for this election."
            )

        # -------------------------------------------------
        # STEP 2 — GET REGISTRATION FORM
        # -------------------------------------------------
        registration_form = RegistrationForm.objects.get(
            election=election
        )

        identifier_fields = list(
            registration_form.fields.filter(
                is_identifier=True
            ).values_list(
                "field_key",
                flat=True,
            )
        )

        if not identifier_fields:
            raise ValueError(
                "No identifier fields configured for this registration form."
            )
        
        verification_fields = list(
            registration_form.fields.filter(
                is_verification_field=True
            ).values_list(
                "field_key",
                flat=True,
            )
        )


        # -------------------------------------------------
        # STEP 3 — REGISTRATION RESPONSES
        # -------------------------------------------------
        responses = {
            response.field.field_key: str(response.value).strip()
            for response in registration.responses.select_related("field")
        }

        # -------------------------------------------------
        # STEP 4 — MATCH IDENTIFIER FIELDS
        # -------------------------------------------------
        matched_record = None

        for record in dataset.records.all():
            data = record.data

            identifier_match = all(
                str(data.get(field, "")).strip().lower()
                == responses.get(field, "").strip().lower()
                for field in identifier_fields
            )

            if identifier_match:
                matched_record = record
                break

        # -------------------------------------------------
        # STEP 5 — IDENTIFIER NOT FOUND
        # -------------------------------------------------
        if matched_record is None:

            verification.status = (
                VoterVerification.Status.REVIEW_REQUIRED
            )
            verification.method = (
                VoterVerification.Method.AUTOMATIC
            )
            verification.notes = (
                "No matching voter found in official voter dataset."
            )
            verification.verified_at = timezone.now()

            verification.save(
                update_fields=[
                    "status",
                    "method",
                    "notes",
                    "verified_at",
                ]
            )

            return verification

        # -------------------------------------------------
        # STEP 6 — DUPLICATE IDENTITY CHECK
        # -------------------------------------------------
        # Lock the official record before checking whether
        # another registration has already claimed it.
        matched_record = (
            OfficialVoterRecord.objects
            .select_for_update()
            .get(pk=matched_record.pk)
        )

        duplicate = (
            VoterVerification.objects
            .filter(matched_record=matched_record)
            .exclude(registration=registration)
            .exclude(
                status=VoterVerification.Status.REJECTED
            )
            .first()
        )

        if matched_record.is_matched or duplicate:

            verification.status = (
                VoterVerification.Status.REVIEW_REQUIRED
            )
            verification.method = (
                VoterVerification.Method.AUTOMATIC
            )
            verification.notes = (
                "Possible duplicate identity claim: this official "
                "voter record is already assigned or associated "
                "with another registration. Admin must establish "
                "which claimant is the legitimate voter."
            )
            verification.verified_at = timezone.now()
            verification.matched_record = matched_record

            verification.save(
                update_fields=[
                    "status",
                    "method",
                    "matched_record",
                    "notes",
                    "verified_at",
                ]
            )

            return verification

        # -------------------------------------------------
        # STEP 7 — SUPPORTING FIELD VALIDATION
        # -------------------------------------------------
        mismatches = []

        for field in verification_fields:

            registration_value = (
                str(responses.get(field, ""))
                .strip()
                .lower()
            )

            official_value = (
                str(
                    matched_record.data.get(
                        field,
                        "",
                    )
                )
                .strip()
                .lower()
            )

            if registration_value != official_value:
                mismatches.append(field)

        if mismatches:

            verification.status = (
                VoterVerification.Status.REVIEW_REQUIRED
            )

            verification.method = (
                VoterVerification.Method.AUTOMATIC
            )

            verification.matched_record = matched_record

            verification.notes = (
                "Supporting identity mismatch: "
                + ", ".join(mismatches)
            )

            verification.verified_at = timezone.now()

            verification.save(
                update_fields=[
                    "status",
                    "method",
                    "matched_record",
                    "notes",
                    "verified_at",
                ]
            )

            return verification

        # -------------------------------------------------
        # STEP 8 — AUTO VERIFIED
        # -------------------------------------------------

        verification.status = VoterVerification.Status.AUTO_VERIFIED
        verification.method = VoterVerification.Method.AUTOMATIC
        verification.notes = "Verified using official voter dataset."
        verification.matched_record = matched_record
        verification.verified_at = timezone.now()

        verification.save(
            update_fields=[
                "status",
                "method",
                "notes",
                "matched_record",
                "verified_at",
            ]
        )

        # IMPORTANT: Registration also becomes VERIFIED
        registration.status = VoterRegistration.Status.VERIFIED
        registration.verified_at = timezone.now()
        registration.verified_by = None      # Auto verification
        registration.rejection_reason = None

        registration.save(
            update_fields=[
                "status",
                "verified_at",
                "verified_by",
                "rejection_reason",
            ]
        )

        # Mark official dataset record as consumed
        if not matched_record.is_matched:
            matched_record.is_matched = True
            matched_record.save(update_fields=["is_matched"])

        VoterActivationTokenService.schedule_issue_after_commit(
            registration.id
        )

        return verification
            

class VerificationManagementService:

    @staticmethod
    def get_registrations(
        election,
        status=None,
        registration_status=None,
        search=None,
    ):
        queryset = (
            VoterRegistration.objects.filter(
                election=election
            )
            .select_related(
                "voter",
                "verification",
            )
            .prefetch_related(
                "responses__field",
            )
            .order_by("-submitted_at")
        )

        if status:
            queryset = queryset.filter(
                verification__status=status
            )

        if registration_status:
            queryset = queryset.filter(
                status=registration_status
            )

        if search:
            queryset = queryset.filter(
                Q(voter__email__icontains=search)
                | Q(
                    responses__value__icontains=search
                )
            ).distinct()

        return queryset

    @staticmethod
    def auto_verify_registration(
        registration,
    ):
        return AutomaticVerificationService.verify_registration(
            registration
        )

    @staticmethod
    def bulk_auto_verify(
        election,
    ):
        pending = (
            VoterRegistration.objects.filter(
                election=election,
                verification__status=VoterVerification.Status.PENDING,
            )
            .select_related("verification")
        )

        stats = {
            "processed": 0,
            "auto_verified": 0,
            "review_required": 0,
            "rejected": 0,
            "already_verified": 0,
            "errors": [],
        }

        for registration in pending:
            try:
                verification = (
                    AutomaticVerificationService.verify_registration(
                        registration
                    )
                )

                stats["processed"] += 1

                if (
                    verification.status
                    == VoterVerification.Status.AUTO_VERIFIED
                ):
                    stats["auto_verified"] += 1

                elif (
                    verification.status
                    == VoterVerification.Status.REVIEW_REQUIRED
                ):
                    stats["review_required"] += 1

                elif (
                    verification.status
                    == VoterVerification.Status.REJECTED
                ):
                    stats["rejected"] += 1

            except Exception as exc:
                stats["errors"].append(
                    {
                        "registration": str(
                            registration.id
                        ),
                        "error": str(exc),
                    }
                )

        stats["already_verified"] = (
            VoterRegistration.objects.filter(
                election=election
            )
            .exclude(
                verification__status=VoterVerification.Status.PENDING
            )
            .count()
        )

        return stats

    @staticmethod
    @transaction.atomic
    def manual_approve(
        registration,
        admin,
        notes="",
    ):
        # Reload and lock the registration and verification rows so all
        # approval decisions use current database state.
        locked_registration = (
            VoterRegistration.objects
            .select_for_update()
            .select_related("election")
            .get(pk=registration.pk)
        )

        if locked_registration.election.is_result_published:
            raise ValueError(
                "Voter verification cannot be modified "
                "after election results are published."
            )

        verification = (
            VoterVerification.objects
            .select_for_update()
            .get(registration=locked_registration)
        )

        if verification.status != VoterVerification.Status.REVIEW_REQUIRED:
            raise ValueError(
                "Only registrations requiring manual review "
                "can be manually approved."
            )   


        # Prevent approval when this registration was flagged as a
        # duplicate and another registration with the same identifiers
        # has already been verified in this election.
        if (
            (verification.notes or "").startswith(
                "Possible duplicate registration:"
            )
        ):
            registration_form = RegistrationForm.objects.get(
                election=locked_registration.election
            )

            identifier_fields = list(
                registration_form.fields.filter(
                    is_identifier=True
                ).values_list(
                    "field_key",
                    flat=True,
                )
            )

            current_values = {
                response.field.field_key: str(response.value).strip().lower()
                for response in locked_registration.responses.select_related(
                    "field"
                )
            }

            verified_registrations = (
                VoterRegistration.objects
                .filter(
                    election=locked_registration.election,
                    status=VoterRegistration.Status.VERIFIED,
                )
                .exclude(pk=locked_registration.pk)
                .prefetch_related("responses__field")
            )

            for existing_registration in verified_registrations:
                existing_values = {
                    response.field.field_key: str(response.value).strip().lower()
                    for response in existing_registration.responses.all()
                }

                if identifier_fields and all(
                    current_values.get(field)
                    and current_values.get(field) == existing_values.get(field)
                    for field in identifier_fields
                ):
                    raise ValueError(
                        "Another registration with the same identity "
                        "details has already been verified for this election. "
                        "This duplicate registration cannot be approved."
                    )
        

        if verification.matched_record_id:
            matched_record = (
                OfficialVoterRecord.objects
                .select_for_update()
                .get(pk=verification.matched_record_id)
            )

            already_verified = (
                VoterVerification.objects
                .filter(
                    matched_record=matched_record,
                    status__in=[
                        VoterVerification.Status.AUTO_VERIFIED,
                        VoterVerification.Status.MANUAL_VERIFIED,
                    ],
                )
                .exclude(pk=verification.pk)
                .exists()
            )

            if matched_record.is_matched or already_verified:
                raise ValueError(
                    "This official voter record has already been "
                    "assigned to another verified registration. "
                    "Review the existing claim before approving this one."
                )

        verification.status = VoterVerification.Status.MANUAL_VERIFIED
        verification.method = VoterVerification.Method.MANUAL
        verification.notes = (
            notes.strip()
            if notes
            else "Approved after manual identity verification."
        )
        verification.verified_by = admin
        verification.verified_at = timezone.now()
        verification.save()

        locked_registration.status = VoterRegistration.Status.VERIFIED
        locked_registration.verified_by = admin
        locked_registration.verified_at = timezone.now()
        locked_registration.rejection_reason = None
        locked_registration.save(
            update_fields=[
                "status",
                "verified_by",
                "verified_at",
                "rejection_reason",
            ]
        )

        if verification.matched_record_id:
            matched_record.is_matched = True
            matched_record.save(update_fields=["is_matched"])

        VoterActivationTokenService.schedule_issue_after_commit(
            locked_registration.id
        )

        return verification


    @staticmethod
    @transaction.atomic
    def manual_reject(
        registration,
        admin,
        notes,
    ):
        if registration.election.is_result_published:
            raise ValueError(
                "Voter verification cannot be modified "
                "after election results are published."
            )

        verification = registration.verification

        if verification.status != (
            VoterVerification.Status.REVIEW_REQUIRED
        ):
            raise ValueError(
                "Only registrations requiring manual review "
                "can be manually rejected."
            )

        notes = str(
            notes or ""
        ).strip()

        if not notes:
            raise ValueError(
                "A rejection reason is required."
            )

        verification.status = (
            VoterVerification.Status.REJECTED
        )

        verification.method = (
            VoterVerification.Method.MANUAL
        )

        verification.notes = notes
        verification.verified_by = admin
        verification.verified_at = timezone.now()

        verification.save()

        registration.status = (
            VoterRegistration.Status.REJECTED
        )

        registration.rejection_reason = notes
        registration.verified_by = admin
        registration.verified_at = timezone.now()

        registration.save(
            update_fields=[
                "status",
                "rejection_reason",
                "verified_by",
                "verified_at",
            ]
        )

        return verification

    @staticmethod
    def verification_summary(
        election,
    ):
        queryset = (
            VoterVerification.objects.filter(
                registration__election=election
            )
        )

        return {
            "total_registrations": queryset.count(),
            "pending": queryset.filter(
                status=VoterVerification.Status.PENDING
            ).count(),
            "auto_verified": queryset.filter(
                status=VoterVerification.Status.AUTO_VERIFIED
            ).count(),
            "manual_verified": queryset.filter(
                status=VoterVerification.Status.MANUAL_VERIFIED
            ).count(),
            "review_required": queryset.filter(
                status=VoterVerification.Status.REVIEW_REQUIRED
            ).count(),
            "rejected": queryset.filter(
                status=VoterVerification.Status.REJECTED
            ).count(),
        }


class VoterActivationTokenService:
    TOKEN_LIFETIME_HOURS = 24
    RESEND_COOLDOWN_SECONDS = 60

    @staticmethod
    def _hash_token(raw_token):
        return hashlib.sha256(
            raw_token.encode("utf-8")
        ).hexdigest()

    @staticmethod
    def _registration_responses(registration):
        return {
            response.field.field_key: str(response.value).strip()
            for response in registration.responses.all()
        }

    @classmethod
    @transaction.atomic
    def issue_activation(cls, registration, *, send_email=True):
        registration = (
            VoterRegistration.objects
            .select_for_update()
            .select_related("verification", "election")
            .prefetch_related("responses__field")
            .get(pk=registration.pk)
        )

        if registration.voter_id:
            raise ValueError("Voter account is already activated.")

        if registration.status != VoterRegistration.Status.VERIFIED:
            raise ValueError("Only verified registrations can receive an activation link.")

        verification = getattr(registration, "verification", None)
        allowed = {
            VoterVerification.Status.AUTO_VERIFIED,
            VoterVerification.Status.MANUAL_VERIFIED,
        }
        if verification is None or verification.status not in allowed:
            raise ValueError("Voter identity is not approved for account activation.")

        responses = cls._registration_responses(registration)
        email = responses.get("email", "").strip().lower()
        first_name = responses.get("first_name", "").strip()
        if not email:
            raise ValueError("Verified registration does not contain an email address.")

        now = timezone.now()
        VoterAccountActivationToken.objects.filter(
            registration=registration,
            used_at__isnull=True,
            invalidated_at__isnull=True,
        ).update(
            invalidated_at=now,
            is_active=False,
            updated_at=now,
        )

        raw_token = secrets.token_urlsafe(32)
        token_record = VoterAccountActivationToken.objects.create(
            registration=registration,
            token_hash=cls._hash_token(raw_token),
            expires_at=now + timedelta(hours=cls.TOKEN_LIFETIME_HOURS),
        )

        if send_email:
            activation_url = (
                settings.FRONTEND_URL.rstrip("/")
                + "/activate-voter-account?token="
                + raw_token
            )
            EmailService.send_voter_activation_email(
                email=email,
                first_name=first_name or "Voter",
                election_title=registration.election.title,
                activation_url=activation_url,
                expires_hours=cls.TOKEN_LIFETIME_HOURS,
            )

        return token_record, raw_token

    @classmethod
    def schedule_issue_after_commit(cls, registration_id):
        def issue_safely():
            try:
                registration = VoterRegistration.objects.get(pk=registration_id)
                cls.issue_activation(registration, send_email=True)
            except Exception:
                # Verification is already committed. A mail/provider failure must
                # not undo a valid verification; resend is the recovery path.
                return

        transaction.on_commit(issue_safely, robust=True)

    @classmethod
    def validate_token(cls, raw_token):
        token_hash = cls._hash_token(str(raw_token or ""))
        token = (
            VoterAccountActivationToken.objects
            .select_related("registration__verification", "registration__election")
            .filter(token_hash=token_hash)
            .first()
        )
        if token is None:
            raise ValueError("Activation link is invalid.")
        if token.used_at is not None:
            raise ValueError("Activation link has already been used.")
        if token.invalidated_at is not None or not token.is_active:
            raise ValueError("Activation link is no longer valid.")
        if token.expires_at <= timezone.now():
            raise ValueError("Activation link has expired.")

        registration = token.registration
        if registration.voter_id:
            raise ValueError("Voter account has already been activated.")
        if registration.status != VoterRegistration.Status.VERIFIED:
            raise ValueError("Voter registration is not verified.")
        verification = getattr(registration, "verification", None)
        allowed = {
            VoterVerification.Status.AUTO_VERIFIED,
            VoterVerification.Status.MANUAL_VERIFIED,
        }
        if verification is None or verification.status not in allowed:
            raise ValueError("Voter identity is not approved for activation.")
        return token

    @classmethod
    @transaction.atomic
    def activate_with_token(cls, *, raw_token, password):
        token_hash = cls._hash_token(raw_token)
        token = (
            VoterAccountActivationToken.objects
            .select_for_update()
            .select_related("registration__verification")
            .get(token_hash=token_hash)
        )
        cls.validate_token(raw_token)

        registration = (
            VoterRegistration.objects
            .select_for_update()
            .prefetch_related("responses__field")
            .get(pk=token.registration_id)
        )
        responses = cls._registration_responses(registration)
        email = responses.get("email", "").strip().lower()

        user = VoterAccountActivationService.activate_account(
            registration=registration,
            responses=responses,
            email=email,
            password=password,
        )

        token.used_at = timezone.now()
        token.is_active = False
        token.save(update_fields=["used_at", "is_active", "updated_at"])

        VoterAccountActivationToken.objects.filter(
            registration=registration,
            used_at__isnull=True,
            invalidated_at__isnull=True,
        ).exclude(pk=token.pk).update(
            invalidated_at=timezone.now(),
            is_active=False,
        )
        return user, registration

    @classmethod
    def resend_activation(cls, *, registration_id, email):
        try:
            registration = (
                VoterRegistration.objects
                .select_related("verification", "election")
                .prefetch_related("responses__field")
                .get(pk=registration_id)
            )
        except (VoterRegistration.DoesNotExist, ValueError, TypeError):
            return

        responses = cls._registration_responses(registration)
        registered_email = responses.get("email", "").strip().lower()
        if registered_email != str(email or "").strip().lower():
            return
        if registration.voter_id or registration.status != VoterRegistration.Status.VERIFIED:
            return

        latest = (
            VoterAccountActivationToken.objects
            .filter(registration=registration)
            .order_by("-created_at")
            .first()
        )
        if latest and (
            timezone.now() - latest.created_at
        ).total_seconds() < cls.RESEND_COOLDOWN_SECONDS:
            return

        cls.issue_activation(registration, send_email=True)


class VoterAccountActivationService:

    @staticmethod
    @transaction.atomic
    def activate_account(
        *,
        registration,
        responses,
        email,
        password,
    ):

        if registration.voter_id:
            raise ValueError(
                "Voter account has already been activated."
            )

        if registration.status != (
            VoterRegistration.Status.VERIFIED
        ):
            raise ValueError(
                "Only verified voter registrations "
                "can activate an account."
            )

        first_name = (
            responses.get(
                "first_name",
                ""
            ).strip()
        )

        last_name = (
            responses.get(
                "last_name",
                ""
            ).strip()
        )

        mobile_number = (
            responses.get(
                "mobile_number",
                ""
            ).strip()
        )

        missing_profile_fields = []

        if not first_name:
            missing_profile_fields.append(
                "first_name"
            )

        if not last_name:
            missing_profile_fields.append(
                "last_name"
            )

        if not mobile_number:
            missing_profile_fields.append(
                "mobile_number"
            )

        if missing_profile_fields:
            raise ValueError(
                "The verified voter registration is "
                "missing required account fields: "
                + ", ".join(missing_profile_fields)
                + ". Please contact the administrator."
            )

        normalized_email = (
            email.strip().lower()
        )

        if User.objects.filter(
            email__iexact=normalized_email
        ).exists():
            raise ValueError(
                "A voter account already exists "
                "with this email."
            )

        user = User(
            first_name=first_name,
            last_name=last_name,
            email=normalized_email,
            mobile_number=mobile_number,
            role=User.Role.VOTER,
            is_verified=True,
        )


        user.set_password(password)

        user.save()

        registration.voter = user

        registration.save(
            update_fields=[
                "voter",
                "updated_at",
            ]
        )

        return user



class EligibilityEvaluationService:
    """
    Evaluates verified and activated voter registrations
    against election eligibility rules.
    """

    @staticmethod
    def get_active_rules(election):

        rules = (
            EligibilityRule.objects
            .filter(
                registration_form__election=election,
                is_active=True,
            )
            .order_by(
                "field_key",
                "created_at",
            )
        )

        if not rules.exists():
            raise ValueError(
                "No active eligibility rules are configured "
                "for this election."
            )

        return rules


    @staticmethod
    @transaction.atomic
    def evaluate_registration(
        registration
    ):

        election = registration.election

        if election.is_result_published:
            raise ValueError(
                "Eligibility cannot be changed after "
                "election results are published."
            )

        if not registration.voter:
            raise ValueError(
                "Registration has no activated voter account."
            )

        if registration.status != (
            VoterRegistration.Status.VERIFIED
        ):
            raise ValueError(
                "Only verified registrations can be evaluated."
            )

        verification = getattr(
            registration,
            "verification",
            None,
        )

        if not verification:
            raise ValueError(
                "Voter verification record was not found."
            )

        if verification.status not in [
            VoterVerification.Status.AUTO_VERIFIED,
            VoterVerification.Status.MANUAL_VERIFIED,
        ]:
            raise ValueError(
                "Only successfully verified voters "
                "can be evaluated for eligibility."
            )

        rules = (
            EligibilityEvaluationService
            .get_active_rules(
                election
            )
        )

        responses = {
            response.field.field_key:
                str(response.value).strip()
            for response
            in registration.responses
                .select_related("field")
        }

        eligible = True
        reasons = []

        for rule in rules:

            voter_value = str(
                responses.get(
                    rule.field_key,
                    ""
                )
            ).strip()

            expected = rule.expected_value

            operator = rule.operator

            if (
                operator
                == EligibilityRule.Operator.EQUALS
            ):

                expected_value = str(
                    expected
                ).strip()

                if voter_value != expected_value:

                    eligible = False

                    reasons.append(
                        f"{rule.field_key} must equal "
                        f"{expected_value}"
                    )

            elif (
                operator
                == EligibilityRule.Operator.NOT_EQUALS
            ):

                expected_value = str(
                    expected
                ).strip()

                if voter_value == expected_value:

                    eligible = False

                    reasons.append(
                        f"{rule.field_key} must not equal "
                        f"{expected_value}"
                    )

            elif (
                operator
                == EligibilityRule.Operator.IN
            ):

                allowed = [
                    str(value).strip()
                    for value in expected
                ]

                if voter_value not in allowed:

                    eligible = False

                    reasons.append(
                        f"{rule.field_key} must be one of "
                        f"{allowed}"
                    )

            elif (
                operator
                == EligibilityRule.Operator.NOT_IN
            ):

                blocked = [
                    str(value).strip()
                    for value in expected
                ]

                if voter_value in blocked:

                    eligible = False

                    reasons.append(
                        f"{rule.field_key} cannot be one of "
                        f"{blocked}"
                    )

        eligibility, _ = (
            ElectionEligibility.objects
            .get_or_create(
                election=election,
                voter=registration.voter,
            )
        )

        eligibility.status = (
            ElectionEligibility.Status.ELIGIBLE
            if eligible
            else ElectionEligibility.Status.INELIGIBLE
        )

        eligibility.reason = (
            "Matched all eligibility rules."
            if eligible
            else "; ".join(reasons)
        )

        eligibility.save(
            update_fields=[
                "status",
                "reason",
                "evaluated_at",
            ]
        )

        return eligibility


    @staticmethod
    def evaluate_all(election):

        if election.is_result_published:
            raise ValueError(
                "Eligibility cannot be changed after "
                "election results are published."
            )

        # Fail before processing anything if rules
        # have not been configured.
        EligibilityEvaluationService.get_active_rules(
            election
        )

        registrations = (
            VoterRegistration.objects
            .filter(
                election=election,
                status=VoterRegistration.Status.VERIFIED,
                voter__isnull=False,
                verification__status__in=[
                    VoterVerification.Status.AUTO_VERIFIED,
                    VoterVerification.Status.MANUAL_VERIFIED,
                ],
            )
            .select_related(
                "voter",
                "verification",
            )
            .prefetch_related(
                "responses__field"
            )
        )

        stats = {
            "processed": 0,
            "eligible": 0,
            "ineligible": 0,
            "errors": [],
        }

        for registration in registrations:

            try:

                eligibility = (
                    EligibilityEvaluationService
                    .evaluate_registration(
                        registration
                    )
                )

                stats["processed"] += 1

                if (
                    eligibility.status
                    == ElectionEligibility.Status.ELIGIBLE
                ):
                    stats["eligible"] += 1

                else:
                    stats["ineligible"] += 1

            except Exception as exc:

                stats["errors"].append(
                    {
                        "registration":
                            str(registration.id),

                        "error":
                            str(exc),
                    }
                )

        return stats


    @staticmethod
    def get_eligibility_results(
        election
    ):

        return (
            ElectionEligibility.objects
            .filter(
                election=election
            )
            .select_related(
                "voter"
            )
            .order_by(
                "voter__email"
            )
        )


    @staticmethod
    def get_eligibility_summary(
        election
    ):

        results = (
            ElectionEligibility.objects
            .filter(
                election=election
            )
        )

        verified_activated = (
            VoterRegistration.objects
            .filter(
                election=election,
                status=VoterRegistration.Status.VERIFIED,
                voter__isnull=False,
                verification__status__in=[
                    VoterVerification.Status.AUTO_VERIFIED,
                    VoterVerification.Status.MANUAL_VERIFIED,
                ],
            )
            .count()
        )

        eligible = results.filter(
            status=ElectionEligibility.Status.ELIGIBLE
        ).count()

        ineligible = results.filter(
            status=ElectionEligibility.Status.INELIGIBLE
        ).count()

        evaluated = results.count()

        return {
            "verified_activated":
                verified_activated,

            "evaluated":
                evaluated,

            "eligible":
                eligible,

            "ineligible":
                ineligible,

            "not_evaluated":
                max(
                    verified_activated
                    - evaluated,
                    0,
                ),
        }


    @staticmethod
    def get_eligible_voters(
        election
    ):

        return (
            ElectionEligibility.objects
            .filter(
                election=election,
                status=(
                    ElectionEligibility
                    .Status
                    .ELIGIBLE
                ),
            )
            .select_related(
                "voter"
            )
            .order_by(
                "voter__email"
            )
        )


    @staticmethod
    def get_voter_eligible_elections(
        voter
    ):

        return (
            Election.objects
            .filter(
                voter_eligibilities__voter=voter,
                voter_eligibilities__status=(
                    ElectionEligibility
                    .Status
                    .ELIGIBLE
                ),
                status=Election.Status.ACTIVE,
            )
            .distinct()
        )

# ============================================================
# Candidate Eligibility Evaluation Service
# ============================================================

class CandidateEligibilityEvaluationService:
    """
    Evaluates whether a verified voter is eligible to become
    a candidate for a specific position.

    Candidate eligibility is an additional layer on top of
    existing election-level voter eligibility.

    Flow:

        Verified Registration
                ↓
        ElectionEligibility = ELIGIBLE
                ↓
        CandidateEligibilityRule
                ↓
        CandidateEligibility
    """

    
    @staticmethod
    def get_active_rules(position):
        """
        Return active candidate eligibility rules for a position.
        Registration-field and dataset-field rules are both supported.
        """
        return (
            CandidateEligibilityRule.objects
            .filter(
                position=position,
                is_active=True,
            )
            .select_related(
                "registration_field",
                "registration_field__registration_form",
            )
            .order_by("created_at")
        )

    @staticmethod
    def _normalize_value(value):
        """
        Convert registration/JSON values into a predictable
        comparison representation.
        """

        if value is None:
            return ""

        if isinstance(value, bool):
            return value

        if isinstance(value, (int, float, Decimal)):
            return value

        return str(value).strip()

    @staticmethod
    def _compare_values(voter_value, expected_value):
        """
        Compare values intelligently.

        Numeric values are compared numerically.

        Other values are compared as normalized strings.

        This allows rules such as:

            age >= 18
            experience > 2
            class == "12"
            department == "IT"
        """

        voter_value = (
            CandidateEligibilityEvaluationService
            ._normalize_value(voter_value)
        )

        expected_value = (
            CandidateEligibilityEvaluationService
            ._normalize_value(expected_value)
        )

        try:
            voter_number = Decimal(
                str(voter_value).strip()
            )

            expected_number = Decimal(
                str(expected_value).strip()
            )

            return (
                voter_number,
                expected_number,
            )

        except (
            InvalidOperation,
            ValueError,
            TypeError,
        ):
            return (
                str(voter_value).strip().lower(),
                str(expected_value).strip().lower(),
            )

    @staticmethod
    def _rule_matches(
        voter_value,
        operator,
        expected_value,
    ):
        """
        Evaluate one candidate eligibility rule.
        """

        normalized_voter = (
            CandidateEligibilityEvaluationService
            ._normalize_value(voter_value)
        )

        if operator == (
            CandidateEligibilityRule.Operator.EQUALS
        ):
            return (
                str(normalized_voter).strip().lower()
                ==
                str(
                    CandidateEligibilityEvaluationService
                    ._normalize_value(expected_value)
                ).strip().lower()
            )

        if operator == (
            CandidateEligibilityRule.Operator.NOT_EQUALS
        ):
            return (
                str(normalized_voter).strip().lower()
                !=
                str(
                    CandidateEligibilityEvaluationService
                    ._normalize_value(expected_value)
                ).strip().lower()
            )

        if operator == (
            CandidateEligibilityRule.Operator.IN
        ):
            values = (
                expected_value
                if isinstance(expected_value, list)
                else [expected_value]
            )

            normalized_allowed = {
                str(
                    CandidateEligibilityEvaluationService
                    ._normalize_value(value)
                ).strip().lower()
                for value in values
            }

            return (
                str(normalized_voter)
                .strip()
                .lower()
                in normalized_allowed
            )

        if operator == (
            CandidateEligibilityRule.Operator.NOT_IN
        ):
            values = (
                expected_value
                if isinstance(expected_value, list)
                else [expected_value]
            )

            normalized_blocked = {
                str(
                    CandidateEligibilityEvaluationService
                    ._normalize_value(value)
                ).strip().lower()
                for value in values
            }

            return (
                str(normalized_voter)
                .strip()
                .lower()
                not in normalized_blocked
            )

        if operator in [
            CandidateEligibilityRule.Operator.GREATER_THAN,
            CandidateEligibilityRule.Operator.GREATER_THAN_OR_EQUAL,
            CandidateEligibilityRule.Operator.LESS_THAN,
            CandidateEligibilityRule.Operator.LESS_THAN_OR_EQUAL,
        ]:

            voter_comparable, expected_comparable = (
                CandidateEligibilityEvaluationService
                ._compare_values(
                    voter_value,
                    expected_value,
                )
            )

            if operator == (
                CandidateEligibilityRule.Operator.GREATER_THAN
            ):
                return (
                    voter_comparable
                    > expected_comparable
                )

            if operator == (
                CandidateEligibilityRule.Operator.GREATER_THAN_OR_EQUAL
            ):
                return (
                    voter_comparable
                    >= expected_comparable
                )

            if operator == (
                CandidateEligibilityRule.Operator.LESS_THAN
            ):
                return (
                    voter_comparable
                    < expected_comparable
                )

            if operator == (
                CandidateEligibilityRule.Operator.LESS_THAN_OR_EQUAL
            ):
                return (
                    voter_comparable
                    <= expected_comparable
                )

        raise ValueError(
            f"Unsupported candidate eligibility operator: "
            f"{operator}"
        )

    @staticmethod
    def _get_verified_registration(
        position,
        voter,
    ):
        """
        Get the verified registration belonging to the voter
        for the election associated with the position.
        """

        registration = (
            VoterRegistration.objects
            .filter(
                election=position.election,
                voter=voter,
                status=(
                    VoterRegistration
                    .Status
                    .VERIFIED
                ),
            )
            .select_related(
                "election",
                "voter",
                "verification",
            )
            .prefetch_related(
                "responses__field"
            )
            .first()
        )

        if not registration:
            raise ValueError(
                "No verified voter registration was found "
                "for this election."
            )

        verification = getattr(
            registration,
            "verification",
            None,
        )

        if not verification:
            raise ValueError(
                "Voter verification record was not found."
            )

        if verification.status not in [
            VoterVerification.Status.AUTO_VERIFIED,
            VoterVerification.Status.MANUAL_VERIFIED,
        ]:
            raise ValueError(
                "Only successfully verified voters can be "
                "evaluated for candidate eligibility."
            )

        return registration

    @staticmethod
    @transaction.atomic
    def evaluate(
        position,
        voter,
    ):
        """
        Evaluate candidate eligibility for one voter and one
        position.

        Existing election-level eligibility must already be
        ELIGIBLE.

        If no candidate-specific rules are configured for the
        position, the voter remains eligible based on the
        existing election eligibility.
        """

        election = position.election

        if election.is_result_published:
            raise ValueError(
                "Candidate eligibility cannot be changed "
                "after election results are published."
            )

        if not voter:
            raise ValueError(
                "A voter account is required."
            )

        registration = (
            CandidateEligibilityEvaluationService
            ._get_verified_registration(
                position=position,
                voter=voter,
            )
        )

        election_eligibility = (
            ElectionEligibility.objects
            .filter(
                election=election,
                voter=voter,
                status=(
                    ElectionEligibility
                    .Status
                    .ELIGIBLE
                ),
            )
            .first()
        )

        if not election_eligibility:
            eligibility, _ = (
                CandidateEligibility.objects
                .update_or_create(
                    position=position,
                    voter=voter,
                    defaults={
                        "status": (
                            CandidateEligibility
                            .Status
                            .INELIGIBLE
                        ),
                        "reason": (
                            "Voter is not eligible "
                            "for this election."
                        ),
                    },
                )
            )

            return eligibility

        rules = list(
            CandidateEligibilityEvaluationService
            .get_active_rules(position)
        )

        # No candidate-specific rules means that there is
        # no additional restriction beyond election eligibility.
        if not rules:

            eligibility, _ = (
                CandidateEligibility.objects
                .update_or_create(
                    position=position,
                    voter=voter,
                    defaults={
                        "status": (
                            CandidateEligibility
                            .Status
                            .ELIGIBLE
                        ),
                        "reason": (
                            "No candidate-specific "
                            "eligibility rules are configured. "
                            "Election eligibility applies."
                        ),
                    },
                )
            )

            return eligibility

        
        responses = {
            response.field.field_key: response.value
            for response in registration.responses.select_related("field")
        }

        verification = registration.verification
        matched_record = verification.matched_record
        dataset_values = (
            matched_record.data
            if matched_record and isinstance(matched_record.data, dict)
            else {}
        )

        eligible = True
        review_needed = False
        reasons = []

        for rule in rules:
            if (
                rule.data_source
                == CandidateEligibilityRule.DataSource.REGISTRATION
            ):
                field = rule.registration_field

                if not field:
                    review_needed = True
                    reasons.append(
                        "A registration-based eligibility rule "
                        "has no registration field configured."
                    )
                    continue

                if field.registration_form.election_id != election.id:
                    review_needed = True
                    reasons.append(
                        f"Registration field '{field.field_key}' "
                        "belongs to a different election."
                    )
                    continue

                voter_value = responses.get(field.field_key, "")
                field_label = field.label or field.field_key

            elif (
                rule.data_source
                == CandidateEligibilityRule.DataSource.OFFICIAL_DATASET
            ):
                dataset_key = (rule.dataset_field_key or "").strip()

                if not dataset_key:
                    review_needed = True
                    reasons.append(
                        "An official-dataset eligibility rule has "
                        "no dataset column configured."
                    )
                    continue

                if not matched_record:
                    review_needed = True
                    reasons.append(
                        f"Cannot verify official dataset field "
                        f"'{dataset_key}': no matched official record "
                        "is linked to this registration."
                    )
                    continue

                if dataset_key not in dataset_values:
                    review_needed = True
                    reasons.append(
                        f"Official dataset field '{dataset_key}' "
                        "is missing from the matched record."
                    )
                    continue

                voter_value = dataset_values[dataset_key]
                field_label = dataset_key

            else:
                review_needed = True
                reasons.append(
                    "The eligibility rule uses an unsupported data source."
                )
                continue

            try:
                matched = (
                    CandidateEligibilityEvaluationService._rule_matches(
                        voter_value=voter_value,
                        operator=rule.operator,
                        expected_value=rule.expected_value,
                    )
                )
            except (
                InvalidOperation,
                TypeError,
                ValueError,
            ) as exc:
                review_needed = True
                reasons.append(
                    f"Could not evaluate field '{field_label}': {exc}"
                )
                continue

            if not matched:
                eligible = False
                reasons.append(
                    f"'{field_label}' does not satisfy "
                    f"candidate eligibility rule {rule.operator}."
                )

        if review_needed:
            eligibility, _ = CandidateEligibility.objects.update_or_create(
                position=position,
                voter=voter,
                defaults={
                    "status": CandidateEligibility.Status.REVIEW_NEEDED,
                    "reason": "; ".join(reasons),
                },
            )
            return eligibility

        eligibility, _ = (
            CandidateEligibility.objects
            .update_or_create(
                position=position,
                voter=voter,
                defaults={
                    "status": (
                        CandidateEligibility
                        .Status
                        .ELIGIBLE
                        if eligible
                        else
                        CandidateEligibility
                        .Status
                        .INELIGIBLE
                    ),
                    "reason": (
                        "Matched all candidate eligibility "
                        "rules."
                        if eligible
                        else
                        "; ".join(reasons)
                    ),
                },
            )
        )

        return eligibility

    @staticmethod
    @transaction.atomic
    def evaluate_all(position):
        """
        Evaluate all verified and election-eligible voters
        for a specific position.
        """

        if position.election.is_result_published:
            raise ValueError(
                "Candidate eligibility cannot be changed "
                "after election results are published."
            )

        voters = (
            ElectionEligibility.objects
            .filter(
                election=position.election,
                status=(
                    ElectionEligibility
                    .Status
                    .ELIGIBLE
                ),
            )
            .select_related(
                "voter"
            )
            .order_by(
                "voter__email"
            )
        )

        stats = {
            "processed": 0,
            "eligible": 0,
            "ineligible": 0,
            "errors": [],
        }

        for election_eligibility in voters:

            voter = election_eligibility.voter

            try:

                eligibility = (
                    CandidateEligibilityEvaluationService
                    .evaluate(
                        position=position,
                        voter=voter,
                    )
                )

                stats["processed"] += 1

                if (
                    eligibility.status
                    ==
                    CandidateEligibility
                    .Status
                    .ELIGIBLE
                ):
                    stats["eligible"] += 1

                else:
                    stats["ineligible"] += 1

            except Exception as exc:

                stats["errors"].append(
                    {
                        "voter": str(
                            voter.id
                        ),
                        "error": str(exc),
                    }
                )

        return stats

    @staticmethod
    def get_eligible_voters(position):
        """
        Return voters who are eligible to nominate themselves
        for the specified position.
        """

        return (
            CandidateEligibility.objects
            .filter(
                position=position,
                status=(
                    CandidateEligibility
                    .Status
                    .ELIGIBLE
                ),
            )
            .select_related(
                "voter",
                "position",
            )
            .order_by(
                "voter__email"
            )
        )