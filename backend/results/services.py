from django.db.models import Count
from decimal import Decimal
from django.db import transaction

from audit.models import AuditLog
from audit.services import AuditService

from .models import ElectionResult
from voting.models import Vote
from voter_management.models import VoterRegistration
from positions.models import Position
from candidates.models import Candidate
from elections.models import Election
from organizations.models import Organization
from blockchain.models import BlockchainBlock

from blockchain.validators import BlockchainValidator
from rest_framework.exceptions import PermissionDenied


class ResultService:

    @staticmethod
    @transaction.atomic
    def ensure_results_access(user, election):
        """
        Admin users can always view results.
        Other users can only view published results.
        """

        if user and (
            user.is_superuser
            or user.is_staff
            or getattr(user, "role", None) == "ADMIN"
        ):
            return

        if not election.is_result_published:
            raise PermissionDenied(
                "Results have not been published yet."
            )


    @staticmethod
    def position_result(position_id, user=None):
        position = Position.objects.get(id=position_id)

        ResultService.ensure_results_access(user, position.election)

        AuditService.log(
            user=user,
            action=AuditLog.Action.VIEW,
            module="Results",
            description=f"Viewed results for position '{position.title}'.",
            object_id=str(position.id),
        )

        candidates = []
        total_votes = Vote.objects.filter(
            candidate__position=position
        ).count()

        for candidate in Candidate.objects.filter(position=position):
            votes = Vote.objects.filter(candidate=candidate).count()

            percentage = (
                round((votes / total_votes) * 100, 2)
                if total_votes else 0
            )

            candidates.append({
                "id": str(candidate.id),
                "candidate": f"{candidate.first_name} {candidate.last_name}",
                "votes": votes,
                "percentage": percentage,
            })

        candidates.sort(key=lambda item: item["votes"], reverse=True)

        # A tie exists only when at least two candidates share
        # the highest positive vote count.
        is_tie = (
            total_votes > 0
            and len(candidates) > 1
            and candidates[0]["votes"] == candidates[1]["votes"]
        )

        winner = (
            candidates[0]
            if candidates and not is_tie and candidates[0]["votes"] > 0
            else None
        )

        return {
            "position_id": str(position.id),
            "position": position.title,
            "total_votes": total_votes,
            "winner": winner,
            "is_tie": is_tie,
            "candidates": candidates,
        }
        
    @staticmethod
    def election_result(election_id, user=None):

        election = Election.objects.get(
            id=election_id
        )
        ResultService.ensure_results_access(
            user,
            election,
        )
        AuditService.log(
            user=user,
            action=AuditLog.Action.VIEW,
            module="Results",
            description=(
                f"Viewed results for election "
                f"'{election.title}'."
            ),
            object_id=str(election.id),
        )

        positions = Position.objects.filter(
            election=election
        ).order_by("display_order")

        results = []

        for position in positions:

            result = ResultService.position_result(
                position.id,
                user=user
            )

            results.append(result)

        return {

            "organization": (
                election.organization.name
                if election.organization
                else None
            ),

            "election_id": str(election.id),
            
            "election": election.title,

            "status": election.status,

            "is_result_published": election.is_result_published,

            "result_published_at": election.result_published_at,

            "positions": results,

            "blockchain_verified":
                BlockchainValidator.verify(),
                
        }
    
    @staticmethod
    def organization_result(organization_id, user=None):

        organization = Organization.objects.get(
            id=organization_id
        )

        elections = Election.objects.filter(
            organization=organization
        )

        results = []

        for election in elections:

            results.append(

                ResultService.election_result(
                    election.id,
                    user=user
                ),
                AuditService.log(
                    user=user,
                    action=AuditLog.Action.VIEW,
                    module="Results",
                    description=(
                        f"Viewed organization results "
                        f"for '{organization.name}'."
                    ),
                    object_id=str(organization.id),
                    )
                
            )

        return {

            "organization": organization.name,

            "total_elections": elections.count(),

            "results": results,
        }
    
    @staticmethod
    def dashboard():

        from accounts.models import User

        statistics = {

            "organizations":
                Organization.objects.count(),

            "elections":
                Election.objects.count(),

            "active_elections":
                Election.objects.filter(
                    status="ACTIVE"
                ).count(),

            "completed_elections":
                Election.objects.filter(
                    status="COMPLETED"
                ).count(),

            "positions":
                Position.objects.count(),

            "candidates":
                Candidate.objects.count(),

            "registered_users":
                User.objects.count(),

            "votes":
                Vote.objects.count(),

            "blockchain_blocks":
                BlockchainBlock.objects.count(),

            "blockchain_verified":
                BlockchainValidator.verify(),

            "published_results" : Election.objects.filter(
                is_result_published=True
            ).count(),

            "pending_results" : Election.objects.filter(
                status=Election.Status.COMPLETED,
                is_result_published=False
            ).count()
            ,
            "verified_results" : Election.objects.filter(
                is_result_published=True
            ).count(),

        }

        elections = []

        for election in Election.objects.select_related(
            "organization"
        ):

            elections.append({

                "id": str(election.id),

                "title": election.title,

                "organization": (
                    election.organization.name
                    if election.organization
                    else "-"
                ),

                "status": election.status,

                "positions": Position.objects.filter(
                    election=election
                ).count(),

                "votes": Vote.objects.filter(
                    candidate__position__election=election
                ).count(),

            })

        return {

            "statistics": statistics,

            "elections": elections,

        }

    @staticmethod
    def ensure_results_access(user, election):
        """
        Admin users can always view results.
        Other users can only view published results.
        """

        if user and (
            user.is_superuser
            or user.is_staff
            or getattr(user, "role", None) == "ADMIN"
        ):
            return

        if not election.is_result_published:
            raise PermissionDenied(
                "Results have not been published yet."
            )

        
    @staticmethod
    def get_election_results(
    election_id,
    user=None,
    ):
        ResultService.ensure_results_access(
    user,
    election_id,
    )   


    @staticmethod
    def published_results(user=None):

        elections = (
            Election.objects
            .filter(
                status=Election.Status.COMPLETED,
                is_result_published=True,
            )
            .select_related("organization")
            .order_by("-result_published_at")
        )

        results = []

        for election in elections:

            results.append({

                "id": str(election.id),

                "title": election.title,

                "organization": (
                    election.organization.name
                    if election.organization
                    else "-"
                ),

                "published_at": election.result_published_at,

                "positions": Position.objects.filter(
                    election=election
                ).count(),

                "votes": Vote.objects.filter(
                    candidate__position__election=election
                ).count(),

                "blockchain_verified": BlockchainValidator.verify(),

            })

        return {

            "total_results": len(results),

            "results": results,

        }


    @staticmethod
    @transaction.atomic
    def calculate_election_results(election):
        """
        Calculate official results for every position.
        Can only run once.
        """

        # 1. Election must be completed.
        if election.status != Election.Status.COMPLETED:
            raise ValueError(
                "Election must be completed before calculating results."
            )

        # 2. Prevent duplicate calculation.
        if ElectionResult.objects.filter(election=election).exists():
            raise ValueError(
                "Election results have already been calculated."
            )

        verified_voters = VoterRegistration.objects.filter(
            election=election,
            status=VoterRegistration.Status.VERIFIED,
        ).count()

        created_results = []

        positions = Position.objects.filter(
            election=election
        )

        for position in positions:

            vote_summary = (
            Vote.objects.filter(
                candidate__position__election=election,
                candidate__position=position,
            )
            .values("candidate")
            .annotate(total=Count("id"))
            .order_by("-total")
        )

            if not vote_summary.exists():
                continue

            winner_info = vote_summary.first()
            winner_votes = winner_info["total"]

            top_candidate_count = vote_summary.filter(
                total=winner_votes
            ).count()

            is_tie = top_candidate_count > 1

            winner = None

            total_votes = Vote.objects.filter(
                candidate__position__election=election,
                candidate__position=position,
            ).count()

            winner_percentage = (
                Decimal(winner_votes)
                * Decimal("100")
                / Decimal(total_votes)
            )

            turnout_percentage = Decimal("0")

            if verified_voters > 0:
                turnout_percentage = (
                    Decimal(total_votes)
                    * Decimal("100")
                    / Decimal(verified_voters)
                )
                
            if not is_tie:
                winner = Candidate.objects.get(
                    id=winner_info["candidate"]
                )
                winner.total_votes = winner_votes
                winner.save(update_fields=["total_votes"])



            result = ElectionResult.objects.create(
                election=election,
                position=position,
                winner=winner,
                is_tie=is_tie,
                total_votes_cast=total_votes,
                winner_votes=winner_votes,
                winner_percentage=round(
                    winner_percentage,
                    2,
                ),
                turnout_percentage=round(
                    turnout_percentage,
                    2,
                ),
            )

            created_results.append(result)

        return created_results


    @staticmethod
    def position_candidate_ranking(position):
        """
        Returns ranking for all candidates in one position.
        """

        candidates = Candidate.objects.filter(
            position=position,
            is_active=True,
        )

        rankings = []

        total_votes = Vote.objects.filter(
            candidate__position=position,
        ).count()

        for candidate in candidates:

            vote_count = Vote.objects.filter(
                candidate=candidate,
            ).count()

            percentage = 0

            if total_votes > 0:
                percentage = round(
                    vote_count * 100 / total_votes,
                    2,
                )

            rankings.append({
                "candidate": candidate,
                "votes": vote_count,
                "percentage": percentage,
            })

        rankings.sort(
            key=lambda item: item["votes"],
            reverse=True,
        )

        # Ranking numbers
        for index, row in enumerate(rankings, start=1):
            row["rank"] = index

        return rankings

    @staticmethod
    def detect_tie(position):

        rankings = ResultService.position_candidate_ranking(position)

        if len(rankings) < 2:
            return False

        return rankings[0]["votes"] == rankings[1]["votes"]