import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AlertCircle, CheckCircle, Sparkles } from "lucide-react";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);
    try {
      await register(fullName, email, password);
      setSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || "Email already registered or registration failed.");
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
          {success ? (
            <div className="text-center py-6 space-y-3">
              <div className="inline-flex h-12 w-12 rounded-full bg-green-50 border border-green-100 items-center justify-center text-green-600">
                <CheckCircle size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Registered Successfully!</h3>
              <p className="text-sm text-gray-400">
                Redirecting you to the login screen...
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-2">Create your account</h1>
              <p className="text-sm text-gray-400 mb-8 font-medium">Start automating your professional social presence today</p>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
                    <AlertCircle size={16} className="flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 block">Full name</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0229bf] focus:border-[#0229bf] transition-all text-sm shadow-sm"
                  />
                </div>

                {/* Email Address */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 block">Email address</label>
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0229bf] focus:border-[#0229bf] transition-all text-sm shadow-sm"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 block">Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-450 focus:outline-none focus:ring-2 focus:ring-[#0229bf] focus:border-[#0229bf] transition-all text-sm shadow-sm"
                  />
                  <p className="text-xs text-gray-400 pt-0.5">Must be at least 8 characters long.</p>
                </div>

                {/* Buttons */}
                <div className="space-y-3 pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-[#0229bf] hover:bg-[#004182] active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-sm shadow-sm"
                  >
                    {loading ? (
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Create free account"
                    )}
                  </button>

                  <button
                    type="button"
                    className="w-full py-2.5 bg-white border border-gray-300 hover:bg-gray-55 active:scale-[0.98] text-gray-700 font-semibold rounded-lg transition-all flex items-center justify-center gap-2.5 text-sm shadow-sm"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                    </svg>
                    <span>Sign up with Google</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 mt-auto space-y-3 flex flex-col items-center">
          <div>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#0229bf] hover:underline">
              Sign in
            </Link>
          </div>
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
        {/* Subtle decorative circles to match screenshot look */}
        <div className="absolute top-10 right-10 w-24 h-24 rounded-full bg-blue-300/20 blur-xl"></div>
        <div className="absolute bottom-10 left-10 w-32 h-32 rounded-full bg-blue-250/20 blur-xl"></div>
      </div>
    </div>
  );
}
