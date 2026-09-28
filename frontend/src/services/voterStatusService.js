import api from "./api";

const voterStatusService = {
    async getMyStatus() {
        const response = await api.get(
            "/voter-management/my-status/"
        );

        return response.data;
    },
};

export default voterStatusService;