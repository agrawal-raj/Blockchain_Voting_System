from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import RegistrationForm, VoterRegistration, OfficialVoterDataset
from .serializers import ElectionEligibilitySerializer, EligibilityEvaluationResultSerializer, RegistrationFormSerializer, VoterRegistrationListSerializer, VoterRegistrationSerializer, OfficialVoterDatasetSerializer, VerificationSummarySerializer
from .services import EligibilityEvaluationService, RegistrationFormService, VerificationManagementService, VoterRegistrationService, OfficialVoterDatasetService, DatasetProcessingService
from elections.models import Election

class IsAdminUser:

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role
            == request.user.Role.ADMIN
        )


class RegistrationFormListCreateView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        forms = (
            RegistrationForm.objects
            .select_related(
                "election",
                "created_by",
            )
            .prefetch_related("fields")
            .order_by("-created_at")
        )

        serializer = RegistrationFormSerializer(
            forms,
            many=True,
        )

        return Response(
            serializer.data
        )

    def post(self, request):

        serializer = RegistrationFormSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        election = serializer.validated_data[
            "election"
        ]

        if RegistrationForm.objects.filter(
            election=election
        ).exists():

            return Response(
                {
                    "success": False,
                    "message": (
                        "A registration form already "
                        "exists for this election."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        validated_data = serializer.validated_data.copy()

        fields = validated_data.pop(
            "fields",
            []
        )

        election = validated_data.pop(
            "election"
        )

        form = RegistrationFormService.create_form(
            election=election,
            created_by=request.user,
            fields=fields,
            **validated_data,
        )

        return Response(
            RegistrationFormSerializer(form).data,
            status=status.HTTP_201_CREATED,
        )



class RegistrationFormDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_object(self, pk):

        return (
            RegistrationForm.objects
            .select_related(
                "election",
                "created_by",
            )
            .prefetch_related("fields")
            .get(pk=pk)
        )

    def get(self, request, pk):

        try:
            form = self.get_object(pk)
        except RegistrationForm.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Registration form not found."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = RegistrationFormSerializer(
            form
        )

        return Response(
            serializer.data
        )

    def put(self, request, pk):

        try:
            form = self.get_object(pk)
        except RegistrationForm.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Registration form not found."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = RegistrationFormSerializer(
            form,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        fields = serializer.validated_data.pop(
            "fields",
            None
        )

        try:

            form = RegistrationFormService.update_form(
                form=form,
                fields=fields,
                **serializer.validated_data,
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            RegistrationFormSerializer(form).data
        )


class RegistrationFormPublishView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        try:

            form = RegistrationForm.objects.get(
                pk=pk
            )

        except RegistrationForm.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Registration form not found."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:

            form = (
                RegistrationFormService
                .publish_form(form)
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            RegistrationFormSerializer(form).data
        )


class RegistrationFormCloseView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        try:

            form = RegistrationForm.objects.get(
                pk=pk
            )

        except RegistrationForm.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Registration form not found."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:

            form = (
                RegistrationFormService
                .close_form(form)
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            RegistrationFormSerializer(form).data
        )

class ElectionRegistrationListView(APIView):
    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, election_id):
        election = get_object_or_404(
            Election,
            id=election_id,
        )

        registrations = VerificationManagementService.get_registrations(
            election=election,
            status=request.query_params.get("status"),
            search=request.query_params.get("search"),
        )

        serializer = VoterRegistrationListSerializer(
            registrations,
            many=True,
        )

        return Response(
            {
                "count": registrations.count(),
                "results": serializer.data,
            }
        )


class RegistrationAutoVerifyView(APIView):
    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, registration_id):
        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        verification = VerificationManagementService.auto_verify_registration(
            registration
        )

        return Response(
            {
                "success": True,
                "registration_id": registration.id,
                "verification_status": verification.status,
                "verification_method": verification.method,
                "notes": verification.notes,
            }
        )


class ElectionBulkAutoVerifyView(APIView):
    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, election_id):
        election = get_object_or_404(
            Election,
            id=election_id,
        )

        stats = VerificationManagementService.bulk_auto_verify(
            election
        )

        return Response(
            {
                "success": True,
                "election": election.title,
                **stats,
            }
        )


class RegistrationApproveRejectView(APIView):
    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, registration_id):
        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        action = request.data.get("action")
        notes = request.data.get("notes", "")

        if action == "approve":
            verification = VerificationManagementService.manual_approve(
                registration,
                request.user,
                notes,
            )

        elif action == "reject":
            verification = VerificationManagementService.manual_reject(
                registration,
                request.user,
                notes,
            )

        else:
            return Response(
                {
                    "success": False,
                    "message": "Invalid action.",
                },
                status=400,
            )

        return Response(
            {
                "success": True,
                "verification_status": verification.status,
                "notes": verification.notes,
            }
        )


class VerificationSummaryView(APIView):
    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, election_id):
        election = get_object_or_404(
            Election,
            id=election_id,
        )

        summary = VerificationManagementService.verification_summary(
            election
        )

        serializer = VerificationSummarySerializer(
            summary
        )

        return Response(serializer.data)



class VoterRegistrationCreateView(APIView):

    permission_classes = []

    def post(self, request):

        serializer = VoterRegistrationSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        form = RegistrationForm.objects.prefetch_related(
            "fields"
        ).get(
            pk=serializer.validated_data[
                "registration_form"
            ]
        )

        responses = serializer.validated_data[
            "responses"
        ]

        try:

            registration = (
                VoterRegistrationService
                .create_registration(
                    form=form,
                    responses=responses,
                )
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "success": True,
                "message": (
                    "Registration submitted "
                    "successfully."
                ),
                "registration_id": str(
                    registration.id
                ),
                "election": str(
                    registration.election_id
                ),
                "status": registration.status,
                "verification_status": (
                    registration
                    .verification
                    .status
                ),
            },
            status=status.HTTP_201_CREATED,
        )


class PublicRegistrationFormView(APIView):

    permission_classes = []

    def get(self, request, pk):

        try:
            form = (
                RegistrationForm.objects
                .prefetch_related("fields")
                .get(
                    pk=pk,
                    status=RegistrationForm.Status.PUBLISHED,
                )
            )

        except RegistrationForm.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Registration form is not available."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = RegistrationFormSerializer(form)

        data = serializer.data

        # Remove internal/admin-only information
        data.pop("created_by", None)

        for field in data.get("fields", []):
            field.pop("is_identifier", None)

        return Response(data)


class OfficialVoterDatasetListCreateView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        datasets = (
            OfficialVoterDataset.objects
            .select_related(
                "election",
                "uploaded_by",
            )
            .order_by("-created_at")
        )

        serializer = OfficialVoterDatasetSerializer(
            datasets,
            many=True,
        )

        return Response(
            serializer.data
        )

    def post(self, request):

        serializer = OfficialVoterDatasetSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        election = serializer.validated_data[
            "election"
        ]

        file = serializer.validated_data[
            "file"
        ]

        try:

            dataset = (
                OfficialVoterDatasetService
                .create_dataset(
                    election=election,
                    uploaded_by=request.user,
                    file=file,
                )
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            OfficialVoterDatasetSerializer(
                dataset
            ).data,
            status=status.HTTP_201_CREATED,
        )

class OfficialVoterDatasetDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_object(self, pk):

        return (
            OfficialVoterDataset.objects
            .select_related(
                "election",
                "uploaded_by",
            )
            .get(pk=pk)
        )

    def get(self, request, pk):

        try:

            dataset = self.get_object(pk)

        except OfficialVoterDataset.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Official voter dataset "
                        "not found."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = OfficialVoterDatasetSerializer(
            dataset
        )

        return Response(
            serializer.data
        )


class ProcessOfficialDatasetView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        try:

            dataset = OfficialVoterDataset.objects.get(
                pk=pk
            )

        except OfficialVoterDataset.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": "Dataset not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:

            dataset = DatasetProcessingService.process_dataset(
                dataset
            )

        except Exception as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "success": True,
                "message": "Dataset processed successfully.",
                "dataset_id": str(dataset.id),
                "status": dataset.status,
                "total_records": dataset.total_records,
                "processed_records": dataset.processed_records,
                "failed_records": dataset.failed_records,
            }
        )


class RegistrationEligibilityEvaluationView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, registration_id):

        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        eligibility = EligibilityEvaluationService.evaluate_registration(
            registration
        )

        serializer = ElectionEligibilitySerializer(
            eligibility
        )

        return Response(
            serializer.data
        )


class ElectionEligibilityEvaluationView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        result = EligibilityEvaluationService.evaluate_all(
            election
        )

        serializer = EligibilityEvaluationResultSerializer(
            result
        )

        return Response(serializer.data)


class EligibleVotersView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        voters = EligibilityEvaluationService.get_eligible_voters(
            election
        )

        serializer = ElectionEligibilitySerializer(
            voters,
            many=True,
        )

        return Response(serializer.data)