from django.utils import timezone
from django.db.models import Count, Q
from django.db import transaction
import pandas as pd
from accounts.models import User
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
class RegistrationFormService:

    REQUIRED_ACCOUNT_FIELDS = {
        "first_name": RegistrationField.FieldType.TEXT,
        "last_name": RegistrationField.FieldType.TEXT,
        "email": RegistrationField.FieldType.EMAIL,
        "mobile_number": RegistrationField.FieldType.PHONE,
    }

    # REQUIRED_SYSTEM_FIELDS = {
    #     "first_name": RegistrationField.FieldType.TEXT,
    #     "last_name": RegistrationField.FieldType.TEXT,
    #     "date_of_birth": RegistrationField.FieldType.DATE,
    #     "class": RegistrationField.FieldType.TEXT,
    #     "section": RegistrationField.FieldType.TEXT,
    #     "roll_number": RegistrationField.FieldType.TEXT,
    #     "email": RegistrationField.FieldType.EMAIL,
    #     "mobile_number": RegistrationField.FieldType.PHONE,
    # }

    # REQUIRED_IDENTIFIER_FIELDS = {
    #     "class",
    #     "section",
    #     "roll_number",
    # }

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

        # RegistrationFormService.validate_system_fields(
        #     form
        # )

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

    # @staticmethod
    # def validate_system_fields(form):
    #     fields = {
    #         field.field_key: field
    #         for field in form.fields.all()
    #     }

    #     missing_fields = [
    #         field_key
    #         for field_key
    #         in RegistrationFormService.REQUIRED_SYSTEM_FIELDS
    #         if field_key not in fields
    #     ]

    #     if missing_fields:
    #         raise ValueError(
    #             "Registration form is missing required "
    #             "system fields: "
    #             + ", ".join(missing_fields)
    #             + "."
    #         )

    #     invalid_types = []

    #     for field_key, expected_type in (
    #         RegistrationFormService
    #         .REQUIRED_SYSTEM_FIELDS
    #         .items()
    #     ):
    #         field = fields[field_key]

    #         if field.field_type != expected_type:
    #             invalid_types.append(
    #                 f"{field_key} must use "
    #                 f"{expected_type} field type"
    #             )

    #     if invalid_types:
    #         raise ValueError(
    #             "Invalid system field configuration: "
    #             + "; ".join(invalid_types)
    #             + "."
    #         )

    #     optional_fields = [
    #         field_key
    #         for field_key in (
    #             RegistrationFormService
    #             .REQUIRED_SYSTEM_FIELDS
    #         )
    #         if not fields[field_key].is_required
    #     ]

    #     if optional_fields:
    #         raise ValueError(
    #             "Required system fields must be marked "
    #             "as required: "
    #             + ", ".join(optional_fields)
    #             + "."
    #         )

    #     missing_identifiers = [
    #         field_key
    #         for field_key in (
    #             RegistrationFormService
    #             .REQUIRED_IDENTIFIER_FIELDS
    #         )
    #         if not fields[field_key].is_identifier
    #     ]

    #     if missing_identifiers:
    #         raise ValueError(
    #             "These voter identity fields must be marked "
    #             "as identifier fields: "
    #             + ", ".join(missing_identifiers)
    #             + "."
    #         )

    #     return True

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

    # REQUIRED_COLUMNS = [
    #     "first_name",
    #     "last_name",
    #     "date_of_birth",
    #     "class",
    #     "section",
    #     "roll_number",
    #     "email",
    #     "mobile_number",
    # ]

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

            # missing_columns = [
            #     column
            #     for column in DatasetProcessingService.REQUIRED_COLUMNS
            #     if column not in dataframe.columns
            # ]

            # if missing_columns:

            #     dataset.status = OfficialVoterDataset.Status.FAILED
            #     dataset.error_message = (
            #         f"Missing required columns: {', '.join(missing_columns)}"
            #     )
            #     dataset.save(
            #         update_fields=[
            #             "status",
            #             "error_message",
            #         ]
            #     )

            #     raise ValueError(dataset.error_message)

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

        election = form.election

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

                if (
                    existing_signature
                    == identifier_signature
                ):

                    raise ValueError(
                        "A voter with the same "
                        "identifier information has "
                        "already registered for this "
                        "election."
                    )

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
                VoterVerification
                .Status
                .PENDING
            ),
        )

        return registration



class AutomaticVerificationService:
    """
    Automatic verification engine for voter registrations.

    Features:
    - Idempotent verification.
    - Identifier matching.
    - Supporting identity validation.
    - Duplicate identity protection.
    """

    # SUPPORTING_FIELDS = [
    #     "first_name",
    #     "last_name",
    #     "date_of_birth",
    # ]

    @staticmethod
    def verify_registration(registration):
        election = registration.election

        verification, _ = VoterVerification.objects.get_or_create(
            registration=registration,
            defaults={
                "status": VoterVerification.Status.PENDING,
            },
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

        # -------------------------------------------------
        # STEP 1 — GET PROCESSED DATASET
        # -------------------------------------------------
        # dataset = (
        #     OfficialVoterDataset.objects.filter(
        #         election=election,
        #         status=OfficialVoterDataset.Status.PROCESSED,
        #     )
        #     .prefetch_related("records")
        #     .first()
        # )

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
        duplicate = (
            VoterVerification.objects.filter(
                matched_record=matched_record
            )
            .exclude(registration=registration)
            .exclude(
                status=VoterVerification.Status.REJECTED
            )
            .first()
        )

        if duplicate:

            verification.status = (
                VoterVerification.Status.REJECTED
            )
            verification.method = (
                VoterVerification.Method.AUTOMATIC
            )
            verification.notes = (
                "Official voter record has already been used by another registration."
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
                "can be manually approved."
            )

        verification.status = (
            VoterVerification.Status.MANUAL_VERIFIED
        )

        verification.method = (
            VoterVerification.Method.MANUAL
        )

        verification.notes = (
            notes.strip()
            if notes
            else "Approved after manual verification."
        )

        verification.verified_by = admin
        verification.verified_at = timezone.now()

        verification.save()

        registration.status = (
            VoterRegistration.Status.VERIFIED
        )

        registration.verified_by = admin
        registration.verified_at = timezone.now()
        registration.rejection_reason = None

        registration.save(
            update_fields=[
                "status",
                "verified_by",
                "verified_at",
                "rejection_reason",
            ]
        )

        if (
            verification.matched_record
            and not verification.matched_record.is_matched
        ):
            verification.matched_record.is_matched = True

            verification.matched_record.save(
                update_fields=[
                    "is_matched"
                ]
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

        # Your User model also had student_id in the
        # latest accounts implementation. Populate it
        # when that field exists.
        user_field_names = {
            field.name
            for field in User._meta.fields
        }

        if "student_id" in user_field_names:

            student_id = (
                responses.get("student_id")
                or responses.get("roll_number")
                or ""
            )

            student_id = str(
                student_id
            ).strip()

            if student_id:
                user.student_id = student_id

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


# class EligibilityEvaluationService:
#     """
#     Evaluates verified voter registrations against election eligibility rules.
#     """

#     @staticmethod
#     def evaluate_registration(registration):
#         election = registration.election

#         if not registration.voter:
#             raise ValueError(
#                 "Registration has no activated voter account."
#             )

#         if registration.status != VoterRegistration.Status.VERIFIED:
#             raise ValueError(
#                 "Only verified registrations can be evaluated."
#             )

#         rules = EligibilityRule.objects.filter(
#             registration_form__election=election,
#             is_active=True,
#         )

#         responses = {
#             response.field.field_key: str(response.value).strip()
#             for response in registration.responses.select_related("field")
#         }

#         eligible = True
#         reasons = []

#         for rule in rules:
#             voter_value = responses.get(rule.field_key, "").strip()

#             expected = rule.expected_value

#             operator = rule.operator

#             if operator == EligibilityRule.Operator.EQUALS:
#                 if voter_value != str(expected):
#                     eligible = False
#                     reasons.append(
#                         f"{rule.field_key} must equal {expected}"
#                     )

#             elif operator == EligibilityRule.Operator.NOT_EQUALS:
#                 if voter_value == str(expected):
#                     eligible = False
#                     reasons.append(
#                         f"{rule.field_key} must not equal {expected}"
#                     )

#             elif operator == EligibilityRule.Operator.IN:
#                 allowed = [str(v).strip() for v in expected]
#                 if voter_value not in allowed:
#                     eligible = False
#                     reasons.append(
#                         f"{rule.field_key} must be one of {allowed}"
#                     )

#             elif operator == EligibilityRule.Operator.NOT_IN:
#                 blocked = [str(v).strip() for v in expected]
#                 if voter_value in blocked:
#                     eligible = False
#                     reasons.append(
#                         f"{rule.field_key} cannot be one of {blocked}"
#                     )

#         eligibility, _ = ElectionEligibility.objects.get_or_create(
#             election=election,
#             voter=registration.voter,
#         )

#         eligibility.status = (
#             ElectionEligibility.Status.ELIGIBLE
#             if eligible
#             else ElectionEligibility.Status.INELIGIBLE
#         )

#         eligibility.reason = (
#             "Matched all eligibility rules."
#             if eligible
#             else "; ".join(reasons)
#         )

#         eligibility.save(
#             update_fields=[
#                 "status",
#                 "reason",
#                 "evaluated_at",
#             ]
#         )

#         return eligibility

#     @staticmethod
#     def evaluate_all(election):
#         registrations = (
#             VoterRegistration.objects.filter(
#                 election=election,
#                 status=VoterRegistration.Status.VERIFIED,
#             )
#             .select_related("voter")
#             .prefetch_related("responses__field")
#         )

#         stats = {
#             "processed": 0,
#             "eligible": 0,
#             "ineligible": 0,
#             "errors": [],
#         }

#         for registration in registrations:
#             try:
#                 eligibility = EligibilityEvaluationService.evaluate_registration(
#                     registration
#                 )

#                 stats["processed"] += 1

#                 if (
#                     eligibility.status
#                     == ElectionEligibility.Status.ELIGIBLE
#                 ):
#                     stats["eligible"] += 1
#                 else:
#                     stats["ineligible"] += 1

#             except Exception as exc:
#                 stats["errors"].append(
#                     {
#                         "registration": str(registration.id),
#                         "error": str(exc),
#                     }
#                 )

#         return stats

#     @staticmethod
#     def get_eligible_voters(election):
#         return (
#             ElectionEligibility.objects.filter(
#                 election=election,
#                 status=ElectionEligibility.Status.ELIGIBLE,
#             )
#             .select_related("voter")
#             .order_by("voter__email")
#         )

#     @staticmethod
#     def get_voter_eligible_elections(voter):
#         return Election.objects.filter(
#             voter_eligibilities__voter=voter,
#             voter_eligibilities__status=ElectionEligibility.Status.ELIGIBLE,
#             status=Election.Status.ACTIVE,
#         ).distinct()