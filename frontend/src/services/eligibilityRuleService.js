import api from "./api";


const eligibilityRuleService = {

    async getRules(formId) {

        const response = await api.get(
            `/voter-management/forms/${formId}/eligibility-rules/`
        );

        return response.data;
    },


    async createRule(formId, data) {

        const response = await api.post(
            `/voter-management/forms/${formId}/eligibility-rules/`,
            data
        );

        return response.data;
    },


    async getRule(ruleId) {

        const response = await api.get(
            `/voter-management/eligibility-rules/${ruleId}/`
        );

        return response.data;
    },


    async updateRule(ruleId, data) {

        const response = await api.put(
            `/voter-management/eligibility-rules/${ruleId}/`,
            data
        );

        return response.data;
    },


    async deleteRule(ruleId) {

        await api.delete(
            `/voter-management/eligibility-rules/${ruleId}/`
        );

        return true;
    },

};


export default eligibilityRuleService;