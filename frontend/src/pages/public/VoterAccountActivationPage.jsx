import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import publicVoterRegistrationService
    from "../../services/publicVoterRegistrationService";


export default function VoterAccountActivationPage() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        registration_id: "",
        email: "",
        password: "",
        confirm_password: "",
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState(null);


    const handleChange = (event) => {

        const {
            name,
            value,
        } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };


    const validateForm = () => {

        if (!formData.registration_id.trim()) {
            setError(
                "Registration ID is required."
            );
            return false;
        }

        if (!formData.email.trim()) {
            setError(
                "Registered email is required."
            );
            return false;
        }

        if (!formData.password) {
            setError(
                "Password is required."
            );
            return false;
        }

        if (formData.password.length < 8) {
            setError(
                "Password must contain at least 8 characters."
            );
            return false;
        }

        if (!formData.confirm_password) {
            setError(
                "Please confirm your password."
            );
            return false;
        }

        if (
            formData.password !==
            formData.confirm_password
        ) {
            setError(
                "Password and confirm password do not match."
            );
            return false;
        }

        return true;
    };


    const extractErrorMessage = (err) => {

        const data = err?.response?.data;

        if (!data) {
            return (
                "Unable to activate voter account. " +
                "Please try again."
            );
        }

        if (typeof data === "string") {
            return data;
        }

        if (data.message) {
            return data.message;
        }

        if (data.detail) {
            return data.detail;
        }

        const fieldNames = [
            "registration_id",
            "email",
            "password",
            "confirm_password",
            "non_field_errors",
        ];

        for (const fieldName of fieldNames) {

            const fieldError =
                data[fieldName];

            if (!fieldError) {
                continue;
            }

            if (Array.isArray(fieldError)) {
                return fieldError.join(" ");
            }

            return String(fieldError);
        }

        return (
            "Unable to activate voter account. " +
            "Please check the information and try again."
        );
    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");
        setSuccess(null);

        if (!validateForm()) {
            return;
        }

        try {

            setLoading(true);

            const data =
                await publicVoterRegistrationService
                    .activateAccount({
                        registration_id:
                            formData.registration_id.trim(),

                        email:
                            formData.email.trim(),

                        password:
                            formData.password,

                        confirm_password:
                            formData.confirm_password,
                    });

            setSuccess(data);

            setFormData({
                registration_id: "",
                email: "",
                password: "",
                confirm_password: "",
            });

        } catch (err) {

            console.error(
                "Voter account activation failed:",
                err
            );

            setError(
                extractErrorMessage(err)
            );

        } finally {

            setLoading(false);
        }
    };


    if (success) {

        return (
            <div
                className="
                    min-h-screen
                    bg-gray-100
                    px-4
                    py-12
                "
            >
                <div
                    className="
                        mx-auto
                        max-w-lg
                        rounded-xl
                        border
                        border-green-200
                        bg-white
                        p-8
                        shadow-sm
                    "
                >
                    <div className="text-center">

                        <div
                            className="
                                mx-auto
                                flex
                                h-14
                                w-14
                                items-center
                                justify-center
                                rounded-full
                                bg-green-100
                                text-2xl
                            "
                        >
                            ✓
                        </div>

                        <h1
                            className="
                                mt-4
                                text-2xl
                                font-bold
                                text-gray-900
                            "
                        >
                            Account Activated
                        </h1>

                        <p
                            className="
                                mt-2
                                text-sm
                                text-gray-600
                            "
                        >
                            Your voter account has been
                            activated successfully.
                        </p>

                    </div>


                    {success.user && (

                        <div
                            className="
                                mt-6
                                rounded-lg
                                bg-gray-50
                                p-4
                                text-sm
                            "
                        >
                            <div
                                className="
                                    flex
                                    justify-between
                                    gap-4
                                    border-b
                                    border-gray-200
                                    pb-3
                                "
                            >
                                <span
                                    className="text-gray-500"
                                >
                                    Email
                                </span>

                                <span
                                    className="
                                        break-all
                                        font-medium
                                        text-gray-900
                                    "
                                >
                                    {success.user.email}
                                </span>
                            </div>

                            <div
                                className="
                                    flex
                                    justify-between
                                    gap-4
                                    pt-3
                                "
                            >
                                <span
                                    className="text-gray-500"
                                >
                                    Account Role
                                </span>

                                <span
                                    className="
                                        font-medium
                                        text-gray-900
                                    "
                                >
                                    {success.user.role}
                                </span>
                            </div>
                        </div>
                    )}


                    <div
                        className="
                            mt-6
                            rounded-lg
                            border
                            border-blue-200
                            bg-blue-50
                            p-4
                            text-sm
                            text-blue-800
                        "
                    >
                        You can now log in using your
                        registered email and the password
                        you just created.
                    </div>


                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                "/login",
                                { replace: true }
                            )
                        }
                        className="
                            mt-6
                            w-full
                            rounded-lg
                            bg-blue-600
                            px-4
                            py-3
                            font-semibold
                            text-white
                            transition
                            hover:bg-blue-700
                        "
                    >
                        Go to Login
                    </button>

                </div>
            </div>
        );
    }


    return (
        <div
            className="
                min-h-screen
                bg-gray-100
                px-4
                py-10
            "
        >
            <div
                className="
                    mx-auto
                    max-w-lg
                "
            >

                <div
                    className="
                        mb-6
                        text-center
                    "
                >
                    <h1
                        className="
                            text-3xl
                            font-bold
                            text-gray-900
                        "
                    >
                        Activate Voter Account
                    </h1>

                    <p
                        className="
                            mt-2
                            text-sm
                            text-gray-600
                        "
                    >
                        After your voter registration has
                        been verified, create your login
                        password here.
                    </p>
                </div>


                <div
                    className="
                        rounded-xl
                        border
                        border-gray-200
                        bg-white
                        p-6
                        shadow-sm
                    "
                >

                    {error && (

                        <div
                            className="
                                mb-5
                                rounded-lg
                                border
                                border-red-200
                                bg-red-50
                                px-4
                                py-3
                                text-sm
                                text-red-700
                            "
                        >
                            {error}
                        </div>
                    )}


                    <div
                        className="
                            mb-6
                            rounded-lg
                            border
                            border-yellow-200
                            bg-yellow-50
                            p-4
                            text-sm
                            text-yellow-800
                        "
                    >
                        Account activation is available
                        only after your voter registration
                        has been verified.
                    </div>


                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >

                        <div>
                            <label
                                className="
                                    block
                                    text-sm
                                    font-medium
                                    text-gray-700
                                "
                            >
                                Registration ID
                            </label>

                            <input
                                type="text"
                                name="registration_id"
                                value={
                                    formData.registration_id
                                }
                                onChange={handleChange}
                                autoComplete="off"
                                placeholder="Enter your registration ID"
                                className="
                                    mt-1
                                    w-full
                                    rounded-lg
                                    border
                                    border-gray-300
                                    px-3
                                    py-2.5
                                    outline-none
                                    focus:border-blue-500
                                    focus:ring-2
                                    focus:ring-blue-100
                                "
                            />

                            <p
                                className="
                                    mt-1
                                    text-xs
                                    text-gray-500
                                "
                            >
                                Use the Registration ID
                                provided after submitting
                                your voter registration.
                            </p>
                        </div>


                        <div>
                            <label
                                className="
                                    block
                                    text-sm
                                    font-medium
                                    text-gray-700
                                "
                            >
                                Registered Email
                            </label>

                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                placeholder="Enter your registered email"
                                className="
                                    mt-1
                                    w-full
                                    rounded-lg
                                    border
                                    border-gray-300
                                    px-3
                                    py-2.5
                                    outline-none
                                    focus:border-blue-500
                                    focus:ring-2
                                    focus:ring-blue-100
                                "
                            />
                        </div>


                        <div>
                            <label
                                className="
                                    block
                                    text-sm
                                    font-medium
                                    text-gray-700
                                "
                            >
                                Password
                            </label>

                            <div className="relative">

                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="password"
                                    value={
                                        formData.password
                                    }
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    placeholder="Create a password"
                                    className="
                                        mt-1
                                        w-full
                                        rounded-lg
                                        border
                                        border-gray-300
                                        px-3
                                        py-2.5
                                        pr-16
                                        outline-none
                                        focus:border-blue-500
                                        focus:ring-2
                                        focus:ring-blue-100
                                    "
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(
                                            (value) =>
                                                !value
                                        )
                                    }
                                    className="
                                        absolute
                                        right-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-xs
                                        font-medium
                                        text-blue-600
                                    "
                                >
                                    {
                                        showPassword
                                            ? "Hide"
                                            : "Show"
                                    }
                                </button>

                            </div>
                        </div>


                        <div>
                            <label
                                className="
                                    block
                                    text-sm
                                    font-medium
                                    text-gray-700
                                "
                            >
                                Confirm Password
                            </label>

                            <div className="relative">

                                <input
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="confirm_password"
                                    value={
                                        formData.confirm_password
                                    }
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    placeholder="Confirm your password"
                                    className="
                                        mt-1
                                        w-full
                                        rounded-lg
                                        border
                                        border-gray-300
                                        px-3
                                        py-2.5
                                        pr-16
                                        outline-none
                                        focus:border-blue-500
                                        focus:ring-2
                                        focus:ring-blue-100
                                    "
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            (value) =>
                                                !value
                                        )
                                    }
                                    className="
                                        absolute
                                        right-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-xs
                                        font-medium
                                        text-blue-600
                                    "
                                >
                                    {
                                        showConfirmPassword
                                            ? "Hide"
                                            : "Show"
                                    }
                                </button>

                            </div>
                        </div>


                        <button
                            type="submit"
                            disabled={loading}
                            className="
                                w-full
                                rounded-lg
                                bg-blue-600
                                px-4
                                py-3
                                font-semibold
                                text-white
                                transition
                                hover:bg-blue-700
                                disabled:cursor-not-allowed
                                disabled:opacity-60
                            "
                        >
                            {
                                loading
                                    ? "Activating..."
                                    : "Activate Account"
                            }
                        </button>

                    </form>


                    <div
                        className="
                            mt-6
                            border-t
                            border-gray-200
                            pt-5
                            text-center
                            text-sm
                            text-gray-600
                        "
                    >
                        Haven&apos;t registered to vote?{" "}

                        <Link
                            to="/register-to-vote"
                            className="
                                font-medium
                                text-blue-600
                                hover:underline
                            "
                        >
                            Register to Vote
                        </Link>
                    </div>


                    <div
                        className="
                            mt-2
                            text-center
                            text-sm
                            text-gray-600
                        "
                    >
                        Already activated?{" "}

                        <Link
                            to="/login"
                            className="
                                font-medium
                                text-blue-600
                                hover:underline
                            "
                        >
                            Login
                        </Link>
                    </div>

                </div>

            </div>
        </div>
    );
}