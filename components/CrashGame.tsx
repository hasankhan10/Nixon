"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Volume2, VolumeX, ShieldCheck, TrendingUp, CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  generateCrashPoint,
  multiplierAtTime,
  timeForMultiplier,
} from "@/lib/crash";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface CrashGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

type CrashPhase = "idle" | "flying" | "cashed_out" | "crashed";

const INITIAL_HISTORY = [2.41, 1.18, 6.85, 1.92, 1.0, 3.47, 12.4, 1.63];

export default function CrashGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: CrashGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [autoCashoutInput, setAutoCashoutInput] = useState("2.00");
  const [autoCashoutEnabled, setAutoCashoutEnabled] = useState(false);

  const [phase, setPhase] = useState<CrashPhase>("idle");
  const [displayMult, setDisplayMult] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(1.0);
  const [cashedOutAt, setCashedOutAt] = useState<number | null>(null);
  const [activeBet, setActiveBet] = useState(0);
  const [history, setHistory] = useState<number[]>(INITIAL_HISTORY);
  const [cashoutToast, setCashoutToast] = useState<{
    id: string;
    mult: number;
    payout: number;
    profit: number;
  } | null>(null);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const phaseRef = useRef<CrashPhase>("idle");
  const crashPointRef = useRef<number>(1.0);
  const cashedOutRef = useRef<number | null>(null);
  const activeBetRef = useRef<number>(0);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const parsedAuto = Math.max(1.01, parseFloat(autoCashoutInput) || 2.0);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const adjustBet = (factor: number) => {
    if (phase === "flying") return;
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const drawCurve = useCallback(
    (elapsedSec: number, mult: number, currentPhase: CrashPhase) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const padL = 44;
      const padR = 20;
      const padT = 20;
      const padB = 28;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;

      const maxTime = Math.max(6, elapsedSec * 1.15);
      const maxMult = Math.max(2.0, mult * 1.18);

      // Subtle horizontal grid lines & Y-axis labels
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fillStyle = "rgba(177, 186, 211, 0.55)";
      ctx.font = "600 11px var(--font-jetbrains), monospace";
      ctx.lineWidth = 1;

      const steps = 4;
      for (let i = 0; i <= steps; i++) {
        const y = padT + plotH - (i / steps) * plotH;
        const val = 1 + ((maxMult - 1) * i) / steps;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(width - padR, y);
        ctx.stroke();
        ctx.fillText(`${val.toFixed(1)}×`, 4, y + 4);
      }

      if (elapsedSec <= 0 && currentPhase === "idle") {
        ctx.restore();
        return;
      }

      // Build curve points
      const samples = 64;
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i <= samples; i++) {
        const t = (elapsedSec * i) / samples;
        const m = multiplierAtTime(t);
        const x = padL + (t / maxTime) * plotW;
        const y = padT + plotH - ((m - 1) / (maxMult - 1)) * plotH;
        pts.push({ x, y });
      }

      const strokeColor =
        currentPhase === "crashed"
          ? "#ff3b5c"
          : currentPhase === "cashed_out"
          ? "#00e701"
          : "#e5b84b";

      // Area gradient fill
      const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      if (currentPhase === "crashed") {
        areaGrad.addColorStop(0, "rgba(255, 59, 92, 0.28)");
        areaGrad.addColorStop(1, "rgba(255, 59, 92, 0.0)");
      } else if (currentPhase === "cashed_out") {
        areaGrad.addColorStop(0, "rgba(0, 231, 1, 0.26)");
        areaGrad.addColorStop(1, "rgba(0, 231, 1, 0.0)");
      } else {
        areaGrad.addColorStop(0, "rgba(229, 184, 75, 0.28)");
        areaGrad.addColorStop(1, "rgba(229, 184, 75, 0.0)");
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, padT + plotH);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Main glowing curve
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Leading Rocket angled along the curve tangent
      const tip = pts[pts.length - 1];
      const prevPt = pts[Math.max(0, pts.length - 3)];
      const angle = Math.atan2(tip.y - prevPt.y, tip.x - prevPt.x);

      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(angle);

      if (currentPhase !== "crashed") {
        // Flickering thruster flame
        const flameLen = 11 + Math.sin(performance.now() * 0.04) * 3.5;
        const flameGrad = ctx.createLinearGradient(-8, 0, -8 - flameLen, 0);
        flameGrad.addColorStop(0, "#ffffff");
        flameGrad.addColorStop(0.4, currentPhase === "cashed_out" ? "#00e701" : "#f5d061");
        flameGrad.addColorStop(1, "rgba(255, 100, 0, 0)");

        ctx.beginPath();
        ctx.moveTo(-8, -3.5);
        ctx.lineTo(-8 - flameLen, 0);
        ctx.lineTo(-8, 3.5);
        ctx.closePath();
        ctx.fillStyle = flameGrad;
        ctx.fill();
      }

      // Rocket fins
      ctx.fillStyle = currentPhase === "crashed" ? "#ff3b5c" : "#e5b84b";
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-11, -8);
      ctx.lineTo(-3, -4);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(-11, 8);
      ctx.lineTo(-3, 4);
      ctx.closePath();
      ctx.fill();

      // Rocket fuselage + nose cone
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.quadraticCurveTo(5, -5.5, -8, -4.5);
      ctx.lineTo(-8, 4.5);
      ctx.quadraticCurveTo(5, 5.5, 12, 0);
      ctx.closePath();
      ctx.fillStyle = currentPhase === "crashed" ? "#ff3b5c" : "#fafafa";
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Cockpit window
      ctx.beginPath();
      ctx.arc(2.5, 0, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = currentPhase === "cashed_out" ? "#00e701" : "#09090b";
      ctx.fill();

      ctx.restore();

      ctx.restore();
    },
    []
  );

  const performCashout = useCallback(
    (mult: number) => {
      if (phaseRef.current !== "flying" || cashedOutRef.current !== null) return;
      const clampedMult = Math.floor(mult * 100) / 100;
      const payout = +(activeBetRef.current * clampedMult).toFixed(2);

      cashedOutRef.current = clampedMult;
      phaseRef.current = "cashed_out";
      setCashedOutAt(clampedMult);
      setPhase("cashed_out");
      setBalance((prev) => +(prev + payout).toFixed(2));
      sound.playCashout();

      const toastId = crypto.randomUUID();
      setCashoutToast({
        id: toastId,
        mult: clampedMult,
        payout,
        profit: +(payout - activeBetRef.current).toFixed(2),
      });
      setTimeout(() => {
        setCashoutToast((cur) => (cur?.id === toastId ? null : cur));
      }, 3500);

      confetti({
        particleCount: 40,
        spread: 55,
        origin: { y: 0.6 },
        colors: ["#00e701", "#e5b84b", "#f5d061", "#ffffff"],
      });

      onRoundComplete({
        id: crypto.randomUUID(),
        game: "Crash",
        user: "You (Demo)",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        betAmount: activeBetRef.current,
        multiplier: clampedMult,
        payout,
        won: true,
      });
    },
    [setBalance, onRoundComplete]
  );

  const startRound = useCallback(async () => {
    if (phaseRef.current === "flying") return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    sound.playBet();
    const targetCrash = await generateCrashPoint(serverSeed, clientSeed, nonce);

    setBalance((prev) => +(prev - parsedBet).toFixed(2));
    activeBetRef.current = parsedBet;
    crashPointRef.current = targetCrash;
    cashedOutRef.current = null;
    phaseRef.current = "flying";

    setActiveBet(parsedBet);
    setCrashPoint(targetCrash);
    setCashedOutAt(null);
    setDisplayMult(1.0);
    setPhase("flying");

    const crashTimeSec = timeForMultiplier(targetCrash);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsedSec = (now - startTimeRef.current) / 1000;

      if (elapsedSec >= crashTimeSec) {
        setDisplayMult(targetCrash);
        drawCurve(crashTimeSec, targetCrash, "crashed");

        if (cashedOutRef.current === null) {
          sound.playMine();
          phaseRef.current = "crashed";
          setPhase("crashed");
          onRoundComplete({
            id: crypto.randomUUID(),
            game: "Crash",
            user: "You (Demo)",
            time: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
            betAmount: activeBetRef.current,
            multiplier: 0,
            payout: 0,
            won: false,
          });
        } else {
          // Player already cashed out; reveal final crash point in history
          phaseRef.current = "cashed_out";
        }
        setHistory((prev) => [targetCrash, ...prev].slice(0, 10));
        return;
      }

      const currentMult = multiplierAtTime(elapsedSec);
      setDisplayMult(currentMult);

      // Auto-cashout check
      if (
        autoCashoutEnabled &&
        cashedOutRef.current === null &&
        currentMult >= parsedAuto
      ) {
        performCashout(parsedAuto);
      }

      drawCurve(
        elapsedSec,
        currentMult,
        cashedOutRef.current !== null ? "cashed_out" : "flying"
      );
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [
    parsedBet,
    balance,
    serverSeed,
    clientSeed,
    nonce,
    autoCashoutEnabled,
    parsedAuto,
    setBalance,
    onOpenWallet,
    drawCurve,
    performCashout,
    onRoundComplete,
  ]);

  useEffect(() => {
    drawCurve(0, 1.0, "idle");
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawCurve]);

  const livePayout = +(activeBet * displayMult).toFixed(2);
  const previewProfit = +(parsedBet * (autoCashoutEnabled ? parsedAuto : 2) - parsedBet).toFixed(2);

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
                  disabled={phase === "flying"}
                  value={betInput}
                  onChange={(e) => setBetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2 disabled:opacity-60"
                />
                <div className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    disabled={phase === "flying"}
                    onClick={() => adjustBet(0.5)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    ½
                  </button>
                  <button
                    type="button"
                    disabled={phase === "flying"}
                    onClick={() => adjustBet(2)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    2×
                  </button>
                </div>
              </div>
            </div>

            {/* Auto Cashout */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Auto Cashout</span>
                <button
                  type="button"
                  disabled={phase === "flying"}
                  onClick={() => {
                    sound.playClick();
                    setAutoCashoutEnabled((v) => !v);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer disabled:opacity-40 ${
                    autoCashoutEnabled
                      ? "bg-[#e5b84b] text-[#09090b]"
                      : "bg-[#09090b] text-zinc-400"
                  }`}
                >
                  {autoCashoutEnabled ? "ON" : "OFF"}
                </button>
              </div>
              <div className="flex items-center bg-[#09090b] border border-white/[0.08] rounded-xl p-1 px-3 focus-within:border-[#e5b84b]/60 transition-colors">
                <input
                  type="number"
                  min="1.01"
                  step="0.1"
                  disabled={phase === "flying" || !autoCashoutEnabled}
                  value={autoCashoutInput}
                  onChange={(e) => setAutoCashoutInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2 disabled:opacity-40"
                />
                <span className="text-xs font-bold text-zinc-400">×</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {["1.50", "2.00", "5.00", "10.00"].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={phase === "flying"}
                    onClick={() => {
                      sound.playClick();
                      setAutoCashoutEnabled(true);
                      setAutoCashoutInput(val);
                    }}
                    className="py-1.5 rounded-lg bg-[#09090b] hover:bg-[#1e1e26] text-[11px] font-semibold text-zinc-400 hover:text-white tabular-nums transition cursor-pointer disabled:opacity-40"
                  >
                    {val}×
                  </button>
                ))}
              </div>
            </div>

            {/* Profit Preview */}
            <div className="bg-[#09090b] border border-white/[0.06] rounded-xl p-3 flex items-center justify-between text-xs">
              <span className="text-[#b1bad3]">
                {autoCashoutEnabled ? `Profit @ ${parsedAuto.toFixed(2)}×` : "Profit @ 2.00×"}
              </span>
              <span className="font-bold text-white tabular-nums">
                +₹{formatCurrency(Math.max(0, previewProfit))}
              </span>
            </div>

            {/* Action Button */}
            {phase === "flying" ? (
              <button
                type="button"
                onClick={() => performCashout(displayMult)}
                className="w-full py-3.5 rounded-xl bg-[#00e701] hover:bg-[#1fff20] active:scale-[0.98] text-[#05130a] font-bold text-sm shadow-[0_0_24px_rgba(0,231,1,0.28)] transition cursor-pointer tabular-nums"
              >
                Cashout ₹{formatCurrency(livePayout)}
              </button>
            ) : (
              <button
                type="button"
                onClick={startRound}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer"
              >
                {parsedBet > balance ? "Top Up Demo Balance" : "Bet & Launch"}
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right 60fps Canvas Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[380px] sm:min-h-[460px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.06),_transparent_55%)]">
          {/* Premium Cashout Notification Toast */}
          <AnimatePresence>
            {cashoutToast && (
              <motion.div
                key={cashoutToast.id}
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
                    Cashed Out @ {cashoutToast.mult.toFixed(2)}×
                  </div>
                  <div className="text-sm font-extrabold text-white tabular-nums">
                    ₹{formatCurrency(cashoutToast.payout)}{" "}
                    <span className="text-xs font-semibold text-zinc-400">
                      (+₹{formatCurrency(Math.max(0, cashoutToast.profit))})
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Recent Crash History Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
            {history.map((val, i) => (
              <span
                key={`${val}-${i}`}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums border ${
                  val >= 5
                    ? "bg-[#00e701]/15 text-[#00e701] border-[#00e701]/30"
                    : val >= 1.5
                    ? "bg-[#e5b84b]/15 text-[#e5b84b] border-[#e5b84b]/30"
                    : "bg-[#ff3b5c]/15 text-[#ff3b5c] border-[#ff3b5c]/30"
                }`}
              >
                {val.toFixed(2)}×
              </span>
            ))}
          </div>

          {/* Canvas + Center HUD */}
          <div className="relative flex-1 min-h-[260px] sm:min-h-[320px] w-full">
            <canvas ref={canvasRef} className="w-full h-full block" />

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <AnimatePresence mode="wait">
                {phase === "idle" ? (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-1"
                  >
                    <TrendingUp className="w-8 h-8 text-[#e5b84b] mx-auto mb-1 opacity-80" />
                    <div className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                      Ready to Launch
                    </div>
                    <div className="text-xs text-zinc-400">
                      Place your bet to start the multiplier
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="live"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-1"
                  >
                    <div
                      className={`font-display text-4xl sm:text-6xl font-black tabular-nums tracking-tight ${
                        phase === "crashed"
                          ? "text-[#ff3b5c] drop-shadow-[0_0_24px_rgba(255,59,92,0.55)]"
                          : phase === "cashed_out"
                          ? "text-[#00e701] drop-shadow-[0_0_24px_rgba(0,231,1,0.45)]"
                          : "text-white"
                      }`}
                    >
                      {displayMult.toFixed(2)}×
                    </div>

                    {phase === "crashed" && (
                      <div className="text-xs font-bold uppercase tracking-wider text-[#ff3b5c]">
                        Crashed @ {crashPoint.toFixed(2)}×
                      </div>
                    )}

                    {phase === "cashed_out" && cashedOutAt !== null && (
                      <div className="text-xs sm:text-sm font-bold text-[#00e701] tabular-nums">
                        Cashed Out @ {cashedOutAt.toFixed(2)}× (+₹
                        {formatCurrency(+(activeBet * cashedOutAt).toFixed(2))})
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Stage Toolbar */}
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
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
