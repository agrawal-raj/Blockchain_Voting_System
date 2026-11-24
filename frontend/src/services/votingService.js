
import api from "./api";

const VotingSecurityService = {
    async getAvailableElections() {
        const response = await api.get("/voting/elections/");
        return response.data;
    },

    async getElectionDetails(id) {
        const response = await api.get(`/voting/elections/${id}/`);
        return response.data;
    },

    async getCandidates(positionId) {
        const response = await api.get(
            `/voting/positions/${positionId}/candidates/`
        );
        return response.data;
    },

    async castVote(electionId, positionId, candidateId) {
        // Fail early rather than silently sending an incomplete payload.
        if (!electionId || !positionId || !candidateId) {
            throw new Error(
                "Cannot cast vote: election, position, and candidate IDs are required."
            );
        }

        const payload = {
            election: electionId,
            position: positionId,
            candidate: candidateId,
        };

        const response = await api.post("/voting/cast/", payload);
        return response.data;
    },

    async getVoteHistory() {
        const response = await api.get("/voting/history/");
        return response.data;
    },

    async getMyVotes() {
        const response = await api.get("/voting/my-votes/");
        return response.data;
    },

    async verifyVoteBlockchain(voteId) {
        const response = await api.get(
            `/voting/history/${voteId}/verify/`
        );
        return response.data;
    },
};

export default VotingSecurityService;


