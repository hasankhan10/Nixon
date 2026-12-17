"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  Sparkles,
  Shuffle,
  Bomb,
  Gem,
} from "lucide-react";
import {
  GridDimension,
  calcMinesMultiplier,
  generateMinePositions,
  formatCurrency,
} from "@/lib/mines";
import { sound } from "@/lib/sound";

export interface BetRecord {
  id: string;
  game: string;
  user: string;
  time: string;
  betAmount: number;
  multiplier: number;
  payout: number;
  won: boolean;
}

interface MinesGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

type GamePhase = "idle" | "playing" | "cashed_out" | "busted";

const GRID_PRESETS: Record<GridDimension, number[]> = {
  3: [1, 2, 3, 5, 8],
  5: [1, 3, 5, 10, 24],
  8: [3, 5, 10, 20, 40],
};

export default function MinesGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: MinesGameProps) {
  const [gridDim, setGridDim] = useState<GridDimension>(5);
  const [betInput, setBetInput] = useState("10.00");
  const [minesCount, setMinesCount] = useState(3);
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [mineSet, setMineSet] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [hitMineIdx, setHitMineIdx] = useState<number | null>(null);
  const [activeBet, setActiveBet] = useState(0);
  const [muted, setMuted] = useState(false);

  const totalTiles = gridDim * gridDim;
  const maxMines = totalTiles - 1;
  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const diamondsFound = revealed.size;
  const maxDiamonds = totalTiles - minesCount;

  const currentMultiplier = useMemo(
    () =>
      diamondsFound > 0
        ? calcMinesMultiplier(minesCount, diamondsFound, totalTiles)
        : 1.0,
    [minesCount, diamondsFound, totalTiles]
  );

  const nextMultiplier = useMemo(
    () =>
      diamondsFound < maxDiamonds
        ? calcMinesMultiplier(minesCount, diamondsFound + 1, totalTiles)
        : currentMultiplier,
    [minesCount, diamondsFound, maxDiamonds, totalTiles, currentMultiplier]
  );

  const currentPayout = +(activeBet * currentMultiplier).toFixed(2);
  const totalProfit = +(currentPayout - activeBet).toFixed(2);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const handleGridChange = (dim: GridDimension) => {
    if (phase === "playing" || dim === gridDim) return;
    sound.playClick();
    const nextTotal = dim * dim;
    setGridDim(dim);
    setMinesCount((prev) => Math.min(prev, nextTotal - 1));
    setPhase("idle");
    setMineSet(new Set());
    setRevealed(new Set());
    setHitMineIdx(null);
  };

  const adjustBet = (factor: number) => {
    if (phase === "playing") return;
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const startRound = useCallback(async () => {
    if (phase === "playing") return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    sound.playBet();
    const mines = await generateMinePositions(
      serverSeed,
      clientSeed,
      nonce,
      minesCount,
      totalTiles
    );

    setBalance((prev) => +(prev - parsedBet).toFixed(2));
    setActiveBet(parsedBet);
    setMineSet(mines);
    setRevealed(new Set());
    setHitMineIdx(null);
    setPhase("playing");
  }, [
    phase,
    parsedBet,
    balance,
    serverSeed,
    clientSeed,
    nonce,
    minesCount,
    totalTiles,
    setBalance,
    onOpenWallet,
  ]);

  const finishCashout = useCallback(
    (finalRevealedCount: number, betAmt: number) => {
      const mult = calcMinesMultiplier(minesCount, finalRevealedCount, totalTiles);
      const payout = +(betAmt * mult).toFixed(2);

      sound.playCashout();
      setBalance((prev) => +(prev + payout).toFixed(2));
      setPhase("cashed_out");

      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#00e701", "#e5b84b", "#f5d061", "#ffffff"],
      });

      onRoundComplete({
        id: crypto.randomUUID(),
        game: `Mines ${gridDim}×${gridDim}`,
        user: "You (Demo)",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        betAmount: betAmt,
        multiplier: mult,
        payout,
        won: true,
      });
    },
    [minesCount, totalTiles, gridDim, setBalance, onRoundComplete]
  );

  const handleTileClick = useCallback(
    (idx: number) => {
      if (phase !== "playing" || revealed.has(idx)) return;

      if (mineSet.has(idx)) {
        sound.playMine();
        setHitMineIdx(idx);
        setPhase("busted");

        onRoundComplete({
          id: crypto.randomUUID(),
          game: `Mines ${gridDim}×${gridDim}`,
          user: "You (Demo)",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          betAmount: activeBet,
          multiplier: 0,
          payout: 0,
          won: false,
        });
        return;
      }

      const nextRevealed = new Set(revealed);
      nextRevealed.add(idx);
      setRevealed(nextRevealed);
      sound.playDiamond(nextRevealed.size);

      if (nextRevealed.size >= maxDiamonds) {
        finishCashout(nextRevealed.size, activeBet);
      }
    },
    [phase, revealed, mineSet, activeBet, maxDiamonds, gridDim, finishCashout, onRoundComplete]
  );

  const pickRandomTile = () => {
    if (phase !== "playing") return;
    const unrevealed = Array.from({ length: totalTiles }, (_, i) => i).filter(
      (i) => !revealed.has(i)
    );
    if (unrevealed.length === 0) return;
    const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    handleTileClick(pick);
  };

  const isRoundOver = phase === "cashed_out" || phase === "busted";

  const upcomingSteps = useMemo(() => {
    const start = Math.max(1, diamondsFound + 1);
    return [0, 1, 2]
      .map((offset) => start + offset)
      .filter((k) => k <= maxDiamonds)
      .map((k) => ({
        step: k,
        mult: calcMinesMultiplier(minesCount, k, totalTiles),
      }));
  }, [diamondsFound, maxDiamonds, minesCount, totalTiles]);

  const iconSizeClass =
    gridDim === 3
      ? "w-9 h-9 sm:w-11 sm:h-11"
      : gridDim === 5
      ? "w-6 h-6 sm:w-8 sm:h-8"
      : "w-4 h-4 sm:w-5 sm:h-5";

  const unpickedIconClass =
    gridDim === 3
      ? "w-7 h-7 sm:w-8 sm:h-8"
      : gridDim === 5
      ? "w-5 h-5 sm:w-6 sm:h-6"
      : "w-3.5 h-3.5 sm:w-4 sm:h-4";

  return (
    <div className="bg-[#101014] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr]">
        {/* Left Control Panel */}
        <div className="bg-[#16161c] p-5 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
          <div className="space-y-4">
            {/* Grid Size Selector */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Grid Size</span>
                <span className="text-white font-semibold tabular-nums">
                  {gridDim}×{gridDim} ({totalTiles} tiles)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([3, 5, 8] as const).map((dim) => (
                  <button
                    key={dim}
                    type="button"
                    disabled={phase === "playing"}
                    onClick={() => handleGridChange(dim)}
                    className={`py-2 rounded-lg text-xs font-bold tabular-nums transition cursor-pointer disabled:opacity-40 ${
                      gridDim === dim
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {dim}×{dim}
                  </button>
                ))}
              </div>
            </div>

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
                  disabled={phase === "playing"}
                  value={betInput}
                  onChange={(e) => setBetInput(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white tabular-nums outline-none py-2 disabled:opacity-60"
                />
                <div className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    disabled={phase === "playing"}
                    onClick={() => adjustBet(0.5)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    ½
                  </button>
                  <button
                    type="button"
                    disabled={phase === "playing"}
                    onClick={() => adjustBet(2)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#213743] hover:bg-[#2f4553] text-xs font-semibold text-[#b1bad3] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  >
                    2×
                  </button>
                </div>
              </div>
            </div>

            {/* Mines Count */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#b1bad3] mb-1.5">
                <span>Mines</span>
                <span className="text-white font-semibold tabular-nums">
                  {minesCount} {minesCount === 1 ? "Mine" : "Mines"}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mb-2">
                {GRID_PRESETS[gridDim].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={phase === "playing"}
                    onClick={() => {
                      sound.playClick();
                      setMinesCount(preset);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums transition cursor-pointer disabled:opacity-40 ${
                      minesCount === preset
                        ? "bg-[#262630] text-white ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={1}
                max={maxMines}
                disabled={phase === "playing"}
                value={minesCount}
                onChange={(e) => {
                  sound.playSlider();
                  setMinesCount(Number(e.target.value));
                }}
                className="w-full accent-[#e5b84b] cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Live Round Info */}
            {phase === "playing" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#09090b] border border-white/[0.06] rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b1bad3]">Gems Found</span>
                  <span className="font-semibold text-white tabular-nums">
                    {diamondsFound} / {maxDiamonds}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b1bad3]">Current Multiplier</span>
                  <span className="font-bold text-[#00e701] tabular-nums">
                    {currentMultiplier.toFixed(2)}×
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b1bad3]">Total Profit</span>
                  <span className="font-bold text-white tabular-nums">
                    +₹{formatCurrency(Math.max(0, totalProfit))}
                  </span>
                </div>
              </motion.div>
            )}

            {/* Primary Action Button */}
            {phase === "playing" ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={diamondsFound === 0}
                  onClick={() => finishCashout(diamondsFound, activeBet)}
                  className="w-full py-3.5 rounded-xl bg-[#00e701] hover:bg-[#1fff20] active:scale-[0.98] text-[#05130a] font-bold text-sm shadow-[0_0_24px_rgba(0,231,1,0.28)] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer tabular-nums"
                >
                  {diamondsFound > 0
                    ? `Cashout ₹${formatCurrency(currentPayout)}`
                    : "Pick a Tile to Start"}
                </button>
                <button
                  type="button"
                  onClick={pickRandomTile}
                  className="w-full py-2.5 rounded-xl bg-[#1e1e26] hover:bg-[#262630] text-xs font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#e5b84b]" />
                  Pick Random Tile
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startRound}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 active:scale-[0.98] text-[#09090b] font-bold text-sm shadow-[0_0_24px_rgba(229,184,75,0.28)] transition cursor-pointer"
              >
                {parsedBet > balance ? "Top Up Demo Balance" : "Bet"}
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#b1bad3]">
            <span>House Edge: 1.00%</span>
            <span className="text-[#e5b84b] font-medium">99% RTP</span>
          </div>
        </div>

        {/* Right Game Stage */}
        <div className="relative p-4 sm:p-8 flex flex-col items-center justify-between min-h-[380px] sm:min-h-[480px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.06),_transparent_55%)]">
          {/* Next Multiplier Strip */}
          <div className="w-full max-w-[440px] flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-1.5 text-xs text-[#b1bad3]">
              <Sparkles className="w-3.5 h-3.5 text-[#e5b84b]" />
              <span>Next:</span>
              <span className="font-bold text-white tabular-nums">
                {nextMultiplier.toFixed(2)}×
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {upcomingSteps.map((s) => (
                <span
                  key={s.step}
                  className="px-2 py-0.5 rounded-md bg-[#16161c] border border-white/[0.06] text-[11px] font-semibold text-[#b1bad3] tabular-nums"
                >
                  {s.mult.toFixed(2)}×
                </span>
              ))}
            </div>
          </div>

          {/* Dynamic NxN Mines Grid */}
          <div
            style={{ gridTemplateColumns: `repeat(${gridDim}, minmax(0, 1fr))` }}
            className={`relative w-full max-w-[440px] aspect-square grid ${
              gridDim === 8 ? "gap-1 sm:gap-1.5" : "gap-1.5 sm:gap-3"
            }`}
          >
            {Array.from({ length: totalTiles }, (_, idx) => {
              const isRevealedDiamond = revealed.has(idx);
              const isMine = mineSet.has(idx);
              const isHitMine = hitMineIdx === idx;
              const showAsEndReveal = isRoundOver && !isRevealedDiamond;

              return (
                <motion.button
                  key={`${gridDim}-${idx}`}
                  type="button"
                  disabled={phase !== "playing" || isRevealedDiamond}
                  onClick={() => handleTileClick(idx)}
                  whileHover={phase === "playing" && !isRevealedDiamond ? { y: -2 } : undefined}
                  whileTap={phase === "playing" && !isRevealedDiamond ? { scale: 0.94 } : undefined}
                  className={`relative flex items-center justify-center transition-colors select-none ${
                    gridDim === 8 ? "rounded-lg" : "rounded-xl"
                  } ${
                    isHitMine
                      ? "bg-[#ff3b5c]/20 border border-[#ff3b5c] shadow-[0_0_20px_rgba(255,59,92,0.35)]"
                      : isRevealedDiamond
                      ? "bg-[#09090b] border border-[#00e701]/40 shadow-[inset_0_0_16px_rgba(0,231,1,0.12)]"
                      : showAsEndReveal
                      ? "bg-[#09090b]/80 border border-white/[0.04] opacity-55"
                      : `bg-[#262630] hover:bg-[#31313d] ${
                          gridDim === 8 ? "border-b-2" : "border-b-4"
                        } border-[#16161c] shadow-md cursor-pointer`
                  }`}
                >
                  <AnimatePresence mode="popLayout">
                    {isRevealedDiamond && (
                      <motion.div
                        key="gem"
                        initial={{ scale: 0.3, opacity: 0, rotate: -15 }}
                        animate={{ scale: 1, opacity: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 450, damping: 22 }}
                        className="flex items-center justify-center"
                      >
                        <Gem
                          className={`${iconSizeClass} text-[#00e701] drop-shadow-[0_0_12px_rgba(0,231,1,0.65)]`}
                        />
                      </motion.div>
                    )}

                    {(isHitMine || (showAsEndReveal && isMine)) && (
                      <motion.div
                        key="mine"
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 20 }}
                      >
                        <Bomb
                          className={`${iconSizeClass} ${
                            isHitMine
                              ? "text-[#ff3b5c] drop-shadow-[0_0_12px_rgba(255,59,92,0.8)]"
                              : "text-[#ff3b5c]/70"
                          }`}
                        />
                      </motion.div>
                    )}

                    {showAsEndReveal && !isMine && (
                      <motion.div
                        key="unpicked-gem"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.45 }}
                      >
                        <Gem className={`${unpickedIconClass} text-[#00e701]`} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}

            {/* Cashout Floating Card */}
            <AnimatePresence>
              {phase === "cashed_out" && (
                <motion.div
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 24 }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="bg-[#101014]/95 backdrop-blur-md border-2 border-[#00e701] rounded-2xl px-7 py-5 text-center shadow-[0_0_40px_rgba(0,231,1,0.35)]">
                    <div className="text-3xl font-extrabold text-[#00e701] tabular-nums">
                      {currentMultiplier.toFixed(2)}×
                    </div>
                    <div className="mt-1 text-sm font-bold text-white tabular-nums">
                      +₹{formatCurrency(currentPayout)}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Stage Toolbar */}
          <div className="w-full max-w-[440px] mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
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
