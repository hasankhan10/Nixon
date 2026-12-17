"use client";

import Link from "next/link";
import { ShieldCheck, Zap, Lock, ArrowRight } from "lucide-react";
import { useNyxon } from "@/components/NyxonProvider";
import { sound } from "@/lib/sound";

export default function AboutPage() {
  const { setFairnessOpen } = useNyxon();

  return (
    <div className="space-y-8">
      <section className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 sm:p-10 space-y-4">
        <h1 className="font-display text-2xl sm:text-4xl font-black text-white">
          About <span className="text-[#e5b84b]">Nyxon</span>
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
          Nyxon is a next-generation, high-speed gaming platform engineered for zero-lag
          responsiveness, clean mathematical odds, and verifiable fairness on every single
          round.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: ShieldCheck,
            title: "HMAC-SHA256 Fairness",
            body: "Before you bet, you see the SHA-256 hash of our Server Seed. Combined with your Client Seed and Nonce, every mine placement is deterministic and verifiable.",
          },
          {
            icon: Zap,
            title: "Zero-Lag Architecture",
            body: "Built on Next.js App Router, hardware-accelerated animations, and Web Audio synthesis—delivering instant tactile feedback with zero loading stutter.",
          },
          {
            icon: Lock,
            title: "99% RTP Standard",
            body: "All Nyxon Originals operate with a transparent 1% House Edge. No hidden mechanics, no dynamic rigging—pure probability.",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-[#101014] border border-white/[0.06] rounded-2xl p-6 space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#16161c] border border-[#e5b84b]/20 flex items-center justify-center text-[#e5b84b]">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">{card.title}</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">{card.body}</p>
            </div>
          );
        })}
      </section>

      <section className="bg-[#16161c] border border-white/[0.06] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">Inspect Your Active Seeds</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            View your hashed Server Seed, customize your Client Seed, or rotate seeds anytime.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setFairnessOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#1e1e26] hover:bg-[#262630] text-xs font-bold text-white transition cursor-pointer"
          >
            Open Fairness Modal
          </button>
          <Link
            href="/games/mines"
            onClick={() => sound.playClick()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] text-xs font-bold transition"
          >
            Play Mines
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
