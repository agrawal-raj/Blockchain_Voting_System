from rest_framework import serializers


class DashboardSerializer(serializers.Serializer):

    organizations = serializers.IntegerField()

    total_elections = serializers.IntegerField()

    active_elections = serializers.IntegerField()

    completed_elections = serializers.IntegerField()

    upcoming_elections = serializers.IntegerField()

    positions = serializers.IntegerField()

    candidates = serializers.IntegerField()

    voters = serializers.IntegerField()

    votes = serializers.IntegerField()

    voting_percentage = serializers.FloatField()



class ElectionOverviewSerializer(serializers.Serializer):

    election_id = serializers.UUIDField()
    election_title = serializers.CharField()
    organization = serializers.CharField()

    status = serializers.CharField()

    registered_voters = serializers.IntegerField()
    verified_voters = serializers.IntegerField()
    eligible_voters = serializers.IntegerField()

    votes_cast = serializers.IntegerField()
    turnout_percentage = serializers.FloatField()

    positions = serializers.IntegerField()
    candidates = serializers.IntegerField()

    blockchain_blocks = serializers.IntegerField()
    blockchain_verified = serializers.BooleanField()

    results_published = serializers.BooleanField()


class ElectionTurnoutSerializer(serializers.Serializer):

    registered_voters = serializers.IntegerField()

    verified_voters = serializers.IntegerField()

    eligible_voters = serializers.IntegerField()

    votes_cast = serializers.IntegerField()

    remaining_voters = serializers.IntegerField()

    turnout_percentage = serializers.FloatField()

    not_voted_percentage = serializers.FloatField()



class PositionVoteSerializer(serializers.Serializer):

    position_id = serializers.UUIDField()

    position_name = serializers.CharField()

    total_candidates = serializers.IntegerField()

    total_votes = serializers.IntegerField()



class CandidatePerformanceSerializer(serializers.Serializer):

    candidate_id = serializers.UUIDField()

    candidate_name = serializers.CharField()

    position = serializers.CharField()

    votes = serializers.IntegerField()

    vote_percentage = serializers.FloatField()

    rank = serializers.IntegerField()

    is_winner = serializers.BooleanField()

    is_tie = serializers.BooleanField()

class HourlyTurnoutSerializer(serializers.Serializer):

    hour = serializers.CharField()

    votes = serializers.IntegerField()


class GenderDistributionSerializer(serializers.Serializer):

    gender = serializers.CharField()

    votes = serializers.IntegerField()

    percentage = serializers.FloatField()


class ClassDistributionSerializer(serializers.Serializer):

    groups = serializers.DictField(
        child=serializers.CharField()
    )

    votes = serializers.IntegerField()


class RemainingTimeSerializer(serializers.Serializer):
    days = serializers.IntegerField()
    hours = serializers.IntegerField()
    minutes = serializers.IntegerField()


class LiveElectionStatusSerializer(serializers.Serializer):

    election_title = serializers.CharField()
    status = serializers.CharField()

    start_time = serializers.DateTimeField()
    end_time = serializers.DateTimeField()

    eligible_voters = serializers.IntegerField()
    votes_cast = serializers.IntegerField()
    remaining_voters = serializers.IntegerField()

    turnout_percentage = serializers.FloatField()

    voting_open = serializers.BooleanField()

    remaining_time = RemainingTimeSerializer()

    blockchain_verified = serializers.BooleanField()
    blockchain_blocks = serializers.IntegerField()

    results_published = serializers.BooleanField()


class BlockchainHealthSerializer(serializers.Serializer):

    total_votes = serializers.IntegerField()

    total_blocks = serializers.IntegerField()

    verified_blocks = serializers.IntegerField()

    invalid_blocks = serializers.IntegerField()

    integrity_percentage = serializers.FloatField()

    is_blockchain_valid = serializers.BooleanField()

    last_verified_at = serializers.DateTimeField()