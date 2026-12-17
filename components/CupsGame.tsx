"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import confetti from "canvas-confetti";
import { Volume2, VolumeX, ShieldCheck } from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  CupsDifficulty,
  CUPS_CONFIG,
  SwapStep,
  generateCupsRound,
} from "@/lib/cups";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface CupsGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

type CupsPhase = "idle" | "revealing_start" | "shuffling" | "picking" | "revealed";

interface CupRenderState {
  cupId: number;
  x: number;
  z: number;
  lift: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function CupsGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: CupsGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [difficulty, setDifficulty] = useState<CupsDifficulty>("medium");
  const [phase, setPhase] = useState<CupsPhase>("idle");
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [pickedSlot, setPickedSlot] = useState<number | null>(null);
  const [winningSlots, setWinningSlots] = useState<number[]>([]);
  const [activeBet, setActiveBet] = useState(0);
  const [pickTimeLeft, setPickTimeLeft] = useState(5.0);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const phaseRef = useRef<CupsPhase>("idle");
  const cupSlotsRef = useRef<number[]>([0, 1, 2]);
  const ballCupIdsRef = useRef<number[]>([1]);
  const swapsRef = useRef<SwapStep[]>([]);
  const swapIdxRef = useRef<number>(0);
  const animStartRef = useRef<number>(0);
  const swapMsRef = useRef<number>(240);
  const hoveredSlotRef = useRef<number | null>(null);
  const pickedSlotRef = useRef<number | null>(null);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const { multiplier, swaps: swapCount, balls } = CUPS_CONFIG[difficulty];
  const potentialPayout = +(parsedBet * multiplier).toFixed(2);
  const profitOnWin = +(potentialPayout - parsedBet).toFixed(2);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    hoveredSlotRef.current = hoveredSlot;
  }, [hoveredSlot]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const adjustBet = (factor: number) => {
    if (phase === "revealing_start" || phase === "shuffling" || phase === "picking") return;
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const startRound = useCallback(async () => {
    if (
      phaseRef.current === "revealing_start" ||
      phaseRef.current === "shuffling" ||
      phaseRef.current === "picking"
    ) {
      return;
    }
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    sound.playBet();
    const { initialBallSlots, finalWinningSlots, swaps } = await generateCupsRound(
      serverSeed,
      clientSeed,
      nonce,
      difficulty
    );

    setBalance((prev) => +(prev - parsedBet).toFixed(2));
    setActiveBet(parsedBet);
    setPickedSlot(null);
    setWinningSlots(finalWinningSlots);

    cupSlotsRef.current = [0, 1, 2];
    ballCupIdsRef.current = initialBallSlots;
    swapsRef.current = swaps;
    swapIdxRef.current = 0;
    swapMsRef.current = CUPS_CONFIG[difficulty].swapMs;
    pickedSlotRef.current = null;
    animStartRef.current = performance.now();

    phaseRef.current = "revealing_start";
    setPhase("revealing_start");
  }, [parsedBet, balance, serverSeed, clientSeed, nonce, difficulty, setBalance, onOpenWallet]);

  const handlePickSlot = useCallback(
    (slot: number) => {
      if (phaseRef.current !== "picking" || winningSlots.length === 0) return;

      const won = winningSlots.includes(slot);
      const payout = won ? +(activeBet * multiplier).toFixed(2) : 0;

      pickedSlotRef.current = slot;
      setPickedSlot(slot);
      // Align ball visual to the cryptographic winning slot on reveal
      ballCupIdsRef.current = winningSlots.map((winSlot) => cupSlotsRef.current[winSlot]);
      phaseRef.current = "revealed";
      setPhase("revealed");
      animStartRef.current = performance.now();

      if (won) {
        setBalance((prev) => +(prev + payout).toFixed(2));
        sound.playCashout();
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#00e701", "#e5b84b", "#f5d061", "#ffffff"],
        });
      } else {
        sound.playMine();
      }

      onRoundComplete({
        id: crypto.randomUUID(),
        game: `Cups (${CUPS_CONFIG[difficulty].label})`,
        user: "You (Demo)",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        betAmount: activeBet,
        multiplier: won ? multiplier : 0,
        payout,
        won,
      });
    },
    [winningSlots, activeBet, multiplier, difficulty, setBalance, onRoundComplete]
  );

  // Strict 5.0s pick countdown (prevents pausing/scrubbing recordings)
  useEffect(() => {
    if (phase !== "picking") return;
    const started = performance.now();
    setPickTimeLeft(5.0);

    const interval = setInterval(() => {
      const remaining = Math.max(0, 5.0 - (performance.now() - started) / 1000);
      setPickTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        const autoSlot = Math.floor(Math.random() * 3);
        handlePickSlot(autoSlot);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [phase, handlePickSlot]);

  // 60fps 3D-perspective canvas renderer
  useEffect(() => {
    const drawCup = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      scale: number,
      liftPx: number,
      isHovered: boolean,
      isPicked: boolean,
      isWinner: boolean,
      showResultOutline: boolean
    ) => {
      const topW = 46 * scale;
      const botW = 66 * scale;
      const h = 86 * scale;
      const yTop = cy - h - liftPx;
      const yBot = cy - liftPx;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8 * scale, botW * 0.62, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.2, 0.55 - liftPx * 0.004)})`;
      ctx.fill();
      ctx.restore();

      const grad = ctx.createLinearGradient(cx - botW / 2, yTop, cx + botW / 2, yBot);
      grad.addColorStop(0, "#2b2b36");
      grad.addColorStop(0.35, "#1a1a22");
      grad.addColorStop(0.75, "#111116");
      grad.addColorStop(1, "#262630");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - topW / 2, yTop);
      ctx.lineTo(cx + topW / 2, yTop);
      ctx.lineTo(cx + botW / 2, yBot);
      ctx.quadraticCurveTo(cx, yBot + 10 * scale, cx - botW / 2, yBot);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();

      if (showResultOutline && isWinner) {
        ctx.strokeStyle = "#00e701";
        ctx.lineWidth = 2.5;
      } else if (showResultOutline && isPicked && !isWinner) {
        ctx.strokeStyle = "#ff3b5c";
        ctx.lineWidth = 2.5;
      } else if (isHovered) {
        ctx.strokeStyle = "#f5d061";
        ctx.lineWidth = 2.2;
      } else {
        ctx.strokeStyle = "rgba(229, 184, 75, 0.55)";
        ctx.lineWidth = 1.5;
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - topW * 0.28, yTop + 6 * scale);
      ctx.lineTo(cx - botW * 0.28, yBot - 6 * scale);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 4 * scale;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(cx, yTop, topW / 2, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e5b84b";
      ctx.fill();
      ctx.restore();
    };

    const drawBall = (ctx: CanvasRenderingContext2D, bx: number, by: number, scale: number) => {
      const r = 14 * scale;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(bx, by + r * 0.85, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fill();

      const ballGrad = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r);
      ballGrad.addColorStop(0, "#ffffff");
      ballGrad.addColorStop(0.28, "#FCE38A");
      ballGrad.addColorStop(0.75, "#E5B84B");
      ballGrad.addColorStop(1, "#9A6B10");

      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = ballGrad;
      ctx.shadowColor = "rgba(229, 184, 75, 0.65)";
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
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
          const tableY = h * 0.72;
          const slotSpacing = Math.min(145, w * 0.28);

          ctx.beginPath();
          ctx.ellipse(cx, tableY + 12, slotSpacing * 1.65, 42, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(229, 184, 75, 0.05)";
          ctx.fill();
          ctx.strokeStyle = "rgba(229, 184, 75, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          const curPhase = phaseRef.current;
          const states: CupRenderState[] = [0, 1, 2].map((slot) => ({
            cupId: cupSlotsRef.current[slot],
            x: slot - 1,
            z: 0,
            lift: 0,
          }));

          let showBall = false;

          if (curPhase === "revealing_start") {
            const elapsed = now - animStartRef.current;
            const totalRevealMs = 950;
            const p = Math.min(1, elapsed / totalRevealMs);
            const liftAmt =
              p < 0.35
                ? easeInOutCubic(p / 0.35)
                : p < 0.65
                ? 1
                : 1 - easeInOutCubic((p - 0.65) / 0.35);

            for (const s of states) {
              if (ballCupIdsRef.current.includes(s.cupId)) {
                s.lift = liftAmt;
              }
            }
            showBall = liftAmt > 0.05;

            if (p >= 1) {
              phaseRef.current = "shuffling";
              setPhase("shuffling");
              animStartRef.current = now;
              sound.playSlider();
            }
          } else if (curPhase === "shuffling") {
            const swapMs = swapMsRef.current;
            const elapsed = now - animStartRef.current;
            const t = Math.min(1, elapsed / swapMs);
            const eased = easeInOutCubic(t);

            const swap = swapsRef.current[swapIdxRef.current];
            if (swap) {
              const sA = states[swap.slotA];
              const sB = states[swap.slotB];
              const xA = swap.slotA - 1;
              const xB = swap.slotB - 1;

              sA.x = xA + (xB - xA) * eased;
              sB.x = xB + (xA - xB) * eased;
              sA.z = Math.sin(t * Math.PI);
              sB.z = -Math.sin(t * Math.PI);

              // Pull all 3 cups briefly toward center during fast swaps so eye tracking blurs
              const centerPull = Math.sin(t * Math.PI) * 0.45;
              states.forEach((s) => {
                s.x *= 1 - centerPull;
              });
            }

            if (t >= 1 && swap) {
              const arr = cupSlotsRef.current;
              [arr[swap.slotA], arr[swap.slotB]] = [arr[swap.slotB], arr[swap.slotA]];
              swapIdxRef.current += 1;
              animStartRef.current = now;

              if (swapIdxRef.current >= swapsRef.current.length) {
                phaseRef.current = "picking";
                setPhase("picking");
              } else {
                sound.playSlider();
              }
            }
          } else if (curPhase === "picking") {
            if (hoveredSlotRef.current !== null && states[hoveredSlotRef.current]) {
              states[hoveredSlotRef.current].lift = 0.18;
            }
          } else if (curPhase === "revealed") {
            const p = Math.min(1, (now - animStartRef.current) / 320);
            const liftAmt = easeInOutCubic(p);
            states.forEach((s) => {
              s.lift = liftAmt;
            });
            showBall = true;
          }

          if (showBall) {
            for (const ballCupId of ballCupIdsRef.current) {
              const ballState = states.find((s) => s.cupId === ballCupId);
              if (ballState) {
                const bx = cx + ballState.x * slotSpacing;
                const by = tableY - 6 + ballState.z * 18;
                drawBall(ctx, bx, by, 1 + ballState.z * 0.12);
              }
            }
          }

          const sorted = [...states].sort((a, b) => a.z - b.z);
          for (const cup of sorted) {
            const slotIdx = cupSlotsRef.current.indexOf(cup.cupId);
            const cupX = cx + cup.x * slotSpacing;
            const cupY = tableY + cup.z * 22;
            const scale = (1 + cup.z * 0.13) * Math.min(1, w / 420);
            const isHovered = curPhase === "picking" && hoveredSlotRef.current === slotIdx;
            const isPicked = pickedSlotRef.current === slotIdx;
            const isWinner = ballCupIdsRef.current.includes(cup.cupId);

            // Motion-blur ghost trail during high-speed shuffling
            if (curPhase === "shuffling") {
              ctx.save();
              ctx.globalAlpha = 0.22;
              drawCup(ctx, cupX - cup.x * 16, cupY, scale * 0.98, 0, false, false, false, false);
              ctx.restore();
            }

            drawCup(
              ctx,
              cupX,
              cupY,
              scale,
              cup.lift * 58 * scale,
              isHovered,
              isPicked,
              isWinner,
              curPhase === "revealed"
            );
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

  const getSlotFromPointer = (e: React.MouseEvent<HTMLCanvasElement>): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const cx = rect.width / 2;
    const slotSpacing = Math.min(145, rect.width * 0.28);

    for (let slot = 0; slot < 3; slot++) {
      const slotX = cx + (slot - 1) * slotSpacing;
      if (Math.abs(x - slotX) < slotSpacing * 0.44) return slot;
    }
    return null;
  };

  const isBusy = phase === "revealing_start" || phase === "shuffling" || phase === "picking";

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
                  disabled={isBusy}
                  value={betInput}
                  onChange={(e) => setBetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2 disabled:opacity-60"
                />
                <div className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => adjustBet(0.5)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    ½
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => adjustBet(2)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    2×
                  </button>
                </div>
              </div>
            </div>

            {/* Mode Selector with Multiplier Preview */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Mode</span>
                <span className="text-white font-semibold tabular-nums">
                  {balls} {balls === 1 ? "Ball" : "Balls"} • {swapCount} Swaps
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(CUPS_CONFIG) as CupsDifficulty[]).map((diff) => {
                  const cfg = CUPS_CONFIG[diff];
                  return (
                    <button
                      key={diff}
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        sound.playClick();
                        setDifficulty(diff);
                      }}
                      className={`py-2 px-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 flex flex-col items-center gap-0.5 ${
                        difficulty === diff
                          ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                          : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                      }`}
                    >
                      <span>{cfg.label}</span>
                      <span className="text-[10px] font-mono opacity-85">
                        {cfg.multiplier.toFixed(2)}×
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pre-Game Earnings Preview */}
            <div className="bg-[#09090b] border border-[#e5b84b]/20 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#b1bad3]">Multiplier</span>
                <span className="font-bold text-[#e5b84b] tabular-nums">
                  {multiplier.toFixed(2)}×
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#b1bad3]">Total Return if Right</span>
                <span className="font-extrabold text-white tabular-nums">
                  ₹{formatCurrency(potentialPayout)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#b1bad3]">Net Profit</span>
                <span className="font-bold text-[#00e701] tabular-nums">
                  +₹{formatCurrency(Math.max(0, profitOnWin))}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={startRound}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {phase === "revealing_start"
                ? "Watch the Ball..."
                : phase === "shuffling"
                ? "Shuffling..."
                : phase === "picking"
                ? "Pick a Glass!"
                : parsedBet > balance
                ? "Top Up Demo Balance"
                : "Bet & Shuffle"}
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right 3D Cups Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[400px] sm:min-h-[480px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.08),_transparent_55%)]">
          {/* Status Banner + Big 3s Countdown */}
          <div className="text-center min-h-[56px] flex flex-col items-center justify-center">
            {phase === "idle" && (
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Win <span className="text-[#e5b84b]">₹{formatCurrency(potentialPayout)}</span> ({multiplier.toFixed(2)}×) if you pick the right glass
              </span>
            )}
            {phase === "revealing_start" && (
              <span className="text-xs font-bold uppercase tracking-wider text-[#e5b84b]">
                Keep your eyes on the gold {balls === 1 ? "ball" : "balls"}...
              </span>
            )}
            {phase === "shuffling" && (
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Shuffling...
              </span>
            )}
            {phase === "picking" && (
              <div className="flex flex-col items-center gap-0.5">
                <span
                  className={`font-display text-4xl sm:text-5xl font-black tabular-nums leading-none ${
                    pickTimeLeft <= 1.0
                      ? "text-[#ff3b5c] drop-shadow-[0_0_16px_rgba(255,59,92,0.5)]"
                      : "text-[#e5b84b] drop-shadow-[0_0_16px_rgba(229,184,75,0.4)]"
                  }`}
                >
                  {pickTimeLeft.toFixed(1)}s
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#00e701]">
                  Pick a glass to win ₹{formatCurrency(+(activeBet * multiplier).toFixed(2))}!
                </span>
              </div>
            )}
            {phase === "revealed" && pickedSlot !== null && winningSlots.length > 0 && (
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  winningSlots.includes(pickedSlot) ? "text-[#00e701]" : "text-[#ff3b5c]"
                }`}
              >
                {winningSlots.includes(pickedSlot)
                  ? `You Found It! Won ₹${formatCurrency(+(activeBet * multiplier).toFixed(2))}`
                  : "Wrong Glass — Better luck next round!"}
              </span>
            )}
          </div>

          {/* 3D Canvas */}
          <div className="relative flex-1 min-h-[280px] sm:min-h-[340px] w-full">
            <canvas
              ref={canvasRef}
              onMouseMove={(e) => {
                if (phase !== "picking") {
                  if (hoveredSlot !== null) setHoveredSlot(null);
                  return;
                }
                setHoveredSlot(getSlotFromPointer(e));
              }}
              onMouseLeave={() => setHoveredSlot(null)}
              onClick={(e) => {
                if (phase !== "picking") return;
                const slot = getSlotFromPointer(e);
                if (slot !== null) handlePickSlot(slot);
              }}
              className={`w-full h-full block ${
                phase === "picking" ? "cursor-pointer" : "cursor-default"
              }`}
            />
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
