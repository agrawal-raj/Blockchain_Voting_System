import api from "./api";


const verificationService = {

    async getSummary(
        electionId
    ) {

        const response = await api.get(
            `/voter-management/elections/${electionId}/verification-summary/`
        );

        return response.data;
    },


    async autoVerifyRegistration(
        registrationId
    ) {

        const response = await api.post(
            `/voter-management/registrations/${registrationId}/auto-verify/`
        );

        return response.data;
    },


    async bulkAutoVerify(
        electionId
    ) {

        const response = await api.post(
            `/voter-management/elections/${electionId}/auto-verify/`
        );

        return response.data;
    },


    async approve(
        registrationId,
        notes = ""
    ) {

        const response = await api.post(
            `/voter-management/registrations/${registrationId}/approve/`,
            {
                action: "approve",
                notes,
            }
        );

        return response.data;
    },


    async reject(
        registrationId,
        notes
    ) {

        const response = await api.post(
            `/voter-management/registrations/${registrationId}/reject/`,
            {
                action: "reject",
                notes,
            }
        );

        return response.data;
    },

};


export default verificationService;