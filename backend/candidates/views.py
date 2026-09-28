from django.db import transaction
from django.shortcuts import get_object_or_404
from django.db.models import Q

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

from .models import Candidate, CandidateNominationForm, CandidateNomination
from .serializers import (CandidateSerializer, CandidateNominationFormSerializer, PublicCandidateNominationFormSerializer, 
                        CandidateNominationSubmissionSerializer, CandidateNominationSerializer,
                        AdminCandidateNominationSerializer, CandidateNominationDetailSerializer,
                        CandidateNominationDecisionSerializer, CandidateManagementSerializer, CandidateStatisticsSerializer )
from .services import CandidateNominationFormService, CandidateNominationService, CandidateApprovalService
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


def rebuild_blockchain():
    """
    Rebuild the remaining blockchain after a
    candidate is deleted.

    Deleting a candidate may delete:

        Candidate
            ↓
        Votes
            ↓
        Blockchain blocks

    The remaining chain must therefore be
    recalculated.
    """

    from blockchain.models import BlockchainBlock
    from blockchain.services import BlockchainService

    blocks = list(
        BlockchainBlock.objects
        .select_related("vote")
        .order_by("block_number")
    )

    previous_hash = "0" * 64

    for index, block in enumerate(
        blocks,
        start=1,
    ):

        merkle_root = (
            BlockchainService.generate_merkle_root(
                block.vote
            )
        )

        nonce = block.nonce

        block_data = (
            f"{index}"
            f"{previous_hash}"
            f"{merkle_root}"
            f"{block.vote.id}"
            f"{block.vote.voted_at.isoformat()}"
            f"{nonce}"
        )

        current_hash = (
            BlockchainService.generate_hash(
                block_data
            )
        )

        block.block_number = index
        block.previous_hash = previous_hash
        block.merkle_root = merkle_root
        block.current_hash = current_hash

        block.save(
            update_fields=[
                "block_number",
                "previous_hash",
                "merkle_root",
                "current_hash",
            ]
        )

        previous_hash = current_hash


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

        candidate_name = (
            f"{instance.first_name} "
            f"{instance.last_name}"
        )

        candidate_id = str(instance.id)

        with transaction.atomic():

            instance.delete()

            rebuild_blockchain()

            AuditService.log(
                user=self.request.user,
                action=AuditLog.Action.DELETE,
                module="Candidate",
                description=(
                    f"Candidate '{candidate_name}' "
                    f"deleted and related data removed."
                ),
                request=self.request,
                object_id=candidate_id,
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
                reason=serializer.validated_data.get("reason", ""),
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