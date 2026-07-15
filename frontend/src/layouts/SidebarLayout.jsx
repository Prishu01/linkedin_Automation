import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Sparkles,
  Calendar,
  Clock,
  BarChart3,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
  User,
  FileImage,
} from "lucide-react";

export const SidebarLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "AI Generator", path: "/generate", icon: Sparkles },
    { name: "Custom Image Post", path: "/custom-image", icon: FileImage },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Scheduled Posts", path: "/posts", icon: Clock },
    { name: "Analytics", path: "/analytics", icon: BarChart3 },
    { name: "Settings & Profile", path: "/settings", icon: Settings },
    // Show admin page if email contains admin (or for demo purposes)
    { name: "Admin Panel", path: "/admin", icon: Shield },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinks = (onLinkClick = () => {}) => (
    <nav className="space-y-1.5 px-4 flex-1">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.name}
            to={item.path}
            onClick={onLinkClick}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
              isActive
                ? "bg-purple-600/20 text-purple-200 border-l-4 border-purple-500 shadow-lg shadow-purple-500/5"
                : "text-gray-400 hover:text-gray-200 hover:bg-white/[0.04]"
            }`}
          >
            <Icon size={18} className={isActive ? "text-purple-400" : "text-gray-400"} />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#07080d]">
      {/* Background Orbs */}
      <div className="glowing-orbs">
        <div className="orb-1" />
        <div className="orb-2" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-white/5 h-screen sticky top-0">
        {/* Brand Logo */}
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center font-bold text-white text-lg shadow-lg shadow-purple-500/20">
            L
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight m-0 leading-none">
              LinkAuto AI
            </h1>
            <span className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">
              Posting Agent
            </span>
          </div>
        </div>

        {/* Navigation links */}
        <div className="py-6 flex-1 flex flex-col justify-between overflow-y-auto">
          {navLinks()}

          {/* User Profile Footer */}
          <div className="px-4 mt-6">
            <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-2xl flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-full bg-purple-500/20 flex items-center justify-center border border-purple-500/30">
                <User size={16} className="text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold text-gray-200 truncate m-0">
                  {user?.full_name || "LinkedIn Creator"}
                </h4>
                <p className="text-[10px] text-gray-500 truncate">
                  {user?.email || "creator@example.com"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header & Sidebar */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="md:hidden flex items-center justify-between p-4 glass-panel border-b border-white/5 sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center font-bold text-white text-md">
              L
            </div>
            <h2 className="text-sm font-bold text-white tracking-tight m-0">
              LinkAuto AI
            </h2>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 focus:outline-none"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        {/* Mobile Drawer Overlay */}
        {mobileOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Mobile Drawer Menu */}
        <aside
          className={`md:hidden fixed top-0 bottom-0 left-0 w-64 glass-panel border-r border-white/5 z-50 flex flex-col transition-transform duration-300 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-4 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center font-bold text-white text-md">
                L
              </div>
              <h2 className="text-sm font-bold text-white m-0">LinkAuto AI</h2>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white focus:outline-none"
            >
              <X size={20} />
            </button>
          </div>

          <div className="py-4 flex-1 flex flex-col justify-between overflow-y-auto">
            {navLinks(() => setMobileOpen(false))}

            <div className="px-4 mt-6">
              <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-xl flex items-center gap-3 mb-3">
                <div className="h-8 w-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <User size={14} className="text-purple-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-gray-200 truncate m-0">
                    {user?.full_name}
                  </h4>
                  <p className="text-[9px] text-gray-500 truncate">{user?.email}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 z-10">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
