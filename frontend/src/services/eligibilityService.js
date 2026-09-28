import api from "./api";


const eligibilityService = {

    getSummary: async (electionId) => {

        const response = await api.get(
            `/voter-management/elections/${electionId}/eligibility-summary/`
        );

        return response.data;
    },


    getResults: async (electionId) => {

        const response = await api.get(
            `/voter-management/elections/${electionId}/eligibilities/`
        );

        return response.data;
    },


    evaluateElection: async (electionId) => {

        const response = await api.post(
            `/voter-management/elections/${electionId}/evaluate-eligibility/`
        );

        return response.data;
    },


    evaluateRegistration: async (registrationId) => {

        const response = await api.post(
            `/voter-management/registrations/${registrationId}/evaluate-eligibility/`
        );

        return response.data;
    },


    getEligibleVoters: async (electionId) => {

        const response = await api.get(
            `/voter-management/elections/${electionId}/eligible-voters/`
        );

        return response.data;
    },

};


export default eligibilityService;