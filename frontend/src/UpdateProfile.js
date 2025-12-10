import React, { useState, useEffect } from "react";
import { updateProfile, getMe } from "./services/authService";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

// FIXED DEPARTMENT LIST (from your screenshot)
const DEPARTMENTS = [
  "HR",
  "Finance",
  "Marketing",
  "Product Development",
  "Quality Assurance",
  "Security",
];

export default function UpdateProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    department: "",
    password: "",
  });

  useEffect(() => {
    async function fetchUser() {
      try {
        const me = await getMe();
        setForm((prev) => ({
          ...prev,
          name: me.name,
          department: me.department,
        }));
      } catch (err) {
        toast.error("Failed to load user details");
      }
    }
    fetchUser();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        name: form.name,
        department: form.department,
        password: form.password || undefined, // optional
      };

      await updateProfile(payload);

      toast.success("Profile updated successfully!");
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update profile");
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
          Update Profile
        </h2>

        {/* NAME */}
        <input
          type="text"
          name="name"
          placeholder="Full Name"
          className="w-full border p-2 rounded mb-3"
          value={form.name}
          onChange={handleChange}
          required
        />

        {/* DEPARTMENT DROPDOWN */}
        <select
          name="department"
          className="w-full border p-2 rounded mb-3"
          value={form.department}
          onChange={handleChange}
          required
        >
          <option value="" disabled>
            Select Department
          </option>

          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        {/* PASSWORD */}
        <input
          type="password"
          name="password"
          placeholder="New Password (optional)"
          className="w-full border p-2 rounded mb-4"
          value={form.password}
          onChange={handleChange}
        />

        {/* SUBMIT BUTTON */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full bg-blue-600 text-white py-2 rounded ${
            loading ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"
          }`}
        >
          {loading ? "Saving..." : "Save Changes"}
        </button>

        <p className="text-center mt-3 text-gray-600">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="text-blue-600 font-semibold hover:underline"
          >
            Cancel
          </button>
        </p>
      </form>
    </div>
  );
}
