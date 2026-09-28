export default function MetricCard({
    label,
    value = 0,
    valueClassName = "",
}) {

    return (

        <div className="bg-white shadow rounded p-6">

            <p className="text-sm text-gray-500 mb-2">
                {label}
            </p>

            <h3
                className={`text-2xl font-bold ${valueClassName}`}
            >
                {value}
            </h3>

        </div>

    );

}