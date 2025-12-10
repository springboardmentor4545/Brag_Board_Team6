import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = process.env.REACT_APP_API_URL;

// FIXED department list (from your meet screenshot)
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
    department: "",
    role: "employee",
  });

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

    // Email validation
    if (!emailRegex.test(form.email)) {
      setError("Invalid email format");
      return;
    }

    // Password validation
    if (!strongPass.test(form.password)) {
      setError(
        "Password must include uppercase, number, special char (@$!%*?&.#), min 8 chars"
      );
      return;
    }

    // Department required
    if (!form.department) {
      setError("Please select a department");
      return;
    }

    // SAFETY: If admin selected but department isn't HR
    if (form.role === "admin" && form.department !== "HR") {
      setError("Admins must be from HR department");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_URL}/auth/register`, form);
      toast.success("Registration successful!");
      navigate("/login");
    } catch (err) {
      const msg = err.response?.data?.detail || "Registration failed.";
      setError(msg);
      toast.error(msg);
    }

    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow-lg p-6 rounded-2xl w-full max-w-md"
      >
        <h2 className="text-2xl font-bold mb-4 text-center text-blue-600">
          Create Your Account
        </h2>

        {error && <p className="text-red-500 mb-3">{error}</p>}

        <input
          type="text"
          name="name"
          placeholder="Full Name"
          className="w-full border p-2 rounded mb-3"
          onChange={handleChange}
          required
        />

        <input
          type="email"
          name="email"
          placeholder="Email"
          className="w-full border p-2 rounded mb-3"
          onChange={handleChange}
          required
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          className="w-full border p-2 rounded mb-3"
          onChange={handleChange}
          required
        />

        {/* ---------- DEPARTMENT DROPDOWN ---------- */}
        <select
          name="department"
          className={`w-full border p-2 rounded mb-3 ${
            form.role === "admin" ? "bg-gray-200 cursor-not-allowed" : ""
          }`}
          value={form.department}
          onChange={handleChange}
          disabled={form.role === "admin"} // Admin always HR
          title="Select your department"
        >
          <option value="">Select Department</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        {/* ---------- ROLE DROPDOWN WITH TOOLTIP ---------- */}
        <select
          name="role"
          className="w-full border p-2 rounded mb-4"
          value={form.role}
          onChange={handleChange}
          title="Admin must belong to HR department"
        >
          <option value="employee">Employee</option>
          <option value="admin">Admin</option>
        </select>

        <button
          type="submit"
          disabled={loading}
          className={`w-full bg-blue-600 text-white py-2 rounded ${
            loading ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"
          }`}
        >
          {loading ? "Please wait..." : "Register"}
        </button>

        <p className="text-center mt-3 text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-600 font-semibold">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}
