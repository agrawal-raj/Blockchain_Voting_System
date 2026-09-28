import api from "./api";


const candidateNominationService = {

    /**
     * Get candidate nominations for Admin.
     *
     * Supported backend filters:
     * - election
     * - position
     * - status
     * - search
     */
    async getNominations(params = {}) {

        const response = await api.get(
            "/candidates/nomination/admin/",
            {
                params,
            }
        );

        return response.data;
    },


    /**
     * Get full details for one nomination,
     * including submitted dynamic responses.
     */
    async getNomination(id) {

        const response = await api.get(
            `/candidates/nomination/admin/${id}/`
        );

        return response.data;
    },


    /**
     * Get Admin nomination statistics.
     *
     * Optional:
     * {
     *     election: electionId
     * }
     */
    async getStatistics(params = {}) {

        const response = await api.get(
            "/candidates/nomination/admin/statistics/",
            {
                params,
            }
        );

        return response.data;
    },


    /**
     * Approve a pending nomination.
     *
     * Backend automatically creates the Candidate.
     */
    async approveNomination(id) {

        const response = await api.post(
            `/candidates/nomination/admin/${id}/approve/`
        );

        return response.data;
    },


    /**
     * Reject a pending nomination.
     */
    async rejectNomination(
        id,
        reason
    ) {

        const response = await api.post(
            `/candidates/nomination/admin/${id}/reject/`,
            {
                reason,
            }
        );

        return response.data;
    },

};


export default candidateNominationService;