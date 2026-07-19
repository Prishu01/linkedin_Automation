import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Mail,
  User,
  Check,
  Key,
  Bell,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Copy,
  CheckCircle,
} from "lucide-react";

// Step component for the instruction guide
function Step({ number, title, description, link, linkLabel, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-black text-white text-[10px] font-bold flex items-center justify-center mt-0.5">
        {number}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-gray-800 leading-snug">{title}</p>
        <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{description}</p>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold text-blue-600 hover:text-blue-800 transition-colors"
          >
            {linkLabel}
            <ExternalLink size={9} />
          </a>
        )}
        {code && (
          <div className="mt-2 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            <code className="text-[10px] text-gray-700 font-mono flex-1 truncate">{code}</code>
            <button
              onClick={handleCopy}
              className="flex-shrink-0 text-gray-400 hover:text-gray-700 transition-colors"
              title="Copy"
            >
              {copied ? <CheckCircle size={12} className="text-green-500" /> : <Copy size={12} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Settings() {
  const { user, updateProfileToken } = useAuth();
  const [fullName, setFullName] = useState("");
  const [linkedinToken, setLinkedinToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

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
        {/* Left: Settings Form */}
        <div className="lg:col-span-8 space-y-5">
          <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 space-y-6 shadow-sm">
            <h2 className="text-xs font-bold text-gray-900 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
              <SettingsIcon size={14} className="text-black" />
              General Preferences
            </h2>

            {success && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 text-green-700 text-sm">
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

            {/* LinkedIn Token */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Key size={12} className="text-gray-400" />
                  LinkedIn Access Token
                </label>
              </div>

              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.linkedin-oauth-credential-token..."
                value={linkedinToken}
                onChange={(e) => setLinkedinToken(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black text-sm font-mono"
              />
              <p className="text-[10px] text-gray-400 leading-relaxed m-0">
                If an access token is provided, the agent uses the official LinkedIn UGC sharing API. If empty, the system defaults to the <strong>Mock Integration client</strong> (logs to console only).
              </p>
            </div>

            {/* Notifications */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1.5 uppercase tracking-wider">
                <Bell size={12} className="text-black" />
                Notifications
              </h3>
              <label className="flex items-center gap-3 text-xs font-medium cursor-pointer select-none text-gray-700">
                <input type="checkbox" defaultChecked className="rounded border-gray-300 text-black focus:ring-black h-4 w-4 cursor-pointer" />
                <span>Email notifications on published posts</span>
              </label>
              <label className="flex items-center gap-3 text-xs font-medium cursor-pointer select-none text-gray-700">
                <input type="checkbox" defaultChecked className="rounded border-gray-300 text-black focus:ring-black h-4 w-4 cursor-pointer" />
                <span>Email notifications on publishing failures</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-black hover:bg-neutral-800 active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>Save Configurations</span>
              )}
            </button>
          </form>
        </div>

        {/* Right: Security Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider pb-3 border-b border-gray-100 flex items-center gap-2">
              <ShieldCheck className="text-green-600" size={14} />
              OAuth Security
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed m-0">
              Your access tokens are stored securely in our database. We recommend rotating LinkedIn sharing keys every 60 days.
            </p>
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-[10px] text-green-700 leading-normal font-medium">
              Official integrations support UGC shares, text-based updates, and image uploads.
            </div>

            {/* Quick Links */}
            <div className="pt-2 border-t border-gray-100 space-y-2">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Quick Links</p>
              {[
                { label: "LinkedIn Developer Portal", href: "https://developer.linkedin.com/" },
                { label: "LinkedIn Token Generator", href: "https://www.linkedin.com/developers/tools/oauth" },
                { label: "OAuth 2.0 Docs", href: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow" },
              ].map(({ label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[11px] text-blue-600 hover:text-blue-800 font-medium transition-colors"
                >
                  <ExternalLink size={10} />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── How to Get a Token — Permanent Full-Width Guide ── */}
        <div className="lg:col-span-12">
          <div className="bg-white border border-blue-100 rounded-xl shadow-sm overflow-hidden">
            {/* Guide Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Key size={14} />
                How to Get Your LinkedIn Access Token
              </h3>
              <p className="text-blue-100 text-[11px] mt-0.5">
                Follow these steps to generate a token from LinkedIn's Developer Portal.
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Method 1 — Token Generator (Recommended) */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full uppercase tracking-wider">Recommended</span>
                  <span className="text-xs font-bold text-gray-700">Method 1 — LinkedIn Token Generator</span>
                </div>
                <div className="space-y-4 pl-1">
                  <Step
                    number="1"
                    title="Go to LinkedIn Developer Portal"
                    description="Sign in with your LinkedIn account and navigate to My Apps."
                    link="https://developer.linkedin.com/"
                    linkLabel="Open LinkedIn Developer Portal →"
                  />
                  <Step
                    number="2"
                    title="Create a new app (or open an existing one)"
                    description="Click 'Create app', fill in the app name, select your LinkedIn page, and upload a logo. Accept the terms and click 'Create app'."
                  />
                  <Step
                    number="3"
                    title="Add required products"
                    description="Go to the 'Products' tab. Request access to 'Share on LinkedIn' and 'Sign In with LinkedIn using OpenID Connect'. These grant the w_member_social scope needed for posting."
                  />
                  <Step
                    number="4"
                    title="Open the Token Generator tool"
                    description="Go to the 'Auth' tab of your app → scroll to 'OAuth 2.0 tools' → click 'Token Generator'."
                  />
                  <Step
                    number="5"
                    title="Select scopes and generate"
                    description="Check 'w_member_social' (and optionally openid, profile, email). Click 'Request access token'. LinkedIn will ask you to authorize — click Allow."
                  />
                  <Step
                    number="6"
                    title="Copy the Access Token"
                    description="Copy the generated Access Token (starts with AQ...). Paste it into the LinkedIn Access Token field above and click Save Configurations."
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5">
                {/* Method 2 — Postman */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-full uppercase tracking-wider">Alternative</span>
                  <span className="text-xs font-bold text-gray-700">Method 2 — Postman OAuth</span>
                </div>
                <div className="space-y-4 pl-1">
                  <Step
                    number="1"
                    title="Open Postman and create a new request"
                    description="In a GET request, go to the Authorization tab. Select 'OAuth 2.0' as the Auth Type."
                  />
                  <Step
                    number="2"
                    title="Fill in the OAuth details"
                    description="Set these values in Postman's token configuration:"
                    code="Auth URL: https://www.linkedin.com/oauth/v2/authorization"
                  />
                  <Step
                    number="3"
                    title="Set the Token URL"
                    code="Token URL: https://www.linkedin.com/oauth/v2/accessToken"
                  />
                  <Step
                    number="4"
                    title="Add your App credentials"
                    description="Client ID and Client Secret are found in the 'Auth' tab of your LinkedIn app. Set Scope to: w_member_social"
                  />
                  <Step
                    number="5"
                    title="Click 'Get New Access Token'"
                    description="Postman will open a LinkedIn login window. After you approve, the access token will appear. Click 'Use Token', then copy it from the header."
                  />
                </div>
              </div>

              {/* Important Note */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-2">
                <p className="text-[11px] font-bold text-amber-800 mb-1">⚠️ Token Expiry</p>
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  LinkedIn access tokens typically expire after <strong>60 days</strong>. You will need to repeat this process and update the token here before it expires to keep posting working.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
