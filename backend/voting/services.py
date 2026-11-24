from django.db import transaction
from django.utils import timezone
from django.db.models import F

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

        if election.status != Election.Status.ACTIVE:
            raise ValueError("Voting is currently closed.")

        now = timezone.now()

        if now < election.start_date:
            raise ValueError("Voting has not started yet.")

        if now > election.end_date:
            raise ValueError("Voting has ended.")

        eligible = ElectionEligibility.objects.filter(
            election=election,
            voter=voter,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).exists()

        if not eligible:
            raise ValueError(
                "You are not eligible to vote in this election."
            )

        if position.election_id != election.id:
            raise ValueError("Invalid position selected.")

        if candidate.position_id != position.id:
            raise ValueError("Invalid candidate selected.")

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

        # Lock the position to serialize concurrent vote submissions
        # for the same position.
        try:
            locked_position = (
                Position.objects
                .select_for_update()
                .get(pk=position.pk)
            )
        except Position.DoesNotExist:
            raise ValueError("The selected position no longer exists.")

        # Reload related records so validation uses current database data.
        try:
            current_election = Election.objects.get(pk=election.pk)
            current_candidate = Candidate.objects.get(pk=candidate.pk)
        except (Election.DoesNotExist, Candidate.DoesNotExist):
            raise ValueError(
                "The selected election or candidate no longer exists."
            )

        VotingSecurityService.validate_vote(
            voter,
            current_election,
            locked_position,
            current_candidate,
        )

        vote = Vote.objects.create(
            voter=voter,
            candidate=current_candidate,
        )

        Candidate.objects.filter(
            pk=current_candidate.pk
        ).update(
            total_votes=F("total_votes") + 1
        )
        
        # Block creation and vote creation share this transaction.
        BlockchainService.create_block(vote, user=voter)

        vote.refresh_from_db()

        return vote

    
