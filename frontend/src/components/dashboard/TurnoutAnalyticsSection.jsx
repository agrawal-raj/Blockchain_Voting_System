import PieChart from "../charts/PieChart";


export default function TurnoutAnalyticsSection({
    turnout,
}) {

    if (!turnout) {
        return null;
    }


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION TITLE                                     */}
            {/* ================================================= */}

            <h2 className="text-xl font-semibold mb-4">

                Turnout Analytics

            </h2>


            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">


                {/* ================================================= */}
                {/* TURNOUT SUMMARY                                   */}
                {/* ================================================= */}

                <div className="bg-white shadow rounded p-6">


                    <h3 className="text-lg font-semibold mb-6">

                        Voter Participation

                    </h3>


                    <div className="grid grid-cols-2 gap-4">


                        <div>

                            <p className="text-sm text-gray-500">
                                Registered
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.registered_voters ?? 0}
                            </p>

                        </div>


                        <div>

                            <p className="text-sm text-gray-500">
                                Verified
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.verified_voters ?? 0}
                            </p>

                        </div>


                        <div>

                            <p className="text-sm text-gray-500">
                                Eligible
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.eligible_voters ?? 0}
                            </p>

                        </div>


                        <div>

                            <p className="text-sm text-gray-500">
                                Votes Cast
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.votes_cast ?? 0}
                            </p>

                        </div>


                        <div>

                            <p className="text-sm text-gray-500">
                                Remaining
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.remaining_voters ?? 0}
                            </p>

                        </div>


                        <div>

                            <p className="text-sm text-gray-500">
                                Participation
                            </p>

                            <p className="text-xl font-bold">
                                {turnout.turnout_percentage ?? 0}%
                            </p>

                        </div>


                    </div>


                </div>


                {/* ================================================= */}
                {/* TURNOUT PIE CHART                                 */}
                {/* ================================================= */}

                <div className="bg-white shadow rounded p-6">


                    <h3 className="text-lg font-semibold mb-4">

                        Participation Distribution

                    </h3>


                    <div className="max-w-sm mx-auto">

                        <PieChart

                            labels={[
                                "Participation",
                                "Remaining",
                            ]}

                            values={[
                                turnout.turnout_percentage ?? 0,
                                turnout.not_voted_percentage ?? 0,
                            ]}

                        />

                    </div>


                </div>


            </div>


        </div>

    );

}