"use client";

import Link from "next/link";
import { Crown, Check, Sparkles, ArrowRight } from "lucide-react";
import { sound } from "@/lib/sound";

const VIP_TIERS = [
  {
    name: "Bronze",
    wager: "₹1,00,000",
    rakeback: "5%",
    perks: ["Weekly Boost", "Monthly Bonus", "24/7 Live Support"],
    highlight: false,
  },
  {
    name: "Silver",
    wager: "₹5,00,000",
    rakeback: "7.5%",
    perks: ["Level-Up Bonus", "Weekly & Monthly Boost", "Priority Withdrawals"],
    highlight: false,
  },
  {
    name: "Gold",
    wager: "₹10,00,000",
    rakeback: "10%",
    perks: ["Higher Rakeback", "Custom Reloads", "Dedicated VIP Desk"],
    highlight: true,
  },
  {
    name: "Diamond",
    wager: "₹1,00,00,000+",
    rakeback: "15%",
    perks: ["Dedicated VIP Host", "Bespoke Cashback", "Zero Fee Instant Limits"],
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="space-y-8">
      <div className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#e5b84b]">
            <Crown className="w-4 h-4" />
            VIP Club & Transparent Edge
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            Fair Pricing. Real Rakeback.
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
            Every Nyxon Original runs at a flat <strong className="text-white">1% House Edge (99% RTP)</strong>.
            As your wager volume grows, VIP tiers return a percentage of that edge back to you.
          </p>
        </div>
        <Link
          href="/games/mines"
          onClick={() => sound.playClick()}
          className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] font-bold text-sm transition"
        >
          Play Mines
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* VIP Tiers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {VIP_TIERS.map((tier) => (
          <div
            key={tier.name}
            className={`rounded-2xl p-5 flex flex-col justify-between border ${
              tier.highlight
                ? "bg-gradient-to-b from-[#e5b84b]/10 to-[#101014] border-[#e5b84b]/50 shadow-[0_0_24px_rgba(229,184,75,0.1)]"
                : "bg-[#101014] border-white/[0.06]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-extrabold text-white">{tier.name}</h2>
                {tier.highlight && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e5b84b] text-[#09090b]">
                    POPULAR
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400">Wager Requirement</div>
              <div className="text-xl font-black text-white tabular-nums mb-4">
                {tier.wager}
              </div>

              <div className="bg-[#16161c] rounded-xl p-3 mb-4 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Instant Rakeback</span>
                <span className="font-bold text-[#e5b84b] tabular-nums">{tier.rakeback}</span>
              </div>

              <ul className="space-y-2 text-xs text-zinc-400">
                {tier.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#e5b84b] shrink-0" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-3 border-t border-white/[0.06] flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Sparkles className="w-3.5 h-3.5 text-[#e5b84b]" />
              Currently in Free Demo Mode
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
