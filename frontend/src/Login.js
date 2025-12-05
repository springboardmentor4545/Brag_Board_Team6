// Login.js
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login } from "./services/authService";
import { toast } from "react-toastify";

export default function Login({ onLoginSuccess }) {
  const [form, setForm] = useState({ email: "", password: "", remember: false });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!emailRegex.test(form.email)) {
      setError("Invalid email format");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await login({ email: form.email, password: form.password });

      toast.success("Login successful!");

      if (onLoginSuccess) onLoginSuccess(res);

      navigate("/dashboard");
    } catch (err) {
      console.error("Login failed:", err);
      const msg = err.response?.data?.detail || "Invalid credentials";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-10 items-center">
        {/* Left Info Panel */}
        <div className="hidden md:flex flex-col gap-4">
          <h1 className="text-3xl font-extrabold text-slate-900">
            Welcome back to <span className="text-blue-600">BragBoard</span>
          </h1>
          <p className="text-slate-600">
            Log in to see shoutouts, celebrate team wins, and appreciate your
            colleagues in one place.
          </p>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>✔ View and post shoutouts</li>
            <li>✔ React with likes, claps, and stars</li>
            <li>✔ Stay in sync with your department</li>
          </ul>
        </div>

        {/* Right Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="bg-white shadow-xl rounded-2xl px-6 py-7 md:px-8 md:py-8 w-full border border-slate-100"
        >
          <h2 className="text-2xl font-bold mb-1 text-center text-blue-600">
            Login to BragBoard
          </h2>
          <p className="text-center text-sm text-slate-500 mb-5">
            Enter your credentials to continue.
          </p>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Email */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="you@company.com"
              className="w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition"
              onChange={handleChange}
              value={form.email}
              required
            />
          </div>

          {/* Password */}
          <div className="mb-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                className="w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition pr-16"
                onChange={handleChange}
                value={form.password}
                required
              />
              <button
                type="button"
                className="absolute inset-y-0 right-2 my-1 px-2 text-xs rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Remember + Forgot */}
          <div className="flex items-center justify-between mb-4 mt-1">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                name="remember"
                checked={form.remember}
                onChange={handleChange}
                className="h-3 w-3 rounded border-slate-300"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              className="text-xs text-blue-600 hover:underline"
              // You can hook this to a real forgot-password page later:
              onClick={() => toast.info("Forgot password coming soon!")}
            >
              Forgot password?
            </button>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm transition flex items-center justify-center ${
              loading
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? "Logging you in..." : "Login"}
          </button>

          {/* Footer */}
          <p className="text-center mt-4 text-sm text-slate-600">
            Don’t have an account?{" "}
            <Link
              to="/register"
              className="text-blue-600 font-semibold hover:underline"
            >
              Register
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
