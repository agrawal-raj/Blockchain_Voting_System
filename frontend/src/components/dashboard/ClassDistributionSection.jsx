import BarChart from "../charts/BarChart";


export default function ClassDistributionSection({
    classDistribution,
}) {

    const distribution = Array.isArray(classDistribution)
        ? classDistribution
        : [];


    return (

        <div className="mt-8">


            {/* ================================================= */}
            {/* SECTION TITLE                                     */}
            {/* ================================================= */}

            <h2 className="text-xl font-semibold mb-4">

                Class & Section Distribution

            </h2>


            {
                distribution.length > 0 ? (

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">


                        {/* ================================================= */}
                        {/* DISTRIBUTION CHART                                */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <BarChart

                                title="Votes by Class & Section"

                                labels={
                                    distribution.map(
                                        (item) => {

                                            const className =
                                                item.class_name ||
                                                "Unknown Class";

                                            const section =
                                                item.section ||
                                                "Unknown Section";

                                            return `${className} - ${section}`;

                                        }
                                    )
                                }

                                values={
                                    distribution.map(
                                        (item) =>
                                            item.votes ?? 0
                                    )
                                }

                            />


                        </div>


                        {/* ================================================= */}
                        {/* DISTRIBUTION DETAILS                              */}
                        {/* ================================================= */}

                        <div className="bg-white shadow rounded p-6">


                            <h3 className="text-lg font-semibold mb-6">

                                Class Participation

                            </h3>


                            <div className="overflow-x-auto">


                                <table className="w-full">


                                    <thead>

                                        <tr className="border-b text-left">

                                            <th className="py-3 px-3">

                                                Class

                                            </th>

                                            <th className="py-3 px-3">

                                                Section

                                            </th>

                                            <th className="py-3 px-3 text-right">

                                                Votes

                                            </th>

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {
                                            distribution.map(
                                                (item, index) => (

                                                    <tr
                                                        key={`${item.class_name}-${item.section}-${index}`}
                                                        className="border-b last:border-b-0"
                                                    >

                                                        <td className="py-4 px-3 font-medium">

                                                            {
                                                                item.class_name ||
                                                                "Unknown"
                                                            }

                                                        </td>


                                                        <td className="py-4 px-3">

                                                            {
                                                                item.section ||
                                                                "Unknown"
                                                            }

                                                        </td>


                                                        <td className="py-4 px-3 text-right font-semibold">

                                                            {
                                                                item.votes ?? 0
                                                            }

                                                        </td>


                                                    </tr>

                                                )
                                            )
                                        }

                                    </tbody>


                                </table>


                            </div>


                        </div>


                    </div>

                ) : (

                    <div className="bg-white shadow rounded p-6 text-gray-500">

                        No class or section distribution data available for this election.

                    </div>

                )
            }


        </div>

    );

}