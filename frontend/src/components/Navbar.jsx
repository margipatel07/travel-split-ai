import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Compass, LayoutDashboard, BarChart3, LogOut } from "lucide-react";

export default function Navbar({ tripId = null }) {
  const navigate = useNavigate();
  const location = useLocation();

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("roamsplit_user") || "null");
  } catch {
    user = null;
  }

  const handleLogout = () => {
    localStorage.removeItem("roamsplit_token");
    localStorage.removeItem("roamsplit_user");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-9 h-9 rounded-lg bg-[#e7f6f2] text-[#109876] flex items-center justify-center group-hover:bg-[#109876] group-hover:text-white transition">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 text-base tracking-tight">
              RoamSplit
            </span>
            <span className="ml-1 text-xs font-semibold px-1.5 py-0.5 rounded bg-[#e7f6f2] text-[#109876]">
              AI
            </span>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              location.pathname === "/dashboard"
                ? "bg-[#e7f6f2] text-[#109876]"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          {tripId && (
            <button
              type="button"
              onClick={() => navigate(`/analytics/${tripId}`)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                location.pathname.includes("/analytics")
                  ? "bg-[#e7f6f2] text-[#109876]"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </button>
          )}
        </nav>

        {/* User & Logout */}
        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-800">
                {user.full_name || "Traveler"}
              </span>
              <span className="text-[11px] text-slate-500">{user.email}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 text-slate-700 px-3 py-1.5 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}