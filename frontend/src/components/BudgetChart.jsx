import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { Wallet } from "lucide-react";

export default function BudgetChart({
  budget = 0,
  totalSpent = 0,
  currency = "INR",
}) {
  const numericBudget = Number(budget) || 0;
  const numericSpent = Number(totalSpent) || 0;
  const remaining = Math.max(numericBudget - numericSpent, 0);
  const isOverBudget = numericBudget > 0 && numericSpent > numericBudget;

  const data = [
    {
      name: "Budget",
      amount: Number(numericBudget.toFixed(2)),
      color: "#64748b",
    },
    {
      name: "Spent",
      amount: Number(numericSpent.toFixed(2)),
      color: isOverBudget ? "#dc2626" : "#109876",
    },
    {
      name: "Remaining",
      amount: Number(remaining.toFixed(2)),
      color: "#0f766e",
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#109876]" />
          <h2 className="text-base font-bold text-slate-900">
            Budget vs. Spend
          </h2>
        </div>

        {numericBudget > 0 && (
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              isOverBudget
                ? "bg-red-50 text-red-700"
                : "bg-[#e7f6f2] text-[#0c7c60]"
            }`}
          >
            {isOverBudget
              ? `Over by ${currency} ${(numericSpent - numericBudget).toFixed(2)}`
              : `${currency} ${remaining.toFixed(2)} left`}
          </span>
        )}
      </div>

      {numericBudget <= 0 && numericSpent <= 0 ? (
        <p className="text-sm text-slate-500 py-10 text-center">
          Set a trip budget or add expenses to view budget comparison.
        </p>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(val) => `${currency} ${val}`} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}