import { useEffect, useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import PageHeader from "../../components/layout/PageHeader";

import electionService from "../../services/electionService";
import blockchainService from "../../services/blockchainService";


export default function Blockchain() {

    const [elections, setElections] = useState([]);

    const [selectedElectionId, setSelectedElectionId] =
        useState("");

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    /*
     * ============================================================
     * BLOCKCHAIN AUDIT STATE
     * ============================================================
     */

    const [auditSummary, setAuditSummary] = useState(null);

    const [blocks, setBlocks] = useState([]);

    const [auditLoading, setAuditLoading] = useState(false);

    const [auditError, setAuditError] = useState("");

    const [verifyLoading, setVerifyLoading] = useState(false);

    const [verifyMessage, setVerifyMessage] = useState("");

    const [verifyError, setVerifyError] = useState("");


    const [selectedBlock, setSelectedBlock] = useState(null);

    const [blockLoading, setBlockLoading] = useState(false);

    const [blockError, setBlockError] = useState("");

    const [blockVerifyLoading, setBlockVerifyLoading] =
        useState(false);

    const [blockVerification, setBlockVerification] =
        useState(null);

    const [globalVerification, setGlobalVerification] =
    useState(null);

    const [globalVerifyLoading, setGlobalVerifyLoading] =
        useState(false);

    const [globalVerifyError, setGlobalVerifyError] =
        useState("");


    /*
     * ============================================================
     * INITIAL LOAD
     * ============================================================
     */

    useEffect(() => {

        loadElections();

    }, []);


    /*
     * ============================================================
     * LOAD ELECTION OPTIONS
     * ============================================================
     */

    const loadElections = async () => {

        try {

            setLoading(true);

            setError("");

            const data =
                await electionService.getElectionOptions();

            setElections(
                Array.isArray(data)
                    ? data
                    : []
            );

        }

        catch (err) {

            console.error(
                "Failed to load elections for blockchain:",
                err
            );

            setElections([]);

            setError(
                "Unable to load elections."
            );

        }

        finally {

            setLoading(false);

        }

    };

    const loadElectionAudit = async (electionId) => {

        if (!electionId) {

            return;

        }


        try {

            setAuditLoading(true);

            setAuditError("");

            const data =
                await blockchainService.getElectionAudit(
                    electionId
                );


            setAuditSummary(
                data?.summary ?? null
            );


            setBlocks(
                Array.isArray(data?.blocks)
                    ? data.blocks
                    : []
            );

        }

        catch (err) {

            console.error(
                "Failed to load blockchain audit:",
                err
            );

            setAuditSummary(null);

            setBlocks([]);

            setAuditError(
                "Unable to load blockchain verification data."
            );

        }

        finally {

            setAuditLoading(false);

        }

    };


    /*
     * ============================================================
     * ELECTION SELECTION
     * ============================================================
     */

    const handleElectionChange = async (event) => {

        const electionId = event.target.value;

        setSelectedElectionId(electionId);

        setAuditSummary(null);

        setBlocks([]);

        setAuditError("");

        setVerifyMessage("");

        setVerifyError("");

        setSelectedBlock(null);

        setBlockVerification(null);

        setBlockError("");

        setBlockVerifyLoading(false);


        if (!electionId) {

            return;

        }

        await loadElectionAudit(
            electionId
        );


        try {

            setAuditLoading(true);

            const data =
                await blockchainService.getElectionAudit(
                    electionId
                );


            setAuditSummary(
                data?.summary ?? null
            );


            setBlocks(
                Array.isArray(data?.blocks)
                    ? data.blocks
                    : []
            );

        }

        catch (err) {

            console.error(
                "Failed to load blockchain audit:",
                err
            );

            setAuditSummary(null);

            setBlocks([]);

            setAuditError(
                "Unable to load blockchain verification data."
            );

        }

        finally {

            setAuditLoading(false);

        }

    };

    const handleVerifyElection = async () => {

        if (!selectedElectionId) {

            return;

        }


        try {

            setVerifyLoading(true);

            setVerifyMessage("");

            setVerifyError("");


            const data =
                await blockchainService.verifyElection(
                    selectedElectionId
                );


            const verification =
                data?.verification;


            if (!verification) {

                throw new Error(
                    "Invalid blockchain verification response."
                );

            }


            if (verification.blockchain_valid) {

                setVerifyMessage(
                    `Blockchain verification completed successfully. ${verification.verified_blocks ?? 0} of ${verification.total_blocks ?? 0} blocks verified.`
                );

            }

            else {

                setVerifyError(
                    `Blockchain verification detected integrity issues. ${verification.invalid_blocks ?? 0} invalid block(s) found.`
                );

            }


            /*
             * Refresh the audit report so the page displays
             * the latest verification information.
             */

            await loadElectionAudit(
                selectedElectionId
            );

        }

        catch (err) {

            console.error(
                "Failed to verify election blockchain:",
                err
            );

            setVerifyError(
                "Unable to verify the election blockchain."
            );

        }

        finally {

            setVerifyLoading(false);

        }

    };

    const handleViewBlock = async (blockNumber) => {

        try {

            setBlockLoading(true);

            setBlockError("");

            setBlockVerification(null);

            const data =
                await blockchainService.getBlock(
                    blockNumber
                );

            setSelectedBlock(
                data ?? null
            );

        }

        catch (err) {

            console.error(
                "Failed to load blockchain block:",
                err
            );

            setSelectedBlock(null);

            setBlockError(
                "Unable to load blockchain block details."
            );

        }

        finally {

            setBlockLoading(false);

        }

    };

    const handleVerifyBlock = async () => {

        if (!selectedBlock?.block_number) {

            return;

        }


        try {

            setBlockVerifyLoading(true);

            setBlockError("");

            setBlockVerification(null);


            const data =
                await blockchainService.verifyBlock(
                    selectedBlock.block_number
                );


            setBlockVerification(
                data ?? null
            );

        }

        catch (err) {

            console.error(
                "Failed to verify blockchain block:",
                err
            );

            setBlockVerification(null);

            setBlockError(
                "Unable to verify this blockchain block."
            );

        }

        finally {

            setBlockVerifyLoading(false);

        }

    };

    const handleVerifyGlobalBlockchain = async () => {

    try {

        setGlobalVerifyLoading(true);

        setGlobalVerifyError("");

        setGlobalVerification(null);


        const data =
            await blockchainService.verifyBlockchain();


        if (
            !data ||
            typeof data.valid !== "boolean"
        ) {

            throw new Error(
                "Invalid global blockchain verification response."
            );

        }


        setGlobalVerification(data);

    }

    catch (err) {

        console.error(
            "Failed to verify global blockchain:",
            err
        );

        setGlobalVerification(null);

        setGlobalVerifyError(
            "Unable to verify the global blockchain."
        );

    }

    finally {

        setGlobalVerifyLoading(false);

    }

};

    return (

        <DashboardLayout>

            <PageHeader
                title="Blockchain Verification"
                subtitle="Inspect and verify election blockchain integrity"
            />

            {/* ================================================= */}
{/* GLOBAL BLOCKCHAIN INTEGRITY                       */}
{/* ================================================= */}

<div className="bg-white shadow rounded p-6">


    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


        <div>

            <h2 className="text-xl font-semibold">

                Global Blockchain Integrity

            </h2>

            <p className="text-sm text-gray-500 mt-1">

                Verify the integrity and hash linkage of the
                complete blockchain.

            </p>

        </div>


        <button
            type="button"
            onClick={handleVerifyGlobalBlockchain}
            disabled={globalVerifyLoading}
            className={`px-4 py-2 rounded text-white font-medium transition ${
                globalVerifyLoading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-slate-800 hover:bg-slate-900"
            }`}
        >

            {
                globalVerifyLoading
                    ? "Verifying Global Chain..."
                    : "Verify Global Blockchain"
            }

        </button>


    </div>


    {/* ============================================= */}
    {/* GLOBAL VERIFICATION ERROR                     */}
    {/* ============================================= */}

    {
        globalVerifyError && (

            <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 mt-6">

                {globalVerifyError}

            </div>

        )
    }


    {/* ============================================= */}
    {/* GLOBAL VERIFICATION RESULT                    */}
    {/* ============================================= */}

    {
        globalVerification && (

            <div
                className={`border rounded p-5 mt-6 ${
                    globalVerification.valid
                        ? "bg-green-50 border-green-200"
                        : "bg-red-50 border-red-200"
                }`}
            >


                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


                    <div>

                        <h3
                            className={`text-lg font-semibold ${
                                globalVerification.valid
                                    ? "text-green-700"
                                    : "text-red-700"
                            }`}
                        >

                            {
                                globalVerification.valid
                                    ? "Global Blockchain Valid"
                                    : "Global Blockchain Integrity Failure"
                            }

                        </h3>


                        <p
                            className={`text-sm mt-1 ${
                                globalVerification.valid
                                    ? "text-green-700"
                                    : "text-red-700"
                            }`}
                        >

                            {
                                globalVerification.valid
                                    ? "All blockchain hashes and chain links passed verification."
                                    : "The global blockchain failed integrity verification."
                            }

                        </p>

                    </div>


                    <span
                        className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                            globalVerification.valid
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                        }`}
                    >

                        {
                            globalVerification.valid
                                ? "Valid"
                                : "Invalid"
                        }

                    </span>


                </div>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">


                    <div className="bg-white border rounded p-4">

                        <p className="text-sm text-gray-500">

                            Total Blockchain Blocks

                        </p>

                        <p className="text-2xl font-bold mt-1">

                            {globalVerification.total_blocks ?? 0}

                        </p>

                    </div>


                    <div className="bg-white border rounded p-4">

                        <p className="text-sm text-gray-500">

                            Chain Status

                        </p>

                        <p
                            className={`text-lg font-semibold mt-1 ${
                                globalVerification.valid
                                    ? "text-green-600"
                                    : "text-red-600"
                            }`}
                        >

                            {
                                globalVerification.valid
                                    ? "Integrity Verified"
                                    : "Integrity Failed"
                            }

                        </p>

                    </div>


                </div>


            </div>

        )
    }


</div>


            {/* ================================================= */}
            {/* ELECTION SELECTOR                                 */}
            {/* ================================================= */}

            <div className="bg-white shadow rounded p-6 mt-6">


                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


                    <div>

                        <h2 className="text-xl font-semibold">

                            Select Election

                        </h2>

                        <p className="text-sm text-gray-500 mt-1">

                            Choose an election to inspect its blockchain records.

                        </p>

                    </div>


                    <div className="w-full md:w-80">


                        {
                            loading ? (

                                <div className="border border-gray-300 rounded px-4 py-2 text-gray-500">

                                    Loading elections...

                                </div>

                            ) : (

                                <select
                                    value={selectedElectionId}
                                    onChange={handleElectionChange}
                                    className="w-full border border-gray-300 rounded px-4 py-2 bg-white"
                                >

                                    <option value="">

                                        Select Election

                                    </option>


                                    {
                                        elections.map(
                                            (election) => (

                                                <option
                                                    key={election.id}
                                                    value={election.id}
                                                >

                                                    {election.title}

                                                </option>

                                            )
                                        )
                                    }

                                </select>

                            )
                        }


                    </div>


                </div>


                {
                    error && (

                        <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 mt-6">

                            {error}

                        </div>

                    )
                }


            </div>


            {/* ================================================= */}
            {/* EMPTY STATE                                       */}
            {/* ================================================= */}

            {
                !selectedElectionId && (

                    <div className="bg-white shadow rounded p-8 mt-6 text-center">

                        <h3 className="text-lg font-semibold">

                            Blockchain Verification

                        </h3>

                        <p className="text-gray-500 mt-2">

                            Select an election above to view its blockchain
                            integrity and verification information.

                        </p>

                    </div>

                )
            }

            {/* ========================================= */}
            {/* Add audit loading state                       */}
            {/* ========================================= */}



            {
                selectedElectionId &&
                auditLoading && (

                    <div className="bg-white shadow rounded p-6 mt-6">

                        Loading blockchain verification data...

                    </div>

                )
            }


            {/* ========================================= */}
            {/* Add audit error state              */}
            {/* ========================================= */}


            {
                selectedElectionId &&
                !auditLoading &&
                auditError && (

                    <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 mt-6">

                        {auditError}

                    </div>

                )
            }


            {/* ========================================= */}
            {/* Add the blockchain summary                */}
            {/* ========================================= */}


            {
                selectedElectionId &&
                !auditLoading &&
                !auditError &&
                auditSummary && (

                    <div className="mt-6">


                        {/* ============================================= */}
                        {/* BLOCKCHAIN SUMMARY                            */}
                        {/* ============================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">


                                <div>

                                    <h2 className="text-xl font-semibold">

                                        Blockchain Audit Summary

                                    </h2>

                                    <p className="text-gray-500 mt-1">

                                        {auditSummary.election_title}

                                    </p>

                                    <p className="text-sm text-gray-500 mt-1">

                                        Organization: {auditSummary.organization}

                                    </p>

                                </div>


                                <div className="flex flex-col sm:flex-row sm:items-center gap-3">

                                    {
                                        auditSummary.blockchain_valid ? (

                                            <span className="inline-flex justify-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">

                                                Blockchain Valid

                                            </span>

                                        ) : (

                                            <span className="inline-flex justify-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-700">

                                                Integrity Issue Detected

                                            </span>

                                        )
                                    }


                                    <button
                                        type="button"
                                        onClick={handleVerifyElection}
                                        disabled={verifyLoading}
                                        className={`px-4 py-2 rounded text-white font-medium transition ${verifyLoading
                                            ? "bg-gray-400 cursor-not-allowed"
                                            : "bg-blue-600 hover:bg-blue-700"
                                            }`}
                                    >

                                        {
                                            verifyLoading
                                                ? "Verifying..."
                                                : "Verify Blockchain"
                                        }

                                    </button>

                                </div>


                            </div>


                            {/* ========================================= */}
                            {/* METRICS                                   */}
                            {/* ========================================= */}

                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">


                                <div className="border rounded p-4">

                                    <p className="text-sm text-gray-500">

                                        Total Blocks

                                    </p>

                                    <p className="text-2xl font-bold mt-1">

                                        {auditSummary.total_blocks ?? 0}

                                    </p>

                                </div>


                                <div className="border rounded p-4">

                                    <p className="text-sm text-gray-500">

                                        Verified Blocks

                                    </p>

                                    <p className="text-2xl font-bold text-green-600 mt-1">

                                        {auditSummary.verified_blocks ?? 0}

                                    </p>

                                </div>


                                <div className="border rounded p-4">

                                    <p className="text-sm text-gray-500">

                                        Invalid Blocks

                                    </p>

                                    <p
                                        className={`text-2xl font-bold mt-1 ${Number(
                                            auditSummary.invalid_blocks ?? 0
                                        ) > 0
                                            ? "text-red-600"
                                            : "text-green-600"
                                            }`}
                                    >

                                        {auditSummary.invalid_blocks ?? 0}

                                    </p>

                                </div>


                                <div className="border rounded p-4">

                                    <p className="text-sm text-gray-500">

                                        Verified

                                    </p>

                                    <p className="text-2xl font-bold mt-1">

                                        {Number(
                                            auditSummary.verified_percentage ?? 0
                                        ).toFixed(2)}%

                                    </p>

                                </div>


                            </div>


                            {/* ========================================= */}
                            {/* INTEGRITY PROGRESS                        */}
                            {/* ========================================= */}

                            <div className="mt-6">


                                <div className="flex justify-between gap-4 mb-2">

                                    <span className="text-sm font-medium">

                                        Verification Progress

                                    </span>

                                    <span className="text-sm font-semibold">

                                        {Number(
                                            auditSummary.verified_percentage ?? 0
                                        ).toFixed(2)}%

                                    </span>

                                </div>


                                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">

                                    <div
                                        className={`h-3 rounded-full ${auditSummary.blockchain_valid
                                            ? "bg-green-500"
                                            : "bg-red-500"
                                            }`}
                                        style={{
                                            width: `${Math.min(
                                                Math.max(
                                                    Number(
                                                        auditSummary.verified_percentage ?? 0
                                                    ),
                                                    0
                                                ),
                                                100
                                            )}%`,
                                        }}
                                    />

                                </div>


                            </div>


                        </div>

                    </div>

                )
            }

            {
                verifyMessage && (

                    <div className="bg-green-50 border border-green-200 text-green-700 rounded p-4 mt-4">

                        {verifyMessage}

                    </div>

                )
            }


            {
                verifyError && (

                    <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 mt-4">

                        {verifyError}

                    </div>

                )
            }

            {/* ========================================= */}
            {/* Add the Block Verification table          */}
            {/* ========================================= */}

            {
                selectedElectionId &&
                !auditLoading &&
                !auditError &&
                auditSummary && (

                    <div className="bg-white shadow rounded p-6 mt-6">


                        <div>

                            <h2 className="text-xl font-semibold">

                                Block Verification Report

                            </h2>

                            <p className="text-sm text-gray-500 mt-1">

                                Verification result for blockchain blocks
                                associated with this election.

                            </p>

                        </div>


                        {
                            blocks.length > 0 ? (

                                <div className="overflow-x-auto mt-6">


                                    <table className="min-w-full border-collapse">


                                        <thead>

                                            <tr className="border-b bg-gray-50 text-left">

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Block #

                                                </th>

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Vote ID

                                                </th>

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Candidate

                                                </th>

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Status

                                                </th>

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Reason

                                                </th>

                                                <th className="px-4 py-3 text-sm font-semibold">

                                                    Action

                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody>


                                            {
                                                blocks.map((block) => (

                                                    <tr
                                                        key={block.block_number}
                                                        className="border-b last:border-b-0"
                                                    >


                                                        <td className="px-4 py-3 font-medium">

                                                            #{block.block_number}

                                                        </td>


                                                        <td className="px-4 py-3 text-sm font-mono">

                                                            {block.vote_id}

                                                        </td>


                                                        <td className="px-4 py-3">

                                                            {block.candidate}

                                                        </td>


                                                        <td className="px-4 py-3">

                                                            {
                                                                block.verified ? (

                                                                    <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">

                                                                        Verified

                                                                    </span>

                                                                ) : (

                                                                    <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">

                                                                        Invalid

                                                                    </span>

                                                                )
                                                            }

                                                        </td>


                                                        <td className="px-4 py-3 text-sm text-gray-600">

                                                            {block.reason || "—"}

                                                        </td>

                                                        <td className="px-4 py-3">

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleViewBlock(
                                                                        block.block_number
                                                                    )
                                                                }
                                                                className="px-3 py-1.5 rounded bg-slate-700 text-white text-sm hover:bg-slate-800 transition"
                                                            >

                                                                View Block

                                                            </button>

                                                        </td>

                                                    </tr>

                                                ))
                                            }


                                        </tbody>


                                    </table>


                                </div>

                            ) : (

                                <div className="border border-dashed rounded p-8 text-center text-gray-500 mt-6">

                                    No blockchain blocks are available for this election.

                                </div>

                            )
                        }


                    </div>

                )
            }

            {/* ================================================= */}
            {/* Block-Details Panel                               */}
            {/* ================================================= */}

            {
                blockLoading && (

                    <div className="bg-white shadow rounded p-6 mt-6">

                        Loading block details...

                    </div>

                )
            }


            {
                !blockLoading &&
                blockError && (

                    <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 mt-6">

                        {blockError}

                    </div>

                )
            }


            {
                !blockLoading &&
                selectedBlock && (

                    <div className="bg-white shadow rounded p-6 mt-6">


                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


                            <div>

                                <h2 className="text-xl font-semibold">

                                    Block #{selectedBlock.block_number}

                                </h2>

                                <p className="text-sm text-gray-500 mt-1">

                                    Blockchain block details and integrity verification.

                                </p>

                            </div>


                            <button
                                type="button"
                                onClick={handleVerifyBlock}
                                disabled={blockVerifyLoading}
                                className={`px-4 py-2 rounded text-white font-medium transition ${blockVerifyLoading
                                        ? "bg-gray-400 cursor-not-allowed"
                                        : "bg-blue-600 hover:bg-blue-700"
                                    }`}
                            >

                                {
                                    blockVerifyLoading
                                        ? "Verifying Block..."
                                        : "Verify Block"
                                }

                            </button>


                        </div>


                        {/* ============================================= */}
                        {/* BASIC BLOCK INFORMATION                       */}
                        {/* ============================================= */}

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">


                            <div className="border rounded p-4">

                                <p className="text-sm text-gray-500">

                                    Block Number

                                </p>

                                <p className="font-semibold mt-1">

                                    #{selectedBlock.block_number}

                                </p>

                            </div>


                            <div className="border rounded p-4">

                                <p className="text-sm text-gray-500">

                                    Candidate

                                </p>

                                <p className="font-semibold mt-1">

                                    {selectedBlock.candidate || "—"}

                                </p>

                            </div>


                            <div className="border rounded p-4">

                                <p className="text-sm text-gray-500">

                                    Nonce

                                </p>

                                <p className="font-semibold mt-1">

                                    {selectedBlock.nonce ?? 0}

                                </p>

                            </div>


                            <div className="border rounded p-4">

                                <p className="text-sm text-gray-500">

                                    Created At

                                </p>

                                <p className="font-semibold mt-1">

                                    {
                                        selectedBlock.created_at
                                            ? new Date(
                                                selectedBlock.created_at
                                            ).toLocaleString()
                                            : "—"
                                    }

                                </p>

                            </div>


                        </div>


                        {/* ============================================= */}
                        {/* VOTE ID                                       */}
                        {/* ============================================= */}

                        <div className="border rounded p-4 mt-6">

                            <p className="text-sm text-gray-500">

                                Vote ID

                            </p>

                            <p className="font-mono text-sm break-all mt-2">

                                {selectedBlock.vote_id || "—"}

                            </p>

                        </div>


                        {/* ============================================= */}
                        {/* HASH INFORMATION                              */}
                        {/* ============================================= */}

                        <div className="space-y-4 mt-6">


                            <div className="border rounded p-4">

                                <p className="text-sm font-medium">

                                    Previous Hash

                                </p>

                                <p className="font-mono text-xs break-all text-gray-600 mt-2">

                                    {selectedBlock.previous_hash || "—"}

                                </p>

                            </div>


                            <div className="border rounded p-4">

                                <p className="text-sm font-medium">

                                    Current Hash

                                </p>

                                <p className="font-mono text-xs break-all text-gray-600 mt-2">

                                    {selectedBlock.current_hash || "—"}

                                </p>

                            </div>


                            <div className="border rounded p-4">

                                <p className="text-sm font-medium">

                                    Merkle Root

                                </p>

                                <p className="font-mono text-xs break-all text-gray-600 mt-2">

                                    {selectedBlock.merkle_root || "—"}

                                </p>

                            </div>


                        </div>


                        {/* ============================================= */}
                        {/* BLOCK VERIFICATION RESULT                     */}
                        {/* ============================================= */}

                        {
                            blockVerification && (

                                <div
                                    className={`border rounded p-4 mt-6 ${blockVerification.verified
                                            ? "bg-green-50 border-green-200"
                                            : "bg-red-50 border-red-200"
                                        }`}
                                >


                                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">


                                        <div>

                                            <h3
                                                className={`font-semibold ${blockVerification.verified
                                                        ? "text-green-700"
                                                        : "text-red-700"
                                                    }`}
                                            >

                                                {
                                                    blockVerification.verified
                                                        ? "Block Verified"
                                                        : "Block Verification Failed"
                                                }

                                            </h3>


                                            <p
                                                className={`text-sm mt-1 ${blockVerification.verified
                                                        ? "text-green-700"
                                                        : "text-red-700"
                                                    }`}
                                            >

                                                {blockVerification.reason || "—"}

                                            </p>

                                        </div>


                                        <span
                                            className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${blockVerification.verified
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                                }`}
                                        >

                                            {
                                                blockVerification.verified
                                                    ? "Verified"
                                                    : "Invalid"
                                            }

                                        </span>


                                    </div>


                                </div>

                            )
                        }


                    </div>

                )
            }

            


        </DashboardLayout>

    );

}