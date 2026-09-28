import api from "./api";


const registrationFormService = {

    async getForms() {

        const response = await api.get(
            "/voter-management/forms/"
        );

        return response.data;
    },


    async getForm(id) {

        const response = await api.get(
            `/voter-management/forms/${id}/`
        );

        return response.data;
    },


    async createForm(data) {

        const response = await api.post(
            "/voter-management/forms/",
            data
        );

        return response.data;
    },


    async updateForm(id, data) {

        const response = await api.put(
            `/voter-management/forms/${id}/`,
            data
        );

        return response.data;
    },


    async publishForm(id) {

        const response = await api.post(
            `/voter-management/forms/${id}/publish/`
        );

        return response.data;
    },

    async unpublishForm(id) {

        const response = await api.post(
            `/voter-management/forms/${id}/unpublish/`
        );

        return response.data;
    },


    async closeForm(id) {

        const response = await api.post(
            `/voter-management/forms/${id}/close/`
        );

        return response.data;
    },

};


export default registrationFormService;