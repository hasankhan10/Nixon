"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { Volume2, VolumeX, ShieldCheck, Rocket } from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import { generateLimboResult, calcLimboWinChance } from "@/lib/limbo";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface LimboGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

interface Particle {
  angle: number;
  dist: number;
  speed: number;
  size: number;
}

interface HistoryItem {
  id: string;
  result: number;
  won: boolean;
}

export default function LimboGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: LimboGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [targetInput, setTargetInput] = useState("2.00");
  const [displayMult, setDisplayMult] = useState<number | null>(null);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwaveRef = useRef<{ alpha: number; radius: number; color: string } | null>(null);
  const speedBoostRef = useRef<number>(1);
  const rafRef = useRef<number | null>(null);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const parsedTarget = Math.max(1.01, Math.min(1000000, parseFloat(targetInput) || 2.0));
  const winChance = calcLimboWinChance(parsedTarget);
  const profitOnWin = +(parsedBet * parsedTarget - parsedBet).toFixed(2);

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

  // Ambient 60fps radial warp canvas + win/loss shockwave
  useEffect(() => {
    particlesRef.current = Array.from({ length: 48 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: Math.random() * 240,
      speed: 0.4 + Math.random() * 1.1,
      size: 1 + Math.random() * 1.8,
    }));

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(1, Math.floor(rect.width));
          const h = Math.max(1, Math.floor(rect.height));

          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, w, h);

          const cx = w / 2;
          const cy = h / 2;
          const maxR = Math.hypot(cx, cy);

          speedBoostRef.current += (1 - speedBoostRef.current) * 0.08;

          for (const p of particlesRef.current) {
            p.dist += p.speed * speedBoostRef.current;
            if (p.dist > maxR) {
              p.dist = 18;
              p.angle = Math.random() * Math.PI * 2;
            }
            const x = cx + Math.cos(p.angle) * p.dist;
            const y = cy + Math.sin(p.angle) * p.dist;
            const alpha = Math.min(0.55, (p.dist / maxR) * 0.65);

            ctx.beginPath();
            ctx.arc(x, y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(229, 184, 75, ${alpha})`;
            ctx.fill();
          }

          if (shockwaveRef.current) {
            const sw = shockwaveRef.current;
            sw.radius += 11;
            sw.alpha -= 0.035;
            if (sw.alpha <= 0) {
              shockwaveRef.current = null;
            } else {
              ctx.beginPath();
              ctx.arc(cx, cy, sw.radius, 0, Math.PI * 2);
              ctx.strokeStyle = sw.color;
              ctx.globalAlpha = sw.alpha;
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.globalAlpha = 1;
            }
          }

          ctx.restore();
        }
      }
      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePlay = useCallback(async () => {
    if (rolling) return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    setRolling(true);
    sound.playBet();
    speedBoostRef.current = 7.5;

    const result = await generateLimboResult(serverSeed, clientSeed, nonce);
    const won = result >= parsedTarget;
    const payout = won ? +(parsedBet * parsedTarget).toFixed(2) : 0;

    setBalance((prev) => +(prev - parsedBet).toFixed(2));

    // Smooth 240ms cubic-out number roll
    const startVal = 1.0;
    const animStart = performance.now();
    const duration = 240;

    const step = (now: number) => {
      const p = Math.min(1, (now - animStart) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = startVal + (result - startVal) * eased;
      setDisplayMult(p < 1 ? current : result);

      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setLastWon(won);
        setHistory((prev) =>
          [{ id: crypto.randomUUID(), result, won }, ...prev].slice(0, 10)
        );
        shockwaveRef.current = {
          alpha: 0.9,
          radius: 28,
          color: won ? "#00e701" : "#ff3b5c",
        };

        if (won) {
          setBalance((prev) => +(prev + payout).toFixed(2));
          if (parsedTarget >= 5) {
            sound.playCashout();
            confetti({
              particleCount: 40,
              spread: 60,
              origin: { y: 0.6 },
              colors: ["#00e701", "#e5b84b", "#f5d061", "#ffffff"],
            });
          } else {
            sound.playDiamond(3);
          }
        } else {
          sound.playMine();
        }

        onRoundComplete({
          id: crypto.randomUUID(),
          game: "Limbo",
          user: "You (Demo)",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          betAmount: parsedBet,
          multiplier: won ? parsedTarget : 0,
          payout,
          won,
        });
        setRolling(false);
      }
    };

    requestAnimationFrame(step);
  }, [
    rolling,
    parsedBet,
    balance,
    serverSeed,
    clientSeed,
    nonce,
    parsedTarget,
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

            {/* Target Multiplier */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Target Multiplier</span>
                <span className="tabular-nums text-[#e5b84b] font-semibold">
                  {winChance}% Chance
                </span>
              </div>
              <div className="flex items-center bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 focus-within:border-[#e5b84b]/60 transition-colors">
                <input
                  type="number"
                  min="1.01"
                  max="1000000"
                  step="0.1"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-bold text-white tabular-nums outline-none"
                />
                <span className="text-xs font-bold text-[#e5b84b]">×</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {["1.50", "2.00", "5.00", "10.0", "100"].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setTargetInput(val);
                    }}
                    className="py-1.5 rounded-lg bg-[#09090b] hover:bg-[#1e1e26] text-[11px] font-semibold text-zinc-400 hover:text-white tabular-nums transition cursor-pointer"
                  >
                    {val}×
                  </button>
                ))}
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

            <button
              type="button"
              onClick={handlePlay}
              disabled={rolling}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer disabled:opacity-60"
            >
              {parsedBet > balance ? "Top Up Demo Balance" : "Bet"}
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right Limbo Canvas Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[380px] sm:min-h-[460px] bg-[radial-gradient(circle_at_center,_rgba(229,184,75,0.07),_transparent_60%)]">
          {/* History Pills */}
          <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-2 min-h-[32px]">
            {history.length === 0 ? (
              <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                <Rocket className="w-3.5 h-3.5 text-[#e5b84b]" />
                Recent Limbo results will appear here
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
                  {item.result.toFixed(2)}×
                </span>
              ))
            )}
          </div>

          {/* Warp Canvas + Massive Center Multiplier */}
          <div className="relative flex-1 min-h-[260px] sm:min-h-[320px] w-full flex items-center justify-center">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

            <motion.div
              key={history[0]?.id ?? "idle"}
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="relative z-10 text-center space-y-2 pointer-events-none"
            >
              <div
                className={`font-display text-5xl sm:text-7xl font-black tabular-nums tracking-tight ${
                  displayMult === null
                    ? "text-white/90"
                    : rolling
                    ? "text-white"
                    : lastWon
                    ? "text-[#00e701] drop-shadow-[0_0_24px_rgba(0,231,1,0.45)]"
                    : "text-[#ff3b5c] drop-shadow-[0_0_24px_rgba(255,59,92,0.4)]"
                }`}
              >
                {displayMult === null ? "1.00×" : `${displayMult.toFixed(2)}×`}
              </div>

              <div className="text-xs font-semibold text-zinc-400">
                Target:{" "}
                <span className="text-[#e5b84b] tabular-nums">
                  {parsedTarget.toFixed(2)}×
                </span>
                {lastWon !== null && !rolling && (
                  <span className={`ml-2 font-bold ${lastWon ? "text-[#00e701]" : "text-[#ff3b5c]"}`}>
                    {lastWon ? "• WIN" : "• MISS"}
                  </span>
                )}
              </div>
            </motion.div>
          </div>

          {/* Bottom Stage Toolbar */}
          <div className="relative z-10 mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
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
