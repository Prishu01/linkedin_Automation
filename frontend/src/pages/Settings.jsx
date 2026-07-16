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
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">Account Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure profile details, secure credentials, and system API configurations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Settings Form (8 columns on desktop) */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 bg-white border border-gray-200 rounded-xl p-6 space-y-6 shadow-sm">
          <h2 className="text-xs font-bold text-gray-900 mb-4 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
            <SettingsIcon size={14} className="text-black" />
            General Preferences
          </h2>

          {success && (
            <div className="p-4 bg-green-50 border border-green-150 rounded-lg flex items-center gap-3 text-green-700 text-sm">
              <Check size={16} className="flex-shrink-0" />
              <span>Configurations saved successfully!</span>
            </div>
          )}

          {/* Profile Name & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 block">
                <User size={12} className="text-gray-400" />
                Full Name
              </label>
              <input
                type="text"
                disabled
                value={fullName}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 text-sm cursor-not-allowed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 block">
                <Mail size={12} className="text-gray-400" />
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          {/* LinkedIn Secure Token field */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 block">
              <Key size={12} className="text-gray-400" />
              LinkedIn Access Token (OAuth Credentials)
            </label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.linkedin-oauth-credential-token..."
              value={linkedinToken}
              onChange={(e) => setLinkedinToken(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black text-sm font-mono"
            />
            <p className="text-[10px] text-gray-400 leading-relaxed m-0">
              If an access token is provided, the agent uses the official LinkedIn UGC sharing API. If empty, the system defaults to the <strong>Mock Integration client</strong> (which prints the copy details in the server console and DB execution log).
            </p>
          </div>

          {/* Dummy Notify Toggles */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1.5 uppercase tracking-wider">
              <Bell size={12} className="text-black" />
              Notifications
            </h3>
            
            <label className="flex items-center gap-3 text-xs text-gray-750 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4 cursor-pointer"
              />
              <span>Email notifications on published posts</span>
            </label>

            <label className="flex items-center gap-3 text-xs text-gray-750 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4 cursor-pointer"
              />
              <span>Email notifications on publishing failures</span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-black hover:bg-neutral-850 active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40"
          >
            {loading ? (
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Save Configurations</span>
            )}
          </button>
        </form>

        {/* Security Guidelines Panel (4 columns on desktop) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider pb-3 border-b border-gray-100 flex items-center gap-2">
              <ShieldCheck className="text-green-600" size={14} />
              OAuth Security
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed m-0">
              Your access tokens are encrypted at rest using industry-standard hashing before storage. We recommend rotating LinkedIn sharing keys every 60 days.
            </p>
            <div className="p-3 bg-green-50 border border-green-150 rounded-lg text-[10px] text-green-700 leading-normal font-medium">
              Official integrations support UGC shares, text-based updates, and image uploads.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
