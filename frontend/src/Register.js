// Register.js
import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = process.env.REACT_APP_API_URL;

// FIXED department list
const DEPARTMENTS = [
  "HR",
  "Finance",
  "Marketing",
  "Product Development",
  "Quality Assurance",
  "Security",
];

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    department: "",
    role: "employee",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Strong password regex
  const strongPass =
    /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#])[A-Za-z\d@$!%*?&.#]{8,}$/;

  const handleChange = (e) => {
    const { name, value } = e.target;

    // If Admin is selected → force department = HR
    if (name === "role" && value === "admin") {
      setForm({
        ...form,
        role: "admin",
        department: "HR",
      });
      return;
    }

    // If switching back to employee → unlock department
    if (name === "role" && value === "employee") {
      setForm({
        ...form,
        role: "employee",
        department: "",
      });
      return;
    }

    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic front-end validations
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }

    if (!emailRegex.test(form.email)) {
      setError("Invalid email format");
      return;
    }

    if (!strongPass.test(form.password)) {
      setError(
        "Password must include uppercase, number, special char (@$!%*?&.#), min 8 chars"
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Password and Confirm Password do not match");
      return;
    }

    if (!form.department) {
      setError("Please select a department");
      return;
    }

    if (form.role === "admin" && form.department !== "HR") {
      setError("Admins must be from HR department");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_URL}/auth/register`, {
        name: form.name,
        email: form.email,
        password: form.password,
        department: form.department,
        role: form.role,
      });

      toast.success("Registration successful!");
      navigate("/login");
    } catch (err) {
      const msg = err.response?.data?.detail || "Registration failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const passwordHint =
    "At least 8 characters, 1 uppercase, 1 number and 1 special character (@$!%*?&.#).";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-10 items-center">
        {/* Left Info Panel */}
        <div className="hidden md:flex flex-col gap-4">
          <h1 className="text-3xl font-extrabold text-slate-900">
            Join <span className="text-blue-600">BragBoard</span>
          </h1>
          <p className="text-slate-600">
            Create your account and start sharing shoutouts, celebrating wins,
            and appreciating your teammates.
          </p>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>✔ Secure authentication</li>
            <li>✔ Role-based access (Admin / Employee)</li>
            <li>✔ Department-wise shoutouts</li>
          </ul>
        </div>

        {/* Right Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="bg-white shadow-xl rounded-2xl px-6 py-7 md:px-8 md:py-8 w-full border border-slate-100"
        >
          <h2 className="text-2xl font-bold mb-1 text-center text-blue-600">
            Create Your Account
          </h2>
          <p className="text-center text-sm text-slate-500 mb-5">
            Fill in your details to get started.
          </p>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Name */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              className="w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition"
              onChange={handleChange}
              value={form.name}
              required
            />
          </div>

          {/* Email */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Work Email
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
                placeholder="Create a strong password"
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
            <p className="mt-1 text-[11px] text-slate-500">{passwordHint}</p>
          </div>

          {/* Confirm Password */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Re-enter password"
                className="w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition pr-16"
                onChange={handleChange}
                value={form.confirmPassword}
                required
              />
              <button
                type="button"
                className="absolute inset-y-0 right-2 my-1 px-2 text-xs rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Department & Role */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Department
              </label>
              <select
                name="department"
                className={`w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition ${
                  form.role === "admin"
                    ? "bg-slate-100 cursor-not-allowed"
                    : "bg-white"
                }`}
                value={form.department}
                onChange={handleChange}
                disabled={form.role === "admin"}
                title="Select your department"
              >
                <option value="">Select Department</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {form.role === "admin" && (
                <p className="mt-1 text-[11px] text-amber-600">
                  Admins are automatically assigned to HR.
                </p>
              )}
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Role
              </label>
              <select
                name="role"
                className="w-full border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2.5 text-sm outline-none transition bg-white"
                value={form.role}
                onChange={handleChange}
                title="Admin must belong to HR department"
              >
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                Admins get extra controls to manage shoutouts.
              </p>
            </div>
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
            {loading ? "Creating your account..." : "Register"}
          </button>

          {/* Footer */}
          <p className="text-center mt-4 text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-600 font-semibold hover:underline"
            >
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
