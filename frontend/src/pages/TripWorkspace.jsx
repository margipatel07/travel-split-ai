import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  Users,
  Sparkles,
  Trash2,
  MapPin,
  BarChart3,
  UserPlus,
  Receipt,
} from "lucide-react";
import Navbar from "../components/Navbar";
import ExpenseModal from "../components/ExpenseModal";
import SplitSummary from "../components/SplitSummary";
import axiosClient from "../api/axiosClient";


function formatItineraryForDisplay(raw) {
  if (!raw) return "";
  let data = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        data = JSON.parse(trimmed);
      } catch {
        return raw;
      }
    } else {
      return raw;
    }
  }
  if (Array.isArray(data)) {
    return data
      .map((item, idx) => {
        if (!item || typeof item !== "object") return String(item);
        const dayNum = item.day_number ?? idx + 1;
        const rawTitle = item.title || `Day ${dayNum}`;
        const title = String(rawTitle).replace(/^Day\s*\d+\s*:\s*/i, "");
        const desc = item.description || "";
        return `Day ${dayNum}: ${title}\n${desc}`;
      })
      .join("\n\n----------------------------------------\n\n");
  }
  if (typeof data === "object") {
    return JSON.stringify(data, null, 2);
  }
  return String(data);
}

export default function TripWorkspace() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [highlightAi, setHighlightAi] = useState(false);

  const [trip, setTrip] = useState(null);
  const [summary, setSummary] = useState({
    total_expense: 0,
    balances: [],
    settlements: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Expense Modal
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // Add Member State
  const [newMemberName, setNewMemberName] = useState("");
  const [addingMember, setAddingMember] = useState(false);

  // AI Itinerary State
  const [days, setDays] = useState(3);
  const [preferences, setPreferences] = useState("");
  const [itineraryText, setItineraryText] = useState("");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState("");

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tripRes, summaryRes] = await Promise.all([
        axiosClient.get(`/trips/${tripId}`),
        axiosClient.get(`/trips/${tripId}/summary`),
      ]);
      setTrip(tripRes.data);
      const savedPlan = tripRes.data?.ai_itinerary ?? "";
      setItineraryText(formatItineraryForDisplay(savedPlan));
      setSummary(
        summaryRes.data || {
          total_expense: 0,
          balances: [],
          settlements: [],
        }
      );
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load trip details.");
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (location.hash === "#ai-assistant" && !loading) {
      const el = document.getElementById("ai-assistant");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setHighlightAi(true);
      navigate(location.pathname, { replace: true });
    }
  }, [location.hash, location.pathname, loading, navigate]);

  useEffect(() => {
    if (!highlightAi) return;
    const timer = setTimeout(() => setHighlightAi(false), 2600);
    return () => clearTimeout(timer);
  }, [highlightAi]);

  const handleAddExpense = async (expenseData) => {
    await axiosClient.post(`/trips/${tripId}/expenses`, expenseData);
    await loadWorkspaceData();
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await axiosClient.delete(`/trips/${tripId}/expenses/${expenseId}`);
      await loadWorkspaceData();
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not delete expense.");
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    setAddingMember(true);
    try {
      await axiosClient.post(`/trips/${tripId}/members`, {
        name: newMemberName.trim(),
      });
      setNewMemberName("");
      await loadWorkspaceData();
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not add member.");
    } finally {
      setAddingMember(false);
    }
  };

  const handleGenerateItinerary = async (e) => {
    e.preventDefault();
    setAiError("");
    setGeneratingAi(true);
    try {
      const res = await axiosClient.post(`/trips/${tripId}/itinerary`, {
        days: Number(days) || 3,
        preferences: preferences.trim() || null,
      });
      const rawPlan = res.data?.ai_itinerary ?? res.data?.itinerary ?? "";
      const safeText = typeof rawPlan === "string" ? rawPlan : JSON.stringify(rawPlan, null, 2);
      setItineraryText(formatItineraryForDisplay(rawPlan));
    } catch (err) {
      setAiError(
        err?.response?.data?.detail ||
          "Could not generate AI itinerary. Check Gemini API key."
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Navbar tripId={tripId} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-12 text-center">
          <p className="text-sm font-medium text-red-600 mb-4">
            {error || "Trip not found."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="rounded-lg bg-[#109876] text-white px-4 py-2 text-sm font-semibold"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currency = trip.currency || "INR";
  const expenses = trip.expenses || [];
  const members = trip.members || [];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar tripId={tripId} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Trip Header Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#109876]">
              <MapPin className="w-3.5 h-3.5" />
              <span>{trip.destination}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {trip.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Total Spend:{" "}
              <span className="font-bold text-slate-800">
                {currency} {Number(summary.total_expense || 0).toFixed(2)}
              </span>
              {trip.budget ? ` / Budget: ${currency} ${Number(trip.budget).toLocaleString("en-IN")}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/analytics/${tripId}`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-xs transition"
            >
              <BarChart3 className="w-4 h-4 text-[#109876]" />
              <span>Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold px-4 py-2.5 text-xs shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Expenses & AI Itinerary */}
          <div className="lg:col-span-2 space-y-6">
            {/* Expenses List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#109876]" />
                  <h2 className="text-base font-bold text-slate-900">
                    Expenses ({expenses.length})
                  </h2>
                </div>
              </div>

              {expenses.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No expenses logged yet. Click &ldquo;Add Expense&rdquo; to start splitting.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {exp.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {exp.category}
                          </span>
                          <span>Paid by {exp.paid_by}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-900">
                          {currency} {Number(exp.amount).toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          title="Delete expense"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Itinerary Generator */}
            <div
              id="ai-assistant"
              className={`rounded-2xl border p-6 shadow-sm transition-all duration-500 ${
                highlightAi
                  ? "bg-[#f2fbf8] border-[#109876] ring-2 ring-[#109876]/40"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-[#109876]" />
                <h2 className="text-base font-bold text-slate-900">
                  AI Trip Itinerary (Gemini)
                </h2>
              </div>

              <form
                onSubmit={handleGenerateItinerary}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Days
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="21"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#109876]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Preferences (optional)
                  </label>
                  <input
                    type="text"
                    value={preferences}
                    onChange={(e) => setPreferences(e.target.value)}
                    placeholder="e.g., cafes, heritage spots, budget-friendly"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#109876]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={generatingAi}
                    className="w-full rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold py-2 px-3 text-xs transition disabled:opacity-60"
                  >
                    {generatingAi ? "Generating..." : "Generate Plan"}
                  </button>
                </div>
              </form>

              {aiError && (
                <div className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              {itineraryText ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed max-h-96 overflow-y-auto">
                  {itineraryText}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Generate a tailored day-by-day travel plan for {trip.destination}.
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Settlements & Members */}
          <div className="space-y-6">
            <SplitSummary
              settlements={summary.settlements}
              balances={summary.balances}
              currency={currency}
            />

            {/* Members Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-[#109876]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Trip Members ({members.length})
                </h3>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {members.map((m) => (
                  <span
                    key={m.id || m.name}
                    className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {m.name}
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddMember} className="flex gap-2">
                <input
                  type="text"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Add member name..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:border-[#109876]"
                />
                <button
                  type="submit"
                  disabled={addingMember}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSubmit={handleAddExpense}
        members={members}
        currency={currency}
      />
    </div>
  );
}