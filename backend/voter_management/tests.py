
from datetime import timedelta
import hashlib

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from organizations.models import Organization
from elections.models import Election

from .models import (
    RegistrationForm,
    RegistrationField,
    RegistrationResponse,
    VoterRegistration,
    VoterVerification,
    OfficialVoterDataset,
    OfficialVoterRecord,
    VoterAccountActivationToken,
)

from .services import (
    VoterRegistrationService,
    AutomaticVerificationService,
    VerificationManagementService,
    VoterActivationTokenService,
)

User = get_user_model()

class VoterRegistrationSecurityTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user(
            email="admin@test.com",
            password="TestAdmin@123",
            first_name="Admin",
            last_name="User",
            mobile_number="9999999999",
            role="ADMIN",
        )

        cls.organization = Organization.objects.create(
            name="Test Organization",
        )

        cls.election = Election.objects.create(
            title="Test Election",
            description="Election for automated tests",
            start_date=timezone.now() - timedelta(days=1),
            end_date=timezone.now() + timedelta(days=10),
            organization=cls.organization,
            created_by=cls.admin,
        )

        cls.form = RegistrationForm.objects.create(
            election=cls.election,
            title="Voter Registration Form",
            created_by=cls.admin,
            status=RegistrationForm.Status.PUBLISHED,
        )

        cls.fields = {}

        field_definitions = [
            ("first_name", "First Name", RegistrationField.FieldType.TEXT, False, False),
            ("last_name", "Last Name", RegistrationField.FieldType.TEXT, False, False),
            ("email", "Email", RegistrationField.FieldType.EMAIL, False, False),
            ("mobile_number", "Mobile Number", RegistrationField.FieldType.PHONE, False, False),
            ("student_id", "Student ID", RegistrationField.FieldType.TEXT, True, False),
            ("class", "Class", RegistrationField.FieldType.TEXT, False, True),
        ]

        for index, definition in enumerate(field_definitions):
            key, label, field_type, is_identifier, is_verification = definition

            cls.fields[key] = RegistrationField.objects.create(
                registration_form=cls.form,
                field_key=key,
                label=label,
                field_type=field_type,
                is_required=True,
                is_identifier=is_identifier,
                is_verification_field=is_verification,
                display_order=index,
            )

        cls.dataset = OfficialVoterDataset.objects.create(
            election=cls.election,
            uploaded_by=cls.admin,
            original_filename="official_voters.csv",
            status=OfficialVoterDataset.Status.PROCESSED,
            total_records=1,
            processed_records=1,
            failed_records=0,
        )

    def registration_data(self, student_id="STU001", class_name="12"):
        return {
            "first_name": "Raj",
            "last_name": "Agrawal",
            "email": f"{student_id.lower()}@test.com",
            "mobile_number": "9876543210",
            "student_id": student_id,
            "class": class_name,
        }

    def create_registration(self, student_id="STU001", class_name="12"):
        return VoterRegistrationService.create_registration(
            form=self.form,
            responses=self.registration_data(
                student_id=student_id,
                class_name=class_name,
            ),
        )

    def create_official_record(self, student_id="STU001", class_name="12"):
        return OfficialVoterRecord.objects.create(
            dataset=self.dataset,
            data={
                "student_id": student_id,
                "class": class_name,
            },
        )

    def create_activation_token(self, registration, raw_token="test-token"):
        token_hash = hashlib.sha256(
            raw_token.encode("utf-8")
        ).hexdigest()

        token = VoterAccountActivationToken.objects.create(
            registration=registration,
            token_hash=token_hash,
            expires_at=timezone.now() + timedelta(hours=24),
        )

        return token, raw_token

    def test_new_registration_starts_pending(self):
        registration = self.create_registration()

        self.assertEqual(
            registration.status,
            VoterRegistration.Status.PENDING,
        )

        self.assertIsNone(registration.voter)

        self.assertEqual(
            registration.verification.status,
            VoterVerification.Status.PENDING,
        )

    def test_duplicate_identifier_requires_manual_review(self):
        first = self.create_registration("STU001")

        second = self.create_registration(
            student_id="STU001",
        )

        self.assertEqual(
            first.verification.status,
            VoterVerification.Status.PENDING,
        )

        self.assertEqual(
            second.verification.status,
            VoterVerification.Status.REVIEW_REQUIRED,
        )

        self.assertTrue(
            second.verification.notes.startswith(
                "Possible duplicate registration:"
            )
        )

    def test_repeated_auto_verification_does_not_clear_duplicate_flag(self):
        self.create_registration("STU001")

        duplicate = self.create_registration("STU001")

        verification = AutomaticVerificationService.verify_registration(
            duplicate
        )

        verification.refresh_from_db()

        self.assertEqual(
            verification.status,
            VoterVerification.Status.REVIEW_REQUIRED,
        )

        self.assertTrue(
            verification.notes.startswith(
                "Possible duplicate registration:"
            )
        )

    def test_valid_official_record_auto_verifies_registration(self):
        self.create_official_record(
            student_id="STU002",
            class_name="12",
        )

        registration = self.create_registration(
            student_id="STU002",
            class_name="12",
        )

        verification = AutomaticVerificationService.verify_registration(
            registration
        )

        registration.refresh_from_db()

        self.assertEqual(
            verification.status,
            VoterVerification.Status.AUTO_VERIFIED,
        )

        self.assertEqual(
            registration.status,
            VoterRegistration.Status.VERIFIED,
        )

        self.assertTrue(
            verification.matched_record.is_matched
        )

    def test_supporting_identity_mismatch_requires_review(self):
        self.create_official_record(
            student_id="STU003",
            class_name="11",
        )

        registration = self.create_registration(
            student_id="STU003",
            class_name="12",
        )

        verification = AutomaticVerificationService.verify_registration(
            registration
        )

        registration.refresh_from_db()

        self.assertEqual(
            verification.status,
            VoterVerification.Status.REVIEW_REQUIRED,
        )

        self.assertIn(
            "Supporting identity mismatch",
            verification.notes,
        )

        self.assertEqual(
            registration.status,
            VoterRegistration.Status.PENDING,
        )

    def test_already_claimed_official_record_cannot_be_manually_approved(self):
        record = self.create_official_record(
            student_id="STU004",
            class_name="12",
        )

        first = self.create_registration("STU004")

        first.verification.status = (
            VoterVerification.Status.AUTO_VERIFIED
        )
        first.verification.matched_record = record
        first.verification.save()

        record.is_matched = True
        record.save()

        second = self.create_registration("STU005")

        second.verification.status = (
            VoterVerification.Status.REVIEW_REQUIRED
        )
        second.verification.matched_record = record
        second.verification.save()

        with self.assertRaises(ValueError):
            VerificationManagementService.manual_approve(
                second,
                self.admin,
                notes="Manual identity review",
            )

        second.refresh_from_db()

        self.assertEqual(
            second.verification.status,
            VoterVerification.Status.REVIEW_REQUIRED,
        )

    def test_legitimate_registration_can_be_manually_approved(self):
        record = self.create_official_record(
            student_id="STU006",
            class_name="12",
        )

        registration = self.create_registration("STU006")

        registration.verification.status = (
            VoterVerification.Status.REVIEW_REQUIRED
        )
        registration.verification.matched_record = record
        registration.verification.save()

        verification = VerificationManagementService.manual_approve(
            registration,
            self.admin,
            notes="Identity manually verified",
        )

        registration.refresh_from_db()
        record.refresh_from_db()

        self.assertEqual(
            verification.status,
            VoterVerification.Status.MANUAL_VERIFIED,
        )

        self.assertEqual(
            registration.status,
            VoterRegistration.Status.VERIFIED,
        )

        self.assertTrue(record.is_matched)

    def test_unverified_registration_cannot_receive_activation_token(self):
        registration = self.create_registration("STU007")

        with self.assertRaises(ValueError):
            VoterActivationTokenService.issue_activation(
                registration,
                send_email=False,
            )

        self.assertFalse(
            VoterAccountActivationToken.objects.filter(
                registration=registration
            ).exists()
        )

    def test_expired_activation_token_is_rejected(self):
        registration = self.create_registration("STU008")

        registration.status = VoterRegistration.Status.VERIFIED
        registration.save()

        registration.verification.status = (
            VoterVerification.Status.AUTO_VERIFIED
        )
        registration.verification.save()

        token, raw_token = self.create_activation_token(registration)

        token.expires_at = timezone.now() - timedelta(hours=1)
        token.save()

        with self.assertRaisesRegex(ValueError, "expired"):
            VoterActivationTokenService.validate_token(raw_token)

    def test_used_activation_token_is_rejected(self):
        registration = self.create_registration("STU009")

        registration.status = VoterRegistration.Status.VERIFIED
        registration.save()

        registration.verification.status = (
            VoterVerification.Status.AUTO_VERIFIED
        )
        registration.verification.save()

        token, raw_token = self.create_activation_token(registration)

        token.used_at = timezone.now()
        token.is_active = False
        token.save()

        with self.assertRaisesRegex(ValueError, "already been used"):
            VoterActivationTokenService.validate_token(raw_token)

    def test_invalidated_activation_token_is_rejected(self):
        registration = self.create_registration("STU010")

        registration.status = VoterRegistration.Status.VERIFIED
        registration.save()

        registration.verification.status = (
            VoterVerification.Status.AUTO_VERIFIED
        )
        registration.verification.save()

        token, raw_token = self.create_activation_token(registration)

        token.invalidated_at = timezone.now()
        token.is_active = False
        token.save()

        with self.assertRaisesRegex(ValueError, "no longer valid"):
            VoterActivationTokenService.validate_token(raw_token)

    def test_unknown_activation_token_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "invalid"):
            VoterActivationTokenService.validate_token(
                "unknown-activation-token"
            )