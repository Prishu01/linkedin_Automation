import React, { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { authService } from "../services/api";
import { AlertCircle, Sparkles, Check, Key, Lock } from "lucide-react";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!token) {
      setError("Token is missing. Please follow the link from the console exactly.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to reset password. The token may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white text-[#191919]">
      {/* Left side Form */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white min-h-screen">
        {/* Brand logo */}
        <div className="flex items-center gap-2 mb-8 md:mb-0">
          <div className="h-7 w-7 rounded-lg bg-[#0229bf] flex items-center justify-center text-white shadow-sm">
            <Sparkles size={14} fill="white" />
          </div>
          <span className="font-bold text-lg text-gray-900 tracking-tight">LinkAuto AI</span>
        </div>

        {/* Center content */}
        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="flex items-center gap-2 mb-2">
            <Key className="text-[#0229bf]" size={20} />
            <span className="text-xs font-bold text-[#0229bf] uppercase tracking-widest">Secure Reset</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-2">Choose new password</h1>
          <p className="text-sm text-gray-400 mb-8 font-medium">Please enter a secure password containing at least 8 characters.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!token && (
              <div className="p-4 bg-amber-50 border border-amber-150 rounded-lg flex items-center gap-3 text-amber-700 text-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>Reset token is missing in the URL parameters.</span>
              </div>
            )}

            {success ? (
              <div className="p-4 bg-green-50 border border-green-150 rounded-lg flex flex-col gap-2 text-green-700 text-sm">
                <div className="flex items-center gap-3 font-semibold">
                  <Check size={16} className="flex-shrink-0" />
                  <span>Password Reset Successfully!</span>
                </div>
                <p className="text-xs text-green-600 m-0 leading-relaxed font-medium">
                  Your password has been updated. Redirecting you back to the login screen...
                </p>
              </div>
            ) : (
              <>
                {/* New Password */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                    <Lock size={14} className="text-gray-400" />
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0229bf] focus:border-[#0229bf] transition-all text-sm shadow-sm"
                  />
                </div>

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                    <Lock size={14} className="text-gray-400" />
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0229bf] focus:border-[#0229bf] transition-all text-sm shadow-sm"
                  />
                </div>

                {/* Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading || !token}
                    className="w-full py-2.5 bg-[#0229bf] hover:bg-[#004182] active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-sm shadow-sm disabled:opacity-40"
                  >
                    {loading ? (
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Reset Password"
                    )}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 mt-auto">
          Remembered your password?{" "}
          <Link to="/login" className="font-semibold text-[#0229bf] hover:underline">
            Go back to login
          </Link>
        </div>
      </div>

      {/* Right side Illustration */}
      <div className="hidden md:flex md:w-1/2 bg-[#EBF4FE] items-center justify-center p-8 min-h-screen relative overflow-hidden">
        <div className="w-full max-w-lg relative z-10 flex items-center justify-center">
          <img
            src="/linkedin_automation.png"
            alt="LinkedIn AI Automation"
            className="w-full h-auto object-contain max-h-[85vh] rounded-2xl shadow-lg border border-blue-200/50"
          />
        </div>
        <div className="absolute top-10 right-10 w-24 h-24 rounded-full bg-blue-300/20 blur-xl"></div>
        <div className="absolute bottom-10 left-10 w-32 h-32 rounded-full bg-blue-250/20 blur-xl"></div>
      </div>
    </div>
  );
}
