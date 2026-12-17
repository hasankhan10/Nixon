"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  ArrowLeftRight,
  Dices,
} from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  DiceMode,
  generateDiceRoll,
  calcDiceMultiplier,
  calcWinChanceFromMultiplier,
  isDiceWin,
} from "@/lib/dice";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface DiceGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

interface RollHistoryItem {
  id: string;
  roll: number;
  won: boolean;
}

export default function DiceGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: DiceGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [winChance, setWinChance] = useState(49.5);
  const [mode, setMode] = useState<DiceMode>("under");
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<RollHistoryItem[]>([]);
  const [muted, setMuted] = useState(false);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const multiplier = calcDiceMultiplier(winChance);
  const target = mode === "under" ? winChance : +(100 - winChance).toFixed(2);
  const profitOnWin = +(parsedBet * multiplier - parsedBet).toFixed(2);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const adjustBet = (factor: number) => {
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const handleRoll = useCallback(async () => {
    if (rolling) return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    setRolling(true);
    sound.playBet();

    const roll = await generateDiceRoll(serverSeed, clientSeed, nonce);
    const won = isDiceWin(roll, winChance, mode);
    const payout = won ? +(parsedBet * multiplier).toFixed(2) : 0;

    setBalance((prev) => +(prev - parsedBet + payout).toFixed(2));
    setLastRoll(roll);
    setLastWon(won);
    setHistory((prev) => [{ id: crypto.randomUUID(), roll, won }, ...prev].slice(0, 12));

    if (won) {
      sound.playDiamond(3);
    } else {
      sound.playMine();
    }

    onRoundComplete({
      id: crypto.randomUUID(),
      game: "Dice",
      user: "You (Demo)",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      betAmount: parsedBet,
      multiplier: won ? multiplier : 0,
      payout,
      won,
    });

    setRolling(false);
  }, [
    rolling,
    parsedBet,
    balance,
    serverSeed,
    clientSeed,
    nonce,
    winChance,
    mode,
    multiplier,
    setBalance,
    onOpenWallet,
    onRoundComplete,
  ]);

  return (
    <div className="bg-[#101014] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr]">
        {/* Left Control Panel */}
        <div className="bg-[#16161c] p-5 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
          <div className="space-y-4">
            {/* Bet Amount */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Bet Amount</span>
                <span className="tabular-nums text-white/60">
                  Max: ₹{formatCurrency(balance)}
                </span>
              </div>
              <div className="flex items-center bg-[#09090b] border border-white/[0.08] rounded-xl p-1 focus-within:border-[#e5b84b]/60 transition-colors">
                <span className="pl-3 pr-1 text-sm font-semibold text-[#e5b84b]">₹</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={betInput}
                  onChange={(e) => setBetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2"
                />
                <div className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    onClick={() => adjustBet(0.5)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition cursor-pointer"
                  >
                    ½
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustBet(2)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition cursor-pointer"
                  >
                    2×
                  </button>
                </div>
              </div>
            </div>

            {/* Profit on Win */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">
                Profit on Win
              </div>
              <div className="bg-[#09090b] border border-white/[0.06] rounded-xl px-3 py-2.5 text-sm font-bold text-[#00e701] tabular-nums">
                +₹{formatCurrency(Math.max(0, profitOnWin))}
              </div>
            </div>

            {/* Quick Win Chance Presets */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">
                Quick Chance
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 25, 49.5, 75].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setWinChance(pct);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums transition cursor-pointer ${
                      winChance === pct
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleRoll}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer"
            >
              {parsedBet > balance ? "Top Up Demo Balance" : "Roll Dice"}
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right Dice Stage */}
        <div className="relative p-5 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[440px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.06),_transparent_55%)]">
          {/* Roll History Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 min-h-[32px]">
            {history.length === 0 ? (
              <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                <Dices className="w-3.5 h-3.5 text-[#e5b84b]" />
                Recent rolls will appear here
              </span>
            ) : (
              history.map((item) => (
                <span
                  key={item.id}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums border ${
                    item.won
                      ? "bg-[#00e701]/15 text-[#00e701] border-[#00e701]/30"
                      : "bg-white/[0.04] text-zinc-400 border-white/[0.06]"
                  }`}
                >
                  {item.roll.toFixed(2)}
                </span>
              ))
            )}
          </div>

          {/* Interactive Arrow Slider & Result Marker */}
          <div className="my-auto py-8 space-y-8">
            <div className="relative pt-12 pb-6 px-2">
              {/* Animated Result Arrow Badge */}
              <AnimatePresence>
                {lastRoll !== null && (
                  <motion.div
                    key={history[0]?.id ?? "marker"}
                    initial={{ scale: 0.7, opacity: 0, y: 8 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 460, damping: 22 }}
                    style={{ left: `${Math.min(96, Math.max(4, lastRoll))}%` }}
                    className="absolute top-0 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
                  >
                    <div
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold tabular-nums shadow-xl border ${
                        lastWon
                          ? "bg-[#00e701] text-[#05130a] border-[#1fff20] shadow-[0_0_18px_rgba(0,231,1,0.45)]"
                          : "bg-[#ff3b5c] text-white border-[#ff6b81] shadow-[0_0_18px_rgba(255,59,92,0.45)]"
                      }`}
                    >
                      {lastRoll.toFixed(2)}
                    </div>
                    <div
                      className={`w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent ${
                        lastWon ? "border-t-[#00e701]" : "border-t-[#ff3b5c]"
                      }`}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Metallic Bevel Rail + Custom Gold Arrow Thumb */}
              <div className="relative flex items-center h-9 group">
                {/* Outer Rail */}
                <div className="relative w-full h-4 rounded-full bg-[#16161c] border border-white/[0.1] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] overflow-hidden p-0.5">
                  <div className="relative w-full h-full rounded-full overflow-hidden bg-[#ff3b5c]/25">
                    {mode === "under" ? (
                      <div
                        style={{ width: `${winChance}%` }}
                        className="h-full bg-gradient-to-r from-[#10b981] to-[#00e701] shadow-[0_0_12px_rgba(0,231,1,0.4)] transition-all duration-75"
                      />
                    ) : (
                      <div
                        style={{ width: `${winChance}%`, marginLeft: `${100 - winChance}%` }}
                        className="h-full bg-gradient-to-r from-[#00e701] to-[#10b981] shadow-[0_0_12px_rgba(0,231,1,0.4)] transition-all duration-75"
                      />
                    )}
                  </div>
                </div>

                {/* Custom Liquid-Gold Double-Arrow Handle */}
                <div
                  style={{ left: `${target}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 z-10 flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-b from-[#FCE38A] via-[#E5B84B] to-[#B8861B] border border-[#FFF3C4]/60 shadow-[0_4px_18px_rgba(229,184,75,0.45)] group-hover:scale-110 group-active:scale-95 transition-transform duration-150"
                >
                  <div className="flex items-center gap-1 text-[#09090b]">
                    <span className="w-0 h-0 border-y-[4px] border-r-[5px] border-y-transparent border-r-[#09090b]" />
                    <span className="w-[1.5px] h-3.5 bg-[#09090b]/40 rounded-full" />
                    <span className="w-0 h-0 border-y-[4px] border-l-[5px] border-y-transparent border-l-[#09090b]" />
                  </div>
                </div>

                {/* Native Range Input for 60fps Mouse, Touch & Keyboard Control */}
                <input
                  type="range"
                  min={2}
                  max={98}
                  step={0.5}
                  value={target}
                  onChange={(e) => {
                    sound.playSlider();
                    const val = Number(e.target.value);
                    setWinChance(mode === "under" ? val : +(100 - val).toFixed(2));
                  }}
                  aria-label="Dice target slider"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-grab active:cursor-grabbing z-20"
                />
              </div>

              {/* Scale Ticks */}
              <div className="flex justify-between text-[11px] font-mono text-zinc-500 mt-3 px-0.5">
                {[0, 25, 50, 75, 100].map((tick) => (
                  <div key={tick} className="flex flex-col items-center gap-1">
                    <span className="w-px h-1.5 bg-white/15" />
                    <span>{tick}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Parameter Cards: Multiplier | Roll Over/Under | Win Chance */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#16161c] border border-white/[0.06] rounded-2xl p-4">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Multiplier
                </label>
                <div className="flex items-center bg-[#09090b] border border-white/[0.06] rounded-xl px-3 py-2">
                  <input
                    type="number"
                    min="1.01"
                    max="99"
                    step="0.05"
                    value={multiplier}
                    onChange={(e) =>
                      setWinChance(calcWinChanceFromMultiplier(Number(e.target.value) || 2))
                    }
                    className="w-full bg-transparent text-sm font-bold text-white tabular-nums outline-none"
                  />
                  <span className="text-xs font-bold text-[#e5b84b]">×</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  {mode === "under" ? "Roll Under" : "Roll Over"}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMode((m) => (m === "under" ? "over" : "under"));
                  }}
                  className="w-full flex items-center justify-between bg-[#09090b] hover:bg-[#1e1e26] border border-white/[0.06] rounded-xl px-3 py-2 text-sm font-bold text-white tabular-nums transition cursor-pointer"
                >
                  <span>{target.toFixed(2)}</span>
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#e5b84b]" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Win Chance
                </label>
                <div className="flex items-center bg-[#09090b] border border-white/[0.06] rounded-xl px-3 py-2">
                  <input
                    type="number"
                    min="1"
                    max="98"
                    step="0.5"
                    value={winChance}
                    onChange={(e) =>
                      setWinChance(Math.min(98, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="w-full bg-transparent text-sm font-bold text-white tabular-nums outline-none"
                  />
                  <span className="text-xs font-bold text-zinc-400">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Stage Toolbar */}
          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="p-2 rounded-lg bg-[#16161c] hover:bg-[#1e1e26] text-[#b1bad3] hover:text-white transition cursor-pointer"
                title={muted ? "Unmute sound" : "Mute sound"}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="text-[11px] text-zinc-500">Nyxon Originals</span>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenFairness();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16161c] hover:bg-[#1e1e26] text-xs font-medium text-[#b1bad3] hover:text-white transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#e5b84b]" />
              Fairness
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
