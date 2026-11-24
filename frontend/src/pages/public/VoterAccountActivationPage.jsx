import { useEffect, useState } from "react";
import {
    Link,
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import publicVoterRegistrationService
    from "../../services/publicVoterRegistrationService";

export default function VoterAccountActivationPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = (searchParams.get("token") || "").trim();

    const [tokenState, setTokenState] = useState({
        loading: true,
        valid: false,
        message: "",
        election: "",
        expiresAt: null,
    });

    const [formData, setFormData] = useState({
        password: "",
        confirm_password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(null);

    const [showResend, setShowResend] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMessage, setResendMessage] = useState("");
    const [resendData, setResendData] = useState({
        registration_id: "",
        email: "",
    });

    const extractErrorMessage = (err, fallback) => {
        const data = err?.response?.data;

        if (!data) return fallback;
        if (typeof data === "string") return data;
        if (data.message) return data.message;
        if (data.detail) return data.detail;

        const fieldNames = [
            "token",
            "password",
            "confirm_password",
            "registration_id",
            "email",
            "non_field_errors",
        ];

        for (const fieldName of fieldNames) {
            const fieldError = data[fieldName];

            if (!fieldError) continue;

            return Array.isArray(fieldError)
                ? fieldError.join(" ")
                : String(fieldError);
        }

        return fallback;
    };

    useEffect(() => {
        let active = true;

        const validateToken = async () => {
            if (!token) {
                if (active) {
                    setTokenState({
                        loading: false,
                        valid: false,
                        message:
                            "The activation token is missing from this link.",
                        election: "",
                        expiresAt: null,
                    });
                }
                return;
            }

            try {
                const data =
                    await publicVoterRegistrationService
                        .validateActivationToken(token);

                if (!active) return;

                setTokenState({
                    loading: false,
                    valid: Boolean(data.valid),
                    message:
                        data.message ||
                        "Activation link is valid.",
                    election: data.election || "",
                    expiresAt: data.expires_at || null,
                });
            } catch (err) {
                if (!active) return;

                setTokenState({
                    loading: false,
                    valid: false,
                    message: extractErrorMessage(
                        err,
                        "This activation link is invalid or has expired."
                    ),
                    election: "",
                    expiresAt: null,
                });
            }
        };

        validateToken();

        return () => {
            active = false;
        };
    }, [token]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };

    const validateForm = () => {
        if (!tokenState.valid || !token) {
            setError("A valid activation link is required.");
            return false;
        }

        if (!formData.password) {
            setError("Password is required.");
            return false;
        }

        if (formData.password.length < 8) {
            setError(
                "Password must contain at least 8 characters."
            );
            return false;
        }

        if (!formData.confirm_password) {
            setError("Please confirm your password.");
            return false;
        }

        if (
            formData.password !== formData.confirm_password
        ) {
            setError(
                "Password and confirm password do not match."
            );
            return false;
        }

        return true;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess(null);

        if (!validateForm()) return;

        try {
            setLoading(true);

            const data =
                await publicVoterRegistrationService
                    .activateAccount({
                        token,
                        password: formData.password,
                        confirm_password:
                            formData.confirm_password,
                    });

            setSuccess(data);
            setFormData({
                password: "",
                confirm_password: "",
            });
        } catch (err) {
            console.error(
                "Voter account activation failed:",
                err
            );

            setError(
                extractErrorMessage(
                    err,
                    "Unable to activate voter account. Please try again."
                )
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResendChange = (event) => {
        const { name, value } = event.target;

        setResendData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setResendMessage("");
    };

    const handleResend = async (event) => {
        event.preventDefault();

        if (
            !resendData.registration_id.trim() ||
            !resendData.email.trim()
        ) {
            setResendMessage(
                "Registration ID and registered email are required."
            );
            return;
        }

        try {
            setResendLoading(true);

            const data =
                await publicVoterRegistrationService
                    .resendActivationLink({
                        registration_id:
                            resendData.registration_id.trim(),
                        email: resendData.email.trim(),
                    });

            setResendMessage(
                "If your registration is eligible and your account is not yet activated, a new activation link will be sent to your registered email. If you have already activated your account, please log in."
            );
        } catch (err) {
            setResendMessage(
                extractErrorMessage(
                    err,
                    "Unable to process the resend request."
                )
            );
        } finally {
            setResendLoading(false);
        }
    };

    if (success) {
        return (
            <PageShell>
                <div className="rounded-xl border border-green-200 bg-white p-8 shadow-sm">
                    <div className="text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
                            ✓
                        </div>

                        <h1 className="mt-4 text-2xl font-bold text-gray-900">
                            Account Activated
                        </h1>

                        <p className="mt-2 text-sm text-gray-600">
                            Your voter account has been activated successfully.
                        </p>
                    </div>

                    {success.user && (
                        <div className="mt-6 rounded-lg bg-gray-50 p-4 text-sm">
                            <div className="flex justify-between gap-4 border-b border-gray-200 pb-3">
                                <span className="text-gray-500">
                                    Email
                                </span>
                                <span className="break-all font-medium text-gray-900">
                                    {success.user.email}
                                </span>
                            </div>

                            <div className="flex justify-between gap-4 pt-3">
                                <span className="text-gray-500">
                                    Account Role
                                </span>
                                <span className="font-medium text-gray-900">
                                    {success.user.role}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
                        You can now log in using your registered
                        email and the password you just created.
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/login", {
                                replace: true,
                            })
                        }
                        className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                    >
                        Go to Login
                    </button>
                </div>
            </PageShell>
        );
    }

    return (
        <PageShell>
            <div className="mb-6 text-center">
                <h1 className="text-3xl font-bold text-gray-900">
                    Activate Voter Account
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                    Use the secure activation link sent after
                    your voter registration is verified.
                </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                {tokenState.loading ? (
                    <StatusBox>
                        Validating your activation link...
                    </StatusBox>
                ) : tokenState.valid ? (
                    <>
                        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                            <div className="font-medium">
                                Activation link verified.
                            </div>

                            {tokenState.election && (
                                <div className="mt-1">
                                    Election: {tokenState.election}
                                </div>
                            )}

                            {tokenState.expiresAt && (
                                <div className="mt-1 text-xs">
                                    Link expiry:{" "}
                                    {new Date(
                                        tokenState.expiresAt
                                    ).toLocaleString()}
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {error}
                            </div>
                        )}

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5"
                        >
                            <PasswordField
                                label="Password"
                                name="password"
                                value={formData.password}
                                visible={showPassword}
                                onToggle={() =>
                                    setShowPassword(
                                        (value) => !value
                                    )
                                }
                                onChange={handleChange}
                                placeholder="Create a password"
                            />

                            <PasswordField
                                label="Confirm Password"
                                name="confirm_password"
                                value={
                                    formData.confirm_password
                                }
                                visible={showConfirmPassword}
                                onToggle={() =>
                                    setShowConfirmPassword(
                                        (value) => !value
                                    )
                                }
                                onChange={handleChange}
                                placeholder="Confirm your password"
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? "Activating..."
                                    : "Activate Account"}
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                        {(() => {
                            const alreadyUsed =
                                tokenState.message
                                    .toLowerCase()
                                    .includes("already been used");

                            return (
                                <>
                                    <div
                                        className={
                                            alreadyUsed
                                                ? "rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800"
                                                : "rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                                        }
                                    >
                                        <div className="font-medium">
                                            {alreadyUsed
                                                ? "This activation link has already been used"
                                                : "Activation link unavailable"}
                                        </div>

                                        <div className="mt-1">
                                            {alreadyUsed
                                                ? "Your voter account was already activated with this link. Please log in using your registered email and password."
                                                : tokenState.message}
                                        </div>
                                    </div>

                                    {alreadyUsed ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate("/login", {
                                                    replace: true,
                                                })
                                            }
                                            className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700"
                                        >
                                            Go to Login
                                        </button>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowResend(
                                                        (value) => !value
                                                    )
                                                }
                                                className="mt-5 w-full rounded-lg border border-blue-600 px-4 py-2.5 font-medium text-blue-600 transition hover:bg-blue-50"
                                            >
                                                {showResend
                                                    ? "Hide Resend Form"
                                                    : "Request New Activation Link"}
                                            </button>

                                            {showResend && (
                            <form
                                onSubmit={handleResend}
                                className="mt-5 space-y-4"
                            >
                                <TextField
                                    label="Registration ID"
                                    name="registration_id"
                                    value={
                                        resendData.registration_id
                                    }
                                    onChange={
                                        handleResendChange
                                    }
                                    placeholder="Enter your registration ID"
                                />

                                <TextField
                                    label="Registered Email"
                                    name="email"
                                    type="email"
                                    value={resendData.email}
                                    onChange={
                                        handleResendChange
                                    }
                                    placeholder="Enter your registered email"
                                />

                                {resendMessage && (
                                    <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                                        {resendMessage}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={resendLoading}
                                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60"
                                >
                                    {resendLoading
                                        ? "Sending..."
                                        : "Send New Link"}
                                </button>
                                            </form>
                                            )}
                                        </>
                                    )}
                                </>
                            );
                        })()}
                    </>
                )}

                <div className="mt-6 border-t border-gray-200 pt-5 text-center text-sm text-gray-600">
                    Already activated?{" "}
                    <Link
                        to="/login"
                        className="font-medium text-blue-600 hover:underline"
                    >
                        Login
                    </Link>
                </div>

                <div className="mt-2 text-center text-sm text-gray-600">
                    Haven&apos;t registered to vote?{" "}
                    <Link
                        to="/register-to-vote"
                        className="font-medium text-blue-600 hover:underline"
                    >
                        Register to Vote
                    </Link>
                </div>
            </div>
        </PageShell>
    );
}

function PageShell({ children }) {
    return (
        <div className="min-h-screen bg-gray-100 px-4 py-10">
            <div className="mx-auto max-w-lg">
                {children}
            </div>
        </div>
    );
}

function StatusBox({ children }) {
    return (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {children}
        </div>
    );
}

function TextField({
    label,
    name,
    value,
    onChange,
    placeholder,
    type = "text",
}) {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700">
                {label}
            </label>
            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                autoComplete="off"
                placeholder={placeholder}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
        </div>
    );
}

function PasswordField({
    label,
    name,
    value,
    visible,
    onToggle,
    onChange,
    placeholder,
}) {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700">
                {label}
            </label>

            <div className="relative">
                <input
                    type={visible ? "text" : "password"}
                    name={name}
                    value={value}
                    onChange={onChange}
                    autoComplete="new-password"
                    placeholder={placeholder}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 pr-16 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <button
                    type="button"
                    onClick={onToggle}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-blue-600"
                >
                    {visible ? "Hide" : "Show"}
                </button>
            </div>
        </div>
    );
}
