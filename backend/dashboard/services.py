from django.db.models import Count
from django.db.models import Exists, OuterRef
from django.utils import timezone
from datetime import timedelta

from organizations.models import Organization
from elections.models import Election
from positions.models import Position
from candidates.models import Candidate
from voting.models import Vote
from accounts.models import User
from voter_management.models import (
    VoterRegistration,
    ElectionEligibility,
)
from blockchain.models import BlockchainBlock
from results.models import ElectionResult

from blockchain.validators import BlockchainValidator


class DashboardService:

    @staticmethod
    def dashboard():

        total_orgs = Organization.objects.count()

        total_elections = Election.objects.count()

        active_elections = Election.objects.filter(
            status="ACTIVE"
        ).count()

        completed_elections = Election.objects.filter(
            status="COMPLETED"
        ).count()

        draft_elections = Election.objects.filter(
            status="DRAFT"
        ).count()

        total_positions = Position.objects.count()

        total_candidates = Candidate.objects.count()

        total_voters = User.objects.filter(
            role="VOTER"
        ).count()

        eligible_pairs = ElectionEligibility.objects.filter(
                status=ElectionEligibility.Status.ELIGIBLE
            ).values(
                "election_id",
                "voter_id",
            ).distinct()

        eligible_count = eligible_pairs.count()

        voted_pairs = ElectionEligibility.objects.filter(
                status=ElectionEligibility.Status.ELIGIBLE
            ).annotate(
                has_voted=Exists(
                    Vote.objects.filter(
                        voter_id=OuterRef("voter_id"),
                        candidate__position__election_id=OuterRef("election_id"),
                    )
                )
            ).filter(
                has_voted=True
            ).values(
                "election_id",
                "voter_id",
            ).distinct()

        participating_count = voted_pairs.count()

        voting_percentage = (
                round(participating_count * 100 / eligible_count, 2)
                if eligible_count else 0
            )

        

        return {

            "organizations": total_orgs,

            "total_elections": total_elections,

            "active_elections": active_elections,

            "completed_elections": completed_elections,

            "upcoming_elections": draft_elections,

            "positions": total_positions,

            "candidates": total_candidates,

            "voters": total_voters,

            "votes": participating_count,

            "voting_percentage": voting_percentage,

        }
    


class AnalyticsService:

    @staticmethod
    def get_election_overview(election):
        registered_voters = VoterRegistration.objects.filter(
            election=election
        ).count()

        verified_voters = VoterRegistration.objects.filter(
            election=election,
            status=VoterRegistration.Status.VERIFIED,
        ).count()

        eligible_voters = ElectionEligibility.objects.filter(
            election=election,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).count()

        votes = Vote.objects.filter(
            candidate__position__election=election
        )

        votes_cast = votes.count()

        participating_voters = (
            votes
            .values("voter_id")
            .distinct()
            .count()
        )

        turnout_percentage = 0

        if eligible_voters:
            turnout_percentage = round(
                (participating_voters / eligible_voters) * 100,
                2,
            )

        positions = Position.objects.filter(
            election=election
        ).count()

        candidates = Candidate.objects.filter(
            position__election=election
        ).count()

        blockchain_verified = (
            BlockchainValidator.verify_election(election)["blockchain_valid"]
        )

        blockchain_blocks = BlockchainBlock.objects.filter(
            vote__candidate__position__election=election
        ).count()

        results_published = ElectionResult.objects.filter(
            election=election,
            is_published=True,
        ).exists()

        return {
            "election_id": election.id,
            "election_title": election.title,
            "organization": election.organization.name,
            "status": election.status,

            "registered_voters": registered_voters,
            "verified_voters": verified_voters,
            "eligible_voters": eligible_voters,

            "votes_cast": votes_cast,
            "turnout_percentage": turnout_percentage,

            "positions": positions,
            "candidates": candidates,

            "blockchain_blocks": blockchain_blocks,
            "blockchain_verified": blockchain_verified,

            "results_published": results_published,
        }

    
    @staticmethod
    def get_turnout_statistics(election):
        registered_voters = VoterRegistration.objects.filter(
            election=election
        ).count()

        verified_voters = VoterRegistration.objects.filter(
            election=election,
            status=VoterRegistration.Status.VERIFIED,
        ).count()

        eligible_voters = ElectionEligibility.objects.filter(
            election=election,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).count()

        votes = Vote.objects.filter(
        candidate__position__election=election
        )

        votes_cast = votes.count()

        participating_voters = (
            votes
            .values("voter_id")
            .distinct()
            .count()
        )

        remaining_voters = max(
            eligible_voters - participating_voters,
            0,
        )

        turnout_percentage = 0
        not_voted_percentage = 0

        if eligible_voters:
            turnout_percentage = round(
                (participating_voters / eligible_voters) * 100,
                2,
            )

            not_voted_percentage = round(
                (remaining_voters / eligible_voters) * 100,
                2,
            )

        return {
            "registered_voters": registered_voters,
            "verified_voters": verified_voters,
            "eligible_voters": eligible_voters,
            "votes_cast": votes_cast,
            "remaining_voters": remaining_voters,
            "turnout_percentage": turnout_percentage,
            "not_voted_percentage": not_voted_percentage,
        }


    @staticmethod
    def get_votes_by_position(election):

        positions = Position.objects.filter(
            election=election
        ).prefetch_related("candidates")

        data = []

        for position in positions:

            candidates = Candidate.objects.filter(
                position=position
            )

            total_votes = Vote.objects.filter(
                candidate__position=position
            ).count()

            data.append({
                "position_id": position.id,
                "position_name": position.title,
                "total_candidates": candidates.count(),
                "total_votes": total_votes,
            })

        return data


    @staticmethod
    def get_candidate_performance(election):
        positions = Position.objects.filter(election=election)

        performance = []

        for position in positions:
            candidates = list(
                Candidate.objects.filter(position=position)
                .annotate(vote_count=Count("votes"))
                .order_by("-vote_count", "first_name", "last_name")
            )

            total_votes = sum(c.vote_count for c in candidates)
            highest_votes = candidates[0].vote_count if candidates else 0

            top_count = sum(
                1 for c in candidates
                if c.vote_count == highest_votes and highest_votes > 0
            )

            is_tie = top_count > 1
            previous_votes = None
            current_rank = 0

            for index, candidate in enumerate(candidates, start=1):
                if candidate.vote_count != previous_votes:
                    current_rank = index

                percentage = (
                    round(candidate.vote_count * 100 / total_votes, 2)
                    if total_votes else 0
                )

                performance.append({
                    "candidate_id": candidate.id,
                    "candidate_name": (
                        f"{candidate.first_name} {candidate.last_name}"
                    ),
                    "position": position.title,
                    "votes": candidate.vote_count,
                    "vote_percentage": percentage,
                    "rank": current_rank,
                    "is_winner": (
                        top_count == 1
                        and candidate.vote_count == highest_votes
                        and highest_votes > 0
                    ),
                    "is_tie": (
                        is_tie
                        and candidate.vote_count == highest_votes
                    ),
                })

                previous_votes = candidate.vote_count

        return performance
    

    @staticmethod
    def get_hourly_turnout(election):
        votes = (
            Vote.objects.filter(
                candidate__position__election=election
            )
            .exclude(voted_at__isnull=True)
            .values_list("voted_at", flat=True)
        )

        # Group timestamps using Django's configured local timezone.
        # This avoids MySQL ExtractHour/CONVERT_TZ returning NULL.
        vote_map = {hour: 0 for hour in range(24)}

        for voted_at in votes.iterator(chunk_size=1000):
            local_voted_at = timezone.localtime(voted_at)
            vote_map[local_voted_at.hour] += 1

        return [
            {
                "hour": f"{hour:02d}:00",
                "votes": vote_map[hour],
            }
            for hour in range(24)
        ]


    @staticmethod
    def get_gender_distribution(election):

        votes = Vote.objects.filter(
            candidate__position__election=election
        ).select_related("voter")

        gender_count = {
            "MALE": 0,
            "FEMALE": 0,
            "OTHER": 0,
        }

        total_votes = votes.count()

        for vote in votes:
            gender = getattr(vote.voter, "gender", None)

            if gender in gender_count:
                gender_count[gender] += 1

        result = []

        for key, label in [
            ("MALE", "Male"),
            ("FEMALE", "Female"),
            ("OTHER", "Other"),
        ]:

            percentage = 0

            if total_votes:
                percentage = round(
                    (gender_count[key] / total_votes) * 100,
                    2,
                )

            result.append({
                "gender": label,
                "votes": gender_count[key],
                "percentage": percentage,
            })

        return result
    
    @staticmethod
    def get_class_distribution(election):
        """
        Build vote distribution using applicable fields configured
        in this election's registration form.

        Supported grouping fields:
        class, grade, section, department, division.
        """

        allowed_fields = {
            "class": "Class",
            "class_name": "Class",
            "grade": "Grade",
            "section": "Section",
            "department": "Department",
            "division": "Division",
        }

        # Get the registration form configured for this election.
        registration_form = getattr(
            election,
            "registration_form",
            None,
        )

        if not registration_form:
            return {
                "grouping_fields": [],
                "distribution": [],
            }

        configured_fields = registration_form.fields.all()

        grouping_fields = []

        for field in configured_fields:
            normalized_key = (
                field.field_key or ""
            ).strip().lower().replace(" ", "_")

            normalized_label = (
                field.label or ""
            ).strip().lower().replace(" ", "_")

            grouping_label = (
                allowed_fields.get(normalized_key)
                or allowed_fields.get(normalized_label)
            )

            if grouping_label:
                grouping_fields.append({
                    "key": field.field_key,
                    "label": field.label or grouping_label,
                })

        if not grouping_fields:
            return {
                "grouping_fields": [],
                "distribution": [],
            }

        votes = (
            Vote.objects.filter(
                candidate__position__election=election
            )
            .select_related("voter")
            .prefetch_related(
                "voter__voter_registrations__responses__field"
            )
        )

        distribution = {}

        for vote in votes:
            registration = (
                VoterRegistration.objects.filter(
                    election=election,
                    voter=vote.voter,
                )
                .prefetch_related("responses__field")
                .first()
            )

            if not registration:
                continue

            responses = {
                response.field.field_key: response.value.strip()
                for response in registration.responses.all()
            }

            group_values = {
                field["key"]: (
                    responses.get(field["key"]) or "Not provided"
                )
                for field in grouping_fields
            }

            group_key = tuple(
                group_values[field["key"]]
                for field in grouping_fields
            )

            if group_key not in distribution:
                distribution[group_key] = {
                    "groups": group_values,
                    "votes": 0,
                }

            distribution[group_key]["votes"] += 1

        return {
            "grouping_fields": grouping_fields,
            "distribution": sorted(
                distribution.values(),
                key=lambda item: tuple(
                    str(value).lower()
                    for value in item["groups"].values()
                ),
            ),
        }

    @staticmethod
    def get_live_status(election):

        now = timezone.now()

        eligible_voters = ElectionEligibility.objects.filter(
            election=election,
            status=ElectionEligibility.Status.ELIGIBLE,
        ).count()

        votes = Vote.objects.filter(
            candidate__position__election=election
        )

        votes_cast = votes.count()

        participating_voters = (
            votes
            .values("voter_id")
            .distinct()
            .count()
        )

        remaining_voters = max(
            eligible_voters - participating_voters,
            0,
        )

        turnout_percentage = 0

        if eligible_voters:
            turnout_percentage = round(
                (participating_voters / eligible_voters) * 100,
                2,
            )

        voting_open = (
            election.status == "ACTIVE"
            and election.start_date <= now
            and election.end_date >= now
        )

        remaining = timedelta()

        if voting_open:
            remaining = election.end_date - now

        days = remaining.days if remaining.total_seconds() > 0 else 0

        hours = (
            remaining.seconds // 3600
            if remaining.total_seconds() > 0
            else 0
        )

        minutes = (
            (remaining.seconds % 3600) // 60
            if remaining.total_seconds() > 0
            else 0
        )

        blockchain_blocks = BlockchainBlock.objects.filter(
            vote__candidate__position__election=election
        ).count()
        blockchain_verified = (
            BlockchainValidator.verify_election(election)["blockchain_valid"]
        )
        # blockchain_verified = blockchain_blocks == votes_cast

        results_published = ElectionResult.objects.filter(
            election=election,
            is_published=True,
        ).exists()

        return {
            "election_title": election.title,
            "status": election.status,

            "start_time": election.start_date,
            "end_time": election.end_date,

            "eligible_voters": eligible_voters,
            "votes_cast": votes_cast,
            "remaining_voters": remaining_voters,

            "turnout_percentage": turnout_percentage,

            "voting_open": voting_open,

            "remaining_time": {
                "days": days,
                "hours": hours,
                "minutes": minutes,
            },

            "blockchain_verified": blockchain_verified,
            "blockchain_blocks": blockchain_blocks,

            "results_published": results_published,
        }

    @staticmethod
    def get_blockchain_health(election):

        verification = BlockchainValidator.verify_election(
            election
        )

        total_votes = Vote.objects.filter(
            candidate__position__election=election
        ).count()

        total_blocks = verification["total_blocks"]
        verified_blocks = verification["verified_blocks"]
        invalid_blocks = verification["invalid_blocks"]

        integrity_percentage = 0

        if total_blocks:
            integrity_percentage = round(
                (verified_blocks / total_blocks) * 100,
                2,
            )

        return {
            "total_votes": total_votes,
            "total_blocks": total_blocks,
            "verified_blocks": verified_blocks,
            "invalid_blocks": invalid_blocks,

            "integrity_percentage": integrity_percentage,

            "is_blockchain_valid": verification["blockchain_valid"],

            "last_verified_at": timezone.now(),
        }