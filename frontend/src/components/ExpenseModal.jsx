import React, { useState, useEffect } from "react";
import { X, Receipt, DollarSign, Users, Tag } from "lucide-react";

const CATEGORIES = [
  "Food & Dining",
  "Stay & Hotels",
  "Transport & Fuel",
  "Activities & Sightseeing",
  "Shopping",
  "Other",
];

export default function ExpenseModal({
  isOpen,
  onClose,
  onSubmit,
  members = [],
  currency = "INR",
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [paidBy, setPaidBy] = useState("");
  const [splitBetween, setSplitBetween] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setAmount("");
      setCategory("Food & Dining");
      setError("");
      const defaultPayer = members[0]?.id || members[0]?.name || "";
      setPaidBy(defaultPayer);
      setSplitBetween(members.map((m) => m.id || m.name));
    }
  }, [isOpen, members]);

  if (!isOpen) return null;

  const toggleMemberSplit = (memberKey) => {
    setSplitBetween((prev) =>
      prev.includes(memberKey)
        ? prev.filter((item) => item !== memberKey)
        : [...prev, memberKey]
    );
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const numericAmount = parseFloat(amount);
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid expense title and positive amount.");
      return;
    }
    if (splitBetween.length === 0) {
      setError("Select at least one member to split the expense with.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        amount: numericAmount,
        category,
        paid_by: paidBy,
        split_between: splitBetween,
      });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to add expense.");
    } finally {
      setSubmitting(false);
    }
  };

  const perPersonShare =
    splitBetween.length > 0 && parseFloat(amount) > 0
      ? (parseFloat(amount) / splitBetween.length).toFixed(2)
      : "0.00";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#e7f6f2] text-[#109876] flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Add Trip Expense</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expense Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dinner at Beach Shack"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount ({currency})
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[#109876]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:border-[#109876]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Paid By
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:border-[#109876]"
            >
              {members.length > 0 ? (
                members.map((m) => {
                  const key = m.id || m.name;
                  return (
                    <option key={key} value={key}>
                      {m.name || m.full_name}
                    </option>
                  );
                })
              ) : (
                <option value="You">You</option>
              )}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Users className="w-3.5 h-3.5 text-[#109876]" />
                <span>Split Between ({splitBetween.length} selected)</span>
              </label>
              <span className="text-xs font-medium text-[#109876]">
                ~{currency} {perPersonShare} / person
              </span>
            </div>

            <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              {members.map((m) => {
                const key = m.id || m.name;
                const active = splitBetween.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleMemberSplit(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                      active
                        ? "bg-[#e7f6f2] text-[#0c7c60] border-[#109876]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {m.name || m.full_name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#109876] hover:bg-[#0c7c60] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}