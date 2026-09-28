import api from "./api";


const auditService = {

    async getAuditLogs(params = {}) {

        const response = await api.get(
            "/audit/",
            {
                params,
            }
        );

        return response.data;

    },

};


export default auditService;