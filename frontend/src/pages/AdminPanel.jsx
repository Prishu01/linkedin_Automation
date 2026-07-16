import React, { useState, useEffect, useCallback } from "react";
import { adminService } from "../services/api";
import { Shield, Users, Terminal, RefreshCw, Trash2, Clock, AlertCircle } from "lucide-react";

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("users"); // users, logs
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await adminService.listUsers();
      setUsers(data);
    } catch (err) {
      setError("Failed to fetch user list.");
      console.error(err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const data = await adminService.getLogs();
      setLogs(data);
    } catch (err) {
      setError("Failed to fetch system execution logs.");
      console.error(err);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    if (activeTab === "users") {
      await fetchUsers();
    } else {
      await fetchLogs();
    }
    setLoading(false);
  }, [activeTab, fetchUsers, fetchLogs]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      return "bg-green-50 text-green-700 border border-green-200";
    }
    if (status.includes("FAILED")) {
      return "bg-red-50 text-red-700 border border-red-200";
    }
    return "bg-amber-50 text-amber-700 border border-amber-200";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0 flex items-center gap-2">
            <Shield className="text-black" size={24} />
            System Administration
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitor registered accounts, analyze background job logs, and retry failed operations.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-1 p-1 bg-gray-100 border border-gray-200 rounded-lg self-start sm:self-center">
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === "users"
                ? "bg-white text-gray-900 border border-gray-205 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <Users size={12} />
            Users List
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === "logs"
                ? "bg-white text-gray-900 border border-gray-205 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <Terminal size={12} />
            Scheduler Logs
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-505">Querying administration panel...</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6 shadow-sm">
          {/* USERS TAB */}
          {activeTab === "users" && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
                <Users size={14} className="text-gray-500" />
                Registered User Accounts
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-700 border-collapse">
                  <thead>
                    <tr className="border-b border-gray-250/50 text-gray-500 text-[10px] uppercase tracking-wider font-bold">
                      <th className="pb-3 pr-4">User Details</th>
                      <th className="pb-3 px-4">Status</th>
                      <th className="pb-3 px-4">Registration Date</th>
                      <th className="pb-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 font-medium">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50 transition-all">
                        <td className="py-4 pr-4">
                          <span className="font-semibold text-gray-900 block">{u.full_name}</span>
                          <span className="text-xs text-gray-400 block mt-0.5 font-normal">{u.email}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            u.is_active ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"
                          }`}>
                            {u.is_active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-gray-500">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            disabled={actionLoading}
                            className="px-2.5 py-1.5 bg-white border border-red-200 hover:bg-red-50 hover:border-red-300 rounded-lg text-red-650 transition-all inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-40 shadow-sm"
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
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <Terminal size={14} className="text-gray-500" />
                  Background Job Execution Logs
                </h2>
                <button
                  onClick={loadData}
                  className="px-2.5 py-1.5 bg-white border border-gray-205 hover:bg-gray-55 rounded-lg text-gray-700 hover:text-gray-900 transition-all flex items-center gap-1 text-xs font-semibold shadow-sm"
                >
                  <RefreshCw size={11} />
                  Refresh
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="text-center py-12 text-gray-500 font-medium text-xs">
                  No execution logs recorded yet. Logs are created when background publications trigger.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-700 border-collapse">
                    <thead>
                      <tr className="border-b border-gray-250/50 text-gray-500 text-[10px] uppercase tracking-wider font-bold">
                        <th className="pb-3 pr-4">Log ID</th>
                        <th className="pb-3 px-4">Post ID</th>
                        <th className="pb-3 px-4">Job Status</th>
                        <th className="pb-3 px-4">Error details</th>
                        <th className="pb-3 px-4">Timestamp</th>
                        <th className="pb-3 pl-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 font-medium">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50 transition-all">
                          <td className="py-4 pr-4 font-mono text-xs text-gray-500">#{log.id}</td>
                          <td className="py-4 px-4 text-gray-900 font-semibold">{log.post_id ? `Post #${log.post_id}` : "System"}</td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase ${getLogBadge(log.status)}`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="py-4 px-4 max-w-xs truncate text-xs text-red-650 font-mono">
                            {log.error || <span className="text-gray-400 font-sans italic">None</span>}
                          </td>
                          <td className="py-4 px-4 text-xs text-gray-550 flex items-center gap-1 mt-2">
                            <Clock size={11} className="text-gray-400" />
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="py-4 pl-4 text-right">
                            {log.status.includes("FAILED") && log.post_id && (
                              <button
                                onClick={() => handleRetryPost(log.post_id)}
                                disabled={actionLoading}
                                className="px-2.5 py-1.5 bg-black hover:bg-neutral-850 border border-transparent rounded-lg text-white transition-all inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-40 shadow-sm"
                              >
                                <RefreshCw size={11} />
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
