import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AlertCircle, Shield, Key } from "lucide-react";

export default function AdminLogin() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const userProfile = await login(email, password);
      if (userProfile && userProfile.is_admin) {
        navigate("/admin");
      } else {
        // Log them out if they are not an admin
        logout();
        setError("Access Denied: You do not have administrative privileges.");
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid administrative credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0b0f19] text-gray-100">
      {/* Left side Form */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#0f172a] min-h-screen border-r border-gray-800">
        {/* Brand logo */}
        <div className="flex items-center gap-2 mb-8 md:mb-0">
          <div className="h-8 w-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-900/35">
            <Shield size={16} fill="white" />
          </div>
          <span className="font-bold text-lg text-white tracking-tight">LinkAuto Admin Portal</span>
        </div>

        {/* Center content */}
        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="flex items-center gap-2 mb-2">
            <Key className="text-red-500" size={20} />
            <span className="text-xs font-bold text-red-500 uppercase tracking-widest">Secure Access</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">Administrator Sign In</h1>
          <p className="text-sm text-gray-400 mb-8 font-medium">Verify credentials to manage system resources and users.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-lg flex items-center gap-3 text-red-400 text-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300 block">Admin Email</label>
              <input
                type="email"
                required
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#1e293b] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all text-sm shadow-inner"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300 block">Security Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#1e293b] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all text-sm shadow-inner"
              />
            </div>

            {/* Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-sm shadow-lg shadow-red-900/20"
              >
                {loading ? (
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Authenticate Admin"
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 mt-auto">
          Are you a regular user?{" "}
          <Link to="/login" className="font-semibold text-red-500 hover:underline">
            Go to User Login
          </Link>
        </div>
      </div>

      {/* Right side Graphics */}
      <div className="hidden md:flex md:w-1/2 bg-[#0b1220] items-center justify-center p-8 min-h-screen relative overflow-hidden">
        <div className="text-center space-y-6 max-w-md relative z-10">
          <div className="mx-auto w-24 h-24 rounded-full bg-red-950/30 border border-red-500/30 flex items-center justify-center text-red-500 animate-pulse">
            <Shield size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white">System Admin Console</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              Authorized access only. Actions performed within this console are monitored and logged for security audits.
            </p>
          </div>
        </div>
        {/* Decorative grids/elements */}
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="absolute top-1/4 right-1/4 w-64 h-64 rounded-full bg-red-900/10 blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 rounded-full bg-blue-900/10 blur-3xl"></div>
      </div>
    </div>
  );
}
