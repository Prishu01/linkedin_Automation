import React, { useState, useEffect } from "react";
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

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [mobileOpen]);

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "AI Generator", path: "/generate", icon: Sparkles },
    { name: "Custom Image Post", path: "/custom-image", icon: FileImage },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Scheduled Posts", path: "/posts", icon: Clock },
    { name: "Analytics", path: "/analytics", icon: BarChart3 },
    { name: "Settings & Profile", path: "/settings", icon: Settings },
    ...(user?.is_admin ? [{ name: "Admin Panel", path: "/admin", icon: Shield }] : []),
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderNavLinks = (onLinkClick = () => {}) => (
    <nav className="space-y-1 px-3 flex-1 mt-4">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        
        return (
          <Link
            key={item.name}
            to={item.path}
            onClick={onLinkClick}
            className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200 rounded-lg group ${
              isActive
                ? "bg-linkedin-card text-linkedin-blue font-semibold shadow-sm"
                : "text-white/80 font-medium hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon 
              size={18} 
              className={isActive ? "text-linkedin-blue" : "text-white/60 group-hover:text-white transition-colors"} 
              strokeWidth={isActive ? 2.5 : 2}
            />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-linkedin-bg text-linkedin-text-primary font-sans">
      
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden md:flex flex-col w-64 bg-linkedin-blue border-r border-white/10 h-screen sticky top-0 shadow-sm z-10">
        
        {/* Brand Logo */}
        <div className="h-16 px-6 flex items-center gap-3 border-b border-white/10">
          <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center text-linkedin-blue shadow-sm">
            <Sparkles size={16} fill="#0229bf" className="text-linkedin-blue" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-[15px] font-bold text-white tracking-tight leading-none">
              LinkAuto AI
            </h1>
            <span className="text-[10px] text-white/70 font-medium tracking-wide mt-0.5 uppercase">
              Posting Agent
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto pb-6">
          {renderNavLinks()}

          {/* User Profile Footer */}
          <div className="px-4 mt-6">
            <div className="p-3 bg-white/10 rounded-xl flex items-center gap-3 mb-2 border border-white/10 shadow-sm">
              <div className="h-9 w-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shadow-sm">
                <User size={16} className="text-white/90" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-white truncate">
                  {user?.full_name || "LinkedIn Creator"}
                </h4>
                <p className="text-xs text-white/70 truncate">
                  {user?.email || "creator@example.com"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/80 hover:bg-red-500/20 hover:text-red-200 transition-colors group"
            >
              <LogOut size={18} className="text-white/75 group-hover:text-red-200 transition-colors" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MOBILE LAYOUT ================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden h-screen">
        
        {/* Mobile Header */}
        <header className="md:hidden h-16 flex items-center justify-between px-4 bg-linkedin-card border-b border-linkedin-border-light sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-linkedin-blue flex items-center justify-center text-white shadow-sm">
              <Sparkles size={16} fill="white" />
            </div>
            <h2 className="text-[15px] font-bold text-linkedin-text-primary tracking-tight">
              LinkAuto AI
            </h2>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="p-2 rounded-md text-linkedin-text-secondary hover:bg-linkedin-bg hover:text-linkedin-text-primary transition-colors"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        <div
          className={`md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300 ${
            mobileOpen ? "opacity-100 visible" : "opacity-0 invisible"
          }`}
          onClick={() => setMobileOpen(false)}
        />

        {/* Mobile Drawer */}
        <aside
          className={`md:hidden fixed top-0 bottom-0 left-0 w-[280px] bg-linkedin-blue border-r border-white/10 z-50 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
            mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          }`}
        >
          <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center text-linkedin-blue shadow-sm">
                <Sparkles size={16} fill="#0229bf" className="text-linkedin-blue" />
              </div>
              <h2 className="text-[15px] font-bold text-white">LinkAuto AI</h2>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="p-2 rounded-md text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-between overflow-y-auto py-4">
            {renderNavLinks(() => setMobileOpen(false))}

            <div className="px-4 mt-6">
              <div className="p-3 bg-white/10 rounded-xl flex items-center gap-3 mb-2 border border-white/10 shadow-sm">
                <div className="h-9 w-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shadow-sm">
                  <User size={16} className="text-white/90" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-white truncate">
                    {user?.full_name || "LinkedIn Creator"}
                  </h4>
                  <p className="text-xs text-white/70 truncate">
                    {user?.email || "creator@example.com"}
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/80 hover:bg-red-500/20 hover:text-red-200 transition-colors group"
              >
                <LogOut size={18} className="text-white/75 group-hover:text-red-200 transition-colors" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* ================= MAIN CONTENT ================= */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 min-h-0">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </main>

      </div>
    </div>
  );
};
