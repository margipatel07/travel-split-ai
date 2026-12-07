import React from "react";
import { ArrowRight, CheckCircle2, Wallet } from "lucide-react";

export default function SplitSummary({
  settlements = [],
  balances = [],
  currency = "INR",
}) {
  return (
    <div className="space-y-6">
      {/* Simplified Settlements */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#109876]" />
            <h3 className="text-sm font-bold text-slate-900">
              Simplified Settlements
            </h3>
          </div>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#e7f6f2] text-[#0c7c60]">
            Minimum Transfers
          </span>
        </div>

        {settlements.length === 0 ? (
          <div className="flex items-center gap-2.5 py-6 justify-center text-sm text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-[#109876]" />
            <span>All settled up! No pending transfers.</span>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {settlements.map((item, idx) => (
              <li
                key={idx}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2 font-medium text-slate-800">
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-semibold">
                    {item.from_name || item.from}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="px-2.5 py-1 rounded-md bg-[#e7f6f2] text-[#0c7c60] text-xs font-semibold">
                    {item.to_name || item.to}
                  </span>
                </div>
                <span className="font-bold text-slate-900">
                  {currency} {Number(item.amount || 0).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Member Net Balances */}
      {balances.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Net Member Balances
          </h4>
          <div className="space-y-2.5">
            {balances.map((b, idx) => {
              const net = Number(b.net_balance ?? b.balance ?? 0);
              const isPositive = net > 0.009;
              const isNegative = net < -0.009;
              return (
                <div
                  key={b.member_id || b.name || idx}
                  className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-slate-50"
                >
                  <span className="font-semibold text-slate-700">
                    {b.name || b.member_name}
                  </span>
                  <span
                    className={`font-bold ${
                      isPositive
                        ? "text-[#109876]"
                        : isNegative
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}
                  >
                    {isPositive
                      ? `Gets back ${currency} ${net.toFixed(2)}`
                      : isNegative
                      ? `Owes ${currency} ${Math.abs(net).toFixed(2)}`
                      : "Settled"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}