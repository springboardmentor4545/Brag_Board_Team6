// src/services/reportService.js

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

/**
 * Correct backend route:
 * POST /reports/{shoutout_id}
 */
export async function createReport(shoutoutId, reason, token) {
  if (!shoutoutId) throw new Error("shoutoutId required");
  if (!reason) throw new Error("reason required");

  try {
    const res = await fetch(`${API_BASE_URL}/reports/${shoutoutId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    });

    const text = await res.text();

    if (!res.ok) {
      console.error("Report API error:", res.status, text);
      throw new Error(`Report failed: ${res.status} - ${text}`);
    }

    return text ? JSON.parse(text) : null;
  } catch (err) {
    console.error("createReport() failed:", err);
    throw err;
  }
}
