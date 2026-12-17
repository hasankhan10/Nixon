"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  Shuffle,
  Gem,
  Skull,
} from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import {
  TowerDifficulty,
  TOWER_ROWS,
  TOWER_CONFIG,
  calcTowerMultiplier,
  generateTowerTraps,
} from "@/lib/tower";
import { BetRecord } from "@/components/MinesGame";
import { sound } from "@/lib/sound";

interface TowerGameProps {
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  onRoundComplete: (bet: BetRecord) => void;
  onOpenFairness: () => void;
  onOpenWallet: () => void;
}

type TowerPhase = "idle" | "playing" | "cashed_out" | "busted";

export default function TowerGame({
  balance,
  setBalance,
  serverSeed,
  clientSeed,
  nonce,
  onRoundComplete,
  onOpenFairness,
  onOpenWallet,
}: TowerGameProps) {
  const [betInput, setBetInput] = useState("10.00");
  const [difficulty, setDifficulty] = useState<TowerDifficulty>("medium");
  const [phase, setPhase] = useState<TowerPhase>("idle");
  const [trapBoard, setTrapBoard] = useState<Set<number>[]>([]);
  const [pickedCols, setPickedCols] = useState<(number | null)[]>(
    Array(TOWER_ROWS).fill(null)
  );
  const [currentRow, setCurrentRow] = useState(0); // 0 = bottom, 8 = top
  const [hitTrap, setHitTrap] = useState<{ row: number; col: number } | null>(null);
  const [activeBet, setActiveBet] = useState(0);
  const [muted, setMuted] = useState(false);

  const { cols } = TOWER_CONFIG[difficulty];
  const parsedBet = Math.max(0, parseFloat(betInput) || 0);
  const clearedRows = currentRow;

  const currentMultiplier = useMemo(
    () => calcTowerMultiplier(difficulty, clearedRows),
    [difficulty, clearedRows]
  );

  const currentPayout = +(activeBet * currentMultiplier).toFixed(2);
  const totalProfit = +(currentPayout - activeBet).toFixed(2);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
  };

  const adjustBet = (factor: number) => {
    if (phase === "playing") return;
    sound.playClick();
    const next = Math.min(balance, Math.max(0.1, +(parsedBet * factor).toFixed(2)));
    setBetInput(next.toFixed(2));
  };

  const handleDifficultyChange = (diff: TowerDifficulty) => {
    if (phase === "playing" || diff === difficulty) return;
    sound.playClick();
    setDifficulty(diff);
    setPhase("idle");
    setTrapBoard([]);
    setPickedCols(Array(TOWER_ROWS).fill(null));
    setCurrentRow(0);
    setHitTrap(null);
  };

  const startRound = useCallback(async () => {
    if (phase === "playing") return;
    if (parsedBet <= 0 || parsedBet > balance) {
      onOpenWallet();
      return;
    }

    sound.playBet();
    const board = await generateTowerTraps(serverSeed, clientSeed, nonce, difficulty);

    setBalance((prev) => +(prev - parsedBet).toFixed(2));
    setActiveBet(parsedBet);
    setTrapBoard(board);
    setPickedCols(Array(TOWER_ROWS).fill(null));
    setCurrentRow(0);
    setHitTrap(null);
    setPhase("playing");
  }, [phase, parsedBet, balance, serverSeed, clientSeed, nonce, difficulty, setBalance, onOpenWallet]);

  const finishCashout = useCallback(
    (rowsCleared: number, betAmt: number) => {
      const mult = calcTowerMultiplier(difficulty, rowsCleared);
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
        game: `Tower (${TOWER_CONFIG[difficulty].label})`,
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
    [difficulty, setBalance, onRoundComplete]
  );

  const handleTileClick = useCallback(
    (rowIdx: number, colIdx: number) => {
      if (phase !== "playing" || rowIdx !== currentRow) return;
      const rowTraps = trapBoard[rowIdx];
      if (!rowTraps) return;

      const nextPicked = [...pickedCols];
      nextPicked[rowIdx] = colIdx;
      setPickedCols(nextPicked);

      if (rowTraps.has(colIdx)) {
        sound.playMine();
        setHitTrap({ row: rowIdx, col: colIdx });
        setPhase("busted");

        onRoundComplete({
          id: crypto.randomUUID(),
          game: `Tower (${TOWER_CONFIG[difficulty].label})`,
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

      const nextRow = currentRow + 1;
      setCurrentRow(nextRow);
      sound.playDiamond(nextRow);

      if (nextRow >= TOWER_ROWS) {
        finishCashout(nextRow, activeBet);
      }
    },
    [phase, currentRow, trapBoard, pickedCols, difficulty, activeBet, finishCashout, onRoundComplete]
  );

  const pickRandomTile = () => {
    if (phase !== "playing") return;
    const col = Math.floor(Math.random() * cols);
    handleTileClick(currentRow, col);
  };

  const isRoundOver = phase === "cashed_out" || phase === "busted";
  const rowsTopToBottom = Array.from({ length: TOWER_ROWS }, (_, i) => TOWER_ROWS - 1 - i);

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

            {/* Difficulty Selector */}
            <div>
              <div className="text-xs font-medium text-[#b1bad3] mb-1.5">Difficulty</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(TOWER_CONFIG) as TowerDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    disabled={phase === "playing"}
                    onClick={() => handleDifficultyChange(diff)}
                    className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                      difficulty === diff
                        ? "bg-[#262630] text-[#e5b84b] ring-1 ring-[#e5b84b]/60"
                        : "bg-[#09090b] text-zinc-400 hover:bg-[#1e1e26] hover:text-white"
                    }`}
                  >
                    {TOWER_CONFIG[diff].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Climb Progress */}
            {phase === "playing" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#09090b] border border-white/[0.06] rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b1bad3]">Floor Cleared</span>
                  <span className="font-semibold text-white tabular-nums">
                    {clearedRows} / {TOWER_ROWS}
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

            {/* Action Button */}
            {phase === "playing" ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={clearedRows === 0}
                  onClick={() => finishCashout(clearedRows, activeBet)}
                  className="w-full py-3.5 rounded-xl bg-[#00e701] hover:bg-[#1fff20] active:scale-[0.98] text-[#05130a] font-bold text-sm shadow-[0_0_24px_rgba(0,231,1,0.28)] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer tabular-nums"
                >
                  {clearedRows > 0
                    ? `Cashout ₹${formatCurrency(currentPayout)}`
                    : "Pick Floor 1 to Start"}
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

        {/* Right Tower Stage */}
        <div className="relative p-4 sm:p-6 flex flex-col justify-between min-h-[480px] bg-[radial-gradient(circle_at_top,_rgba(229,184,75,0.06),_transparent_55%)]">
          <div className="relative w-full max-w-[480px] mx-auto space-y-1.5 my-auto">
            {rowsTopToBottom.map((rowIdx) => {
              const isActiveRow = phase === "playing" && rowIdx === currentRow;
              const isClearedRow = rowIdx < currentRow;
              const rowMult = calcTowerMultiplier(difficulty, rowIdx + 1);
              const pickedCol = pickedCols[rowIdx];
              const rowTraps = trapBoard[rowIdx];

              return (
                <div key={rowIdx} className="flex items-center gap-2.5">
                  <div
                    className={`w-16 sm:w-20 text-right text-[11px] font-bold tabular-nums shrink-0 ${
                      isActiveRow
                        ? "text-[#e5b84b]"
                        : isClearedRow
                        ? "text-[#00e701]"
                        : "text-zinc-500"
                    }`}
                  >
                    {rowMult >= 1000
                      ? `${Math.round(rowMult).toLocaleString("en-IN")}×`
                      : `${rowMult.toFixed(2)}×`}
                  </div>

                  <div
                    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                    className={`flex-1 grid gap-1.5 p-1 rounded-xl transition-all ${
                      isActiveRow
                        ? "bg-[#e5b84b]/10 ring-1 ring-[#e5b84b]/60 shadow-[0_0_18px_rgba(229,184,75,0.12)]"
                        : "bg-transparent"
                    }`}
                  >
                    {Array.from({ length: cols }, (_, colIdx) => {
                      const isPicked = pickedCol === colIdx;
                      const isTrap = rowTraps?.has(colIdx) ?? false;
                      const isHitTrap = hitTrap?.row === rowIdx && hitTrap?.col === colIdx;
                      const showSafeGem = (isPicked && !isTrap) || (isRoundOver && !isTrap);
                      const showTrap = isHitTrap || (isRoundOver && isTrap);

                      return (
                        <motion.button
                          key={colIdx}
                          type="button"
                          disabled={!isActiveRow}
                          onClick={() => handleTileClick(rowIdx, colIdx)}
                          whileHover={isActiveRow ? { y: -1 } : undefined}
                          whileTap={isActiveRow ? { scale: 0.96 } : undefined}
                          className={`h-9 sm:h-10 rounded-lg flex items-center justify-center transition-colors ${
                            isHitTrap
                              ? "bg-[#ff3b5c]/25 border border-[#ff3b5c]"
                              : isPicked && !isTrap
                              ? "bg-[#09090b] border border-[#00e701]/50"
                              : isActiveRow
                              ? "bg-[#262630] hover:bg-[#31313d] border-b-2 border-[#16161c] cursor-pointer"
                              : isRoundOver
                              ? "bg-[#09090b]/70 border border-white/[0.04] opacity-55"
                              : "bg-[#16161c] border border-white/[0.04]"
                          }`}
                        >
                          {showSafeGem && (
                            <Gem
                              className={`w-4 h-4 sm:w-5 sm:h-5 ${
                                isPicked ? "text-[#00e701]" : "text-[#00e701]/45"
                              }`}
                            />
                          )}
                          {showTrap && (
                            <Skull
                              className={`w-4 h-4 sm:w-5 sm:h-5 ${
                                isHitTrap ? "text-[#ff3b5c]" : "text-[#ff3b5c]/60"
                              }`}
                            />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Cashout Overlay */}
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
          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#b1bad3]">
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
