import api from "./api";

const dashboardService = {

    /**
     * ============================================================
     * GLOBAL ADMIN DASHBOARD
     * ============================================================
     */

    async getDashboard() {

        const response = await api.get(
            "/dashboard/"
        );

        return response.data;
    },


    /**
     * ============================================================
     * ELECTION OVERVIEW
     * ============================================================
     */

    async getElectionOverview(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/overview/`
        );

        return response.data.overview;
    },


    /**
     * ============================================================
     * ELECTION TURNOUT
     * ============================================================
     */

    async getElectionTurnout(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/turnout/`
        );

        return response.data.turnout;
    },


    /**
     * ============================================================
     * VOTES BY POSITION
     * ============================================================
     */

    async getVotesByPosition(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/votes-by-position/`
        );

        return response.data.positions;
    },


    /**
     * ============================================================
     * CANDIDATE PERFORMANCE
     * ============================================================
     */

    async getCandidatePerformance(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/candidate-performance/`
        );

        return response.data.candidates;
    },


    /**
     * ============================================================
     * HOURLY TURNOUT
     * ============================================================
     */

    async getHourlyTurnout(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/hourly-turnout/`
        );

        return response.data.hourly_turnout;
    },


    /**
     * ============================================================
     * CLASS DISTRIBUTION
     * ============================================================
     */

    async getClassDistribution(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/class-distribution/`
        );

        return {
        grouping_fields: response.data.grouping_fields ?? [],
        class_distribution: response.data.class_distribution ?? [],
        };
    },


    /**
     * ============================================================
     * LIVE ELECTION STATUS
     * ============================================================
     */

    async getLiveStatus(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/live-status/`
        );

        return response.data.live_status;
    },


    /**
     * ============================================================
     * BLOCKCHAIN HEALTH
     * ============================================================
     */

    async getBlockchainHealth(electionId) {

        const response = await api.get(
            `/dashboard/elections/${electionId}/blockchain-health/`
        );

        return response.data.blockchain_health;
    },

};

export default dashboardService;