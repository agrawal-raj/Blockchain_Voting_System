import api from "./api";


const voterCandidateNominationService = {

    /**
     * ============================================================
     * AVAILABLE NOMINATION FORMS
     * ============================================================
     *
     * Returns published nomination forms for elections where
     * the currently logged-in voter is both:
     *
     * - VERIFIED
     * - ELIGIBLE
     */
    async getAvailableForms() {

        const response = await api.get(
            "/candidates/nomination/available/"
        );

        return response.data;
    },


    /**
     * ============================================================
     * PUBLIC NOMINATION FORM
     * ============================================================
     *
     * Loads one published nomination form together with its
     * dynamic fields and election information.
     */
    async getPublicForm(formId) {

        const response = await api.get(
            `/candidates/nomination/forms/${formId}/public/`
        );

        return response.data;
    },


    /**
     * ============================================================
     * SUBMIT NOMINATION
     * ============================================================
     *
     * Payload format:
     *
     * {
     *     position: "<position-uuid>",
     *     responses: {
     *         manifesto: "...",
     *         experience: "...",
     *         ...
     *     }
     * }
     */
    async submitNomination(
        formId,
        positionId,
        responses = {}
    ) {

        const response = await api.post(
            `/candidates/nomination/forms/${formId}/submit/`,
            {
                position: positionId,
                responses,
            }
        );

        return response.data;
    },


    /**
     * ============================================================
     * MY NOMINATIONS
     * ============================================================
     *
     * Returns CandidateNomination records belonging to the
     * currently authenticated voter.
     */
    async getMyNominations() {

        const response = await api.get(
            "/candidates/nomination/my-nominations/"
        );

        return response.data;
    },

};


export default voterCandidateNominationService;