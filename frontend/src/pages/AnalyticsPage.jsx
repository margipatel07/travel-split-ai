import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { ArrowLeft, PieChart as PieIcon, BarChart3 } from "lucide-react";
import Navbar from "../components/Navbar";
import axiosClient from "../api/axiosClient";
import BudgetChart from "../components/BudgetChart";

const COLORS = ["#109876", "#0f766e", "#3b82f6", "#f59e0b", "#64748b", "#8b5cf6"];

export default function AnalyticsPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTrip = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axiosClient.get(`/trips/${tripId}`);
        setTrip(res.data);
      } catch (err) {
        setError(err?.response?.data?.detail || "Failed to load analytics.");
      } finally {
        setLoading(false);
      }
    };
    fetchTrip();
  }, [tripId]);

  const currency = trip?.currency || "INR";
  const expenses = trip?.expenses || [];

  // Aggregate by Category
  const categoryMap = {};
  expenses.forEach((exp) => {
    const cat = exp.category || "Other";
    categoryMap[cat] = (categoryMap[cat] || 0) + (Number(exp.amount) || 0);
  });

  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({
    name,
    value: Number(value.toFixed(2)),
  }));

  // Aggregate Paid By Member
  const payerMap = {};
  expenses.forEach((exp) => {
    const payer = exp.paid_by || "Unknown";
    payerMap[payer] = (payerMap[payer] || 0) + (Number(exp.amount) || 0);
  });

  const payerData = Object.entries(payerMap).map(([name, amount]) => ({
    name,
    amount: Number(amount.toFixed(2)),
  }));

  const totalSpent = expenses.reduce(
    (sum, exp) => sum + (Number(exp.amount) || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar tripId={tripId} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate(`/trips/${tripId}`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#109876] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Trip Workspace</span>
            </button>
            <h1 className="text-2xl font-bold text-slate-900">
              {trip ? `${trip.title} — Analytics` : "Trip Analytics"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Total recorded spend:{" "}
              <span className="font-bold text-slate-800">
                {currency} {totalSpent.toFixed(2)}
              </span>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            <div className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : error ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : expenses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            Add some expenses in the trip workspace to see category and contributor charts.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown Pie Chart */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <PieIcon className="w-4 h-4 text-[#109876]" />
                <h2 className="text-base font-bold text-slate-900">
                  Spend by Category
                </h2>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {categoryData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[idx % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => `${currency} ${val}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Paid By Bar Chart */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-[#109876]" />
                <h2 className="text-base font-bold text-slate-900">
                  Amount Paid per Member
                </h2>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={payerData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => `${currency} ${val}`} />
                    <Bar dataKey="amount" fill="#109876" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          {/* Budget vs Spend Full-Width Card */}
            <div className="lg:col-span-2">
              <BudgetChart
                budget={trip?.budget}
                totalSpent={totalSpent}
                currency={currency}
              />
            </div>
        )}
      </main>
    </div>
  );
}