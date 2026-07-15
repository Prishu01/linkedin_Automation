import React, { useState, useEffect } from "react";
import { adminService } from "../services/api";
import { Shield, Users, Terminal, RefreshCw, Trash2, CheckCircle, XCircle, AlertCircle, Clock } from "lucide-react";

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("users"); // users, logs
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      const data = await adminService.listUsers();
      setUsers(data);
    } catch (err) {
      setError("Failed to fetch user list.");
      console.error(err);
    }
  };

  const fetchLogs = async () => {
    try {
      const data = await adminService.getLogs();
      setLogs(data);
    } catch (err) {
      setError("Failed to fetch system execution logs.");
      console.error(err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError("");
    if (activeTab === "users") {
      await fetchUsers();
    } else {
      await fetchLogs();
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user? This action is permanent and deletes all associated posts.")) return;
    setActionLoading(true);
    try {
      await adminService.deleteUser(userId);
      alert("User deleted successfully!");
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to delete user.");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryPost = async (postId) => {
    if (!postId) return;
    setActionLoading(true);
    try {
      await adminService.retryPost(postId);
      alert("Post publication retried successfully!");
      fetchLogs();
    } catch (err) {
      alert(err.response?.data?.detail || "Retry execution failed.");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const getLogBadge = (status) => {
    if (status.includes("SUCCESS")) {
      return "bg-green-500/20 text-green-400 border border-green-500/20";
    }
    if (status.includes("FAILED")) {
      return "bg-red-500/20 text-red-400 border border-red-500/20";
    }
    return "bg-amber-500/20 text-amber-400 border border-amber-500/20";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight m-0 flex items-center gap-2">
            <Shield className="text-purple-500" size={28} />
            System Administration
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Monitor registered accounts, analyze background job logs, and retry failed operations.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-2 p-1 bg-white/[0.02] border border-white/5 rounded-xl self-start sm:self-center">
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === "users"
                ? "bg-purple-600/20 text-purple-300 border border-purple-500/20 shadow-lg"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            <Users size={14} />
            Users list
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === "logs"
                ? "bg-purple-600/20 text-purple-300 border border-purple-500/20 shadow-lg"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            <Terminal size={14} />
            Scheduler Logs
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500">Querying administration panel...</p>
        </div>
      ) : (
        <div className="glass-card border border-white/[0.08] p-6 space-y-6">
          {/* USERS TAB */}
          {activeTab === "users" && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Users size={16} className="text-purple-400" />
                Registered User Accounts
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                  <thead>
                    <tr className="border-b border-white/5 text-gray-500 text-xs uppercase tracking-wider font-bold">
                      <th className="pb-3 pr-4">User Details</th>
                      <th className="pb-3 px-4">Status</th>
                      <th className="pb-3 px-4">Registration Date</th>
                      <th className="pb-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-medium">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/[0.01] transition-all">
                        <td className="py-4 pr-4">
                          <span className="font-bold text-white block">{u.full_name}</span>
                          <span className="text-xs text-gray-500 block">{u.email}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.is_active ? "bg-green-500/15 text-green-400 border border-green-500/20" : "bg-red-500/15 text-red-400 border border-red-500/20"
                          }`}>
                            {u.is_active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-gray-400">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            disabled={actionLoading}
                            className="p-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 rounded-xl text-red-400 transition-all inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-40"
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LOGS TAB */}
          {activeTab === "logs" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Terminal size={16} className="text-purple-400" />
                  Background Job Execution Logs
                </h2>
                <button
                  onClick={loadData}
                  className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded-lg text-gray-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
                >
                  <RefreshCw size={12} />
                  Refresh
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="text-center py-12 text-gray-500 font-medium">
                  No execution logs recorded yet. Logs are created when background publications trigger.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-300">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-500 text-xs uppercase tracking-wider font-bold">
                        <th className="pb-3 pr-4">Log ID</th>
                        <th className="pb-3 px-4">Post ID</th>
                        <th className="pb-3 px-4">Job Status</th>
                        <th className="pb-3 px-4">Error details</th>
                        <th className="pb-3 px-4">Timestamp</th>
                        <th className="pb-3 pl-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-white/[0.01] transition-all">
                          <td className="py-4 pr-4 font-mono text-xs">#{log.id}</td>
                          <td className="py-4 px-4 font-semibold">{log.post_id ? `Post #${log.post_id}` : "System"}</td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase ${getLogBadge(log.status)}`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="py-4 px-4 max-w-xs truncate text-xs text-red-400 font-mono">
                            {log.error || <span className="text-gray-600 font-sans italic">None</span>}
                          </td>
                          <td className="py-4 px-4 text-xs text-gray-550 flex items-center gap-1.5 mt-2">
                            <Clock size={11} />
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="py-4 pl-4 text-right">
                            {log.status.includes("FAILED") && log.post_id && (
                              <button
                                onClick={() => handleRetryPost(log.post_id)}
                                disabled={actionLoading}
                                className="p-1.5 bg-purple-600/20 border border-purple-500/20 hover:bg-purple-600/35 rounded-xl text-purple-300 transition-all inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-40"
                              >
                                <RefreshCw size={12} />
                                Retry
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
