"use client";

import { useState } from "react";
import { BetRecord } from "./MinesGame";
import { formatCurrency } from "@/lib/mines";
import { sound } from "@/lib/sound";

interface LiveBetsTableProps {
  myBets: BetRecord[];
  allBets: BetRecord[];
}

export default function LiveBetsTable({ myBets, allBets }: LiveBetsTableProps) {
  const [tab, setTab] = useState<"all" | "my" | "high">("all");

  const rows =
    tab === "my"
      ? myBets
      : tab === "high"
      ? allBets.filter((b) => b.betAmount >= 1000 || b.payout >= 2500)
      : allBets;

  return (
    <div className="bg-[#101014] border border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.06] bg-[#16161c]/80">
        {(
          [
            { id: "all", label: "All Bets" },
            { id: "my", label: "My Bets" },
            { id: "high", label: "High Rollers" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setTab(item.id);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === item.id
                ? "bg-[#213743] text-white"
                : "text-[#b1bad3] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-[#b1bad3] border-b border-white/[0.05]">
              <th className="py-3 px-4 sm:px-5 font-medium">Game</th>
              <th className="py-3 px-3 sm:px-4 font-medium">Player</th>
              <th className="py-3 px-4 font-medium hidden md:table-cell">Time</th>
              <th className="py-3 px-3 sm:px-4 font-medium text-right">Bet</th>
              <th className="py-3 px-3 sm:px-4 font-medium text-right hidden sm:table-cell">Multiplier</th>
              <th className="py-3 px-4 sm:px-5 font-medium text-right">Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#b1bad3]">
                  No bets yet — place your first Mines bet above.
                </td>
              </tr>
            ) : (
              rows.slice(0, 12).map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4 sm:px-5 font-semibold text-white">{row.game}</td>
                  <td className="py-3 px-3 sm:px-4 text-[#b1bad3] truncate max-w-[100px] sm:max-w-none">{row.user}</td>
                  <td className="py-3 px-4 text-[#b1bad3]/70 tabular-nums hidden md:table-cell">{row.time}</td>
                  <td className="py-3 px-3 sm:px-4 text-right font-medium text-white tabular-nums">
                    ₹{formatCurrency(row.betAmount)}
                  </td>
                  <td className="py-3 px-3 sm:px-4 text-right font-semibold tabular-nums text-[#b1bad3] hidden sm:table-cell">
                    {row.multiplier.toFixed(2)}×
                  </td>
                  <td
                    className={`py-3 px-4 sm:px-5 text-right font-bold tabular-nums ${
                      row.won ? "text-[#00e701]" : "text-[#b1bad3]/50"
                    }`}
                  >
                    {row.won ? `+₹${formatCurrency(row.payout)}` : "₹0.00"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
