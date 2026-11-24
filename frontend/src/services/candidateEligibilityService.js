import api from "./api";


const candidateEligibilityService = {

    /*
     * ============================================================
     * CANDIDATE ELIGIBILITY RULES
     * ============================================================
     */

    async getRules(positionId) {

        const response = await api.get(
            `/candidates/eligibility/positions/${positionId}/rules/`
        );

        return response.data;
    },


    async createRule(positionId, data) {

        const response = await api.post(
            `/candidates/eligibility/positions/${positionId}/rules/`,
            data
        );

        return response.data;
    },


    async updateRule(ruleId, data) {

        const response = await api.put(
            `/candidates/eligibility/rules/${ruleId}/`,
            data
        );

        return response.data;
    },


    async deleteRule(ruleId) {

        await api.delete(
            `/candidates/eligibility/rules/${ruleId}/`
        );

        return true;
    },


    /*
     * ============================================================
     * CANDIDATE ELIGIBILITY EVALUATION
     * ============================================================
     */

    async evaluate(positionId) {

        const response = await api.post(
            `/candidates/eligibility/positions/${positionId}/evaluate/`
        );

        return response.data;
    },


    async getResults(positionId) {

        const response = await api.get(
            `/candidates/eligibility/positions/${positionId}/`
        );

        return response.data;
    },


    async getEligibleVoters(positionId) {

        const response = await api.get(
            `/candidates/eligibility/positions/${positionId}/eligible-voters/`
        );

        return response.data;
    },

};


export default candidateEligibilityService;