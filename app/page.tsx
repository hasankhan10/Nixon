"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Sparkles,
  Play,
} from "lucide-react";
import { useNyxon } from "@/components/NyxonProvider";
import LiveBetsTable from "@/components/LiveBetsTable";
import GameThumbnail, { GameId } from "@/components/GameThumbnail";
import { sound } from "@/lib/sound";

const GAMES: {
  id: GameId;
  name: string;
  href: string;
  rtp: string;
  desc: string;
}[] = [
  {
    id: "mines",
    name: "Mines",
    href: "/games/mines",
    rtp: "99.0% RTP",
    desc: "Uncover diamonds, dodge hidden mines, cash out anytime.",
  },
  {
    id: "crash",
    name: "Crash",
    href: "/games/crash",
    rtp: "99.0% RTP",
    desc: "Ride the rising rocket multiplier and eject before crash.",
  },
  {
    id: "dice",
    name: "Dice",
    href: "/games/dice",
    rtp: "99.0% RTP",
    desc: "Classic high-speed roll under/over with custom win chance.",
  },
  {
    id: "plinko",
    name: "Plinko",
    href: "/games/plinko",
    rtp: "99.0% RTP",
    desc: "Drop balls down the peg pyramid for up to 1,000× payouts.",
  },
  {
    id: "limbo",
    name: "Limbo",
    href: "/games/limbo",
    rtp: "99.0% RTP",
    desc: "Set any target multiplier up to 1,000,000× and launch.",
  },
  {
    id: "tower",
    name: "Tower",
    href: "/games/tower",
    rtp: "99.0% RTP",
    desc: "Climb 9 floors across 5 difficulty modes and cash out anytime.",
  },
  {
    id: "cups",
    name: "Cups",
    href: "/games/cups",
    rtp: "99.0% RTP",
    desc: "Track the gold ball under 3 shuffling glasses and pick the winner.",
  },
  {
    id: "wheel",
    name: "Wheel",
    href: "/games/wheel",
    rtp: "99.0% RTP",
    desc: "Spin the luxury prize wheel for up to 49.50× instant payouts.",
  },
];

export default function HomePage() {
  const { myBets, allBets } = useNyxon();

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#16161c] via-[#101014] to-[#09090b] border border-[#e5b84b]/20 p-6 sm:p-10">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-[#e5b84b]/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e5b84b]/10 border border-[#e5b84b]/30 text-xs font-semibold text-[#e5b84b]">
            <Sparkles className="w-3.5 h-3.5" />
            Nyxon Originals • 99% RTP
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
            Private Vault{" "}
            <span className="bg-gradient-to-r from-[#FCE38A] via-[#E5B84B] to-[#C8962E] bg-clip-text text-transparent">
              Zero-Lag
            </span>{" "}
            Gaming.
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Engineered for instant responsiveness and cryptographic transparency. Launch{" "}
            <strong className="text-white">Mines</strong>,{" "}
            <strong className="text-white">Crash</strong>, or any Nyxon Original in demo
            mode right now.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/games/mines"
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Mines Now
            </Link>
            <Link
              href="/about"
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1e1e26] hover:bg-[#262630] border border-white/[0.06] text-white font-semibold text-sm transition"
            >
              How Fairness Works
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Platform Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: Zap,
            title: "Instant Execution",
            desc: "Sub-millisecond UI response & Web Audio studio feedback.",
          },
          {
            icon: ShieldCheck,
            title: "Provably Fair",
            desc: "Every round uses HMAC-SHA256 Server + Client seeds.",
          },
          {
            icon: Sparkles,
            title: "1% House Edge",
            desc: "Transparent 99% RTP across all Nyxon Originals.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-[#101014] border border-white/[0.06] rounded-2xl p-4 flex items-start gap-3.5"
            >
              <div className="p-2.5 rounded-xl bg-[#16161c] border border-[#e5b84b]/20 text-[#e5b84b]">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Games Section with High-CTR Thumbnails */}
      <section id="games" className="space-y-4 scroll-mt-20">
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">Games</h2>
          <p className="text-xs text-zinc-400">
            Select a game to launch its dedicated arena
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAMES.map((game) => (
            <Link
              key={game.id}
              href={game.href}
              onClick={() => sound.playClick()}
              className="group block"
            >
              <motion.div
                whileHover={{ y: -4 }}
                className="h-full rounded-2xl border border-white/[0.08] hover:border-[#e5b84b] bg-[#101014] overflow-hidden flex flex-col justify-between shadow-lg hover:shadow-[0_0_28px_rgba(229,184,75,0.14)] transition-all"
              >
                {/* High-CTR Generated 3D Thumbnail */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.06] bg-[#09090b]">
                  {game.id === "wheel" ? (
                    <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
                      <GameThumbnail id="wheel" />
                    </div>
                  ) : (
                    <img
                      src={`/thumbnails/${game.id}.jpg`}
                      alt={`${game.name} game thumbnail`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101014]/70 via-transparent to-transparent" />
                  <span className="absolute top-2.5 right-2.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#e5b84b] text-[#09090b] shadow">
                    LIVE
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-white group-hover:text-[#e5b84b] transition-colors">
                      {game.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      {game.desc}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                    <span className="text-zinc-500 font-medium">{game.rtp}</span>
                    <span className="font-bold text-[#e5b84b] flex items-center gap-1">
                      Play <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </section>

      <LiveBetsTable myBets={myBets} allBets={allBets} />
    </div>
  );
}
