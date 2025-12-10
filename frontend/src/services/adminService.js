// src/services/adminService.js

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

// --------------------------------------------------
// COMMON HEADERS
// --------------------------------------------------
const authHeaders = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

// --------------------------------------------------
// ADMIN: REPORTS
// --------------------------------------------------
export async function getReports(token) {
  const res = await fetch(`${API_URL}/admin/reports`, {
    headers: authHeaders(token),
  });

  const json = await res.json();
  return json.data || [];
}

export async function deleteReportAdmin(id, token) {
  const res = await fetch(`${API_URL}/admin/reports/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  return await res.json();
}

export async function deleteShoutoutAdmin(id, token) {
  const res = await fetch(`${API_URL}/admin/shoutouts/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  return await res.json();
}

// --------------------------------------------------
// ADMIN: USERS
// --------------------------------------------------
export async function getAllUsersAdmin(token) {
  const res = await fetch(`${API_URL}/admin/users`, {
    headers: authHeaders(token),
  });

  const json = await res.json();
  return json.data || [];
}

export async function updateUserRoleAdmin(id, role, token) {
  const res = await fetch(`${API_URL}/admin/users/${id}/role`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify({ role }),
  });

  return await res.json();
}

export async function toggleUserActiveAdmin(id, token) {
  const res = await fetch(`${API_URL}/admin/users/${id}/active`, {
    method: "PATCH",
    headers: authHeaders(token),
  });

  return await res.json();
}

export async function deleteUserAdmin(id, token) {
  const res = await fetch(`${API_URL}/admin/users/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  return await res.json();
}

// --------------------------------------------------
// ADMIN: COMMENTS
// --------------------------------------------------
export async function getAllCommentsAdmin(token) {
  const res = await fetch(`${API_URL}/admin/comments`, {
    headers: authHeaders(token),
  });

  const json = await res.json();
  return json.data || []; // ALWAYS returns list
}

export async function getFlaggedCommentsAdmin(token) {
  const res = await fetch(`${API_URL}/admin/comments/flagged`, {
    headers: authHeaders(token),
  });

  const json = await res.json();
  return json.data || []; // ALWAYS returns list
}

export async function deleteCommentAdmin(id, token) {
  const res = await fetch(`${API_URL}/admin/comments/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  return await res.json();
}
