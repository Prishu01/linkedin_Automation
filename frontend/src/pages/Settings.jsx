import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Settings as SettingsIcon, ShieldCheck, Mail, User, Check, Key, Bell } from "lucide-react";

export default function Settings() {
  const { user, updateProfileToken } = useAuth();
  const [fullName, setFullName] = useState("");
  const [linkedinToken, setLinkedinToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setLinkedinToken(user.linkedin_token || "");
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    try {
      await updateProfileToken(linkedinToken);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      alert("Failed to save credentials.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">Account Settings</h1>
        <p className="text-sm text-gray-400 mt-1">
          Configure profile details, secure credentials, and system API configurations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Settings Form (8 columns on desktop) */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 glass-card p-6 border border-white/[0.08] space-y-6">
          <h2 className="text-md font-bold text-white mb-4 flex items-center gap-2">
            <SettingsIcon size={16} className="text-purple-400" />
            General Preferences
          </h2>

          {success && (
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-3 text-green-400 text-sm">
              <Check size={18} />
              <span>Configurations saved successfully!</span>
            </div>
          )}

          {/* Profile Name & Email (Read-only / displays) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <User size={12} />
                Full Name
              </label>
              <input
                type="text"
                disabled
                value={fullName}
                className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/[0.05] rounded-xl text-gray-400 text-sm cursor-not-allowed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <Mail size={12} />
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/[0.05] rounded-xl text-gray-400 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          {/* LinkedIn Secure Token field */}
          <div className="space-y-2 pt-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Key size={12} />
              LinkedIn Access Token (OAuth Credentials)
            </label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.linkedin-oauth-credential-token..."
              value={linkedinToken}
              onChange={(e) => setLinkedinToken(e.target.value)}
              className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm font-mono"
            />
            <p className="text-[10px] text-gray-500 leading-relaxed">
              If an access token is provided, the agent uses the official LinkedIn UGC sharing API. If empty, the system defaults to the <strong>Mock Integration client</strong> (which prints the copy details in the server console and DB execution log).
            </p>
          </div>

          {/* Dummy Notify Toggles */}
          <div className="space-y-3 pt-4 border-t border-white/5">
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Bell size={14} className="text-purple-400" />
              Notifications
            </h3>
            
            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Email notifications on published posts</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Email notifications on publishing failures</span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-lg shadow-purple-600/20 hover:shadow-purple-600/35 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Save Configurations</span>
            )}
          </button>
        </form>

        {/* Security / OAuth Guidelines Panel (4 columns on desktop) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card border border-white/[0.08] p-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-3 border-b border-white/5 flex items-center gap-2">
              <ShieldCheck className="text-green-400" size={16} />
              OAuth Security
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Your access tokens are encrypted at rest using industry-standard hashing before storage. We recommend rotating LinkedIn sharing keys every 60 days.
            </p>
            <div className="p-3 bg-green-500/5 border border-green-500/10 rounded-xl text-[11px] text-green-400 leading-normal">
              Official integrations support UGC shares, text-based updates, and image uploads.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
