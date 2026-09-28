import api from "./api";


const voterRegistrationService = {

    async getRegistrations(
        electionId,
        filters = {}
    ) {

        const params = {};

        if (filters.verificationStatus) {
            params.status =
                filters.verificationStatus;
        }

        if (filters.registrationStatus) {
            params.registration_status =
                filters.registrationStatus;
        }

        if (filters.search?.trim()) {
            params.search =
                filters.search.trim();
        }

        const response = await api.get(
            `/voter-management/elections/${electionId}/registrations/`,
            {
                params,
            }
        );

        return response.data;
    },

};


export default voterRegistrationService;