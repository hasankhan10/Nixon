"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Volume2, VolumeX, ShieldCheck } from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  PlinkoRows,
  PlinkoRisk,
  getPlinkoMultipliers,
  generatePlinkoPath,
} from "@/lib/plinko";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface PlinkoGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

interface ActiveBall {
  id: string;
  path: (0 | 1)[];
  bucketIndex: number;
  betAmount: number;
  multiplier: number;
  // Physics state in normalized grid units (x in col units from center, y in row units)
  x: number;
  y: number;
  vx: number;
  vy: number;
  nextRow: number;
  rightsSoFar: number;
}

interface PegFlash {
  r: number;
  c: number;
  alpha: number;
}

export default function PlinkoGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: PlinkoGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [rows, setRows] = useState<PlinkoRows>(12);
  const [risk, setRisk] = useState<PlinkoRisk>("medium");
  const [muted, setMuted] = useState(false);
  const [lastResults, setLastResults] = useState<{ id: string; mult: number }[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<ActiveBall[]>([]);
  const pegFlashesRef = useRef<PegFlash[]>([]);
  const bucketBounceRef = useRef<Record<number, number>>({});
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const localNonceRef = useRef(0);

  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const multipliers = getPlinkoMultipliers(rows, risk);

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

  const dropBall = useCallback(async () => {
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    sound.playBet();
    setBalance((prev) => +(prev - parsedBet).toFixed(2));

    const effectiveNonce = nonce + localNonceRef.current;
    localNonceRef.current += 1;

    const { path, bucketIndex } = await generatePlinkoPath(
      serverSeed,
      clientSeed,
      effectiveNonce,
      rows
    );
    const mult = multipliers[bucketIndex] ?? 1;

    ballsRef.current.push({
      id: crypto.randomUUID(),
      path,
      bucketIndex,
      betAmount: parsedBet,
      multiplier: mult,
      x: 0,
      y: -0.85,
      vx: 0,
      vy: 1.8,
      nextRow: 0,
      rightsSoFar: 0,
    });
  }, [
    parsedBet,
    balance,
    nonce,
    serverSeed,
    clientSeed,
    rows,
    multipliers,
    setBalance,
    onOpenWallet,
  ]);

  useEffect(() => {
    ballsRef.current = [];
    pegFlashesRef.current = [];
    bucketBounceRef.current = {};
  }, [rows, risk]);

  useEffect(() => {
    lastFrameRef.current = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.004, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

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

          const padX = 16;
          const padTop = 30;
          const bucketHeight = rows === 16 ? 26 : 30;
          const padBottom = bucketHeight + 22;
          const usableH = h - padTop - padBottom;
          const rowSpacing = usableH / rows;
          const maxCols = rows + 2;
          const colSpacing = Math.min(40, (w - padX * 2) / maxCols);
          const centerX = w / 2;

          // Decay peg flashes
          pegFlashesRef.current = pegFlashesRef.current
            .map((f) => ({ ...f, alpha: f.alpha - dt * 3.4 }))
            .filter((f) => f.alpha > 0.02);

          // Draw pegs
          const pegRadius = rows === 16 ? 3 : 3.8;
          for (let r = 0; r < rows; r++) {
            const pegsInRow = r + 3;
            const y = padTop + r * rowSpacing;
            for (let c = 0; c < pegsInRow; c++) {
              const x = centerX + (c - (pegsInRow - 1) / 2) * colSpacing;

              const flash = pegFlashesRef.current.find((f) => f.r === r && f.c === c);
              if (flash) {
                ctx.beginPath();
                ctx.arc(x, y, pegRadius + 5 * flash.alpha, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(229, 184, 75, ${flash.alpha * 0.45})`;
                ctx.fill();
              }

              ctx.beginPath();
              ctx.arc(x, y, pegRadius, 0, Math.PI * 2);
              ctx.fillStyle = flash ? "#f5d061" : "rgba(255, 255, 255, 0.34)";
              ctx.fill();
            }
          }

          // Draw Multiplier Buckets aligned directly under the triangle gaps
          const bucketY = padTop + rows * rowSpacing + 6;
          const bucketGap = Math.max(2, colSpacing * 0.1);
          const bucketW = colSpacing - bucketGap;

          multipliers.forEach((mult, idx) => {
            const bounce = bucketBounceRef.current[idx] ?? 0;
            if (bounce > 0) {
              bucketBounceRef.current[idx] = Math.max(0, bounce - dt * 5);
            }

            const bx = centerX + (idx - rows / 2) * colSpacing - bucketW / 2;
            const by = bucketY + bounce * 4;
            const distFromCenter = Math.abs(idx - (multipliers.length - 1) / 2);
            const isEdge = distFromCenter >= (multipliers.length - 1) * 0.35;

            ctx.fillStyle = isEdge
              ? "#ff3b5c"
              : mult >= 1
              ? "#e5b84b"
              : "#262630";

            ctx.beginPath();
            ctx.roundRect(bx, by, bucketW, bucketHeight, 6);
            ctx.fill();

            if (bounce > 0.1) {
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }

            ctx.fillStyle = isEdge ? "#ffffff" : mult >= 1 ? "#09090b" : "#d4d4d8";
            const fontSize = rows === 16 ? Math.max(8, Math.floor(bucketW * 0.32)) : Math.max(9, Math.floor(bucketW * 0.3));
            ctx.font = `700 ${fontSize}px var(--font-jetbrains), monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`${mult}×`, bx + bucketW / 2, by + bucketHeight / 2 + 0.5);
          });

          // Physics step & draw active balls (exact parabolic arc from peg to peg)
          const gravity = 32; // rows / sec^2
          const ballRadiusOffset = 0.14; // ball rests on top of peg
          const remaining: ActiveBall[] = [];

          for (const ball of ballsRef.current) {
            ball.vy += gravity * dt;
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;

            // Check collision with current target peg row
            if (ball.nextRow < rows && ball.y >= ball.nextRow - ballRadiusOffset) {
              const r = ball.nextRow;
              const hitPegCol = ball.rightsSoFar + 1;
              const pegX = ball.rightsSoFar - r / 2;
              pegFlashesRef.current.push({ r, c: hitPegCol, alpha: 1 });

              const dirBit = ball.path[r] === 1 ? 1 : 0;
              const nextRights = ball.rightsSoFar + dirBit;
              const targetX = nextRights - (r + 1) / 2;

              // Place ball cleanly on peg top & solve exact flight time T to next row
              ball.x = pegX;
              ball.y = r - ballRadiusOffset;
              const bounceVy = -2.4;
              ball.vy = bounceVy;
              const flightTime = (-bounceVy + Math.sqrt(bounceVy * bounceVy + 2 * gravity)) / gravity;
              ball.vx = (targetX - pegX) / flightTime;

              ball.rightsSoFar = nextRights;
              ball.nextRow += 1;
            }

            const px = centerX + ball.x * colSpacing;
            const py = padTop + ball.y * rowSpacing;

            ctx.beginPath();
            ctx.arc(px, py, rows === 16 ? 5 : 6, 0, Math.PI * 2);
            ctx.fillStyle = "#f5d061";
            ctx.shadowColor = "#e5b84b";
            ctx.shadowBlur = 12;
            ctx.fill();
            ctx.shadowBlur = 0;

            if (ball.y >= rows + 0.15) {
              const payout = +(ball.betAmount * ball.multiplier).toFixed(2);
              setBalance((prev) => +(prev + payout).toFixed(2));
              bucketBounceRef.current[ball.bucketIndex] = 1;
              setLastResults((prev) =>
                [{ id: ball.id, mult: ball.multiplier }, ...prev].slice(0, 8)
              );

              if (ball.multiplier >= 2) {
                sound.playCashout();
              } else if (ball.multiplier >= 1) {
                sound.playDiamond(2);
              } else {
                sound.playClick();
              }

              onRoundComplete({
                id: ball.id,
                game: `Plinko (${rows}R)`,
                user: "You (Demo)",
                time: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                }),
                betAmount: ball.betAmount,
                multiplier: ball.multiplier,
                payout,
                won: ball.multiplier >= 1,
              });
            } else {
              remaining.push(ball);
            }
          }
          ballsRef.current = remaining;

          ctx.restore();
        }
      }
      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [rows, multipliers, setBalance, onRoundComplete]);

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

            {/* Risk Selector */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">Risk</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["low", "medium", "high"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRisk(r);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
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

            {/* Rows Selector */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">Rows</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([8, 12, 16] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRows(r);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold tabular-nums transition cursor-pointer ${
                      rows === r
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {r} Rows
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={dropBall}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer"
            >
              {parsedBet > balance ? "Top Up Demo Balance" : "Drop Ball"}
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right Plinko Pyramid Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[420px] sm:min-h-[520px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.06),_transparent_55%)]">
          {/* Recent Multiplier Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 min-h-[30px]">
            {lastResults.map((item) => (
              <span
                key={item.id}
                className={`shrink-0 px-2.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
                  item.mult >= 5
                    ? "bg-[#00e701]/15 text-[#00e701] border-[#00e701]/30"
                    : item.mult >= 1
                    ? "bg-[#e5b84b]/15 text-[#e5b84b] border-[#e5b84b]/30"
                    : "bg-white/[0.04] text-zinc-400 border-white/[0.06]"
                }`}
              >
                {item.mult}×
              </span>
            ))}
          </div>

          {/* Peg Pyramid + Aligned Buckets Canvas */}
          <div className="relative flex-1 min-h-[330px] sm:min-h-[400px] w-full">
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
