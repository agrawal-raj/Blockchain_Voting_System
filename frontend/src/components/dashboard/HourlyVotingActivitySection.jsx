import LineChart from "../charts/LineChart";


export default function HourlyVotingActivitySection({
    hourlyTurnout,
}) {

    const hourlyData = Array.isArray(hourlyTurnout)
        ? hourlyTurnout
        : [];


    const totalVotes = hourlyData.reduce(
        (total, item) =>
            total + Number(item.votes ?? 0),
        0
    );


    const peakHour =
        hourlyData.length > 0
            ? hourlyData.reduce(
                (highest, item) =>
                    Number(item.votes ?? 0) >
                        Number(highest.votes ?? 0)
                        ? item
                        : highest,
                hourlyData[0]
            )
            : null;


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION TITLE                                     */}
            {/* ================================================= */}

            <h2 className="text-xl font-semibold mb-4">

                Hourly Voting Activity

            </h2>


            {
                hourlyData.length > 0 ? (

                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">


                        {/* ================================================= */}
                        {/* HOURLY LINE CHART                                 */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6 xl:col-span-2">


                            <LineChart

                                title="Votes Cast by Hour"

                                labels={
                                    hourlyData.map(
                                        (item) =>
                                            item.hour
                                    )
                                }

                                values={
                                    hourlyData.map(
                                        (item) =>
                                            item.votes ?? 0
                                    )
                                }

                            />


                        </div>


                        {/* ================================================= */}
                        {/* ACTIVITY SUMMARY                                  */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <h3 className="text-lg font-semibold mb-6">

                                Activity Summary

                            </h3>


                            <div className="space-y-6">


                                <div>

                                    <p className="text-sm text-gray-500">

                                        Total Votes Recorded

                                    </p>

                                    <p className="text-2xl font-bold mt-1">

                                        {totalVotes}

                                    </p>

                                </div>


                                <div>

                                    <p className="text-sm text-gray-500">

                                        Most Active Hour

                                    </p>

                                    <p className="text-2xl font-bold mt-1">

                                        {peakHour?.hour ?? "—"}

                                    </p>

                                </div>


                                <div>

                                    <p className="text-sm text-gray-500">

                                        Votes During Peak Hour

                                    </p>

                                    <p className="text-2xl font-bold mt-1">

                                        {peakHour?.votes ?? 0}

                                    </p>

                                </div>


                            </div>


                        </div>


                    </div>

                ) : (

                    <div className="bg-white shadow rounded p-6 text-gray-500">

                        No hourly voting activity available for this election.

                    </div>

                )
            }


        </div>

    );

}