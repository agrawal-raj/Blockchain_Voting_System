from django.db import transaction
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.db.models.deletion import ProtectedError

from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework import status

from positions.models import Position
from voter_management.models import (
    VoterRegistration,
    ElectionEligibility,
)

from .models import Candidate, CandidateNominationForm, CandidateNomination, CandidateEligibilityRule, CandidateEligibility
from .serializers import (CandidateSerializer, CandidateNominationFormSerializer, PublicCandidateNominationFormSerializer, 
                        CandidateNominationSubmissionSerializer, CandidateNominationSerializer,
                        AdminCandidateNominationSerializer, CandidateNominationDetailSerializer,
                        CandidateNominationDecisionSerializer, CandidateManagementSerializer, CandidateStatisticsSerializer,
                        CandidateEligibilityRuleSerializer,CandidateEligibilitySerializer,CandidateEligibilityRegistrationFieldSerializer)
from .services import CandidateNominationFormService, CandidateNominationService, CandidateApprovalService
from voter_management.services import (
    CandidateEligibilityEvaluationService,
)
from .permissions import IsAdminUser

from audit.services import AuditService
from audit.models import AuditLog

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from common.pagination import StandardResultsSetPagination

from drf_spectacular.utils import (
    extend_schema,
    extend_schema_view,
)

from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
)



@extend_schema_view(
    get=extend_schema(
        summary="List Candidates",
        description="Retrieve a list of all candidates.",
        tags=["Candidates"],
    ),
    post=extend_schema(
        summary="Create Candidate",
        description="Create a new candidate.",
        tags=["Candidates"],
    ),
)
class CandidateListCreateView(
    generics.ListCreateAPIView
):

    serializer_class = CandidateSerializer

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get_queryset(self):

        queryset = Candidate.objects.select_related(
            "position",
            "position__election",
            "position__election__organization",
        )

        organization = (
            self.request.query_params.get(
                "organization"
            )
        )

        election = (
            self.request.query_params.get(
                "election"
            )
        )

        position = (
            self.request.query_params.get(
                "position"
            )
        )

        if organization:

            queryset = queryset.filter(
                position__election__organization_id=organization
            )

        if election:

            queryset = queryset.filter(
                position__election_id=election
            )

        if position:

            queryset = queryset.filter(
                position_id=position
            )

        return queryset

    def get_permissions(self):

        if self.request.method == "GET":
            return [
                IsAuthenticated()
            ]

        return [
            IsAdminUser()
        ]

    def perform_create(self, serializer):

        position = serializer.validated_data[
            "position"
        ]

        election = position.election

        if election.is_result_published:

            raise PermissionDenied(
                "Cannot create a candidate for a "
                "published election."
            )

        candidate = serializer.save()

        AuditService.log(
            user=self.request.user,
            action=AuditLog.Action.CREATE,
            module="Candidate",
            description=(
                f"Candidate "
                f"{candidate.first_name} "
                f"{candidate.last_name} created."
            ),
            request=self.request,
            object_id=str(candidate.id),
        )

    pagination_class = (
        StandardResultsSetPagination
    )

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = [
        "position",
    ]

    search_fields = [
        "first_name",
        "last_name",
        "designation",
        "position__title",
        "position__election__title",
        "position__election__organization__name",
    ]

    ordering_fields = [
        "first_name",
        "last_name",
        "total_votes",
        "created_at",
    ]

    ordering = [
        "first_name",
    ]


@extend_schema_view(
    get=extend_schema(
        summary="Get Candidate",
        description="Retrieve a single candidate.",
        tags=["Candidates"],
    ),
    put=extend_schema(
        summary="Update Candidate",
        description="Update a candidate.",
        tags=["Candidates"],
    ),
    patch=extend_schema(
        summary="Partially Update Candidate",
        description="Partially update a candidate.",
        tags=["Candidates"],
    ),
    delete=extend_schema(
        summary="Delete Candidate",
        description="Delete a candidate.",
        tags=["Candidates"],
    ),
)
class CandidateDetailView(
    generics.RetrieveUpdateDestroyAPIView
):

    queryset = Candidate.objects.select_related(
        "position",
        "position__election",
    )

    serializer_class = CandidateSerializer

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    permission_classes = [
        IsAdminUser
    ]

    def perform_update(self, serializer):

        candidate = self.get_object()

        if (
            candidate.position
            .election
            .is_result_published
        ):

            raise PermissionDenied(
                "Cannot modify a candidate belonging "
                "to a published election."
            )

        candidate = serializer.save()

        AuditService.log(
            user=self.request.user,
            action=AuditLog.Action.UPDATE,
            module="Candidate",
            description=(
                f"Candidate "
                f"'{candidate.first_name} "
                f"{candidate.last_name}' updated."
            ),
            request=self.request,
            object_id=str(candidate.id),
        )

    def perform_destroy(self, instance):
        from voting.models import Vote
        from rest_framework.exceptions import PermissionDenied

        candidate_name = (
            f"{instance.first_name} "
            f"{instance.last_name}"
        )
        candidate_id = str(instance.id)

        if Vote.objects.filter(candidate=instance).exists():
            raise PermissionDenied(
                "This candidate cannot be deleted because votes "
                "have already been recorded."
            )

        try:
            with transaction.atomic():
                instance.delete()

                AuditService.log(
                    user=self.request.user,
                    action=AuditLog.Action.DELETE,
                    module="Candidate",
                    description=(
                        f"Candidate '{candidate_name}' deleted."
                    ),
                    request=self.request,
                    object_id=candidate_id,
                )
        except ProtectedError:
            raise PermissionDenied(
                "This candidate cannot be deleted because "
                "protected related records exist."
            )

class IsAdminUser:

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role
            == request.user.Role.ADMIN
        )
    

class CandidateNominationFormListCreateView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        forms = (
            CandidateNominationForm.objects
            .select_related(
                "election",
                "created_by",
            )
            .prefetch_related("fields")
            .order_by("-created_at")
        )

        serializer = CandidateNominationFormSerializer(
            forms,
            many=True,
        )

        return Response(serializer.data)

    def post(self, request):

        serializer = CandidateNominationFormSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        election = serializer.validated_data["election"]

        if CandidateNominationForm.objects.filter(
            election=election
        ).exists():

            return Response(
                {
                    "success": False,
                    "message": (
                        "Nomination form already exists."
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

        form = CandidateNominationFormService.create_form(
            election=election,
            created_by=request.user,
            fields=fields,
            **validated_data,
        )

        return Response(
            CandidateNominationFormSerializer(form).data,
            status=status.HTTP_201_CREATED,
        )
    
class CandidateNominationFormDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_object(self, pk):
        return (
            CandidateNominationForm.objects
            .select_related(
                "election",
                "created_by",
            )
            .prefetch_related("fields")
            .get(pk=pk)
        )

    def get(self, request, pk):

        form = self.get_object(pk)

        serializer = CandidateNominationFormSerializer(form)

        return Response(serializer.data)

    
    def put(self, request, pk):

        form = self.get_object(pk)

        serializer = CandidateNominationFormSerializer(
            form,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        fields = serializer.validated_data.pop(
            "fields",
            None,
        )

        try:

            form = CandidateNominationFormService.update_form(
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
                status=400,
            )

        return Response(
            CandidateNominationFormSerializer(form).data
        )
    
class CandidateNominationFormPublishView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        form = CandidateNominationForm.objects.get(pk=pk)

        try:
            form = CandidateNominationFormService.publish_form(form)

        except ValueError as exc:
            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        return Response(
            CandidateNominationFormSerializer(form).data
        )


class CandidateNominationFormCloseView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        form = CandidateNominationForm.objects.get(pk=pk)

        try:
            form = CandidateNominationFormService.close_form(form)

        except ValueError as exc:
            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        return Response(
            CandidateNominationFormSerializer(form).data
        )

class AvailableCandidateNominationFormsView(
    APIView
):

    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):

        voter = request.user

        verified_election_ids = (
            VoterRegistration.objects
            .filter(
                voter=voter,
                status=(
                    VoterRegistration
                    .Status
                    .VERIFIED
                ),
            )
            .values_list(
                "election_id",
                flat=True,
            )
        )

        eligible_election_ids = (
            ElectionEligibility.objects
            .filter(
                voter=voter,
                status=(
                    ElectionEligibility
                    .Status
                    .ELIGIBLE
                ),
            )
            .values_list(
                "election_id",
                flat=True,
            )
        )

        forms = (
            CandidateNominationForm.objects
            .filter(
                status=(
                    CandidateNominationForm
                    .Status
                    .PUBLISHED
                ),
                election_id__in=(
                    verified_election_ids
                ),
            )
            .filter(
                election_id__in=(
                    eligible_election_ids
                ),
            )
            .select_related(
                "election",
                "election__organization",
            )
            .prefetch_related(
                "fields",
            )
            .order_by(
                "nomination_close",
                "created_at",
            )
        )

        serializer = (
            PublicCandidateNominationFormSerializer(
                forms,
                many=True,
            )
        )

        return Response(
            serializer.data
        )
    
class PublicCandidateNominationFormView(APIView):

    permission_classes = []

    def get(self, request, pk):

        form = CandidateNominationForm.objects.get(pk=pk)

        if form.status != CandidateNominationForm.Status.PUBLISHED:
            return Response(
                {
                    "success": False,
                    "message": "Nomination form is not available.",
                },
                status=404,
            )

        serializer = PublicCandidateNominationFormSerializer(form)

        return Response(serializer.data)


class CandidateNominationSubmissionView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        form = CandidateNominationForm.objects.get(pk=pk)

        serializer = CandidateNominationSubmissionSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        position = Position.objects.get(
            id=serializer.validated_data["position"]
        )

        try:

            nomination = CandidateNominationService.submit_nomination(
                voter=request.user,
                nomination_form=form,
                position=position,
                responses=serializer.validated_data["responses"],
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        return Response(
            {
                "success": True,
                "message": "Nomination submitted successfully.",
                "nomination_id": nomination.id,
                "status": nomination.status,
            },
            status=201,
        )


class MyCandidateNominationsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        nominations = CandidateNomination.objects.filter(
            voter=request.user
        ).select_related(
            "election",
            "position",
        )

        serializer = CandidateNominationSerializer(
            nominations,
            many=True,
        )

        return Response(
            {
                "count": nominations.count(),
                "results": serializer.data,
            }
        )
    

class AdminCandidateNominationListView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        nominations = CandidateNomination.objects.select_related(
            "voter",
            "election",
            "position",
        )

        election = request.query_params.get("election")
        position = request.query_params.get("position")
        status_param = request.query_params.get("status")
        search = request.query_params.get("search")

        if election:
            nominations = nominations.filter(
                election_id=election
            )

        if position:
            nominations = nominations.filter(
                position_id=position
            )

        if status_param:
            nominations = nominations.filter(
                status=status_param
            )

        if search:
            nominations = nominations.filter(
                Q(voter__first_name__icontains=search)
                | Q(voter__last_name__icontains=search)
                | Q(voter__email__icontains=search)
            )

        serializer = AdminCandidateNominationSerializer(
            nominations.order_by("-submitted_at"),
            many=True,
        )

        return Response(serializer.data)

    
class AdminCandidateNominationDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, pk):

        nomination = get_object_or_404(
            CandidateNomination.objects
            .select_related(
                "voter",
                "election",
                "position",
            )
            .prefetch_related(
                "responses__field",
            ),
            pk=pk,
        )

        serializer = CandidateNominationDetailSerializer(
            nomination
        )

        return Response(serializer.data)

class CandidateNominationStatisticsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        election = request.query_params.get("election")

        nominations = CandidateNomination.objects.all()

        if election:
            nominations = nominations.filter(
                election_id=election
            )

        return Response({
            "total": nominations.count(),
            "pending": nominations.filter(
                status=CandidateNomination.Status.PENDING
            ).count(),
            "approved": nominations.filter(
                status=CandidateNomination.Status.APPROVED
            ).count(),
            "rejected": nominations.filter(
                status=CandidateNomination.Status.REJECTED
            ).count(),
            "withdrawn": nominations.filter(
                status=CandidateNomination.Status.WITHDRAWN
            ).count(),
        })


class CandidateNominationApproveView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        nomination = get_object_or_404(
            CandidateNomination,
            pk=pk,
        )

        try:

            nomination = CandidateApprovalService.approve_nomination(
                nomination,
                request.user,
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        return Response(
            {
                "success": True,
                "message": "Candidate nomination approved.",
                "candidate_id": nomination.created_candidate.id,
                "status": nomination.status,
            }
        )

class CandidateNominationRejectView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        nomination = get_object_or_404(
            CandidateNomination,
            pk=pk,
        )

        serializer = CandidateNominationDecisionSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:

            nomination = CandidateApprovalService.reject_nomination(
                nomination=nomination,
                admin_user=request.user,
                # reason=serializer.validated_data.get("reason", ""),
                reason=serializer.validated_data["rejection_reason"],
            )

        except ValueError as exc:

            return Response(
                {
                    "success": False,
                    "message": str(exc),
                },
                status=400,
            )

        return Response(
            {
                "success": True,
                "message": "Candidate nomination rejected.",
                "status": nomination.status,
                "reason": nomination.rejection_reason,
            }
        )


class ApprovedElectionCandidatesView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, election_id):

        candidates = Candidate.objects.filter(
            position__election_id=election_id
        ).select_related("position")

        serializer = CandidateSerializer(candidates, many=True)

        return Response({
            "success": True,
            "count": candidates.count(),
            "results": serializer.data,
        })


class CandidateManagementListView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        candidates = Candidate.objects.select_related(
            "position",
            "position__election",
        )

        election = request.query_params.get("election")
        position = request.query_params.get("position")
        search = request.query_params.get("search")

        if election:
            candidates = candidates.filter(
                position__election_id=election
            )

        if position:
            candidates = candidates.filter(
                position_id=position
            )

        if search:
            candidates = candidates.filter(
                Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
            )

        serializer = CandidateManagementSerializer(
            candidates.order_by(
                "position__title",
                "first_name",
            ),
            many=True,
        )

        return Response(serializer.data)


class CandidateManagementDetailView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, pk):

        candidate = get_object_or_404(
            Candidate.objects.select_related(
                "position",
                "position__election",
            ),
            pk=pk,
        )

        serializer = CandidateManagementSerializer(candidate)

        return Response(serializer.data)

    
    def put(self, request, pk):

        candidate = get_object_or_404(
            Candidate,
            pk=pk,
        )

        serializer = CandidateManagementSerializer(
            candidate,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        return Response(serializer.data)
    

class CandidateActivationView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, pk):

        candidate = get_object_or_404(
            Candidate,
            pk=pk,
        )

        candidate.is_active = not candidate.is_active
        candidate.save(update_fields=["is_active"])

        return Response(
            {
                "success": True,
                "candidate_id": candidate.id,
                "is_active": candidate.is_active,
            }
        )


class CandidateStatisticsView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request):

        election = request.query_params.get("election")

        candidates = Candidate.objects.all()

        if election:
            candidates = candidates.filter(
                position__election_id=election
            )

        data = {
            "total": candidates.count(),
            "active": candidates.filter(is_active=True).count(),
            "inactive": candidates.filter(is_active=False).count(),
        }

        serializer = CandidateStatisticsSerializer(data)

        return Response(serializer.data)



# ============================================================
# Candidate Eligibility
# ============================================================


class CandidateEligibilityRuleListCreateView(
    APIView
):
    """
    List or create candidate eligibility rules
    for a specific position.
    """

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_position(self, position_id):
        return get_object_or_404(
            Position.objects.select_related(
                "election",
            ),
            pk=position_id,
        )

    def get(self, request, position_id):

        position = self.get_position(
            position_id
        )

        rules = (
            CandidateEligibilityRule.objects
            .filter(position=position)
            .select_related(
                "position",
                "registration_field",
            )
            .order_by("id")
        )

        serializer = CandidateEligibilityRuleSerializer(
            rules,
            many=True,
        )

        return Response(
            serializer.data
        )

    def post(self, request, position_id):

        position = self.get_position(
            position_id
        )

        if position.election.is_result_published:
            raise PermissionDenied(
                "Cannot modify candidate eligibility "
                "rules for a published election."
            )

        serializer = CandidateEligibilityRuleSerializer(
            data=request.data,
            context={
                "request": request,
                "position": position,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        rule = serializer.save(
            position=position
        )

        AuditService.log(
            user=request.user,
            action=AuditLog.Action.CREATE,
            module="Candidate Eligibility",
            description=(
                f"Candidate eligibility rule created "
                f"for position "
                f"'{position.title}'."
            ),
            request=request,
            object_id=str(rule.id),
        )

        return Response(
            CandidateEligibilityRuleSerializer(
                rule
            ).data,
            status=status.HTTP_201_CREATED,
        )


class CandidateEligibilityRuleDetailView(
    APIView
):
    """
    Retrieve, update, or delete a candidate
    eligibility rule.
    """

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get_object(self, rule_id):

        return get_object_or_404(
            CandidateEligibilityRule.objects
            .select_related(
                "position",
                "position__election",
                "registration_field",
            ),
            pk=rule_id,
        )

    def get(self, request, rule_id):

        rule = self.get_object(
            rule_id
        )

        serializer = CandidateEligibilityRuleSerializer(
            rule
        )

        return Response(
            serializer.data
        )

    def put(self, request, rule_id):

        rule = self.get_object(
            rule_id
        )

        if rule.position.election.is_result_published:
            raise PermissionDenied(
                "Cannot modify candidate eligibility "
                "rules for a published election."
            )

        serializer = CandidateEligibilityRuleSerializer(
            rule,
            data=request.data,
            partial=True,
            context={
                "request": request,
                "position": rule.position,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        rule = serializer.save()

        AuditService.log(
            user=request.user,
            action=AuditLog.Action.UPDATE,
            module="Candidate Eligibility",
            description=(
                f"Candidate eligibility rule "
                f"'{rule.id}' updated."
            ),
            request=request,
            object_id=str(rule.id),
        )

        return Response(
            CandidateEligibilityRuleSerializer(
                rule
            ).data
        )

    def delete(self, request, rule_id):

        rule = self.get_object(
            rule_id
        )

        if rule.position.election.is_result_published:
            raise PermissionDenied(
                "Cannot modify candidate eligibility "
                "rules for a published election."
            )

        rule_id_value = str(rule.id)

        position_title = (
            rule.position.title
        )

        rule.delete()

        AuditService.log(
            user=request.user,
            action=AuditLog.Action.DELETE,
            module="Candidate Eligibility",
            description=(
                f"Candidate eligibility rule "
                f"'{rule_id_value}' deleted from "
                f"position '{position_title}'."
            ),
            request=request,
            object_id=rule_id_value,
        )

        return Response(
            {
                "success": True,
                "message": (
                    "Candidate eligibility rule "
                    "deleted successfully."
                ),
            },
            status=status.HTTP_200_OK,
        )


# class CandidateEligibilityRegistrationFieldsView(
#     APIView
# ):
#     """
#     Return registration fields belonging to the
#     position's election.

#     These are the fields administrators may use
#     when configuring candidate eligibility rules.
#     """

#     permission_classes = [
#         IsAuthenticated,
#         IsAdminUser,
#     ]

#     def get(self, request, position_id):

#         position = get_object_or_404(
#             Position.objects.select_related(
#                 "election",
#             ),
#             pk=position_id,
#         )

#         registration_form = (
#             position.election.registration_forms
#             .first()
#         )

#         if not registration_form:
#             return Response([])

#         fields = (
#             registration_form.fields
#             .all()
#             .order_by("display_order", "id")
#         )

#         serializer = (
#             CandidateEligibilityRegistrationFieldSerializer(
#                 fields,
#                 many=True,
#             )
#         )

#         return Response(
#             serializer.data
#         )


class CandidateEligibilityEvaluateView(
    APIView
):
    """
    Evaluate candidate eligibility for every
    verified voter for a position.
    """

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def post(self, request, position_id):

        position = get_object_or_404(
            Position.objects.select_related(
                "election",
            ),
            pk=position_id,
        )

        if position.election.is_result_published:
            raise PermissionDenied(
                "Cannot evaluate candidate eligibility "
                "for a published election."
            )

        stats = (
            CandidateEligibilityEvaluationService
            .evaluate_all(position)
        )

        return Response(
            {
                "success": True,
                "message": (
                    "Candidate eligibility evaluation "
                    "completed."
                ),
                "position_id": str(
                    position.id
                ),
                "position_title": position.title,
                "statistics": stats,
            }
        )


class CandidateEligibilityListView(
    APIView
):
    """
    Return evaluated candidate eligibility records
    for a position.
    """

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, position_id):

        position = get_object_or_404(
            Position.objects.select_related(
                "election",
            ),
            pk=position_id,
        )

        eligibility = (
            CandidateEligibility.objects
            .filter(position=position)
            .select_related(
                "position",
                "voter",
            )
            .order_by(
                "status",
                "voter__email",
            )
        )

        serializer = CandidateEligibilitySerializer(
            eligibility,
            many=True,
        )

        return Response(
            {
                "position_id": str(
                    position.id
                ),
                "position_title": position.title,
                "count": eligibility.count(),
                "results": serializer.data,
            }
        )


class CandidateEligibleVotersView(
    APIView
):
    """
    Return only voters who are eligible to
    become candidates for a position.
    """

    permission_classes = [
        IsAuthenticated,
        IsAdminUser,
    ]

    def get(self, request, position_id):

        position = get_object_or_404(
            Position.objects.select_related(
                "election",
            ),
            pk=position_id,
        )

        eligibility = (
            CandidateEligibilityEvaluationService
            .get_eligible_voters(position)
        )

        serializer = CandidateEligibilitySerializer(
            eligibility,
            many=True,
        )

        return Response(
            {
                "position_id": str(
                    position.id
                ),
                "position_title": position.title,
                "count": eligibility.count(),
                "results": serializer.data,
            }
        )