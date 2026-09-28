import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from "chart.js";

import { Line } from "react-chartjs-2";


ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);


export default function LineChart({
    labels = [],
    values = [],
    title = "Line Chart",
}) {

    const data = {

        labels,

        datasets: [

            {
                label: "Votes",
                data: values,
                borderWidth: 2,
                tension: 0.3,
                pointRadius: 3,
                pointHoverRadius: 5,
                fill: false,
            },

        ],

    };


    const options = {

        responsive: true,

        maintainAspectRatio: false,

        plugins: {

            legend: {
                display: false,
            },

            title: {
                display: Boolean(title),
                text: title,
            },

            tooltip: {
                intersect: false,
                mode: "index",
            },

        },

        interaction: {
            intersect: false,
            mode: "index",
        },

        scales: {

            y: {

                beginAtZero: true,

                ticks: {

                    precision: 0,

                },

            },

        },

    };


    return (

        <div className="h-80">

            <Line
                data={data}
                options={options}
            />

        </div>

    );

}