
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

export default function LoginForm() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        mode: "onSubmit",
    });

    const onSubmit = async (data) => {
        try {
            setLoading(true);

            const user = await login(
                data.email.trim(),
                data.password
            );

            toast.success("Login successful!");

            if (user.role === "ADMIN") {
                navigate("/admin/dashboard", {
                    replace: true,
                });
            } else {
                navigate("/voter/dashboard", {
                    replace: true,
                });
            }
        } catch (error) {
            const status = error.response?.status;

            if (status === 400 || status === 401) {
                toast.error(
                    "Invalid email or password. Please try again."
                );
            } else if (!error.response) {
                toast.error(
                    "Unable to connect to the server. Please try again."
                );
            } else {
                toast.error(
                    "Login failed. Please try again later."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">

            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8">

                {/* Header */}
                <div className="mb-8 text-center">

                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
                        <LockKeyhole
                            size={26}
                            className="text-blue-600"
                        />
                    </div>

                    <h1 className="text-3xl font-bold text-gray-900">
                        Welcome Back
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Sign in to your voting account
                    </p>

                </div>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-6"
                    noValidate
                >

                    {/* Email */}
                    <div className="space-y-2">

                        <label
                            htmlFor="email"
                            className="block text-sm font-semibold text-gray-700"
                        >
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            placeholder="Enter your email"
                            autoComplete="email"
                            disabled={loading}
                            aria-invalid={Boolean(errors.email)}
                            className={`block h-12 w-full rounded-lg border bg-white px-4 text-sm text-gray-900 outline-none transition focus:ring-2 ${
                                errors.email
                                    ? "border-red-500 focus:ring-red-100"
                                    : "border-gray-300 focus:border-blue-500 focus:ring-blue-100"
                            }`}
                            {...register("email", {
                                required: "Email address is required.",
                                pattern: {
                                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                    message: "Enter a valid email address.",
                                },
                                setValueAs: (value) => value.trim(),
                            })}
                        />

                        {errors.email && (
                            <p className="text-xs text-red-600">
                                {errors.email.message}
                            </p>
                        )}

                    </div>

                    {/* Password */}
                    <div className="space-y-2">

                        <label
                            htmlFor="password"
                            className="block text-sm font-semibold text-gray-700"
                        >
                            Password
                        </label>

                        <div className="relative">

                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                disabled={loading}
                                aria-invalid={Boolean(errors.password)}
                                className={`block h-12 w-full rounded-lg border bg-white px-4 pr-12 text-sm text-gray-900 outline-none transition focus:ring-2 ${
                                    errors.password
                                        ? "border-red-500 focus:ring-red-100"
                                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-100"
                                }`}
                                {...register("password", {
                                    required: "Password is required.",
                                })}
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword((value) => !value)
                                }
                                disabled={loading}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-gray-500 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                            >
                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>

                        </div>

                        {errors.password && (
                            <p className="text-xs text-red-600">
                                {errors.password.message}
                            </p>
                        )}

                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-4 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                        {loading ? (
                            <>
                                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                Logging in...
                            </>
                        ) : (
                            "Login"
                        )}
                    </button>

                </form>

            </div>

        </div>
    );
}
