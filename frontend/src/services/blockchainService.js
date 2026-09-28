import api from "./api";


const blockchainService = {


    /*
     * ============================================================
     * GLOBAL BLOCKCHAIN
     * ============================================================
     */

    async getBlocks() {

        const response =
            await api.get("/blockchain/");

        return response.data;

    },


    async getBlock(blockNumber) {

        const response =
            await api.get(
                `/blockchain/${blockNumber}/`
            );

        return response.data;

    },


    async verifyBlockchain() {

        const response =
            await api.get(
                "/blockchain/verify/"
            );

        return response.data;

    },


    /*
     * ============================================================
     * ELECTION BLOCKCHAIN
     * ============================================================
     */

    async verifyElection(electionId) {

        const response =
            await api.get(
                `/blockchain/election/${electionId}/verify/`
            );

        return response.data;

    },


    async getElectionAudit(electionId) {

        const response =
            await api.get(
                `/blockchain/election/${electionId}/audit/`
            );

        return response.data;

    },


    /*
     * ============================================================
     * SINGLE BLOCK
     * ============================================================
     */

    async verifyBlock(blockNumber) {

        const response =
            await api.get(
                `/blockchain/block/${blockNumber}/verify/`
            );

        return response.data;

    },

};


export default blockchainService;