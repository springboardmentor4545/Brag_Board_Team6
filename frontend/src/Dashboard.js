// src/Dashboard.js
import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import {
  getAllShoutouts,
  createShoutout,
  addReaction,
  addComment,
  getComments,
  flagComment, // ⭐ New
} from "./services/shoutoutService";

import { createReport } from "./services/reportService";

import {
  Heart,
  PartyPopper,
  Sparkles,
  MessageCircle,
  Flag,
} from "lucide-react";

// Toasts
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

dayjs.extend(relativeTime);

// ---------- BRAGBOARD LOGO (Unchanged) ----------
function BragboardLogo({ size = 40 }) {
  return (
    <div className="flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="rounded-2xl shadow-sm"
      >
        <defs>
          <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <rect rx="12" width="48" height="48" fill="url(#grad)" />
        <path
          d="M14 27c2-4 6-6 10-6s8 2 10 6"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="16" r="3.6" fill="white" />
      </svg>
      <span className="text-2xl font-bold bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
        BragBoard
      </span>
    </div>
  );
}

// ---------- AVATAR (Unchanged) ----------
function Avatar({ name, size = 40 }) {
  const initials = (name || "U")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      style={{ width: size, height: size }}
      className="flex items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-blue-500 to-indigo-500 text-white font-semibold shadow-sm"
    >
      {initials}
    </div>
  );
}

// ---------- Reaction Popup (Unchanged, includes previous fixes) ----------
function ReactionPopup({ users = [], title = "Reacted", onClose }) {
  // Use fixed positioning relative to the button that triggered it
  return (
    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-56 z-50"> 
      <div className="bg-white/95 border border-slate-200 rounded-xl shadow-xl p-3 backdrop-blur">
        <div className="text-xs font-semibold text-slate-500 mb-2">{title}</div>

        {users.length === 0 ? (
          <div className="text-xs text-slate-400">No reactions yet</div>
        ) : (
          <div className="max-h-48 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 py-1.5 border-b border-slate-100 last:border-b-0"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden">
                  <Avatar name={u.name} size={32} />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-slate-800">{u.name}</div>
                  {u.department && (
                    <div className="text-xs text-slate-400">{u.department}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-3 text-xs text-center text-sky-600 hover:text-sky-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}

// ---------- MAIN COMPONENT ----------
export default function Dashboard({
  user = { name: "You", department: "General", role: "employee" },
  token = localStorage.getItem("token"),
  onLogout = () => {},
}) {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [shoutouts, setShoutouts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [activePostId, setActivePostId] = useState(null);
  const [commentText, setCommentText] = useState("");

  const [showNewModal, setShowNewModal] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [newRecipients, setNewRecipients] = useState([]);

  // --- REPORT SHOUTOUT STATE ---
  const [reportModal, setReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportPostId, setReportPostId] = useState(null);

  // --- ⭐ FLAG COMMENT STATE ⭐ ---
  const [flagModal, setFlagModal] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [flagCommentId, setFlagCommentId] = useState(null);
  const [flagCommentData, setFlagCommentData] = useState(null);

  // Tagging
  const [taggedUsers, setTaggedUsers] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState([]);

  // Filters
  const [filterDept, setFilterDept] = useState("all");
  const [filterSender, setFilterSender] = useState("all");
  const [filterDate, setFilterDate] = useState("all");

  // PROFILE OVERLAY
  const [profileUser, setProfileUser] = useState(null);

  // Reaction popup state: { postId, type } or null
  const [showReactionPopup, setShowReactionPopup] = useState(null);


  // Reset comment box when switching posts
  useEffect(() => {
    setCommentText("");
    setTaggedUsers([]);
    setShowSuggestions(false);
    setFilteredUsers([]);
  }, [activePostId]);

  // Helper to fetch shoutouts (used on mount and after updates)
  const fetchShoutouts = async () => {
    try {
      setLoading(true);
      const data = await getAllShoutouts(token);

      const normalized = Array.isArray(data)
        ? data.map((d) => ({
            ...d,
            reactions: {
              like: d.reactions?.like || 0,
              clap: d.reactions?.clap || 0,
              star: d.reactions?.star || 0,
            },
            // prefer backend naming my_reactions or myReactions; normalize to myReactions
            myReactions: d.my_reactions || d.myReactions || d.user_reactions || [],
            // reactionUsers should be present per your backend; normalize
            reactionUsers:
              d.reaction_users ||
              d.reactionUsers || {
                like: [],
                clap: [],
                star: [],
              },
          }))
        : [];

      setShoutouts(normalized);

      // Build user list (senders, recipients, and reactors) for tagging
      const userMap = new Map();
      normalized.forEach((s) => {
        if (s.sender) userMap.set(s.sender.id, s.sender);
        (s.recipients || []).forEach((r) => userMap.set(r.id, r));
        // include reaction users too
        const ru = s.reactionUsers || {};
        (ru.like || []).forEach((u) => userMap.set(u.id, u));
        (ru.clap || []).forEach((u) => userMap.set(u.id, u));
        (ru.star || []).forEach((u) => userMap.set(u.id, u));
      });

      setUsers(Array.from(userMap.values()));
    } catch (err) {
      console.error("Failed to load shoutouts:", err);
      toast.error("Failed to load shoutouts");
    } finally {
      setLoading(false);
    }
  };

  // =============== FETCH SHOUTOUTS ===============
  useEffect(() => {
    if (token) fetchShoutouts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // (Other helper functions remain unchanged)

  // =============== LOAD COMMENTS (Unchanged) ===============
  const loadComments = async (postId) => {
    try {
      const comments = await getComments(postId, token);
      setShoutouts((prev) =>
        prev.map((s) => (s.id === postId ? { ...s, comments } : s))
      );
    } catch (err) {
      console.error("Failed to fetch comments:", err);
      toast.error("Failed to load comments");
    }
  };

  // =============== REPORT SHOUTOUT (Unchanged) ===============
  const submitReport = async () => {
    if (!reportReason.trim()) return;

    try {
      await createReport(reportPostId, reportReason.trim(), token);
      toast.success("Reported successfully!");
    } catch (err) {
      console.error("Failed to report:", err);
      toast.error("Failed to submit report.");
    }

    setReportModal(false);
    setReportReason("");
    setReportPostId(null);
  };

  // =============== ⭐ FLAG COMMENT ⭐ (Unchanged) =
  const openFlagComment = (comment) => {
    setFlagCommentId(comment.id);
    setFlagCommentData(comment);
    setFlagReason("");
    setFlagModal(true);
  };

  const submitFlagComment = async () => {
    if (!flagReason.trim()) return;

    try {
      await flagComment(flagCommentId, flagReason.trim(), token);
      toast.success("Comment flagged successfully!");
      if (activePostId) loadComments(activePostId);
    } catch (err) {
      console.error("Failed to flag comment:", err);
      toast.error("Failed to flag comment.");
    }

    setFlagModal(false);
    setFlagReason("");
    setFlagCommentId(null);
    setFlagCommentData(null);
  };

  // =============== REACTIONS (Unchanged, includes previous fix for toggling) ===============
  const toggleReaction = async (postId, type) => {
    let snapshot = null;

    try {
      // optimistic UI update for counts & myReactions
      setShoutouts((prev) => {
        snapshot = prev;
        return prev.map((s) => {
          if (s.id !== postId) return s;

          const reactions = { ...s.reactions };
          const my = [...(s.myReactions || [])];

          const has = my.includes(type);
          const newCount = Math.max(
            0,
            (reactions[type] || 0) + (has ? -1 : 1)
          );

          // Update myReactions: remove if present, add if not present
          const newMy = has ? my.filter((t) => t !== type) : [...my, type];
          
          return {
            ...s,
            reactions: { ...reactions, [type]: newCount },
            myReactions: newMy,
          };
        });
      });

      // call backend
      await addReaction(postId, { type }, token);

      // refresh shoutouts so reactionUsers and authoritative counts are up-to-date
      await fetchShoutouts();
    } catch (err) {
      console.error("Failed to toggle reaction:", err);
      if (snapshot) setShoutouts(snapshot);
      toast.error("Failed to update reaction");
    }
  };

  // (Tagging functions remain unchanged)

  // =============== TAG HIGHLIGHTS (Unchanged) ===============
  const highlightTags = (text = "") => {
    const regex = /(@[A-Za-z]+(?: [A-Za-z]+)?)/g;
    return text.split(regex).map((part, i) =>
      regex.test(part) ? (
        <span
          key={i}
          className="text-sky-700 font-semibold bg-sky-50 px-1.5 py-0.5 rounded-md"
        >
          {part}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  // =============== ADD COMMENT (Unchanged) ===============
  const handleAddComment = async (postId) => {
    if (!commentText.trim()) return;

    try {
      await addComment(
        postId,
        {
          content: commentText.trim(),
          tagged_user_ids: taggedUsers.map((u) => u.id),
        },
        token
      );

      await loadComments(postId);

      setCommentText("");
      setTaggedUsers([]);
      setShowSuggestions(false);
    } catch (err) {
      console.error("Failed to add comment:", err);
      toast.error("Failed to add comment.");
    }
  };

  const handleCommentChange = (e) => {
    const value = e.target.value;
    setCommentText(value);

    const atIndex = value.lastIndexOf("@");
    if (atIndex >= 0) {
      const query = value.slice(atIndex + 1).toLowerCase();

      if (query.length > 0) {
        const matches = users.filter((u) =>
          u.name.toLowerCase().includes(query)
        );
        setFilteredUsers(matches);
        setShowSuggestions(matches.length > 0);
      } else {
        setShowSuggestions(false);
      }
    } else {
      setShowSuggestions(false);
      setFilteredUsers([]);
    }
  };

  const handleTagSelect = (userToTag) => {
    const atIndex = commentText.lastIndexOf("@");
    const newText =
      commentText.slice(0, atIndex + 1) +
      userToTag.name +
      " " +
      commentText.slice(atIndex + 1);

    setCommentText(newText);

    if (!taggedUsers.find((u) => u.id === userToTag.id)) {
      setTaggedUsers([...taggedUsers, userToTag]);
    }

    setShowSuggestions(false);
  };


  // =============== NEW SHOUTOUT (Unchanged) ===============
  const postNewShoutout = async () => {
    if (!newMessage.trim()) return;

    try {
      await createShoutout(
        {
          message: newMessage.trim(),
          recipient_ids: newRecipients,
        },
        token
      );

      await fetchShoutouts();
      toast.success("Shoutout posted!");
    } catch (err) {
      console.error("Failed to post shoutout:", err);
      toast.error("Failed to post shoutout.");
    }

    setShowNewModal(false);
    setNewMessage("");
    setNewRecipients([]);
  };

  // =============== LEADERBOARD (Unchanged) ===============
  const leaderboard = useMemo(() => {
    const points = {};

    shoutouts.forEach((s) => {
      const sender = s.sender?.name || "Unknown";
      points[sender] = (points[sender] || 0) + 5;

      (s.recipients || []).forEach(
        (r) => (points[r.name] = (points[r.name] || 0) + 2)
      );
    });

    return Object.entries(points)
      .map(([name, pts]) => ({ name, pts }))
      .sort((a, b) => b.pts - a.pts)
      .slice(0, 5);
  }, [shoutouts]);

  // =============== PROFILE HELPERS (Unchanged) ===============
  const openProfile = (profileUserObj) => {
    if (!profileUserObj) return;
    setProfileUser(profileUserObj);
  };

  const closeProfile = () => setProfileUser(null);

  const openEditProfile = () => {
    setProfileUser(null);
    navigate("/update-profile");
  };

  const getProfileStats = (profileUserObj) => {
    if (!profileUserObj || !profileUserObj.id) {
      return {
        sent: [],
        received: [],
        sentCount: 0,
        receivedCount: 0,
        likeCount: 0,
        clapCount: 0,
        starCount: 0,
        reactionScore: 0,
      };
    }

    const sent = shoutouts.filter((s) => s.sender?.id === profileUserObj.id);
    const received = shoutouts.filter((s) =>
      (s.recipients || []).some((r) => r.id === profileUserObj.id)
    );

    const sentCount = sent.length;
    const receivedCount = received.length;

    let r_likeCount = 0;
    let r_clapCount = 0;
    let r_starCount = 0;
    
    // Calculate total reactions received on posts where this user is a recipient.
    received.forEach((s) => {
        r_likeCount += s.reactions?.like || 0;
        r_clapCount += s.reactions?.clap || 0;
        r_starCount += s.reactions?.star || 0;
    });

    const finalLikeCount = r_likeCount;
    const finalClapCount = r_clapCount;
    const finalStarCount = r_starCount;

    // Reaction Score based on reactions received
    const reactionScore = finalLikeCount * 1 + finalClapCount * 2 + finalStarCount * 3;

    return {
      sent,
      received,
      sentCount,
      receivedCount,
      likeCount: finalLikeCount, 
      clapCount: finalClapCount, 
      starCount: finalStarCount, 
      reactionScore,
    };
  };

  // ============================================
  //                RENDER UI
  // ============================================
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-indigo-50 text-slate-900 relative">
      {/* Toast container (top-right) */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />

      <header className="w-full bg-white/80 backdrop-blur border-b border-slate-200 py-3 px-6 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <BragboardLogo size={38} />

        {/* TOP RIGHT PROFILE BUTTON */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => openProfile(user)}
            className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full hover:bg-slate-200 transition shadow-sm"
          >
            <Avatar name={user?.name} size={34} />
            <span className="text-sm text-slate-800 font-medium hidden sm:block">
              {user?.name}
            </span>
          </button>
        </div>
      </header>

      {/* PROFILE OVERLAY */}
      {profileUser && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          {/* 🔥 FIX: Increased vertical padding and rounded corners */}
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative border border-slate-200"> 
            
            {/* Background Banner */}
            <div className="bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 h-28 rounded-t-3xl" />

            {/* Close/Edit Buttons */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                onClick={openEditProfile}
                className="text-xs px-3 py-1 rounded-full bg-white/90 text-sky-700 hover:bg-white shadow"
              >
                Edit Profile
              </button>

              <button
                onClick={closeProfile}
                className="text-white hover:text-slate-200 text-lg p-1 rounded-full bg-black/20 hover:bg-black/30 transition"
              >
                ✕
              </button>
            </div>

            {/* Profile Info */}
            <div className="p-6 pb-4 flex items-center gap-4 -mt-10">
              <Avatar name={profileUser.name} size={72} />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {profileUser.name}
                </h2>
                <p className="text-sm text-slate-500">
                  {profileUser.department || "General"} •{" "}
                  {profileUser.role || "Employee"}
                </p>
                {profileUser.id && (
                  <p className="text-xs text-slate-400 mt-1">
                    User ID: {profileUser.id}
                  </p>
                )}
              </div>
            </div>

            {(() => {
              const stats = getProfileStats(profileUser);

              return (
                <div className="px-6 pb-6 pt-2 space-y-6">
                  
                  {/* Stats Cards (Improved Padding, Shadow, and Border) */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm transition hover:shadow-md">
                      <div className="text-xs text-slate-500">
                        Shoutouts Sent
                      </div>
                      <div className="text-2xl font-bold text-sky-600">
                        {stats.sentCount}
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm transition hover:shadow-md">
                      <div className="text-xs text-slate-500">
                        Shoutouts Received
                      </div>
                      <div className="text-2xl font-bold text-indigo-600">
                        {stats.receivedCount}
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm transition hover:shadow-md">
                      <div className="text-xs text-slate-500 mb-1">
                        Reactions (Like / Clap / Star)
                      </div>
                      {/* Using font-mono for numbers for better alignment */}
                      <div className="flex flex-wrap gap-x-2 text-lg font-mono text-slate-900">
                        <span className="text-rose-600">{stats.likeCount}</span> / 
                        <span className="text-amber-600">{stats.clapCount}</span> / 
                        <span className="text-indigo-600">{stats.starCount}</span>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm transition hover:shadow-md">
                      <div className="text-xs text-slate-500">
                        Reaction Score
                      </div>
                      <div className="text-2xl font-bold text-green-600">
                        {stats.reactionScore}
                      </div>
                    </div>
                  </div>

                  {/* Activity Sections (Added subtle background and padding) */}
                  <div className="grid md:grid-cols-2 gap-4">
                    
                    {/* Shoutouts Sent */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-inner">
                      <h3 className="text-base font-semibold mb-3 text-slate-800 border-b border-slate-200 pb-2">
                        Shoutouts Sent (Recent)
                      </h3>
                      {stats.sent.length === 0 ? (
                        <p className="text-sm text-slate-400 py-4 text-center">
                          No shoutouts sent yet.
                        </p>
                      ) : (
                        <ul className="space-y-3 max-h-64 overflow-y-auto text-xs pr-2">
                          {stats.sent.slice(0, 5).map((s) => ( 
                            <li
                              key={s.id}
                              className="border border-slate-100 rounded-lg p-3 bg-white shadow-sm"
                            >
                              <div className="text-slate-800 font-medium">
                                {s.message}
                              </div>
                              <div className="text-slate-500 mt-1">
                                To:{" "}
                                {(s.recipients || [])
                                  .map((r) => r.name)
                                  .join(", ") || "—"}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1">
                                {dayjs(s.created_at).format(
                                  "MMM D, YYYY • h:mm A"
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Shoutouts Received */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-inner">
                      <h3 className="text-base font-semibold mb-3 text-slate-800 border-b border-slate-200 pb-2">
                        Shoutouts Received (Recent)
                      </h3>
                      {stats.received.length === 0 ? (
                        <p className="text-sm text-slate-400 py-4 text-center">
                          No shoutouts received yet.
                        </p>
                      ) : (
                        <ul className="space-y-3 max-h-64 overflow-y-auto text-xs pr-2">
                          {stats.received.slice(0, 5).map((s) => ( 
                            <li
                              key={s.id}
                              className="border border-slate-100 rounded-lg p-3 bg-white shadow-sm"
                            >
                              <div className="text-slate-800 font-medium">
                                {s.message}
                              </div>
                              <div className="text-slate-500 mt-1">
                                From: {s.sender?.name || "Unknown"}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1">
                                {dayjs(s.created_at).format(
                                  "MMM D, YYYY • h:mm A"
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      <div className="p-4 lg:p-8 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT SIDEBAR (Unchanged) */}
        <aside className="lg:col-span-3 hidden lg:block">
          <div className="bg-white/90 rounded-2xl shadow-md border border-slate-200 p-4 sticky top-24 space-y-4 backdrop-blur">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openProfile(user)}
                className="rounded-full focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <Avatar name={user?.name} size={56} />
              </button>
              <div>
                <div
                  className="font-semibold cursor-pointer hover:underline text-slate-900"
                  onClick={() => openProfile(user)}
                >
                  {user?.name}
                </div>
                <div className="text-xs text-slate-500">
                  {user?.department} • {user?.role}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowNewModal(true)}
              className="w-full text-sm bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white py-2 rounded-lg shadow hover:shadow-md transition"
            >
              Post Shoutout
            </button>

            <button
              onClick={onLogout}
              className="w-full text-sm py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
            >
              Log out
            </button>
          </div>
        </aside>

        {/* MAIN FEED (Unchanged, includes previous reaction/popup fixes) */}
        <main className="lg:col-span-6">
          {/* FILTER BAR (Unchanged) */}
          <div className="bg-white/90 border border-slate-200 rounded-2xl shadow-sm mb-5 flex flex-wrap gap-6 items-end px-4 py-3 backdrop-blur">
            {/* DEPARTMENT */}
            <div className="flex flex-col">
              <label className="text-xs text-slate-500 mb-1">Department</label>
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="border border-slate-200 p-2 rounded-lg w-44 text-sm bg-slate-50 focus:ring-1 focus:ring-sky-400 focus:outline-none"
              >
                <option value="all">All</option>
                {[
                  ...new Set(users.map((u) => u.department).filter(Boolean)),
                ].map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* SENDER */}
            <div className="flex flex-col">
              <label className="text-xs text-slate-500 mb-1">Sender</label>
              <select
                value={filterSender}
                onChange={(e) => setFilterSender(e.target.value)}
                className="border border-slate-200 p-2 rounded-lg w-44 text-sm bg-slate-50 focus:ring-1 focus:ring-sky-400 focus:outline-none"
              >
                <option value="all">All</option>
                {[
                  ...new Set(
                    shoutouts.map((s) => s.sender?.name).filter(Boolean)
                  ),
                ].map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* DATE */}
            <div className="flex flex-col">
              <label className="text-xs text-slate-500 mb-1">Date</label>
              <select
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="border border-slate-200 p-2 rounded-lg w-44 text-sm bg-slate-50 focus:ring-1 focus:ring-sky-400 focus:outline-none"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>
          </div>

          {/* FEED TITLE (Unchanged) */}
          <div className="flex items-center justify-between mb-4 mt-2">
            <h2 className="text-xl font-semibold text-slate-900">
              Recognition Feed
            </h2>
            <span className="text-sm text-slate-500">
              {loading ? "Loading..." : `${shoutouts.length} posts`}
            </span>
          </div>

          {/* FEED LIST */}
          <div className="space-y-4">
            {shoutouts
              .filter((post) => {
                if (
                  filterDept !== "all" &&
                  post.sender?.department !== filterDept
                )
                  return false;

                if (
                  filterSender !== "all" &&
                  post.sender?.name !== filterSender
                )
                  return false;

                const created = dayjs(post.created_at);

                if (filterDate === "today" && !created.isSame(dayjs(), "day"))
                  return false;

                if (filterDate === "week" && !created.isSame(dayjs(), "week"))
                  return false;

                if (filterDate === "month" && !created.isSame(dayjs(), "month"))
                  return false;

                return true;
              })
              .map((post) => (
                <article
                  key={post.id}
                  className="bg-white/95 rounded-3xl p-4 shadow-md hover:shadow-lg transition border border-slate-200 backdrop-blur"
                >
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => openProfile(post.sender)}
                      className="rounded-full focus:outline-none focus:ring-2 focus:ring-sky-400"
                    >
                      <Avatar name={post.sender?.name} size={48} />
                    </button>

                    <div className="flex-1">
                      <div
                        className="font-semibold cursor-pointer hover:underline text-slate-900"
                        onClick={() => openProfile(post.sender)}
                      >
                        {post.sender?.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {post.sender?.department} •{" "}
                        {dayjs(post.created_at).format("MMM D, h:mm A")}
                      </div>

                      <p className="mt-3 text-slate-800 leading-relaxed">
                        {post.message}
                      </p>

                      <div className="mt-3 text-sm text-slate-600">
                        To:{" "}
                        <strong className="text-slate-900">
                          {(post.recipients || []).length === 0
                            ? "All"
                            : (post.recipients || []).map((r, idx) => (
                                <span key={r.id || idx}>
                                  <span
                                    className="cursor-pointer hover:underline"
                                    onClick={() => openProfile(r)}
                                  >
                                    {r.name}
                                  </span>
                                  {idx <
                                  (post.recipients ? post.recipients.length - 1 : 0)
                                    ? ", "
                                    : ""}
                                </span>
                              ))}
                        </strong>
                      </div>

                      {/* REACTIONS + REPORT */}
                      <div className="mt-3 flex items-center gap-5 text-sm text-slate-600">
                        
                        {/* LIKE BUTTON */}
                        <div className="relative">
                          <button
                            onClick={() => toggleReaction(post.id, "like")}
                            onMouseEnter={() =>
                              setShowReactionPopup({
                                postId: post.id,
                                type: "like",
                              })
                            }
                            onMouseLeave={() => setShowReactionPopup(null)}
                            className={`flex items-center gap-2 px-2 py-1 rounded-lg transition ${
                              post.myReactions?.includes("like")
                                ? "text-rose-700 bg-rose-50"
                                : "text-rose-600 hover:bg-rose-50"
                            }`}
                          >
                            <Heart size={18} fill="currentColor" />
                            <span>{post.reactions?.like}</span>
                          </button>

                          {showReactionPopup?.postId === post.id &&
                            showReactionPopup?.type === "like" && (
                              <ReactionPopup
                                users={post.reactionUsers?.like || []}
                                title="Liked by"
                                onClose={() => setShowReactionPopup(null)}
                              />
                            )}
                        </div>

                        {/* CLAP BUTTON */}
                        <div className="relative">
                          <button
                            onClick={() => toggleReaction(post.id, "clap")}
                            onMouseEnter={() =>
                              setShowReactionPopup({
                                postId: post.id,
                                type: "clap",
                              })
                            }
                            onMouseLeave={() => setShowReactionPopup(null)}
                            className={`flex items-center gap-2 px-2 py-1 rounded-lg transition ${
                              post.myReactions?.includes("clap")
                                ? "text-amber-700 bg-amber-50"
                                : "text-amber-600 hover:bg-amber-50"
                            }`}
                          >
                            <PartyPopper size={18} />
                            <span>{post.reactions?.clap}</span>
                          </button>

                          {showReactionPopup?.postId === post.id &&
                            showReactionPopup?.type === "clap" && (
                              <ReactionPopup
                                users={post.reactionUsers?.clap || []}
                                title="Clapped by"
                                onClose={() => setShowReactionPopup(null)}
                              />
                            )}
                        </div>

                        {/* STAR BUTTON */}
                        <div className="relative">
                          <button
                            onClick={() => toggleReaction(post.id, "star")}
                            onMouseEnter={() =>
                              setShowReactionPopup({
                                postId: post.id,
                                type: "star",
                              })
                            }
                            onMouseLeave={() => setShowReactionPopup(null)}
                            className={`flex items-center gap-2 px-2 py-1 rounded-lg transition ${
                              post.myReactions?.includes("star")
                                ? "text-indigo-800 bg-indigo-50"
                                : "text-indigo-600 hover:bg-indigo-50"
                            }`}
                          >
                            <Sparkles size={18} />
                            <span>{post.reactions?.star}</span>
                          </button>

                          {showReactionPopup?.postId === post.id &&
                            showReactionPopup?.type === "star" && (
                              <ReactionPopup
                                users={post.reactionUsers?.star || []}
                                title="Starred by"
                                onClose={() => setShowReactionPopup(null)}
                              />
                            )}
                        </div>

                        {/* REPORT SHOUTOUT */}
                        <button
                          onClick={() => {
                            setReportReason("");
                            setReportPostId(post.id);
                            setReportModal(true);
                          }}
                          className="flex items-center gap-1 ml-auto text-red-500 hover:text-red-600 transition"
                        >
                          <Flag size={18} />
                          <span className="text-xs">Report</span>
                        </button>

                        {/* OPEN COMMENTS */}
                        <button
                          onClick={() => {
                            setActivePostId(
                              post.id === activePostId ? null : post.id
                            );
                            if (post.id !== activePostId) loadComments(post.id);
                          }}
                          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-500"
                        >
                          <MessageCircle size={18} />
                          <span>{(post.comments || []).length}</span>
                        </button>
                      </div>

                      {/* COMMENTS (Unchanged) */}
                      {activePostId === post.id && (
                        <div className="mt-3 border-t border-slate-100 pt-3 space-y-2">
                          {(post.comments || []).length === 0 ? (
                            <div className="text-xs text-slate-400">
                              No comments yet — add one!
                            </div>
                          ) : (
                            post.comments.map((c) => (
                              <div key={c.id} className="flex gap-2 items-start">
                                <button
                                  type="button"
                                  onClick={() => openProfile(c.user)}
                                  className="rounded-full focus:outline-none focus:ring-2 focus:ring-sky-400"
                                >
                                  <Avatar name={c.user?.name} size={32} />
                                </button>

                                <div className="bg-slate-50 rounded-xl px-3 py-2 w-full border border-slate-100">
                                  <div className="flex justify-between">
                                    <div
                                      className="text-sm font-semibold cursor-pointer hover:underline text-slate-800"
                                      onClick={() => openProfile(c.user)}
                                    >
                                      {c.user?.name}
                                    </div>

                                    {/* ⭐ FLAG COMMENT BUTTON ⭐ */}
                                    <button
                                      onClick={() => openFlagComment(c)}
                                      className="text-orange-500 text-xs hover:text-orange-600"
                                    >
                                      Flag
                                    </button>
                                  </div>

                                  <div className="text-sm text-slate-700">
                                    {highlightTags(c.content)}
                                  </div>

                                  <div className="text-xs text-slate-400 mt-1">
                                    {dayjs(c.created_at).fromNow()}
                                  </div>
                                </div>
                              </div>
                            ))
                          )}

                          {/* COMMENT INPUT */}
                          <div className="flex gap-2 mt-2 items-start">
                            <Avatar name={user?.name} size={34} />
                            <div className="relative flex-1">
                              <input
                                value={commentText}
                                onChange={handleCommentChange}
                                onKeyDown={(e) =>
                                  e.key === "Enter" && handleAddComment(post.id)
                                }
                                placeholder="Write a comment... (use @ to tag)"
                                className="w-full p-2 rounded-full border border-slate-300 bg-white focus:ring-1 focus:ring-sky-400 focus:outline-none text-sm"
                              />

                              {/* TAG SUGGESTIONS */}
                              {showSuggestions && (
                                <ul className="absolute z-10 bg-white border border-slate-200 rounded-lg shadow mt-1 w-full max-h-40 overflow-y-auto">
                                  {filteredUsers.map((u) => (
                                    <li
                                      key={u.id}
                                      onClick={() => handleTagSelect(u)}
                                      className="px-3 py-1 hover:bg-sky-50 cursor-pointer text-sm"
                                    >
                                      {u.name}{" "}
                                      <span className="text-xs text-slate-500">
                                        ({u.department})
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </main>

        {/* RIGHT PANEL (Unchanged) */}
        <aside className="lg:col-span-3 hidden lg:block sticky top-24 self-start">
          {/* LEADERBOARD */}
          <div className="bg-white/90 rounded-2xl shadow-md border border-slate-200 p-4 mb-4 backdrop-blur">
            <div className="text-sm text-slate-700 font-semibold mb-3 flex items-center justify-between">
              <span>Leaderboard</span>
              <span className="text-[11px] text-slate-400">Top 5</span>
            </div>
            <ul className="space-y-2">
              {leaderboard.map((l, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white text-sm font-semibold">
                      {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-slate-900">
                        {l.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Points: {l.pts}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
              {leaderboard.length === 0 && (
                <li className="text-xs text-slate-400">No data yet.</li>
              )}
            </ul>
          </div>
        </aside>
      </div>

      {/* MODALS (Unchanged) */}
      {/* ---------------- REPORT MODAL ---------------- */}
      {reportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-200">
            <h3 className="text-lg font-semibold mb-3 text-red-600 flex items-center gap-2">
              <Flag size={18} /> Report Shoutout
            </h3>

            <textarea
              rows={4}
              className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-400"
              placeholder="Describe the issue..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setReportModal(false)}
                className="px-4 py-2 bg-slate-100 rounded-full text-sm hover:bg-slate-200"
              >
                Cancel
              </button>

              <button
                onClick={submitReport}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm shadow-sm"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- FLAG COMMENT MODAL ---------------- */}
      {flagModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-200">
            <h3 className="text-lg font-semibold mb-3 text-orange-600 flex items-center gap-2">
              <Flag size={18} /> Flag Comment
            </h3>

            {flagCommentData && (
              <div className="mb-3 text-xs bg-slate-50 border border-slate-100 rounded-lg p-2 text-slate-600">
                <div className="font-semibold text-slate-800">
                  {flagCommentData.user?.name}
                </div>
                <div>{flagCommentData.content}</div>
              </div>
            )}

            <textarea
              rows={4}
              className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-400"
              placeholder="Why are you flagging this comment?"
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setFlagModal(false)}
                className="px-4 py-2 bg-slate-100 rounded-full text-sm hover:bg-slate-200"
              >
                Cancel
              </button>

              <button
                onClick={submitFlagComment}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-sm shadow-sm"
              >
                Submit Flag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- NEW SHOUTOUT MODAL ---------------- */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-200">
            <h3 className="text-lg font-semibold mb-4 text-slate-900">
              Create a Shoutout
            </h3>

            <textarea
              className="w-full p-2 border border-slate-300 rounded-lg mb-3 text-sm focus:outline-none focus:ring-1 focus:ring-sky-400"
              rows={4}
              placeholder="Write something positive..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />

            <label className="text-sm font-medium text-slate-700">
              Select Recipients:
            </label>
            <select
              multiple
              value={newRecipients}
              onChange={(e) =>
                setNewRecipients(
                  Array.from(e.target.selectedOptions, (opt) => opt.value)
                )
              }
              className="w-full mt-1 border border-slate-300 rounded-lg p-2 mb-4 text-sm bg-slate-50 focus:outline-none focus:ring-1 focus:ring-sky-400"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.department})
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 bg-slate-100 rounded-full text-sm hover:bg-slate-200"
              >
                Cancel
              </button>

              <button
                onClick={postNewShoutout}
                className="px-4 py-2 bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white rounded-full text-sm shadow hover:shadow-md"
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}