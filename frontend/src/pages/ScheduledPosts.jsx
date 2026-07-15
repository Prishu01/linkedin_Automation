import React, { useState, useEffect } from "react";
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

export default function ScheduledPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  // Edit Modal States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTime, setEditTime] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      // Status filter backend is uppercase or null for all
      const statusParam = filter === "all" ? null : filter.toUpperCase();
      const res = await postService.getPosts(statusParam);
      setPosts(res);
    } catch (err) {
      setError("Failed to retrieve publications.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [filter]);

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
    try {
      await postService.publishPost(id);
      alert("Manual publish successful!");
      fetchPosts();
    } catch (err) {
      alert("Failed to publish post manually. See logs.");
      console.error(err);
    }
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    // Convert backend datetime ISO string to datetime-local compatible format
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
          color: "text-green-400 bg-green-500/10 border-green-500/20",
          text: "Published",
        };
      case "SCHEDULED":
        return {
          icon: Clock,
          color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          text: "Scheduled",
        };
      case "FAILED":
        return {
          icon: XCircle,
          color: "text-red-400 bg-red-500/10 border-red-500/20",
          text: "Failed",
        };
      default:
        return {
          icon: FileText,
          color: "text-gray-400 bg-gray-500/10 border-gray-500/20",
          text: "Draft",
        };
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">Scheduled Publications</h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage your draft post layouts, upcoming calendar schedules, and failed publication retries.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap gap-2 p-1 bg-white/[0.02] border border-white/5 rounded-xl self-start sm:self-center">
          {["all", "scheduled", "posted", "failed"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                filter === f
                  ? "bg-purple-600/20 text-purple-300 border border-purple-500/20"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Database listings */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500">Querying publications...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="glass-card p-12 text-center text-gray-500 flex flex-col items-center justify-center min-h-[300px]">
          <FileText size={32} className="text-gray-600 mb-3" />
          <h3 className="text-base font-bold text-gray-400">No posts found</h3>
          <p className="text-xs text-gray-500 mt-1">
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
                className="glass-card border border-white/[0.08] p-5 hover:bg-white/[0.04] transition-all flex flex-col md:flex-row gap-5 items-start justify-between"
              >
                <div className="space-y-2 flex-1">
                  {/* Status header & Title */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusInfo.color}`}
                    >
                      <StatusIcon size={12} />
                      {statusInfo.text}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Calendar size={12} />
                      {formattedDate}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white tracking-tight leading-tight m-0">
                    {post.title}
                  </h3>
                  <p className="text-xs text-gray-400 whitespace-pre-wrap line-clamp-3">
                    {post.content}
                  </p>

                  {post.image_url && (
                    <div className="pt-2">
                      <span className="text-[10px] text-gray-500 bg-white/5 border border-white/5 px-2 py-0.5 rounded flex items-center gap-1.5 w-fit">
                        Attachment: Image Banner
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions container */}
                <div className="flex md:flex-col gap-2 w-full md:w-auto self-end md:self-start">
                  <button
                    onClick={() => openEditModal(post)}
                    className="flex-1 md:w-32 flex items-center justify-center gap-2 px-3 py-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-gray-300 transition-all"
                  >
                    <Edit2 size={12} />
                    Edit
                  </button>

                  {post.status.toUpperCase() !== "POSTED" && (
                    <button
                      onClick={() => handleManualPublish(post.id)}
                      className="flex-1 md:w-32 flex items-center justify-center gap-2 px-3 py-2 bg-purple-600/25 border border-purple-500/25 hover:bg-purple-600/35 rounded-xl text-xs font-semibold text-purple-300 transition-all"
                    >
                      <Send size={12} />
                      Publish Now
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(post.id)}
                    className="flex-1 md:w-32 flex items-center justify-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 rounded-xl text-xs font-semibold text-red-400 transition-all"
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
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setEditModalOpen(false)} />
          <div className="glass-card w-full max-w-lg p-6 border border-white/10 shadow-2xl z-10 relative">
            <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Edit2 size={16} className="text-purple-400" />
                Modify Scheduled Post
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-lg text-gray-500 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdatePost} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Content</label>
                <textarea
                  required
                  rows={6}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm whitespace-pre-wrap outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Schedule Time</label>
                <input
                  type="datetime-local"
                  required
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm cursor-pointer"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-purple-600/10 flex items-center gap-1.5 disabled:opacity-50"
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
