
import BarChart from "../charts/BarChart";

export default function ClassDistributionSection({
    classDistribution,
}) {
    const groupingFields = Array.isArray(
        classDistribution?.grouping_fields
    )
        ? classDistribution.grouping_fields
        : [];

    const distribution = Array.isArray(
        classDistribution?.distribution
    )
        ? classDistribution.distribution
        : [];

    // Hide this section when the election has no applicable
    // registration grouping fields or distribution data.
    if (!groupingFields.length || !distribution.length) {
        return null;
    }

    const getGroupLabel = (item) => {
        return groupingFields
            .map((field) => {
                const value =
                    item.groups?.[field.key] || "Not provided";

                return `${field.label}: ${value}`;
            })
            .join(" | ");
    };

    return (
        <div className="mt-8">

            <h2 className="text-xl font-semibold mb-4">
                {groupingFields.map((field) => field.label).join(" & ")}
                {" "}Distribution
            </h2>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* Distribution Chart */}
                <div className="bg-white shadow rounded p-6">

                    <BarChart
                        title="Votes by Registration Group"
                        labels={distribution.map(getGroupLabel)}
                        values={distribution.map(
                            (item) => item.votes ?? 0
                        )}
                    />

                </div>

                {/* Distribution Details */}
                <div className="bg-white shadow rounded p-6">

                    <h3 className="text-lg font-semibold mb-6">
                        Participation by Group
                    </h3>

                    <div className="overflow-x-auto">

                        <table className="w-full">

                            <thead>
                                <tr className="border-b text-left">

                                    {groupingFields.map((field) => (
                                        <th
                                            key={field.key}
                                            className="py-3 px-3"
                                        >
                                            {field.label}
                                        </th>
                                    ))}

                                    <th className="py-3 px-3 text-right">
                                        Votes
                                    </th>

                                </tr>
                            </thead>

                            <tbody>

                                {distribution.map((item, index) => (
                                    <tr
                                        key={index}
                                        className="border-b last:border-b-0"
                                    >

                                        {groupingFields.map((field) => (
                                            <td
                                                key={field.key}
                                                className="py-4 px-3"
                                            >
                                                {item.groups?.[field.key] || "Not provided"}
                                            </td>
                                        ))}

                                        <td className="py-4 px-3 text-right font-semibold">
                                            {item.votes ?? 0}
                                        </td>

                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </div>
    );
}
