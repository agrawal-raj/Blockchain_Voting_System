
import api from "./api";

const candidateNominationService = {
    // ADMIN — NOMINATION FORM MANAGEMENT

    async getForms() {
        const response = await api.get(
            "/candidates/nomination/forms/"
        );
        return response.data;
    },

    async createForm(data) {
        const response = await api.post(
            "/candidates/nomination/forms/",
            data
        );
        return response.data;
    },

    async getForm(id) {
        const response = await api.get(
            `/candidates/nomination/forms/${id}/`
        );
        return response.data;
    },

    async updateForm(id, data) {
        const response = await api.put(
            `/candidates/nomination/forms/${id}/`,
            data
        );
        return response.data;
    },

    async publishForm(id) {
        const response = await api.post(
            `/candidates/nomination/forms/${id}/publish/`
        );
        return response.data;
    },

    async closeForm(id) {
        const response = await api.post(
            `/candidates/nomination/forms/${id}/close/`
        );
        return response.data;
    },

    // VOTER — AVAILABLE FORMS

    async getAvailableForms() {
        const response = await api.get(
            "/candidates/nomination/available/"
        );
        return response.data;
    },

    async getPublicForm(id) {
        const response = await api.get(
            `/candidates/nomination/forms/${id}/public/`
        );
        return response.data;
    },

    // VOTER — NOMINATION SUBMISSION

    async submitNomination(formId, data) {
        const response = await api.post(
            `/candidates/nomination/forms/${formId}/submit/`,
            data
        );
        return response.data;
    },

    async getMyNominations() {
        const response = await api.get(
            "/candidates/nomination/my-nominations/"
        );
        return response.data;
    },

    // ADMIN — NOMINATION REVIEW

    async getAdminNominations(params = {}) {
        const response = await api.get(
            "/candidates/nomination/admin/",
            { params }
        );
        return response.data;
    },

    async getAdminNomination(id) {
        const response = await api.get(
            `/candidates/nomination/admin/${id}/`
        );
        return response.data;
    },

    async getAdminStatistics(params = {}) {
        const response = await api.get(
            "/candidates/nomination/admin/statistics/",
            { params }
        );
        return response.data;
    },

    async approveNomination(id) {
        const response = await api.post(
            `/candidates/nomination/admin/${id}/approve/`
        );
        return response.data;
    },

    async rejectNomination(id, data) {
        // Support both the current page's string argument
        // and an object containing rejection_reason.
        const payload =
            typeof data === "string"
                ? { rejection_reason: data }
                : data;

        const response = await api.post(
            `/candidates/nomination/admin/${id}/reject/`,
            payload
        );
        return response.data;
    },

    // BACKWARD-COMPATIBLE ALIASES
    // These names are called by CandidateNominationPage.jsx.

    async getNominations(params = {}) {
        return this.getAdminNominations(params);
    },

    async getStatistics(params = {}) {
        return this.getAdminStatistics(params);
    },

    async getNomination(id) {
        return this.getAdminNomination(id);
    },
};

export default candidateNominationService;
