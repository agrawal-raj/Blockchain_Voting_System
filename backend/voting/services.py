from django.db import transaction
from django.utils import timezone

from .models import Vote
from elections.models import Election
from positions.models import Position
from candidates.models import Candidate
from voter_management.models import ElectionEligibility

from audit.models import AuditLog
from audit.services import AuditService
from blockchain.services import BlockchainService




    
class VotingSecurityService:

    @staticmethod
    def validate_vote(voter, election, position, candidate):

        # 1. Election active
        if election.status != Election.Status.ACTIVE:
            raise ValueError(
                "Voting is currently closed."
            )

        now = timezone.now()

        if now < election.start_date:
            raise ValueError(
                "Voting has not started yet."
            )

        if now > election.end_date:
            raise ValueError(
                "Voting has ended."
            )

        # 2. Eligibility
        eligible = ElectionEligibility.objects.filter(
            election=election,
            voter=voter,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).exists()

        if not eligible:
            raise ValueError(
                "You are not eligible to vote in this election."
            )

        # 3. Position belongs to election
        if position.election_id != election.id:
            raise ValueError(
                "Invalid position selected."
            )

        # 4. Candidate belongs to position
        if candidate.position_id != position.id:
            raise ValueError(
                "Invalid candidate selected."
            )

        # 5. Duplicate vote
        if Vote.objects.filter(
            voter=voter,
            candidate__position=position,
        ).exists():
            raise ValueError(
                "You have already voted for this position."
            )

    @staticmethod
    @transaction.atomic
    def cast_vote(voter, election, position, candidate):

        VotingSecurityService.validate_vote(
            voter,
            election,
            position,
            candidate,
        )

        vote = Vote.objects.create(
            voter=voter,
            candidate=candidate,
        )

        # Update vote count
        candidate.total_votes += 1
        candidate.save(update_fields=["total_votes"])

        # Create blockchain block
        BlockchainService.create_block(vote, user=voter)

        vote.refresh_from_db()

        return vote