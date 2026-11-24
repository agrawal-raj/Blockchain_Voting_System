# from rest_framework import serializers

# from elections.models import Election
# from positions.models import Position
# from candidates.models import Candidate

# from .models import Vote


# class VoteSerializer(serializers.Serializer):

#     candidate = serializers.UUIDField()


# class AvailableElectionSerializer(serializers.ModelSerializer):

#     organization = serializers.CharField(
#         source="organization.name",
#         read_only=True,
#     )

#     class Meta:

#         model = Election

#         fields = [
#             "id",
#             "title",
#             "description",
#             "organization",
#             "start_date",
#             "end_date",
#             "status",
#         ]


# class PositionSerializer(serializers.ModelSerializer):

#     class Meta:

#         model = Position

#         fields = [
#             "id",
#             "title",
#             "display_order",
#         ]


# class CandidateVotingSerializer(serializers.ModelSerializer):

#     full_name = serializers.SerializerMethodField()

#     class Meta:

#         model = Candidate

#         fields = [
#             "id",
#             "full_name",
#             "designation",
#             "photo",
#             "election_symbol",
#             "bio",
#             "manifesto",
#         ]

#     def get_full_name(self, obj):

#         return f"{obj.first_name} {obj.last_name}"


# class VoteHistorySerializer(serializers.ModelSerializer):

#     vote_id = serializers.UUIDField(
#         source="id",
#         read_only=True,
#     )

#     election = serializers.CharField(
#         source="candidate.position.election.title",
#         read_only=True,
#     )

#     organization = serializers.CharField(
#         source="candidate.position.election.organization.name",
#         read_only=True,
#         allow_null=True,
#     )

#     position = serializers.CharField(
#         source="candidate.position.title",
#         read_only=True,
#     )

#     # candidate = serializers.SerializerMethodField()

#     class Meta:

#         model = Vote

#         fields = [
#             "vote_id",
#             "election",
#             "organization",
#             "position",
#             "candidate",
#             "voted_at",
#         ]

#         read_only_fields = fields

#     def get_candidate(self, obj):

#         return (
#             f"{obj.candidate.first_name} "
#             f"{obj.candidate.last_name}"
#         )


# class VoteVerificationSerializer(serializers.Serializer):

#     verified = serializers.BooleanField()

#     vote_id = serializers.UUIDField()

#     election = serializers.CharField()

#     organization = serializers.CharField(
#         allow_null=True
#     )

#     position = serializers.CharField()

#     candidate = serializers.CharField()

#     voted_at = serializers.DateTimeField()

#     block_number = serializers.IntegerField()

#     block_hash = serializers.CharField()

#     previous_hash = serializers.CharField()

#     merkle_root = serializers.CharField()

#     message = serializers.CharField()


# class CastVoteSerializer(serializers.Serializer):
#     election = serializers.UUIDField()
#     position = serializers.UUIDField()
#     candidate = serializers.UUIDField()


# class PositionCandidateSerializer(serializers.ModelSerializer):
#     full_name = serializers.SerializerMethodField()
#     election_symbol = serializers.ImageField(read_only=True)
#     photo = serializers.ImageField(read_only=True)

#     class Meta:
#         model = Candidate
#         fields = [
#             "id",
#             "first_name",
#             "last_name",
#             "full_name",
#             "gender",
#             "designation",
#             "bio",
#             "photo",
#             "election_symbol",
#             "manifesto",
#             "total_votes",
#         ]

#     def get_full_name(self, obj):
#         return f"{obj.first_name} {obj.last_name}"


# class ElectionPositionSerializer(serializers.ModelSerializer):

#     candidates = serializers.SerializerMethodField()

#     class Meta:
#         model = Position
#         fields = [
#             "id",
#             "title",
#             "description",
#             "candidates",
#         ]

#     def get_candidates(self, obj):
#         candidates = obj.candidates.all().order_by(
#             "first_name", "last_name",
#         )
#         return PositionCandidateSerializer(
#             candidates,
#             many=True,
#         ).data


# class VoteHistorySerializer(serializers.ModelSerializer):
#     vote_id = serializers.UUIDField(source="id", read_only=True)
#     election_title = serializers.CharField(
#         source="candidate.position.election.title",
#         read_only=True,
#     )
#     position_title = serializers.CharField(
#         source="candidate.position.title",
#         read_only=True,
#     )

#     class Meta:
#         model = Vote
#         fields = [
#             "vote_id",
#             "election_title",
#             "position_title",
#             "voted_at",
#         ]
#         read_only_fields = fields

# # class VoteHistorySerializer(serializers.ModelSerializer):

# #     election_title = serializers.CharField(
# #         source="election.title",
# #         read_only=True,
# #     )

# #     position_title = serializers.CharField(
# #         source="position.title",
# #         read_only=True,
# #     )

# #     candidate_name = serializers.CharField(
# #         source="candidate.name",
# #         read_only=True,
# #     )

# #     class Meta:
# #         model = Vote
# #         fields = [
# #             "id",
# #             "election_title",
# #             "position_title",
# #             "candidate_name",
# #             "transaction_hash",
# #             "created_at",
# #         ]


from rest_framework import serializers

from elections.models import Election
from positions.models import Position
from candidates.models import Candidate

from .models import Vote


class VoteSerializer(serializers.Serializer):

    candidate = serializers.UUIDField()


class AvailableElectionSerializer(serializers.ModelSerializer):

    organization = serializers.CharField(
        source="organization.name",
        read_only=True,
    )

    class Meta:

        model = Election

        fields = [
            "id",
            "title",
            "description",
            "organization",
            "start_date",
            "end_date",
            "status",
        ]


class PositionSerializer(serializers.ModelSerializer):

    class Meta:

        model = Position

        fields = [
            "id",
            "title",
            "display_order",
        ]


class CandidateVotingSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()

    class Meta:

        model = Candidate

        fields = [
            "id",
            "full_name",
            "designation",
            "photo",
            "election_symbol",
            "bio",
            "manifesto",
        ]

    def get_full_name(self, obj):

        return f"{obj.first_name} {obj.last_name}"


class VoteHistorySerializer(serializers.ModelSerializer):
    """
    Read-only history representation. Names are derived through the existing
    Vote -> Candidate -> Position -> Election relationships.
    """
    vote_id = serializers.UUIDField(source="id", read_only=True)
    election = serializers.CharField(
        source="candidate.position.election.title",
        read_only=True,
    )
    election_title = serializers.CharField(
        source="candidate.position.election.title",
        read_only=True,
    )
    organization = serializers.CharField(
        source="candidate.position.election.organization.name",
        read_only=True,
        allow_null=True,
    )
    position = serializers.CharField(
        source="candidate.position.title",
        read_only=True,
    )
    position_title = serializers.CharField(
        source="candidate.position.title",
        read_only=True,
    )
    candidate = serializers.SerializerMethodField()

    class Meta:
        model = Vote
        fields = [
            "vote_id",
            "election",
            "election_title",
            "organization",
            "position",
            "position_title",
            "candidate",
            "voted_at",
        ]
        read_only_fields = fields

    def get_candidate(self, obj):
        if not obj.candidate_id:
            return None
        return f"{obj.candidate.first_name} {obj.candidate.last_name}".strip()


class VoteVerificationSerializer(serializers.Serializer):

    verified = serializers.BooleanField()

    vote_id = serializers.UUIDField()

    election = serializers.CharField()

    organization = serializers.CharField(
        allow_null=True
    )

    position = serializers.CharField()

    candidate = serializers.CharField()

    voted_at = serializers.DateTimeField()

    block_number = serializers.IntegerField()

    block_hash = serializers.CharField()

    previous_hash = serializers.CharField()

    merkle_root = serializers.CharField()

    message = serializers.CharField()


class CastVoteSerializer(serializers.Serializer):
    election = serializers.UUIDField()
    position = serializers.UUIDField()
    candidate = serializers.UUIDField()


class PositionCandidateSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    election_symbol = serializers.ImageField(read_only=True)
    photo = serializers.ImageField(read_only=True)

    class Meta:
        model = Candidate
        fields = [
            "id",
            "first_name",
            "last_name",
            "full_name",
            "gender",
            "designation",
            "bio",
            "photo",
            "election_symbol",
            "manifesto",
            "total_votes",
        ]

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"


class ElectionPositionSerializer(serializers.ModelSerializer):

    candidates = serializers.SerializerMethodField()

    class Meta:
        model = Position
        fields = [
            "id",
            "title",
            "description",
            "candidates",
        ]

    def get_candidates(self, obj):
        candidates = obj.candidates.all().order_by(
            "first_name", "last_name",
        )
        return PositionCandidateSerializer(
            candidates,
            many=True,
        ).data
