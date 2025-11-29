// src/App.js
import React, { useState, useEffect, useCallback } from "react";
import { Routes, Route, useNavigate, Navigate } from "react-router-dom";
import axios from "axios";

// PAGES
import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard";
import AdminDashboard from "./AdminDashboard";
import Profile from "./Profile";
import UpdateProfile from "./UpdateProfile";

// Toasts
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Base URL
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // LOGOUT
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setCurrentUser(null);
    navigate("/login");
  }, [navigate]);

  // FETCH CURRENT USER
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // backend may return {status,message,data: {user}} or user directly
        const userData = res.data?.data || res.data;
        setCurrentUser(userData);
      } catch (err) {
        // better error visibility for debugging
        console.error(
          "Invalid/expired token (or auth failed) - response:",
          err?.response?.status,
          err?.response?.data || err.message
        );
        // If token invalid or 401, logout to force login screen
        if (err?.response?.status === 401) {
          handleLogout();
        } else {
          // for other errors, also logout but keep a console trace
          handleLogout();
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token, handleLogout]);

  // ON LOGIN SUCCESS
  const handleLoginSuccess = (data) => {
    // expects data.access_token (adjust if backend returns different key)
    const tk = data?.access_token || data?.token || data;
    localStorage.setItem("token", tk);
    setToken(tk);
    navigate("/dashboard");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen text-lg">
        Loading...
      </div>
    );
  }

  return (
    <>
      <ToastContainer position="top-right" autoClose={2000} />
      <Routes>
        <Route
          path="/login"
          element={
            !token ? (
              <Login onLoginSuccess={handleLoginSuccess} />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route
          path="/register"
          element={!token ? <Register /> : <Navigate to="/dashboard" replace />}
        />

        <Route
          path="/profile"
          element={
            token && currentUser ? (
              <Profile user={currentUser} token={token} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/update-profile"
          element={
            token && currentUser ? (
              <UpdateProfile user={currentUser} token={token} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            token && currentUser ? (
              currentUser.role === "admin" ? (
                <AdminDashboard
                  user={currentUser}
                  token={token}
                  onLogout={handleLogout}
                />
              ) : (
                <Dashboard
                  user={currentUser}
                  token={token}
                  onLogout={handleLogout}
                  apiUrl={API_URL}
                />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/"
          element={
            token ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </>
  );
}

export default App;
