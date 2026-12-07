import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Compass,
  Mail,
  Lock,
  User,
  Plane,
  Briefcase,
  Globe,
  Calculator,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import axiosClient from "../api/axiosClient";

export default function LandingPage() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const saveSessionAndGo = (data) => {
    localStorage.setItem("roamsplit_token", data.access_token);
    localStorage.setItem("roamsplit_user", JSON.stringify(data.user));
    navigate("/dashboard");
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      if (isSignUp) {
        const res = await axiosClient.post("/users/register", {
          full_name: fullName,
          email,
          password,
        });
        saveSessionAndGo(res.data);
      } else {
        const res = await axiosClient.post("/users/login", {
          email,
          password,
        });
        saveSessionAndGo(res.data);
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.detail || "Authentication failed. Check credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await axiosClient.post("/users/demo-login");
      saveSessionAndGo(res.data);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.detail || "Could not start demo session."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Column */}
      <div className="relative flex flex-col justify-center px-8 sm:px-16 lg:px-20 py-14 bg-[#f4f6f8] overflow-hidden">
        <div className="pointer-events-none select-none absolute inset-0 text-slate-300/50">
          <Globe className="w-20 h-20 absolute top-10 left-10 -rotate-12" />
          <Briefcase className="w-20 h-20 absolute top-14 right-20 rotate-12" />
          <Plane className="w-20 h-20 absolute top-1/2 right-10 -rotate-6" />
          <Calculator className="w-20 h-20 absolute bottom-20 right-24 rotate-6" />
          <Compass className="w-20 h-20 absolute bottom-12 left-20 rotate-12" />
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            Plan Trips <br />
            with AI.
          </h1>
          <p className="mt-4 text-lg sm:text-xl font-medium text-slate-700">
            Split Bills Without Drama.
          </p>

          <div className="mt-8">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold px-6 py-3 text-sm shadow-sm transition disabled:opacity-60"
            >
              Try Demo Account
            </button>
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="relative flex items-center justify-center px-6 py-12 bg-[#6d7a86]">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 sm:p-10">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-10 h-10 rounded-full border-2 border-slate-800 flex items-center justify-center mb-3">
              <Compass className="w-5 h-5 text-slate-800" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {isSignUp ? "Create RoamSplit AI Account" : "Sign In to RoamSplit AI"}
            </h2>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isSignUp && (
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#109876]"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#109876]"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#109876]"
              />
              <button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? "Hide password" : "Show password"} className="text-slate-400 hover:text-slate-600 absolute right-3 top-1/2 -translate-y-1/2">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {!isSignUp && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setInfoMsg("Demo tip: Click 'Try Demo Account' on the left for instant access.")
                  }
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold py-2.5 text-sm shadow-sm transition disabled:opacity-60"
            >
              {loading ? "Please wait..." : isSignUp ? "Sign Up" : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg("");
                setInfoMsg("");
              }}
              className="font-semibold text-slate-800 hover:underline"
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </div>

        <Sparkles className="w-7 h-7 text-white/40 absolute bottom-6 right-6 pointer-events-none" />
      </div>
    </div>
  );
}