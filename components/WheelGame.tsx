"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Volume2, VolumeX, ShieldCheck, CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  WheelRisk,
  WheelSegments,
  getWheelSegments,
  generateWheelSpin,
} from "@/lib/wheel";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface WheelGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

export default function WheelGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: WheelGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [risk, setRisk] = useState<WheelRisk>("medium");
  const [segments, setSegments] = useState<WheelSegments>(20);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<{ mult: number; payout: number } | null>(null);
  const [history, setHistory] = useState<{ id: string; mult: number }[]>([]);
  const [winToast, setWinToast] = useState<{
    id: string;
    mult: number;
    payout: number;
    profit: number;
  } | null>(null);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Rotational physics refs
  const angleRef = useRef<number>(0); // radians
  const startAngleRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(0);
  const spinStartRef = useRef<number>(0);
  const spinDurationRef = useRef<number>(3400);
  const spinningRef = useRef<boolean>(false);
  const lastPegIndexRef = useRef<number>(0);
  const flapperKickRef = useRef<number>(0);
  const pendingWinRef = useRef<{ mult: number; bet: number } | null>(null);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const segmentList = useMemo(() => getWheelSegments(risk, segments), [risk, segments]);
  const maxMultiplier = useMemo(() => Math.max(...segmentList), [segmentList]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const adjustBet = (factor: number) => {
    if (spinning) return;
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const handleSpin = useCallback(async () => {
    if (spinningRef.current) return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    sound.playBet();
    setBalance((prev) => +(prev - parsedBet).toFixed(2));
    setSpinning(true);
    spinningRef.current = true;
    setLastResult(null);

    const { segmentIndex, subOffset } = await generateWheelSpin(
      serverSeed,
      clientSeed,
      nonce,
      segments
    );

    const mult = segmentList[segmentIndex] ?? 0;
    const segAngle = (Math.PI * 2) / segments;

    // Top pointer is at -Math.PI / 2. Segment i center is at angle + (i + 0.5)*segAngle.
    // We want: angle + (segmentIndex + 0.5 + subOffset)*segAngle === -Math.PI / 2 (mod 2pi)
    const desiredMod =
      ((-Math.PI / 2 - (segmentIndex + 0.5 + subOffset) * segAngle) % (Math.PI * 2) +
        Math.PI * 2) %
      (Math.PI * 2);
    const currentMod =
      ((angleRef.current % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const deltaMod = (desiredMod - currentMod + Math.PI * 2) % (Math.PI * 2);

    const extraTurns = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
    startAngleRef.current = angleRef.current;
    targetAngleRef.current = angleRef.current + extraTurns + deltaMod;
    spinStartRef.current = performance.now();
    spinDurationRef.current = 3300;
    lastPegIndexRef.current = Math.floor(angleRef.current / segAngle);
    pendingWinRef.current = { mult, bet: parsedBet };
  }, [
    parsedBet,
    balance,
    serverSeed,
    clientSeed,
    nonce,
    segments,
    segmentList,
    setBalance,
    onOpenWallet,
  ]);

  useEffect(() => {
    const render = (now: number) => {
      // Update physics if spinning
      const segAngle = (Math.PI * 2) / segments;

      if (spinningRef.current) {
        const elapsed = now - spinStartRef.current;
        const t = Math.min(1, elapsed / spinDurationRef.current);
        // Quintic ease-out for realistic heavy wheel friction deceleration
        const eased = 1 - Math.pow(1 - t, 4.2);
        angleRef.current =
          startAngleRef.current +
          (targetAngleRef.current - startAngleRef.current) * eased;

        // Detect peg passing the top pointer
        const pegIdx = Math.floor(angleRef.current / segAngle);
        if (pegIdx !== lastPegIndexRef.current) {
          lastPegIndexRef.current = pegIdx;
          flapperKickRef.current = 0.42; // kick flapper in radians
          sound.playSlider();
        }

        if (t >= 1) {
          spinningRef.current = false;
          setSpinning(false);
          const pending = pendingWinRef.current;
          if (pending) {
            const payout = +(pending.bet * pending.mult).toFixed(2);
            if (payout > 0) {
              setBalance((prev) => +(prev + payout).toFixed(2));
              const toastId = crypto.randomUUID();
              setWinToast({
                id: toastId,
                mult: pending.mult,
                payout,
                profit: +(payout - pending.bet).toFixed(2),
              });
              setTimeout(() => {
                setWinToast((cur) => (cur?.id === toastId ? null : cur));
              }, 3500);
            }
            setLastResult({ mult: pending.mult, payout });
            setHistory((prev) =>
              [{ id: crypto.randomUUID(), mult: pending.mult }, ...prev].slice(0, 10)
            );

            if (pending.mult >= 3) {
              sound.playCashout();
              confetti({
                particleCount: 45,
                spread: 60,
                origin: { y: 0.6 },
                colors: ["#00e701", "#e5b84b", "#f5d061", "#ffffff"],
              });
            } else if (pending.mult > 0) {
              sound.playDiamond(2);
            } else {
              sound.playMine();
            }

            onRoundComplete({
              id: crypto.randomUUID(),
              game: `Wheel (${segments})`,
              user: "You (Demo)",
              time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              }),
              betAmount: pending.bet,
              multiplier: pending.mult,
              payout,
              won: pending.mult > 0,
            });
            pendingWinRef.current = null;
          }
        }
      }

      // Spring flapper back to 0
      flapperKickRef.current *= 0.82;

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
          const cy = h / 2 + 8;
          const radius = Math.min(w, h) * 0.41;

          // Outer ambient glow
          const glow = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius * 1.15);
          glow.addColorStop(0, "rgba(229, 184, 75, 0.14)");
          glow.addColorStop(1, "rgba(229, 184, 75, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
          ctx.fill();

          // Draw wheel segments
          const angle = angleRef.current;
          for (let i = 0; i < segments; i++) {
            const start = angle + i * segAngle;
            const end = start + segAngle;
            const mult = segmentList[i];

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, radius, start, end);
            ctx.closePath();

            if (mult >= 9) {
              ctx.fillStyle = "#ff3b5c";
            } else if (mult >= 2) {
              ctx.fillStyle = "#e5b84b";
            } else if (mult > 0) {
              ctx.fillStyle = "#10b981";
            } else {
              ctx.fillStyle = i % 2 === 0 ? "#181820" : "#22222c";
            }
            ctx.fill();
            ctx.strokeStyle = "rgba(9, 9, 11, 0.85)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Segment label on inner ring (for <= 30 segments or winning/non-zero)
            if (segments <= 30 || mult > 0) {
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(start + segAngle / 2);
              ctx.fillStyle = mult >= 2 && mult < 9 ? "#09090b" : "#ffffff";
              ctx.font = `800 ${segments >= 40 ? 9 : 11}px var(--font-jetbrains), monospace`;
              ctx.textAlign = "right";
              ctx.textBaseline = "middle";
              ctx.fillText(`${mult}×`, radius - 14, 0);
              ctx.restore();
            }
          }

          // Outer Metallic Gold Bezel + Peg Pins
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
          ctx.strokeStyle = "#e5b84b";
          ctx.lineWidth = 6;
          ctx.stroke();

          for (let i = 0; i < segments; i++) {
            const pAngle = angle + i * segAngle;
            const px = cx + Math.cos(pAngle) * (radius + 3);
            const py = cy + Math.sin(pAngle) * (radius + 3);
            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = "#fff3c4";
            ctx.fill();
          }

          // Center Obsidian & Gold Hub
          ctx.beginPath();
          ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
          ctx.fillStyle = "#09090b";
          ctx.fill();
          ctx.strokeStyle = "#e5b84b";
          ctx.lineWidth = 3;
          ctx.stroke();

          // Center Multiplier Readout
          ctx.fillStyle = lastResult
            ? lastResult.mult > 0
              ? "#00e701"
              : "#ff3b5c"
            : "#e5b84b";
          ctx.font = `900 ${Math.max(14, Math.floor(radius * 0.13))}px var(--font-sora), sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(
            lastResult ? `${lastResult.mult.toFixed(2)}×` : "NYXON",
            cx,
            cy
          );

          // Top Spring-Loaded Gold Flapper Pointer
          ctx.save();
          ctx.translate(cx, cy - radius - 10);
          ctx.rotate(-flapperKickRef.current);
          ctx.beginPath();
          ctx.moveTo(0, 22);
          ctx.lineTo(-10, -6);
          ctx.lineTo(10, -6);
          ctx.closePath();
          ctx.fillStyle = "#f5d061";
          ctx.shadowColor = "rgba(229, 184, 75, 0.7)";
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.strokeStyle = "#09090b";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();

          ctx.restore();
        }
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [segments, segmentList, lastResult, setBalance, onRoundComplete]);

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
                  disabled={spinning}
                  value={betInput}
                  onChange={(e) => setBetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2 disabled:opacity-60"
                />
                <div className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => adjustBet(0.5)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    ½
                  </button>
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => adjustBet(2)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    2×
                  </button>
                </div>
              </div>
            </div>

            {/* Risk */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">Risk</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["low", "medium", "high"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      sound.playClick();
                      setRisk(r);
                      setLastResult(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold capitalize transition cursor-pointer disabled:opacity-40 ${
                      risk === r
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Segments */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">Segments</div>
              <div className="grid grid-cols-4 gap-1.5">
                {([10, 20, 30, 50] as const).map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      sound.playClick();
                      setSegments(seg);
                      setLastResult(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold tabular-nums transition cursor-pointer disabled:opacity-40 ${
                      segments === seg
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {seg}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Win Preview */}
            <div className="bg-[#09090b] border border-white/[0.06] rounded-xl p-3 flex items-center justify-between text-xs">
              <span className="text-[#b1bad3]">Max Jackpot</span>
              <span className="font-bold text-[#e5b84b] tabular-nums">
                {maxMultiplier.toFixed(2)}× (₹{formatCurrency(+(parsedBet * maxMultiplier).toFixed(2))})
              </span>
            </div>

            <button
              type="button"
              disabled={spinning}
              onClick={handleSpin}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer disabled:opacity-50"
            >
              {spinning
                ? "Spinning..."
                : parsedBet > balance
                ? "Top Up Demo Balance"
                : "Spin Wheel"}
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right Wheel Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[420px] sm:min-h-[500px] bg-[radial-gradient(circle_at_center,_rgba(229,184,75,0.07),_transparent_60%)]">
          {/* Premium Win Notification Toast */}
          <AnimatePresence>
            {winToast && (
              <motion.div
                key={winToast.id}
                initial={{ opacity: 0, y: -16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 420, damping: 26 }}
                className="fixed top-20 right-4 sm:right-6 z-50 flex items-center gap-3 bg-[#101014]/95 backdrop-blur-xl border border-[#00e701]/50 rounded-2xl px-4 py-3 shadow-[0_12px_40px_rgba(0,231,1,0.22)]"
              >
                <div className="w-9 h-9 rounded-xl bg-[#00e701]/15 border border-[#00e701]/40 flex items-center justify-center text-[#00e701] shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#00e701]">
                    Credited @ {winToast.mult.toFixed(2)}×
                  </div>
                  <div className="text-sm font-extrabold text-white tabular-nums">
                    +₹{formatCurrency(winToast.payout)}{" "}
                    <span className="text-xs font-semibold text-zinc-400">
                      (Net +₹{formatCurrency(Math.max(0, winToast.profit))})
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* History Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 min-h-[30px]">
            {history.map((item) => (
              <span
                key={item.id}
                className={`shrink-0 px-2.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
                  item.mult >= 3
                    ? "bg-[#00e701]/15 text-[#00e701] border-[#00e701]/30"
                    : item.mult > 0
                    ? "bg-[#e5b84b]/15 text-[#e5b84b] border-[#e5b84b]/30"
                    : "bg-white/[0.04] text-zinc-400 border-white/[0.06]"
                }`}
              >
                {item.mult.toFixed(2)}×
              </span>
            ))}
          </div>

          {/* 60fps Wheel Canvas */}
          <div className="relative flex-1 min-h-[310px] sm:min-h-[380px] w-full">
            <canvas ref={canvasRef} className="w-full h-full block" />
          </div>

          {/* Bottom Stage Toolbar */}
          <div className="mt-2 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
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
