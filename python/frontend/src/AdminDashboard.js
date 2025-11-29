// src/AdminDashboard.js
import React, { useState, useEffect, useMemo } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  getAllShoutouts,
  createShoutout, // <-- admin can post
  addReaction,
  addComment,
  getComments,
  // eslint-disable-next-line no-unused-vars
  flagComment, // optional if backend supports
} from "./services/shoutoutService";
import {
  getReports,
  deleteShoutoutAdmin,
  deleteReportAdmin,
  getAllUsersAdmin,
  updateUserRoleAdmin,
  toggleUserActiveAdmin,
  deleteUserAdmin,
  getAllCommentsAdmin,
  getFlaggedCommentsAdmin,
  deleteCommentAdmin,
} from "./services/adminService";
import {
  Heart,
  PartyPopper,
  Sparkles,
  MessageCircle,
  // eslint-disable-next-line no-unused-vars
  Flag,
} from "lucide-react";

// Toasts
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

dayjs.extend(relativeTime);

/* ---------- SMALL UI PIECES ---------- */

function BragboardLogo({ size = 40 }) {
  return (
    <div className="flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="rounded-full"
      >
        <defs>
          <linearGradient id="admin-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <rect rx="10" width="48" height="48" fill="url(#admin-grad)" />
        <path
          d="M14 27c2-4 6-6 10-6s8 2 10 6"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="16" r="3.6" fill="white" />
      </svg>
      <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent select-none">
        BragBoard Admin
      </span>
    </div>
  );
}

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
      className="flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold"
    >
      {initials}
    </div>
  );
}

// Reaction Popup (shared)
function ReactionPopup({ users = [], title = "Reacted", onClose }) {
  return (
    <div className="absolute left-0 top-full mt-2 w-56 z-50">
      <div className="bg-white border rounded-lg shadow-lg p-3">
        <div className="text-xs font-semibold text-gray-500 mb-2">{title}</div>
        {users.length === 0 ? (
          <div className="text-xs text-gray-500">No reactions yet</div>
        ) : (
          <div className="max-h-48 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 py-1.5 border-b last:border-b-0"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden">
                  <Avatar name={u.name} size={32} />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-gray-800">{u.name}</div>
                  {u.department && (
                    <div className="text-xs text-gray-400">{u.department}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <button
          onClick={onClose}
          className="w-full mt-3 text-xs text-center text-blue-600"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="text-xs text-gray-500">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function Leaderboard({ title, data }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">{title}</h2>
      {data.length === 0 ? (
        <p className="text-xs text-gray-500">No data yet</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {data.map((u) => (
            <li
              key={u.id}
              className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-3">
                <Avatar name={u.name} size={32} />
                <div>
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-xs text-gray-500">{u.department}</div>
                </div>
              </div>
              <div className="text-xs font-semibold text-emerald-700">
                {title.includes("Tagged")
                  ? `${u.taggedCount} tags`
                  : `${u.points} pts`}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- TABLES ---------- */

function ModerationTable({ reports, loading, onResolve, onDeleteShoutout }) {
  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-700">
          Reported Shout-outs
        </h2>
        <div className="text-xs text-gray-500">
          {loading ? "Updating..." : `${reports.length} reports`}
        </div>
      </div>

      {reports.length === 0 ? (
        <p className="text-xs text-gray-500">🎉 No reported shout-outs</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-gray-50 text-gray-500">
                <th className="text-left px-3 py-2">Shout-out</th>
                <th className="text-left px-3 py-2">Sender</th>
                <th className="text-left px-3 py-2">Reported By</th>
                <th className="text-left px-3 py-2">Reason</th>
                <th className="text-left px-3 py-2">Date</th>
                <th className="text-right px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((rep) => {
                const s = rep.shoutout;
                const snippet =
                  s?.message?.length > 60
                    ? s.message.slice(0, 60) + "..."
                    : s?.message || "(no content)";
                return (
                  <tr key={rep.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2">{snippet}</td>
                    <td className="px-3 py-2">{s?.sender?.name}</td>
                    <td className="px-3 py-2">
                      {rep.reported_by?.name || rep.reported_by_name || "—"}
                    </td>
                    <td className="px-3 py-2">{rep.reason}</td>
                    <td className="px-3 py-2">
                      {dayjs(rep.created_at).format("MMM D, YYYY • h:mm A")}
                    </td>
                    <td className="px-3 py-2 text-right space-x-2">
                      <button
                        onClick={() => onResolve(rep.id)}
                        className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 text-[11px]"
                      >
                        Resolve
                      </button>
                      <button
                        onClick={() => onDeleteShoutout(s.id)}
                        className="px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-[11px]"
                      >
                        Delete Post
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function UsersTable({ users, onRole, onToggle, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Users</h2>
      <table className="min-w-full text-xs">
        <thead>
          <tr className="bg-gray-50 text-gray-500">
            <th className="px-3 py-2 text-left">Name</th>
            <th className="px-3 py-2 text-left">Department</th>
            <th className="px-3 py-2 text-left">Role</th>
            <th className="px-3 py-2 text-left">Active</th>
            <th className="px-3 py-2 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t hover:bg-gray-50">
              <td className="px-3 py-2">{u.name}</td>
              <td className="px-3 py-2">{u.department}</td>
              <td className="px-3 py-2">
                <select
                  value={u.role}
                  onChange={(e) => onRole(u.id, e.target.value)}
                  className="border rounded px-2 py-1 text-xs"
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td className="px-3 py-2">
                <button
                  onClick={() => onToggle(u.id)}
                  className={`px-2 py-1 rounded text-white text-[11px] ${
                    u.is_active
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-gray-500 hover:bg-gray-600"
                  }`}
                >
                  {u.is_active ? "Active" : "Inactive"}
                </button>
              </td>
              <td className="px-3 py-2 text-right">
                <button
                  onClick={() => onDelete(u.id)}
                  className="px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-[11px]"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CommentsTable({ comments, onDelete, flaggedMode = false }) {
  const hasData = comments && comments.length > 0;

  return (
    <div>
      <h2 className="text-sm font-semibold text-gray-700 mb-3">
        {flaggedMode ? "Flagged / Toxic Comments" : "All Comments"}
      </h2>

      {!hasData ? (
        <p className="text-xs text-gray-500">
          {flaggedMode ? "🎉 No flagged comments" : "No comments available"}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-gray-50 text-gray-500">
                <th className="px-3 py-2 text-left">User</th>
                {flaggedMode && (
                  <th className="px-3 py-2 text-left">Flagged By</th>
                )}
                <th className="px-3 py-2 text-left">Comment</th>
                {flaggedMode && <th className="px-3 py-2 text-left">Reason</th>}
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {comments.map((c) => (
                <tr key={c.id} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2">{c.user?.name}</td>
                  {flaggedMode && (
                    <td className="px-3 py-2">
                      {c.flagged_by?.name ||
                        c.flaggedBy?.name ||
                        c.flagged_user?.name ||
                        c.flagged_by_user?.name ||
                        c.reported_by?.name ||
                        c.flagger?.name ||
                        c.flagged_by_name ||
                        c.flaggedByName ||
                        "—"}
                    </td>
                  )}
                  <td className="px-3 py-2">{c.content}</td>
                  {flaggedMode && (
                    <td className="px-3 py-2">{c.flag_reason}</td>
                  )}
                  <td className="px-3 py-2">
                    {dayjs(c.created_at).format("MMM D, h:mm A")}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => onDelete(c.id)}
                      className="px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-[11px]"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ---------- MAIN COMPONENT ---------- */

export default function AdminDashboard({
  user = { name: "Admin", department: "HR", role: "admin" },
  token = localStorage.getItem("token"),
  onLogout = () => {},
}) {
  const [shoutouts, setShoutouts] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [comments, setComments] = useState([]);
  const [flaggedComments, setFlaggedComments] = useState([]);

  const [loading, setLoading] = useState(false);
  const [moderationLoading, setModerationLoading] = useState(false);

  // New: main section selector: 'feed' or 'analytics'
  const [mainSection, setMainSection] = useState("feed");

  // analytics sub-tab (reports/users/comments/flagged)
  const [analyticsTab, setAnalyticsTab] = useState("reports");

  // FEED state
  const [activePostId, setActivePostId] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [taggedUsers, setTaggedUsers] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState([]);

  const [filterDept, setFilterDept] = useState("all");
  const [filterSender, setFilterSender] = useState("all");
  const [filterDate, setFilterDate] = useState("all");

  // POST shoutout (admin feed)
  const [showNewModal, setShowNewModal] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [newRecipients, setNewRecipients] = useState([]);

  // PROFILE OVERLAY (copied from Dashboard.js)
  const [profileUser, setProfileUser] = useState(null);

  const openProfile = (profileUserObj) => {
    if (!profileUserObj) return;
    setProfileUser(profileUserObj);
  };

  const closeProfile = () => setProfileUser(null);

  const openEditProfile = (profileUserObj) => {
    // Close overlay and optionally navigate to edit page if you implement routing
    setProfileUser(null);
    // If you have routing, you might navigate to "/update-profile"
    // e.g. navigate("/update-profile")
  };

  // ⭐ NEW: Reaction popup state: { postId, type } or null
  const [showReactionPopup, setShowReactionPopup] = useState(null);

  useEffect(() => {
    setCommentText("");
    setTaggedUsers([]);
    setShowSuggestions(false);
    setFilteredUsers([]);
  }, [activePostId]);

  /* ---------- Confirm toast helper ---------- */
  const confirmToast = (message) =>
    new Promise((resolve) => {
      const toastId = toast.info(
        <div className="flex flex-col gap-3 text-sm">
          <div>{message}</div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                toast.dismiss(toastId);
                resolve(true);
              }}
              className="px-3 py-1 bg-red-600 text-white rounded text-xs"
            >
              Yes
            </button>
            <button
              onClick={() => {
                toast.dismiss(toastId);
                resolve(false);
              }}
              className="px-3 py-1 bg-gray-200 rounded text-xs"
            >
              No
            </button>
          </div>
        </div>,
        {
          autoClose: false,
          closeOnClick: false,
          closeButton: false,
        }
      );
    });

  /* ---------- LOADERS ---------- */

  const loadShoutouts = async () => {
    setLoading(true);
    try {
      const data = await getAllShoutouts(token);
      const normalized = (Array.isArray(data) ? data : []).map((d) => ({
        ...d,
        reactions: {
          like: 0,
          clap: 0,
          star: 0,
          ...(d.reactions || {}),
        },
        myReactions: d.my_reactions || d.user_reactions || d.myReactions || [],
        comments: d.comments || [],
        comments_count:
          d.comments_count ??
          (Array.isArray(d.comments) ? d.comments.length : 0),
        reactionUsers: d.reaction_users ||
          d.reactionUsers || {
            like: [],
            clap: [],
            star: [],
          },
      }));
      setShoutouts(normalized);
    } catch (err) {
      console.error("Failed to load shoutouts:", err);
      toast.error("Failed to load shoutouts");
    }
    setLoading(false);
  };

  const loadReports = async () => {
    try {
      const res = await getReports(token);
      setReports(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load reports:", err);
      toast.error("Failed to load reports");
    }
  };

  const loadUsers = async () => {
    try {
      const res = await getAllUsersAdmin(token);
      setUsers(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load users:", err);
      toast.error("Failed to load users");
    }
  };

  const loadCommentsAdmin = async () => {
    try {
      const res = await getAllCommentsAdmin(token);
      setComments(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load comments:", err);
      toast.error("Failed to load comments");
    }
  };

  const loadFlagged = async () => {
    try {
      const res = await getFlaggedCommentsAdmin(token);
      setFlaggedComments(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load flagged comments:", err);
      toast.error("Failed to load flagged comments");
    }
  };

  useEffect(() => {
    if (!token) return;
    // Always load feeds and moderation assets so both sections are ready
    loadShoutouts();
    loadReports();
    loadUsers();
    loadCommentsAdmin();
    loadFlagged();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* ---------- STATS ---------- */

  const { totalUsers, totalShoutouts, totalComments, totalReactions } =
    useMemo(() => {
      const userIds = new Set();
      let reactionCount = 0;

      shoutouts.forEach((s) => {
        if (s.sender?.id) userIds.add(s.sender.id);
        (s.recipients || []).forEach((r) => r.id && userIds.add(r.id));
        reactionCount +=
          (s.reactions?.like || 0) +
          (s.reactions?.clap || 0) +
          (s.reactions?.star || 0);
      });

      return {
        totalUsers: userIds.size,
        totalShoutouts: shoutouts.length,
        totalComments: comments.length,
        totalReactions: reactionCount,
      };
    }, [shoutouts, comments]);

  const topContributors = useMemo(() => {
    const map = {};
    shoutouts.forEach((s) => {
      if (s.sender?.id) {
        if (!map[s.sender.id]) {
          map[s.sender.id] = {
            id: s.sender.id,
            name: s.sender.name,
            department: s.sender.department,
            sent: 0,
            received: 0,
            points: 0,
          };
        }
        map[s.sender.id].sent += 1;
        map[s.sender.id].points += 5;
      }
      (s.recipients || []).forEach((r) => {
        if (!map[r.id]) {
          map[r.id] = {
            id: r.id,
            name: r.name,
            department: r.department,
            sent: 0,
            received: 0,
            points: 0,
          };
        }
        map[r.id].received += 1;
        map[r.id].points += 2;
      });
    });
    return Object.values(map)
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
  }, [shoutouts]);

  const mostTagged = useMemo(() => {
    const map = {};
    shoutouts.forEach((s) =>
      (s.recipients || []).forEach((r) => {
        if (!map[r.id]) {
          map[r.id] = {
            id: r.id,
            name: r.name,
            department: r.department,
            taggedCount: 0,
          };
        }
        map[r.id].taggedCount += 1;
      })
    );
    return Object.values(map)
      .sort((a, b) => b.taggedCount - a.taggedCount)
      .slice(0, 5);
  }, [shoutouts]);

  // PROFILE STATS (same logic as Dashboard.js)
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

    let likeCount = 0;
    let clapCount = 0;
    let starCount = 0;

    sent.forEach((s) => {
      likeCount += s.reactions?.like || 0;
      clapCount += s.reactions?.clap || 0;
      starCount += s.reactions?.star || 0;
    });

    const reactionScore = likeCount * 1 + clapCount * 2 + starCount * 3;

    return {
      sent,
      received,
      sentCount,
      receivedCount,
      likeCount,
      clapCount,
      starCount,
      reactionScore,
    };
  };

  /* ---------- FEED HELPERS ---------- */

  const loadCommentsForPost = async (postId) => {
    try {
      const postComments = await getComments(postId, token);
      setShoutouts((prev) =>
        prev.map((s) =>
          s.id === postId
            ? {
                ...s,
                comments: postComments,
                comments_count: postComments.length,
              }
            : s
        )
      );
    } catch (err) {
      console.error("Failed to fetch comments:", err);
      toast.error("Failed to load comments");
    }
  };

  const toggleReaction = async (postId, type) => {
    let snapshot = null;
    try {
      setShoutouts((prev) => {
        snapshot = prev;
        return prev.map((s) => {
          if (s.id !== postId) return s;
          const reactions = { ...s.reactions };
          const my = Array.isArray(s.myReactions) ? s.myReactions : [];
          const has = my.includes(type);
          const newCount = Math.max(0, (reactions[type] || 0) + (has ? -1 : 1));
          const newMy = has ? my.filter((t) => t !== type) : [...my, type];
          return {
            ...s,
            reactions: { ...reactions, [type]: newCount },
            myReactions: newMy,
          };
        });
      });

      const res = await addReaction(postId, { type }, token);
      if (res && res.id) {
        await loadShoutouts();
      }
    } catch (err) {
      console.error("Failed to toggle reaction:", err);
      if (snapshot) setShoutouts(snapshot);
      toast.error("Failed to update reaction");
    }
  };

  const highlightTags = (text = "") => {
    const regex = /(@[A-Za-z]+(?: [A-Za-z]+)?)/g;
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <span
          key={i}
          className="text-blue-600 font-semibold bg-blue-50 px-1.5 py-0.5 rounded-md"
        >
          {part}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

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
      await loadCommentsForPost(postId);
      setCommentText("");
      setTaggedUsers([]);
      setShowSuggestions(false);
      setFilteredUsers([]);
      toast.success("Comment added");
    } catch (err) {
      console.error("Failed to add comment:", err);
      toast.error("Failed to add comment");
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
          (u.name || "").toLowerCase().includes(query)
        );
        setFilteredUsers(matches);
        setShowSuggestions(matches.length > 0);
      } else {
        setShowSuggestions(false);
        setFilteredUsers([]);
      }
    } else {
      setShowSuggestions(false);
      setFilteredUsers([]);
    }
  };

  const handleTagSelect = (selectedUser) => {
    const atIndex = commentText.lastIndexOf("@");
    const newText =
      commentText.slice(0, atIndex + 1) +
      selectedUser.name +
      " " +
      commentText.slice(atIndex + 1);
    setCommentText(newText);
    setTaggedUsers((prev) =>
      prev.find((p) => p.id === selectedUser.id)
        ? prev
        : [...prev, selectedUser]
    );
    setShowSuggestions(false);
  };

  // Admin creates shoutout (feed)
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
      await loadShoutouts();
      toast.success("Shoutout posted!");
      setShowNewModal(false);
      setNewMessage("");
      setNewRecipients([]);
    } catch (err) {
      console.error("Failed to post shoutout:", err);
      toast.error("Failed to post shoutout.");
    }
  };

  /* ---------- ADMIN ACTIONS ---------- */

  const handleResolveReport = async (id) => {
    const yes = await confirmToast("Mark this report as resolved?");
    if (!yes) return;
    setModerationLoading(true);
    try {
      await deleteReportAdmin(id, token);
      await loadReports();
      toast.success("Report resolved");
    } catch (err) {
      console.error("Failed to resolve report:", err);
      toast.error("Failed to resolve report");
    }
    setModerationLoading(false);
  };

  const handleDeleteShoutout = async (id) => {
    const yes = await confirmToast("Delete this shoutout?");
    if (!yes) return;
    setModerationLoading(true);
    try {
      await deleteShoutoutAdmin(id, token);
      await Promise.all([loadShoutouts(), loadReports()]);
      toast.success("Shoutout deleted");
    } catch (err) {
      console.error("Failed to delete shoutout:", err);
      toast.error("Failed to delete shoutout");
    }
    setModerationLoading(false);
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await updateUserRoleAdmin(userId, role, token);
      await loadUsers();
      toast.success("Role updated");
    } catch (err) {
      console.error("Failed to update role:", err);
      toast.error("Failed to update role");
    }
  };

  const handleToggleActive = async (userId) => {
    try {
      await toggleUserActiveAdmin(userId, token);
      await loadUsers();
      toast.success("User status updated");
    } catch (err) {
      console.error("Failed to toggle active:", err);
      toast.error("Failed to update user status");
    }
  };

  const handleDeleteUser = async (id) => {
    const yes = await confirmToast("Delete user?");
    if (!yes) return;
    try {
      await deleteUserAdmin(id, token);
      await loadUsers();
      toast.success("User deleted");
    } catch (err) {
      console.error("Failed to delete user:", err);
      toast.error("Failed to delete user");
    }
  };

  const handleDeleteComment = async (id) => {
    const yes = await confirmToast("Delete this comment?");
    if (!yes) return;
    try {
      await deleteCommentAdmin(id, token);
      await Promise.all([loadCommentsAdmin(), loadFlagged()]);
      toast.success("Comment deleted");
    } catch (err) {
      console.error("Failed to delete comment:", err);
      toast.error("Failed to delete comment");
    }
  };

  /* ---------- FILTERED FEED ---------- */

  const filteredShoutouts = useMemo(() => {
    return shoutouts.filter((post) => {
      if (filterDept !== "all" && post.sender?.department !== filterDept)
        return false;
      if (filterSender !== "all" && post.sender?.name !== filterSender)
        return false;

      const created = dayjs(post.created_at);
      if (filterDate === "today" && !created.isSame(dayjs(), "day"))
        return false;
      if (filterDate === "week" && !created.isSame(dayjs(), "week"))
        return false;
      if (filterDate === "month" && !created.isSame(dayjs(), "month"))
        return false;

      return true;
    });
  }, [shoutouts, filterDept, filterSender, filterDate]);

  const departmentOptions = useMemo(
    () =>
      Array.from(
        new Set(
          shoutouts
            .map((s) => s.sender?.department)
            .filter((d) => d && d !== "")
        )
      ),
    [shoutouts]
  );

  const senderOptions = useMemo(
    () =>
      Array.from(
        new Set(
          shoutouts.map((s) => s.sender?.name).filter((n) => n && n !== "")
        )
      ),
    [shoutouts]
  );

  /* ---------- RENDER ---------- */

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 relative">
      <ToastContainer position="top-right" autoClose={3000} />

      <header className="w-full bg-white shadow-sm py-3 px-6 flex items-center justify-between sticky top-0 z-20">
        <BragboardLogo size={36} />
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end text-right">
            <span className="text-sm font-semibold">{user.name}</span>
            <span className="text-xs text-gray-500">
              {user.department} • {user.role}
            </span>
          </div>
          <Avatar name={user.name} size={40} />
          <button
            onClick={onLogout}
            className="ml-4 px-3 py-1.5 text-xs rounded bg-red-600 text-white hover:bg-red-700"
          >
            Log out
          </button>
        </div>
      </header>

      {/* PROFILE OVERLAY (exact same UI as Dashboard.js) */}
      {profileUser && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-30 flex items-start justify-center pt-16">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[80vh] overflow-y-auto relative">
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                onClick={() => openEditProfile(profileUser)}
                className="text-sm px-3 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100"
              >
                Edit Profile
              </button>

              <button
                onClick={closeProfile}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 pb-4 border-b flex items-center gap-4">
              <Avatar name={profileUser.name} size={72} />
              <div>
                <h2 className="text-2xl font-semibold">{profileUser.name}</h2>
                <p className="text-sm text-gray-500">
                  {profileUser.department || "General"} •{" "}
                  {profileUser.role || "Employee"}
                </p>
                {profileUser.id && (
                  <p className="text-xs text-gray-400 mt-1">
                    User ID: {profileUser.id}
                  </p>
                )}
              </div>
            </div>

            {(() => {
              const stats = getProfileStats(profileUser);
              return (
                <div className="p-6 pt-4 space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="text-xs text-gray-500">
                        Shoutouts Sent
                      </div>
                      <div className="text-2xl font-semibold">
                        {stats.sentCount}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="text-xs text-gray-500">
                        Shoutouts Received
                      </div>
                      <div className="text-2xl font-semibold">
                        {stats.receivedCount}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="text-xs text-gray-500 mb-1">
                        Reactions (Like / Clap / Star)
                      </div>
                      <div className="text-sm font-semibold">
                        {stats.likeCount} / {stats.clapCount} /{" "}
                        {stats.starCount}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="text-xs text-gray-500">
                        Reaction Score
                      </div>
                      <div className="text-2xl font-semibold">
                        {stats.reactionScore}
                      </div>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-white border rounded-xl p-4">
                      <h3 className="text-sm font-semibold mb-3">
                        Shoutouts Sent
                      </h3>
                      {stats.sent.length === 0 ? (
                        <p className="text-xs text-gray-500">
                          No shoutouts sent yet.
                        </p>
                      ) : (
                        <ul className="space-y-2 max-h-64 overflow-y-auto text-xs">
                          {stats.sent.map((s) => (
                            <li key={s.id} className="border rounded-lg p-2">
                              <div className="text-gray-800">{s.message}</div>
                              <div className="text-gray-500 mt-1">
                                To:{" "}
                                {(s.recipients || [])
                                  .map((r) => r.name)
                                  .join(", ") || "—"}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-1">
                                {dayjs(s.created_at).format(
                                  "MMM D, YYYY • h:mm A"
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="bg-white border rounded-xl p-4">
                      <h3 className="text-sm font-semibold mb-3">
                        Shoutouts Received
                      </h3>
                      {stats.received.length === 0 ? (
                        <p className="text-xs text-gray-500">
                          No shoutouts received yet.
                        </p>
                      ) : (
                        <ul className="space-y-2 max-h-64 overflow-y-auto text-xs">
                          {stats.received.map((s) => (
                            <li key={s.id} className="border rounded-lg p-2">
                              <div className="text-gray-800">{s.message}</div>
                              <div className="text-gray-500 mt-1">
                                From: {s.sender?.name || "Unknown"}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-1">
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

      <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
        {/* Top section switcher */}
        <div className="flex gap-3">
          <button
            onClick={() => setMainSection("feed")}
            className={`px-4 py-2 rounded ${
              mainSection === "feed"
                ? "bg-white shadow font-semibold"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Feed
          </button>
          <button
            onClick={() => setMainSection("analytics")}
            className={`px-4 py-2 rounded ${
              mainSection === "analytics"
                ? "bg-white shadow font-semibold"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Analytics
          </button>
        </div>

        {/* ---------- FEED SECTION (admin can post/react/comment) ---------- */}
        {mainSection === "feed" && (
          <section className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <h2 className="text-lg font-semibold">
                  Admin Recognition Feed
                </h2>
                <div className="text-xs text-gray-500">
                  Post, react and moderate directly from here
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowNewModal(true)}
                  className="px-3 py-2 bg-gradient-to-r from-blue-600 to-teal-500 text-white rounded"
                >
                  Post Shoutout
                </button>
                <button
                  onClick={() => {
                    loadShoutouts();
                    toast.info("Refreshing feed...");
                  }}
                  className="px-3 py-2 bg-gray-100 rounded"
                >
                  Refresh
                </button>
              </div>
            </div>

            {/* FILTER BAR */}
            <div className="bg-white mb-4 flex flex-wrap gap-6 items-end">
              <div className="flex flex-col">
                <label className="text-xs text-gray-500 mb-1">Department</label>
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="border p-2 rounded w-44"
                >
                  <option value="all">All</option>
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-xs text-gray-500 mb-1">Sender</label>
                <select
                  value={filterSender}
                  onChange={(e) => setFilterSender(e.target.value)}
                  className="border p-2 rounded w-44"
                >
                  <option value="all">All</option>
                  {senderOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-xs text-gray-500 mb-1">Date</label>
                <select
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="border p-2 rounded w-44"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4 mt-1">
              <h2 className="text-lg font-semibold">Recognition Feed</h2>
              <div className="text-sm text-gray-500">
                {loading ? "Loading..." : `${filteredShoutouts.length} posts`}
              </div>
            </div>

            <div className="space-y-4">
              {filteredShoutouts.map((post) => {
                const commentsCount =
                  post.comments_count ??
                  (post.comments ? post.comments.length : 0);

                return (
                  <article
                    key={post.id}
                    className="bg-white rounded-2xl p-4 shadow hover:shadow-md transition border border-gray-100"
                  >
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => openProfile(post.sender)}
                        className="rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400"
                      >
                        <Avatar name={post.sender?.name} size={48} />
                      </button>
                      <div className="flex-1">
                        <div
                          className="font-semibold cursor-pointer hover:underline"
                          onClick={() => openProfile(post.sender)}
                        >
                          {post.sender?.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {post.sender?.department} •{" "}
                          {dayjs(post.created_at).format("MMM D, h:mm A")}
                        </div>

                        <p className="mt-3 text-gray-800">{post.message}</p>
                        <div className="mt-3 text-sm text-gray-600">
                          To:{" "}
                          <strong className="text-gray-800">
                            {(post.recipients || [])
                              .map((r) => r.name)
                              .join(", ") || "All"}
                          </strong>
                        </div>

                        <div className="mt-3 flex items-center gap-5 text-sm text-gray-600">
                          {/* LIKE */}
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
                              className={`flex items-center gap-2 px-2 py-1 rounded hover:bg-pink-100 transition ${
                                post.myReactions?.includes("like")
                                  ? "text-pink-700 font-semibold"
                                  : "text-pink-600"
                              }`}
                            >
                              <Heart size={18} fill="currentColor" />
                              <span>{post.reactions?.like || 0}</span>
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

                          {/* CLAP */}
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
                              className={`flex items-center gap-2 px-2 py-1 rounded hover:bg-yellow-100 transition ${
                                post.myReactions?.includes("clap")
                                  ? "text-yellow-700 font-semibold"
                                  : "text-yellow-600"
                              }`}
                            >
                              <PartyPopper size={18} />
                              <span>{post.reactions?.clap || 0}</span>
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

                          {/* STAR */}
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
                              className={`flex items-center gap-2 px-2 py-1 rounded hover:bg-indigo-100 transition ${
                                post.myReactions?.includes("star")
                                  ? "text-indigo-800 font-semibold"
                                  : "text-indigo-600"
                              }`}
                            >
                              <Sparkles size={18} />
                              <span>{post.reactions?.star || 0}</span>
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

                          <button
                            onClick={() => {
                              const next =
                                post.id === activePostId ? null : post.id;
                              setActivePostId(next);
                              if (next) loadCommentsForPost(post.id);
                            }}
                            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-100 ml-auto text-gray-500 transition"
                          >
                            <MessageCircle size={18} />
                            <span>{commentsCount} comments</span>
                          </button>
                        </div>

                        {activePostId === post.id && (
                          <div className="mt-3 border-t pt-3 space-y-2">
                            {!post.comments || post.comments.length === 0 ? (
                              <div className="text-xs text-gray-500">
                                No comments yet — add one!
                              </div>
                            ) : (
                              post.comments.map((c) => (
                                <div
                                  key={c.id}
                                  className="flex gap-2 items-start"
                                >
                                  <Avatar name={c.user?.name} size={32} />
                                  <div className="bg-gray-50 rounded-xl px-3 py-2 w-full">
                                    <div className="text-sm font-semibold">
                                      {c.user?.name}
                                    </div>
                                    <div className="text-sm text-gray-700">
                                      {highlightTags(c.content)}
                                    </div>
                                    <div className="text-xs text-gray-400 mt-1">
                                      {dayjs(c.created_at).fromNow()}
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}

                            <div className="flex gap-2 mt-2 items-start">
                              <Avatar name={user?.name} size={34} />
                              <div className="relative flex-1">
                                <input
                                  value={commentText}
                                  onChange={handleCommentChange}
                                  onKeyDown={(e) =>
                                    e.key === "Enter" &&
                                    handleAddComment(post.id)
                                  }
                                  placeholder="Write a comment... (use @ to tag)"
                                  className="w-full p-2 rounded-full border border-gray-300 focus:ring-1 focus:ring-blue-400 text-sm"
                                />
                                {showSuggestions && (
                                  <ul className="absolute z-10 bg-white border rounded shadow mt-1 w-full max-h-40 overflow-y-auto">
                                    {filteredUsers.map((u) => (
                                      <li
                                        key={u.id}
                                        onClick={() => handleTagSelect(u)}
                                        className="px-3 py-1 hover:bg-blue-100 cursor-pointer"
                                      >
                                        {u.name}{" "}
                                        <span className="text-xs text-gray-500">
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
                );
              })}
            </div>

            {/* NEW SHOUTOUT MODAL */}
            {showNewModal && (
              <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
                  <h3 className="text-lg font-semibold mb-4">
                    Create a Shoutout
                  </h3>

                  <textarea
                    className="w-full p-2 border rounded mb-3"
                    rows={4}
                    placeholder="Write something positive..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                  />

                  <label className="text-sm font-medium">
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
                    className="w-full mt-1 border rounded p-2 mb-4"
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
                      className="px-4 py-2 bg-gray-200 rounded"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={postNewShoutout}
                      className="px-4 py-2 bg-blue-600 text-white rounded"
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ---------- ANALYTICS SECTION (stats, leaderboards, moderation) ---------- */}
        {mainSection === "analytics" && (
          <section className="space-y-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Users" value={totalUsers} />
              <StatCard title="Total Shout-outs" value={totalShoutouts} />
              <StatCard title="Total Comments" value={totalComments} />
              <StatCard title="Total Reactions" value={totalReactions} />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Leaderboard title="Top Contributors" data={topContributors} />
              <Leaderboard title="Most Tagged Employees" data={mostTagged} />
            </section>

            <div className="flex gap-3 border-b pb-2 mt-6">
              {[
                { id: "reports", label: "Reports" },
                { id: "users", label: "Users" },
                { id: "comments", label: "Comments" },
                { id: "flagged", label: "Flagged" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setAnalyticsTab(tab.id)}
                  className={`text-sm pb-2 px-3 ${
                    analyticsTab === tab.id
                      ? "border-b-2 border-blue-600 text-blue-600 font-semibold"
                      : "text-gray-600"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <section className="bg-white rounded-xl shadow p-4">
              {analyticsTab === "reports" && (
                <ModerationTable
                  reports={reports}
                  loading={moderationLoading}
                  onResolve={handleResolveReport}
                  onDeleteShoutout={handleDeleteShoutout}
                />
              )}

              {analyticsTab === "users" && (
                <UsersTable
                  users={users}
                  onRole={handleRoleChange}
                  onToggle={handleToggleActive}
                  onDelete={handleDeleteUser}
                />
              )}

              {analyticsTab === "comments" && (
                <CommentsTable
                  comments={comments}
                  onDelete={handleDeleteComment}
                  flaggedMode={false}
                />
              )}

              {analyticsTab === "flagged" && (
                <CommentsTable
                  comments={flaggedComments}
                  onDelete={handleDeleteComment}
                  flaggedMode={true}
                />
              )}
            </section>
          </section>
        )}
      </div>
    </div>
  );
}
