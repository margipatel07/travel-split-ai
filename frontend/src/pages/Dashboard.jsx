import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  MapPin,
  Calendar,
  Wallet,
  Sparkles,
  X,
  ArrowUpRight,
  Compass,
} from "lucide-react";
import Navbar from "../components/Navbar";
import axiosClient from "../api/axiosClient";

export default function Dashboard() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Trip Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [budget, setBudget] = useState("");
  const [membersInput, setMembersInput] = useState("You, Alex, Sam");
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchTrips = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosClient.get("/trips");
      setTrips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load trips.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setModalError("");
    if (!title.trim() || !destination.trim()) {
      setModalError("Please enter both a trip title and destination.");
      return;
    }

    const parsedMembers = membersInput
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);

    setCreating(true);
    try {
      const payload = {
        title: title.trim(),
        destination: destination.trim(),
        start_date: startDate || null,
        end_date: endDate || null,
        currency,
        budget: budget ? parseFloat(budget) : null,
        members: parsedMembers.length > 0 ? parsedMembers : ["You"],
      };
      const res = await axiosClient.post("/trips", payload);
      setIsModalOpen(false);
      setTitle("");
      setDestination("");
      setStartDate("");
      setEndDate("");
      setBudget("");
      setMembersInput("You, Alex, Sam");
      setTrips((prev) => [res.data, ...prev]);
    } catch (err) {
      setModalError(err?.response?.data?.detail || "Could not create trip.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTrip = async (e, tripId, tripTitle) => {
    e.stopPropagation();
    const ok = window.confirm(`Delete "${tripTitle}"? This will also remove its expenses and members.`);
    if (!ok) return;
    try {
      await axiosClient.delete(`/trips/${tripId}`);
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not delete trip.");
    }
  };

  const totalTripBudget = trips.reduce(
    (sum, t) => sum + (Number(t.budget) || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Your Trips
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage travel budgets, split group bills, and plan itineraries with AI.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setModalError("");
              setIsModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold px-4 py-2.5 text-sm shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Trip</span>
          </button>
        </div>

        {/* Summary Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>ACTIVE TRIPS</span>
              <Compass className="w-4 h-4 text-[#109876]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {trips.length}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>PLANNED BUDGET</span>
              <Wallet className="w-4 h-4 text-[#109876]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              INR {totalTripBudget.toLocaleString("en-IN")}
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (trips.length > 0) {
                navigate(`/trips/${trips[0].id}#ai-assistant`);
              } else {
                setIsModalOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (trips.length > 0) {
                  navigate(`/trips/${trips[0].id}#ai-assistant`);
                } else {
                  setIsModalOpen(true);
                }
              }
            }}
            className="cursor-pointer bg-white rounded-xl border border-slate-200 hover:border-[#109876] p-5 shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>AI ASSISTANT</span>
              <Sparkles className="w-4 h-4 text-[#109876]" />
            </div>
            <p className="mt-2 text-sm font-semibold text-[#0c7c60]">
              Gemini Itinerary Ready
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Trips Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 rounded-xl bg-white border border-slate-200 p-5 animate-pulse"
              />
            ))}
          </div>
        ) : trips.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#e7f6f2] text-[#109876] flex items-center justify-center mx-auto mb-3">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">No trips yet</h2>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Start by creating your first trip to track shared expenses, settle balances, and generate an AI itinerary.
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white font-semibold px-5 py-2.5 text-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Trip</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {trips.map((trip) => {
              const tripTotalSpent = (trip.expenses || []).reduce(
                (acc, exp) => acc + (Number(exp.amount) || 0),
                0
              );
              const memberCount = (trip.members || []).length;

              return (
                <div
                  key={trip.id}
                  onClick={() => navigate(`/trips/${trip.id}`)}
                  className="group cursor-pointer bg-white rounded-xl border border-slate-200 hover:border-[#109876] p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-[#109876] transition">
                        {trip.title}
                      </h3>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#e7f6f2] text-[#0c7c60]">
                          {trip.currency || "INR"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteTrip(e, trip.id, trip.title)}
                          className="text-xs font-medium px-2 py-0.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-[#109876] shrink-0" />
                      <span className="truncate">{trip.destination}</span>
                    </div>

                    {(trip.start_date || trip.end_date) && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {trip.start_date || "TBD"} — {trip.end_date || "TBD"}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Spent
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {trip.currency || "INR"}{" "}
                        {tripTotalSpent.toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Members
                      </p>
                      <p className="text-xs font-semibold text-slate-700">
                        {memberCount} {memberCount === 1 ? "person" : "people"}
                      </p>
                    </div>

                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#109876] transition" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      {/* Create Trip Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Create New Trip
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTrip} className="p-6 space-y-4">
              {modalError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700">
                  {modalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trip Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekend Getaway to Udaipur"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Destination
                  </label>
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g., Udaipur, Rajasthan"
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:border-[#109876]"
                    >
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Budget
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="15000"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Group Members (comma-separated)
                </label>
                <input
                  type="text"
                  value={membersInput}
                  onChange={(e) => setMembersInput(e.target.value)}
                  placeholder="You, Priya, Rohan"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {creating ? "Creating..." : "Create Trip"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}