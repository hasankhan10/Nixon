"use client";

import Link from "next/link";
import { ShieldAlert, Scale, Lock, ArrowLeft } from "lucide-react";
import { sound } from "@/lib/sound";

export default function PrivacyPolicyPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          onClick={() => sound.playClick()}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Lobby
        </Link>
        <span className="text-xs text-zinc-500">Last updated: December 2026</span>
      </div>

      <section className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 sm:p-10 space-y-4">
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
          Privacy Policy & <span className="text-[#e5b84b]">User Responsibility</span>
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed max-w-3xl">
          By accessing or playing on Nyxon, you acknowledge and agree to the terms below
          regarding personal responsibility, financial risk, and data handling.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#101014] border border-[#e5b84b]/25 rounded-2xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#16161c] border border-[#e5b84b]/20 flex items-center justify-center text-[#e5b84b]">
            <Scale className="w-5 h-5" />
          </div>
          <h2 className="font-display text-base font-bold text-white">
            1. Full Financial & Gameplay Responsibility
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            You are <strong className="text-white">solely and fully responsible</strong> for
            every game you play, every wager you place, and all financial decisions,
            deposits, withdrawals, gains, or losses on the platform. Nyxon is not
            responsible for any financial loss, poor risk management, or unauthorized
            access to your device or wallet.
          </p>
        </div>

        <div className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#16161c] border border-white/[0.08] flex items-center justify-center text-[#e5b84b]">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h2 className="font-display text-base font-bold text-white">
            2. Legal Compliance & Age Requirement
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            You must be at least <strong className="text-white">18 years old</strong> (or the
            legal age in your jurisdiction) to use Nyxon. It is strictly your responsibility
            to ensure that online gaming is permitted under your local laws before
            participating.
          </p>
        </div>
      </div>

      <section className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-zinc-400 leading-relaxed">
        <div className="flex items-center gap-2.5 text-white font-bold text-base">
          <Lock className="w-4 h-4 text-[#e5b84b]" />
          <span>3. Data, Seeds & Demo Mode</span>
        </div>

        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-white">Demo Mode:</strong> While operating in Demo Mode,
            all balances and payouts are simulated virtual credits with zero real-world
            monetary value.
          </li>
          <li>
            <strong className="text-white">Minimal Data:</strong> Nyxon processes only the
            essential session state, bet history, and cryptographic Provably Fair seeds
            (`Server Seed Hash`, `Client Seed`, `Nonce`) required to verify game outcomes.
          </li>
          <li>
            <strong className="text-white">No Liability for Outcomes:</strong> All game
            results are generated mathematically using verifiable probability (99% RTP / 1%
            House Edge). Past wins or streaks do not guarantee future results.
          </li>
        </ul>
      </section>
    </div>
  );
}
