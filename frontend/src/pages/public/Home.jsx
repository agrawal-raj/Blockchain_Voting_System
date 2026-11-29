import {
    ArrowRight,
    CheckCircle2,
    ClipboardList,
    ShieldCheck,
    Vote,
    Users,
    FileCheck2,
} from "lucide-react";

import { Link } from "react-router-dom";

const steps = [
    {
        number: "01",
        title: "Register",
        description:
            "Choose an available election registration form and submit your details.",
        icon: ClipboardList,
    },
    {
        number: "02",
        title: "Get Verified",
        description:
            "The election administrator reviews your registration and verifies your details.",
        icon: ShieldCheck,
    },
    {
        number: "03",
        title: "Activate Your Account",
        description:
            "After verification, follow the activation instructions to set your password.",
        icon: FileCheck2,
    },
    {
        number: "04",
        title: "Participate",
        description:
            "Log in to view elections you are eligible for, submit nominations where applicable, and cast your vote.",
        icon: Vote,
    },
];

const features = [
    {
        icon: ShieldCheck,
        title: "Secure access",
        description:
            "Authentication and role-based access protect administrative and voter areas.",
    },
    {
        icon: Users,
        title: "Organization-based elections",
        description:
            "Elections can be managed for different organizations and their eligible voters.",
    },
    {
        icon: CheckCircle2,
        title: "Transparent records",
        description:
            "Voting records and blockchain verification support election auditability.",
    },
];

export default function Home() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">

            {/* Navigation */}
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">

                    <Link
                        to="/"
                        className="flex items-center gap-3"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                            V
                        </div>

                        <div>
                            <p className="font-bold leading-tight">
                                Voting System
                            </p>
                            <p className="text-xs text-slate-500">
                                Secure election management
                            </p>
                        </div>
                    </Link>

                    <nav className="flex items-center gap-2 sm:gap-3">
                        <Link
                            to="/login"
                            className="rounded-lg px-3 py-2 border border-blue/40 text-sm font-semibold text-slate-700 hover:bg-slate-200 sm:px-4"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register-to-vote"
                            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 sm:px-4"
                        >
                            Register to Vote
                        </Link>
                    </nav>
                </div>
            </header>

            <main>

                {/* Hero */}
                <section className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 text-white">
                    <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
                    <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-blue-300/10 blur-3xl" />

                    <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8 lg:py-28">

                        <div>
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-blue-100">
                                <ShieldCheck size={16} />
                                Digital election platform
                            </span>

                            <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
                                Your voice.
                                <span className="block text-blue-200">
                                    Your vote.
                                </span>
                                Your choice.
                            </h1>

                            <p className="mt-6 max-w-xl text-base leading-7 text-blue-100 sm:text-lg">
                                A centralized platform for managing elections,
                                registering voters, reviewing eligibility,
                                submitting nominations, and participating in
                                online voting.
                            </p>

                            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3 font-semibold text-blue-800 shadow-lg transition hover:bg-white/10"
                                >
                                    Login to Your Account
                                    <ArrowRight size={18} />
                                </Link>

                                <Link
                                    to="/register-to-vote"
                                    className="inline-flex items-center justify-center rounded-xl border border-white/40 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
                                >
                                    Register to Vote
                                </Link>
                            </div>

                            <p className="mt-5 text-xs leading-5 text-blue-200">
                                Registration availability depends on the
                                election forms published by the administrator.
                            </p>
                        </div>

                        <div className="mx-auto w-full max-w-lg">
                            <div className="rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur sm:p-8">

                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-blue-100">
                                            Online Voting
                                        </p>
                                        <h2 className="mt-1 text-2xl font-bold">
                                            Participate with confidence
                                        </h2>
                                    </div>

                                    <div className="rounded-2xl bg-white/15 p-3">
                                        <Vote size={30} />
                                    </div>
                                </div>

                                <div className="mt-8 space-y-4">
                                    {[
                                        "Complete voter registration",
                                        "Wait for administrator verification",
                                        "Activate your voter account",
                                        "View eligible elections and vote",
                                    ].map((item, index) => (
                                        <div
                                            key={item}
                                            className="flex items-center gap-3 rounded-xl bg-white/10 p-4"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-blue-700">
                                                {index + 1}
                                            </div>

                                            <p className="text-sm font-medium text-white">
                                                {item}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 border-t border-white/20 pt-5">
                                    <p className="text-sm leading-6 text-blue-100">
                                        Your access to elections and voting
                                        actions is determined by verification
                                        and election-specific eligibility.
                                    </p>
                                </div>
                            </div>
                        </div>

                    </div>
                </section>

                {/* Features */}
                <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                            Platform overview
                        </p>

                        <h2 className="mt-3 text-3xl font-bold text-slate-900">
                            A structured approach to elections
                        </h2>

                        <p className="mt-4 leading-7 text-slate-600">
                            The platform brings voter management and election
                            participation together in one place.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-6 md:grid-cols-3">
                        {features.map((feature) => {
                            const Icon = feature.icon;

                            return (
                                <div
                                    key={feature.title}
                                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                >
                                    <div className="inline-flex rounded-xl bg-blue-50 p-3 text-blue-700">
                                        <Icon size={25} />
                                    </div>

                                    <h3 className="mt-5 text-lg font-semibold">
                                        {feature.title}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-slate-600">
                                        {feature.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* How it works */}
                <section className="border-y border-slate-200 bg-white">
                    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">

                        <div className="mx-auto max-w-2xl text-center">
                            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                                How it works
                            </p>

                            <h2 className="mt-3 text-3xl font-bold">
                                From registration to voting
                            </h2>

                            <p className="mt-4 leading-7 text-slate-600">
                                Follow these steps to participate in an
                                election.
                            </p>
                        </div>

                        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {steps.map((step) => {
                                const Icon = step.icon;

                                return (
                                    <div
                                        key={step.number}
                                        className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-blue-600">
                                                STEP {step.number}
                                            </span>

                                            <Icon
                                                size={25}
                                                className="text-blue-600"
                                            />
                                        </div>

                                        <h3 className="mt-6 text-lg font-semibold">
                                            {step.title}
                                        </h3>

                                        <p className="mt-3 text-sm leading-6 text-slate-600">
                                            {step.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Guidance */}
                <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8">
                    <h2 className="text-2xl font-bold sm:text-3xl">
                        Ready to participate?
                    </h2>

                    <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
                        If you already have an activated account, log in to
                        continue. If registration is open for your election,
                        you can submit your details through the public
                        registration page.
                    </p>

                    <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                        <Link
                            to="/login"
                            className="rounded-xl bg-blue-600 px-7 py-3 font-semibold text-white hover:bg-blue-700"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register-to-vote"
                            className="rounded-xl border border-slate-300 bg-white px-7 py-3 font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            Register to Vote
                        </Link>
                    </div>
                </section>

            </main>

            {/* Footer */}
            <footer className="border-t border-slate-200 bg-white">
                <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-center text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left lg:px-8">
                    <p>
                        © {new Date().getFullYear()} Blockchain Voting System.
                        All rights reserved.
                    </p>

                    <div className="flex justify-center gap-5">
                        <Link
                            to="/login"
                            className="hover:text-blue-600"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register-to-vote"
                            className="hover:text-blue-600"
                        >
                            Voter Registration
                        </Link>
                    </div>
                </div>
            </footer>

        </div>
    );
}