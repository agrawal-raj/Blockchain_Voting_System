import api from "./api";

const publicVoterRegistrationService = {

    async getAvailableForms() {
        const response = await api.get(
            "/voter-management/public/forms/"
        );

        return response.data;
    },


    async getForm(formId) {
        const response = await api.get(
            `/voter-management/public/forms/${formId}/`
        );

        return response.data;
    },


    async submitRegistration(
        registrationFormId,
        responses
    ) {
        const response = await api.post(
            "/voter-management/registrations/",
            {
                registration_form: registrationFormId,
                responses,
            }
        );

        return response.data;
    },


    async validateActivationToken(token) {
        const response = await api.post(
            "/voter-management/registrations/activation/validate/",
            {
                token,
            }
        );

        return response.data;
    },


    async activateAccount(data) {
        const response = await api.post(
            "/voter-management/registrations/activate-account/",
            data
        );

        return response.data;
    },


    async resendActivationLink(data) {
        const response = await api.post(
            "/voter-management/registrations/activation/resend/",
            data
        );

        return response.data;
    },

};

export default publicVoterRegistrationService;