
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from drf_spectacular.utils import extend_schema

from .models import Vote

from .serializers import (
    VoteSerializer,
    AvailableElectionSerializer,
    PositionSerializer,
    CandidateVotingSerializer,
    VoteHistorySerializer,
    CastVoteSerializer,
    ElectionPositionSerializer,
)

from .services import  VotingSecurityService

from elections.models import Election
from positions.models import Position
from candidates.models import Candidate
from voter_management.models import ElectionEligibility

from blockchain.models import BlockchainBlock
from blockchain.services import BlockchainService
from blockchain.validators import BlockchainValidator


@extend_schema(
    summary="Cast Vote",
    description="Cast a vote for a candidate.",
    tags=["Voting"],
)
class CastVoteView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = CastVoteSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        election = get_object_or_404(
            Election,
            id=serializer.validated_data["election"],
        )

        position = get_object_or_404(
            Position,
            id=serializer.validated_data["position"],
        )

        candidate = get_object_or_404(
            Candidate,
            id=serializer.validated_data["candidate"],
        )

        try:
            vote = VotingSecurityService.cast_vote(
                voter=request.user,
                election=election,
                position=position,
                candidate=candidate,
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
                    "message": "Vote cast successfully.",
                    "vote_id": str(vote.id),
                    # "transaction_hash": vote.transaction_hash,
                },
                status=status.HTTP_201_CREATED,
            )



@extend_schema(
    summary="Available Elections",
    description=(
        "Return elections currently available "
        "for the authenticated voter."
    ),
    tags=["Voting"],
)
class AvailableElectionListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        elections = (
            Election.objects
            .filter(
                status=Election.Status.ACTIVE,
                voter_eligibilities__voter=request.user,
                voter_eligibilities__status=ElectionEligibility.Status.ELIGIBLE,
            )
            .select_related("organization")
            .distinct()
        )

        serializer = AvailableElectionSerializer(elections, many=True)
        return Response(serializer.data)

   

@extend_schema(
    summary="Election Positions",
    description=(
        "Return positions belonging to an election."
    ),
    tags=["Voting"],
)
class ElectionDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        election = get_object_or_404(
            Election.objects.filter(
                voter_eligibilities__voter=request.user,
                voter_eligibilities__status=ElectionEligibility.Status.ELIGIBLE,
            ).distinct(),
            id=pk,
            status=Election.Status.ACTIVE,
        )

        positions = (
            Position.objects
            .filter(election=election)
            .order_by("display_order")
        )

        serializer = PositionSerializer(positions, many=True)
        return Response(serializer.data)

    


@extend_schema(
    summary="Position Candidates",
    description=(
        "Return active candidates for a position."
    ),
    tags=["Voting"],
)
class PositionCandidateListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        position = get_object_or_404(
            Position.objects.select_related("election"),
            id=pk,
        )

        eligible = ElectionEligibility.objects.filter(
            election=position.election,
            voter=request.user,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).exists()

        if not eligible or position.election.status != Election.Status.ACTIVE:
            return Response(
                {"success": False, "message": "You are not eligible to view candidates for this election."},
                status=status.HTTP_403_FORBIDDEN,
            )

        candidates = Candidate.objects.filter(
            position=position,
            is_active=True,
        )

        serializer = CandidateVotingSerializer(candidates, many=True)
        return Response(serializer.data)

   

@extend_schema(
    summary="Vote History",
    description=(
        "Return the authenticated voter's "
        "voting history."
    ),
    tags=["Voting"],
)
class VoteHistoryView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        votes = (
            Vote.objects
            .filter(
                voter=request.user
            )
            .select_related(
                "candidate",
                "candidate__position",
                "candidate__position__election",
                "candidate__position__election__organization",
            )
        )

        serializer = VoteHistorySerializer(
            votes,
            many=True,
        )

        return Response(
            serializer.data
        )


@extend_schema(
    summary="Verify Voter Vote",
    description=(
        "Verify the blockchain record belonging "
        "to the authenticated voter."
    ),
    tags=["Voting"],
)
class VoteBlockchainVerificationView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, vote_id):

        try:

            vote = (
                Vote.objects
                .select_related(
                    "candidate",
                    "candidate__position",
                    "candidate__position__election",
                    "candidate__position__election__organization",
                    "block",
                )
                .get(
                    id=vote_id,
                    voter=request.user,
                )
            )

        except Vote.DoesNotExist:

            return Response(
                {
                    "verified": False,
                    "message": (
                        "Vote not found or you do not "
                        "have permission to access it."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )


        try:

            block = vote.block

        except BlockchainBlock.DoesNotExist:

            return Response(
                {
                    "verified": False,
                    "vote_id": str(vote.id),
                    "message": (
                        "No blockchain record was found "
                        "for this vote."
                    ),
                },
                status=status.HTTP_404_NOT_FOUND,
            )


        # ---------------------------------------------------------
        # Verify the complete blockchain first.
        # This reuses the project's existing validator.
        # ---------------------------------------------------------

        chain_diagnostics = BlockchainValidator.verify_detailed()
        chain_valid = chain_diagnostics["chain_valid"]

        # Find the selected block's checks in the complete-chain report.
        selected_diagnostic = next(
            (
                item for item in chain_diagnostics["blocks"]
                if item["vote_id"] == str(vote.id)
            ),
            None,
        )

        # Verify this specific vote's Merkle root.
        if block.vote_snapshot is None:
                # Legacy block: preserve the original hashing algorithm.
                recalculated_merkle = (
                    BlockchainService.generate_legacy_merkle_root(vote)
                )
        else:
            # New block: verify using the stored snapshot.
            recalculated_merkle = (
                BlockchainService.generate_merkle_root(
                    block.vote_snapshot
                )
            )

        merkle_valid = (
            recalculated_merkle == block.merkle_root
            )


        # ---------------------------------------------------------
        # Recalculate this block's hash.
        # ---------------------------------------------------------

        block_data = (
            f"{block.block_number}"
            f"{block.previous_hash}"
            f"{block.merkle_root}"
            f"{block.vote.id}"
            f"{block.vote.voted_at.isoformat()}"
            f"{block.nonce}"
        )

        recalculated_hash = (
            BlockchainService.generate_hash(
                block_data
            )
        )

        hash_valid = (
            recalculated_hash
            == block.current_hash
        )


        # ---------------------------------------------------------
        # Verify the previous block relationship.
        # ---------------------------------------------------------

        previous_block = (
            BlockchainBlock.objects
            .filter(
                block_number=block.block_number - 1
            )
            .first()
        )


        if block.block_number == 1:

            previous_block_valid = (
                block.previous_hash
                == "0" * 64
            )

        elif previous_block:

            previous_block_valid = (
                block.previous_hash
                == previous_block.current_hash
            )

        else:

            previous_block_valid = False


        verified = (
            chain_valid
            and merkle_valid
            and hash_valid
            and previous_block_valid
        )


        if verified:

            message = (
                "Vote blockchain record verified "
                "successfully."
            )

        else:
            failed = []
            if not merkle_valid:
                failed.append("the vote's Merkle root does not match")
            if not hash_valid:
                failed.append("the block hash does not match")
            if not previous_block_valid:
                failed.append("the previous-block link does not match")
            if selected_diagnostic and not selected_diagnostic["block_number_valid"]:
                failed.append("the block number sequence is invalid")
            if not chain_valid:
                failed.append("at least one block in the full chain failed validation")

            message = (
                "Blockchain verification failed: " + "; ".join(failed) + "."
                if failed else
                "Blockchain verification failed. Check the diagnostic fields."
            )


        return Response(
            {
                "verified": verified,
                "chain_valid": chain_valid,
                "merkle_valid": merkle_valid,
                "hash_valid": hash_valid,
                "previous_block_valid": previous_block_valid,
                "block_number_valid": (
                    selected_diagnostic["block_number_valid"]
                    if selected_diagnostic else False
                ),
                "verification_checks": selected_diagnostic,
                "failed_checks": [
                    label for label, passed in {
                        "whole_chain": chain_valid,
                        "merkle_root": merkle_valid,
                        "block_hash": hash_valid,
                        "previous_block_link": previous_block_valid,
                        "block_number_sequence": (
                            selected_diagnostic["block_number_valid"]
                            if selected_diagnostic else False
                        ),
                    }.items() if not passed
                ],

                "vote_id": str(
                    vote.id
                ),

                "election": (
                    vote.candidate
                    .position
                    .election
                    .title
                ),

                "organization": (
                    vote.candidate
                    .position
                    .election
                    .organization
                    .name
                    if vote.candidate
                    .position
                    .election
                    .organization
                    else None
                ),

                "position": (
                    vote.candidate
                    .position
                    .title
                ),

                "candidate": (
                    f"{vote.candidate.first_name} "
                    f"{vote.candidate.last_name}"
                ),

                "voted_at": vote.voted_at,

                "block_number": (
                    block.block_number
                ),

                "block_hash": (
                    block.current_hash
                ),

                "previous_hash": (
                    block.previous_hash
                ),

                "merkle_root": (
                    block.merkle_root
                ),

                "message": message,
            }
        )


class MyVotesView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        votes = Vote.objects.filter(
            voter=request.user
        ).order_by("-voted_at").select_related(
            "candidate",
            "candidate__position",
            "candidate__position__election",
            "candidate__position__election__organization",
        )

        serializer = VoteHistorySerializer(
            votes,
            many=True,
        )

        return Response(
            {
                "count": votes.count(),
                "results": serializer.data,
            }
        )


class ElectionPositionsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, election_id):

        election = get_object_or_404(
            Election,
            id=election_id,
        )

        positions = election.positions.all()

        serializer = ElectionPositionSerializer(
            positions,
            many=True,
        )

        return Response(serializer.data)