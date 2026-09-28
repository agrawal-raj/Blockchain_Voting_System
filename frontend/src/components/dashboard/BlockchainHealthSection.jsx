import MetricCard from "./MetricCard";


const formatDateTime = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString();

};


export default function BlockchainHealthSection({
    blockchainHealth,
}) {

    if (!blockchainHealth) {
        return null;
    }


    const integrityPercentage = Math.min(
        Math.max(
            Number(
                blockchainHealth.integrity_percentage ?? 0
            ),
            0
        ),
        100
    );


    const invalidBlocks =
        blockchainHealth.invalid_blocks ?? 0;


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION HEADER                                    */}
            {/* ================================================= */}

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">


                <div>

                    <h2 className="text-xl font-semibold">

                        Blockchain Health & Integrity

                    </h2>


                    <p className="text-sm text-gray-500 mt-1">

                        Validator-backed blockchain verification for this election.

                    </p>

                </div>


                <span
                    className={
                        blockchainHealth.is_blockchain_valid
                            ? "bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold"
                            : "bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-semibold"
                    }
                >

                    {
                        blockchainHealth.is_blockchain_valid
                            ? "Blockchain Valid"
                            : "Integrity Issue Detected"
                    }

                </span>


            </div>


            {/* ================================================= */}
            {/* BLOCKCHAIN METRICS                                */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">


                <MetricCard
                    label="Total Votes"
                    value={blockchainHealth.total_votes ?? 0}
                />


                <MetricCard
                    label="Total Blocks"
                    value={blockchainHealth.total_blocks ?? 0}
                />


                <MetricCard
                    label="Verified Blocks"
                    value={blockchainHealth.verified_blocks ?? 0}
                    valueClassName="text-green-600"
                />


                <MetricCard
                    label="Invalid Blocks"
                    value={invalidBlocks}
                    valueClassName={
                        invalidBlocks > 0
                            ? "text-red-600"
                            : "text-green-600"
                    }
                />


            </div>


            {/* ================================================= */}
            {/* INTEGRITY STATUS                                  */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">


                {/* INTEGRITY PERCENTAGE */}

                <div className="bg-white shadow rounded p-6">


                    <p className="text-sm text-gray-500 mb-2">

                        Integrity Percentage

                    </p>


                    <div className="flex items-end gap-2 mb-4">

                        <h3 className="text-3xl font-bold">

                            {
                                Number(
                                    blockchainHealth.integrity_percentage ?? 0
                                ).toFixed(2)
                            }%

                        </h3>

                    </div>


                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">


                        <div
                            className={
                                blockchainHealth.is_blockchain_valid
                                    ? "bg-green-600 h-3 rounded-full"
                                    : "bg-red-600 h-3 rounded-full"
                            }
                            style={{
                                width: `${integrityPercentage}%`,
                            }}
                        />


                    </div>


                </div>


                {/* VERIFICATION INFORMATION */}

                <div className="bg-white shadow rounded p-6">


                    <p className="text-sm text-gray-500 mb-2">

                        Last Verified

                    </p>


                    <p className="text-lg font-semibold">

                        {
                            formatDateTime(
                                blockchainHealth.last_verified_at
                            )
                        }

                    </p>


                    <div className="mt-5">


                        <p className="text-sm text-gray-500 mb-2">

                            Verification Result

                        </p>


                        <p
                            className={
                                blockchainHealth.is_blockchain_valid
                                    ? "text-green-600 font-semibold"
                                    : "text-red-600 font-semibold"
                            }
                        >

                            {
                                blockchainHealth.is_blockchain_valid
                                    ? "All blockchain records passed validation."
                                    : "One or more blockchain records failed validation."
                            }

                        </p>


                    </div>


                </div>


            </div>


        </div>

    );

}