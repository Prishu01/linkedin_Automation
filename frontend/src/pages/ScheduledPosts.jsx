import React, { useState, useEffect, useCallback } from "react";
import { postService } from "../services/api";
import {
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  Edit2,
  Trash2,
  Send,
  AlertCircle,
  Calendar,
  X,
} from "lucide-react";

// ── Toast Component ──────────────────────────────────────────────────────────
function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div
      className={`fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-xl shadow-2xl border max-w-sm w-full animate-slide-up transition-all duration-300 ${
        isSuccess
          ? "bg-white border-green-200"
          : "bg-white border-red-200"
      }`}
    >
      <div
        className={`mt-0.5 flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
          isSuccess ? "bg-green-50" : "bg-red-50"
        }`}
      >
        {isSuccess ? (
          <CheckCircle size={18} className="text-green-600" />
        ) : (
          <XCircle size={18} className="text-red-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-bold ${isSuccess ? "text-green-800" : "text-red-700"}`}>
          {toast.title}
        </p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{toast.message}</p>
      </div>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 transition-colors mt-0.5 flex-shrink-0"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export default function ScheduledPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [publishing, setPublishing] = useState(null); // track which post is being published
  const [toast, setToast] = useState(null);

  // Edit Modal States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTime, setEditTime] = useState("");
  const [updating, setUpdating] = useState(false);

  const showToast = (type, title, message) => {
    setToast({ type, title, message });
  };

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam = filter === "all" ? null : filter.toUpperCase();
      const res = await postService.getPosts(statusParam);
      setPosts(res);
    } catch (err) {
      setError("Failed to retrieve publications.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this post schedule?")) return;
    try {
      await postService.deletePost(id);
      setPosts(posts.filter((p) => p.id !== id));
    } catch (err) {
      alert("Failed to delete post.");
      console.error(err);
    }
  };

  const handleManualPublish = async (id) => {
    setPublishing(id);
    try {
      await postService.publishPost(id);
      showToast(
        "success",
        "🎉 Post Published Successfully!",
        "Your post has been sent to LinkedIn and is now live on your profile."
      );
      fetchPosts();
    } catch (err) {
      showToast(
        "error",
        "Publish Failed",
        "Something went wrong while publishing. Please check your LinkedIn connection and try again."
      );
      console.error(err);
    } finally {
      setPublishing(null);
    }
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    const dateObj = new Date(post.scheduled_time);
    const timezoneOffset = dateObj.getTimezoneOffset() * 60000;
    const localISOTime = new Date(dateObj.getTime() - timezoneOffset).toISOString().slice(0, 16);
    setEditTime(localISOTime);
    setEditModalOpen(true);
  };

  const handleUpdatePost = async (e) => {
    e.preventDefault();
    if (!editingPost) return;
    setUpdating(true);
    try {
      await postService.updatePost(editingPost.id, {
        title: editTitle,
        content: editContent,
        scheduled_time: editTime,
      });
      setEditModalOpen(false);
      fetchPosts();
    } catch (err) {
      alert("Failed to update post.");
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusIconAndColor = (status) => {
    switch (status.toUpperCase()) {
      case "POSTED":
        return {
          icon: CheckCircle,
          color: "text-green-700 bg-green-50 border-green-200",
          text: "Published",
        };
      case "SCHEDULED":
        return {
          icon: Clock,
          color: "text-amber-700 bg-amber-50 border-amber-200",
          text: "Scheduled",
        };
      case "FAILED":
        return {
          icon: XCircle,
          color: "text-red-700 bg-red-50 border-red-200",
          text: "Failed",
        };
      default:
        return {
          icon: FileText,
          color: "text-gray-600 bg-gray-50 border-gray-200",
          text: "Draft",
        };
    }
  };

  return (
    <div className="space-y-8">
      <Toast toast={toast} onClose={() => setToast(null)} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">Scheduled Publications</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your draft post layouts, upcoming calendar schedules, and failed publication retries.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-linkedin-border-light rounded-xl self-start sm:self-center shadow-sm">
          {["all", "scheduled", "posted", "failed"].map((f) => {
            const isActive = filter === f;
            let activeColorClass = "bg-linkedin-blue text-white";
            if (f === "scheduled") activeColorClass = "bg-amber-500 text-white";
            if (f === "posted") activeColorClass = "bg-linkedin-success text-white";
            if (f === "failed") activeColorClass = "bg-linkedin-error text-white";

            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                  isActive
                    ? `${activeColorClass} shadow-sm`
                    : "text-linkedin-text-secondary hover:text-linkedin-text-primary hover:bg-linkedin-bg/50"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {/* Database listings */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500">Querying publications...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500 flex flex-col items-center justify-center min-h-[300px] shadow-sm">
          <FileText size={28} className="text-gray-400 mb-3" />
          <h3 className="text-sm font-bold text-gray-900">No posts found</h3>
          <p className="text-xs text-gray-500 mt-1.5">
            There are no posts matching the current status filter. Try generating one first.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const statusInfo = getStatusIconAndColor(post.status);
            const StatusIcon = statusInfo.icon;
            const formattedDate = new Date(post.scheduled_time).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            });

            return (
              <div
                key={post.id}
                className="bg-white border border-gray-200 p-5 hover:border-gray-300 rounded-xl transition-all flex flex-col md:flex-row gap-5 items-start justify-between shadow-sm"
              >
                <div className="space-y-2 flex-1">
                  {/* Status header & Title */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusInfo.color}`}
                    >
                      <StatusIcon size={10} />
                      {statusInfo.text}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Calendar size={12} className="text-gray-400" />
                      {formattedDate}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 tracking-tight leading-tight m-0">
                    {post.title}
                  </h3>
                  <p className="text-xs text-gray-600 whitespace-pre-wrap line-clamp-3 leading-relaxed">
                    {post.content}
                  </p>

                  {post.image_url && (
                    <div className="pt-2">
                      <span className="text-[10px] text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded flex items-center gap-1.5 w-fit font-medium">
                        Attachment: Image Banner
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions container */}
                <div className="flex md:flex-col gap-2 w-full md:w-auto self-end md:self-start">
                  <button
                    onClick={() => openEditModal(post)}
                    className="flex-1 md:w-32 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-55 transition-all"
                  >
                    <Edit2 size={12} />
                    Edit
                  </button>

                  {post.status.toUpperCase() !== "POSTED" && (
                    <button
                      onClick={() => handleManualPublish(post.id)}
                      disabled={publishing === post.id}
                      className="flex-1 md:w-32 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-semibold rounded-lg hover:bg-neutral-850 transition-all disabled:opacity-60"
                    >
                      {publishing === post.id ? (
                        <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Send size={12} />
                      )}
                      {publishing === post.id ? "Publishing..." : "Publish Now"}
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(post.id)}
                    className="flex-1 md:w-32 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-red-650 text-xs font-semibold rounded-lg hover:bg-red-50 hover:border-red-300 transition-all"
                  >
                    <Trash2 size={12} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Post Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="fixed inset-0 bg-black/30 backdrop-blur-none" onClick={() => setEditModalOpen(false)} />
          <div className="bg-white w-full max-w-lg p-6 border border-gray-200 rounded-xl shadow-lg z-10 relative">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 mb-4">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <Edit2 size={14} className="text-black" />
                Modify Scheduled Post
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-lg text-gray-400 hover:text-gray-900">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdatePost} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider block">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="input-minimal px-3 py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider block">Content</label>
                <textarea
                  required
                  rows={6}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="input-minimal px-3 py-2 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider block">Schedule Time</label>
                <input
                  type="datetime-local"
                  required
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="input-minimal px-3 py-2 cursor-pointer"
                />
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-linkedin-border-light">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="btn-secondary py-2 px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="btn-primary py-2 px-4 text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-40"
                >
                  {updating ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
