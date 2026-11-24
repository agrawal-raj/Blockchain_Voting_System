from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from django.utils import timezone
from django.shortcuts import get_object_or_404

from .models import RegistrationForm, VoterRegistration, OfficialVoterDataset, EligibilityRule, ElectionEligibility
from .serializers import( EligibilityRuleSerializer, ElectionEligibilitySerializer,
                        EligibilityEvaluationResultSerializer, RegistrationFormSerializer,
                            VoterRegistrationListSerializer, VoterRegistrationSerializer, 
                            OfficialVoterDatasetSerializer, VerificationSummarySerializer,
                            VoterAccountActivationSerializer, VoterActivationTokenValidationSerializer, VoterActivationResendSerializer, VoterRegistrationStatusSerializer,
                            PublicRegistrationFormListSerializer)
from .services import (EligibilityEvaluationService, RegistrationFormService,
                        VerificationManagementService, VoterRegistrationService,
                        OfficialVoterDatasetService, DatasetProcessingService, VoterAccountActivationService, VoterActivationTokenService)
from elections.models import Election

import logging

logger = logging.getLogger(__name__)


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

        validated_data = (
            serializer.validated_data.copy()
        )

        fields = validated_data.pop(
            "fields",
            None,
        )

        requested_election = validated_data.pop(
            "election",
            None,
        )

        if (
            requested_election is not None
            and requested_election.id
            != form.election_id
        ):
            return Response(
                {
                    "success": False,
                    "message": (
                        "The election cannot be changed "
                        "after the registration form "
                        "has been created."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:

            form = RegistrationFormService.update_form(
                form=form,
                fields=fields,
                **validated_data,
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
            registration_status=request.query_params.get(
                "registration_status"
            ),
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

    def post(
        self,
        request,
        registration_id,
    ):

        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        try:

            verification = (
                VerificationManagementService
                .auto_verify_registration(
                    registration
                )
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        except Exception as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        return Response(
            {
                "success": True,
                "registration_id": str(
                    registration.id
                ),
                "verification_status": (
                    verification.status
                ),
                "verification_method": (
                    verification.method
                ),
                "matched_record": bool(
                    verification.matched_record
                ),
                "notes": (
                    verification.notes
                ),
            },
            status=status.HTTP_200_OK,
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

        try:

            stats = (
                VerificationManagementService
                .bulk_auto_verify(
                    election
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
                "election": election.title,
                **stats,
            },
            status=status.HTTP_200_OK,
        )


class RegistrationApproveRejectView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(
        self,
        request,
        registration_id,
    ):

        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        action = request.data.get(
            "action"
        )

        notes = request.data.get(
            "notes",
            "",
        )

        try:

            if action == "approve":

                verification = (
                    VerificationManagementService
                    .manual_approve(
                        registration,
                        request.user,
                        notes,
                    )
                )

            elif action == "reject":

                verification = (
                    VerificationManagementService
                    .manual_reject(
                        registration,
                        request.user,
                        notes,
                    )
                )

            else:

                return Response(
                    {
                        "success": False,
                        "message": (
                            "Invalid action."
                        ),
                    },
                    status=(
                        status
                        .HTTP_400_BAD_REQUEST
                    ),
                )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        except Exception as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        return Response(
            {
                "success": True,
                "registration_id": str(
                    registration.id
                ),
                "verification_status": (
                    verification.status
                ),
                "verification_method": (
                    verification.method
                ),
                "notes": (
                    verification.notes
                ),
            },
            status=status.HTTP_200_OK,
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

class PublicRegistrationFormListView(APIView):

    permission_classes = []

    def get(self, request):

        now = timezone.now()

        forms = (
            RegistrationForm.objects
            .filter(
                status=RegistrationForm.Status.PUBLISHED,
            )
            .select_related(
                "election",
                "election__organization",
            )
            .order_by(
                "registration_close",
                "-created_at",
            )
        )

        available_forms = []

        for form in forms:

            if (
                form.registration_open
                and now < form.registration_open
            ):
                continue

            if (
                form.registration_close
                and now > form.registration_close
            ):
                continue

            available_forms.append(form)

        serializer = PublicRegistrationFormListSerializer(
            available_forms,
            many=True,
        )

        return Response(
            {
                "count": len(available_forms),
                "results": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    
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
    
    def delete(self, request, pk):

        try:

            dataset = self.get_object(
                pk
            )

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

        try:

            dataset_id = (
                OfficialVoterDatasetService
                .delete_dataset(
                    dataset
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
                    "Official voter dataset "
                    "deleted successfully."
                ),
                "dataset_id": dataset_id,
            },
            status=status.HTTP_200_OK,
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


class RegistrationEligibilityEvaluationView(
    APIView
):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(
        self,
        request,
        registration_id,
    ):

        registration = get_object_or_404(
            VoterRegistration,
            id=registration_id,
        )

        try:

            eligibility = (
                EligibilityEvaluationService
                .evaluate_registration(
                    registration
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

        except Exception as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = (
            ElectionEligibilitySerializer(
                eligibility
            )
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class ElectionEligibilityEvaluationView(
    APIView
):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(
        self,
        request,
        election_id,
    ):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        try:

            result = (
                EligibilityEvaluationService
                .evaluate_all(
                    election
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

        except Exception as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = (
            EligibilityEvaluationResultSerializer(
                result
            )
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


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

class ElectionEligibilityResultsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(
        self,
        request,
        election_id,
    ):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        results = (
            EligibilityEvaluationService
            .get_eligibility_results(
                election
            )
        )

        serializer = (
            ElectionEligibilitySerializer(
                results,
                many=True,
            )
        )

        return Response(
            {
                "count": results.count(),
                "results": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class ElectionEligibilitySummaryView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(
        self,
        request,
        election_id,
    ):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        summary = (
            EligibilityEvaluationService
            .get_eligibility_summary(
                election
            )
        )

        return Response(
            summary,
            status=status.HTTP_200_OK,
        )


class EligibilityRuleListCreateView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_registration_form(
        self,
        form_id,
    ):
        return get_object_or_404(
            RegistrationForm.objects
            .select_related("election")
            .prefetch_related("fields"),
            id=form_id,
        )

    def get(
        self,
        request,
        form_id,
    ):

        registration_form = (
            self.get_registration_form(
                form_id
            )
        )

        rules = (
            EligibilityRule.objects
            .filter(
                registration_form=registration_form
            )
            .order_by(
                "field_key",
                "created_at",
            )
        )

        serializer = EligibilityRuleSerializer(
            rules,
            many=True,
            context={
                "registration_form":
                    registration_form,
            },
        )

        return Response(
            {
                "count": rules.count(),
                "results": serializer.data,
            }
        )

    def post(
        self,
        request,
        form_id,
    ):

        registration_form = (
            self.get_registration_form(
                form_id
            )
        )

        serializer = EligibilityRuleSerializer(
            data=request.data,
            context={
                "registration_form":
                    registration_form,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        rule = serializer.save(
            registration_form=
                registration_form
        )

        return Response(
            EligibilityRuleSerializer(
                rule,
                context={
                    "registration_form":
                        registration_form,
                },
            ).data,
            status=status.HTTP_201_CREATED,
        )


class EligibilityRuleDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_object(
        self,
        pk,
    ):
        return get_object_or_404(
            EligibilityRule.objects
            .select_related(
                "registration_form",
                "registration_form__election",
            ),
            id=pk,
        )

    def get(
        self,
        request,
        pk,
    ):

        rule = self.get_object(pk)

        serializer = EligibilityRuleSerializer(
            rule,
            context={
                "registration_form":
                    rule.registration_form,
            },
        )

        return Response(
            serializer.data
        )

    def put(
        self,
        request,
        pk,
    ):

        rule = self.get_object(pk)

        serializer = EligibilityRuleSerializer(
            rule,
            data=request.data,
            partial=True,
            context={
                "registration_form":
                    rule.registration_form,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        rule = serializer.save()

        return Response(
            EligibilityRuleSerializer(
                rule,
                context={
                    "registration_form":
                        rule.registration_form,
                },
            ).data
        )

    def delete(
        self,
        request,
        pk,
    ):

        rule = self.get_object(pk)

        if (
            rule.registration_form
            .election
            .is_result_published
        ):
            return Response(
                {
                    "success": False,
                    "message": (
                        "Eligibility rules cannot be "
                        "deleted after election results "
                        "are published."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        rule.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


class VoterAccountActivationView(APIView):
    permission_classes = []

    def post(self, request):
        serializer = VoterAccountActivationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            user, registration = VoterActivationTokenService.activate_with_token(
                raw_token=serializer.validated_data["token"],
                password=serializer.validated_data["password"],
            )
        except Exception as exc:
            logger.exception(
                "Voter account activation failed."
            )

            message = (
                str(exc)
                if isinstance(exc, ValueError)
                else "Activation link is invalid or unavailable."
            )

            return Response(
                {"success": False, "message": message},
                status=status.HTTP_400_BAD_REQUEST,
            )
        # except Exception as exc:
        #     # Do not expose database/token internals to a public endpoint.
        #     message = str(exc) if isinstance(exc, ValueError) else "Activation link is invalid or unavailable."
        #     return Response(
        #         {"success": False, "message": message},
        #         status=status.HTTP_400_BAD_REQUEST,
        #     )

        return Response(
            {
                "success": True,
                "message": "Voter account activated successfully.",
                "user": {
                    "id": str(user.id),
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "role": user.role,
                },
                "registration_id": str(registration.id),
                "election_id": str(registration.election_id),
            },
            status=status.HTTP_201_CREATED,
        )


class VoterActivationTokenValidationView(APIView):
    permission_classes = []

    def post(self, request):
        serializer = VoterActivationTokenValidationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            token = VoterActivationTokenService.validate_token(
                serializer.validated_data["token"]
            )
        except ValueError as exc:
            return Response(
                {"valid": False, "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "valid": True,
                "message": "Activation link is valid.",
                "election": token.registration.election.title,
                "expires_at": token.expires_at,
            },
            status=status.HTTP_200_OK,
        )


class VoterActivationResendView(APIView):
    permission_classes = []

    def post(self, request):
        serializer = VoterActivationResendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Generic response prevents registration/email enumeration.
        try:
            VoterActivationTokenService.resend_activation(
                registration_id=serializer.validated_data["registration_id"],
                email=serializer.validated_data["email"],
            )
        except Exception:
            pass

        return Response(
            {
                "success": True,
                "message": (
                    "If the verified registration is eligible for activation, "
                    "a new activation link will be sent."
                ),
            },
            status=status.HTTP_200_OK,
        )


class RegistrationFormUnpublishView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        try:
            form = (
                RegistrationForm.objects
                .select_related("election")
                .get(pk=pk)
            )

        except RegistrationForm.DoesNotExist:
            return Response(
                {
                    "success": False,
                    "message": "Registration form not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            form = (
                RegistrationFormService
                .unpublish_form(form)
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

class MyVoterStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        voter = request.user

        if voter.role != voter.Role.VOTER:
            return Response(
                {
                    "success": False,
                    "message": (
                        "This endpoint is available "
                        "only to voter accounts."
                    ),
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        registrations = (
            VoterRegistration.objects
            .filter(voter=voter)
            .select_related(
                "election",
                "election__organization",
                "verification",
            )
            .order_by(
                "-submitted_at"
            )
        )

        eligibility_map = {
            str(eligibility.election_id): eligibility
            for eligibility in (
                ElectionEligibility.objects
                .filter(
                    voter=voter,
                    election_id__in=registrations.values_list(
                        "election_id",
                        flat=True,
                    ),
                )
                .select_related("election")
            )
        }

        for registration in registrations:
            registration._voter_eligibility = (
                eligibility_map.get(
                    str(registration.election_id)
                )
            )

        serializer = VoterRegistrationStatusSerializer(
            registrations,
            many=True,
        )

        return Response(
            {
                "count": registrations.count(),
                "results": serializer.data,
            },
            status=status.HTTP_200_OK,
        )