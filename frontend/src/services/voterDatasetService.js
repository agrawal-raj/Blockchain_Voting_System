import api from "./api";


const voterDatasetService = {

    async getDatasets() {

        const response = await api.get(
            "/voter-management/datasets/"
        );

        return response.data;
    },


    async getDataset(id) {

        const response = await api.get(
            `/voter-management/datasets/${id}/`
        );

        return response.data;
    },


    async uploadDataset(data) {

        const response = await api.post(
            "/voter-management/datasets/",
            data,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            }
        );

        return response.data;
    },


    async processDataset(id) {

        const response = await api.post(
            `/voter-management/datasets/${id}/process/`
        );

        return response.data;
    },

    async deleteDataset(id) {

        const response = await api.delete(
            `/voter-management/datasets/${id}/`
        );

        return response.data;
    },

};


export default voterDatasetService;