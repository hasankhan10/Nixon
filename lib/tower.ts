// Exact Stake-style Dragon Tower math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

import { hmacSha256Bytes, HOUSE_EDGE } from "@/lib/mines";

export type TowerDifficulty = "easy" | "medium" | "hard" | "expert" | "master";

export const TOWER_ROWS = 9;

export const TOWER_CONFIG: Record<
  TowerDifficulty,
  { label: string; cols: number; traps: number }
> = {
  easy: { label: "Easy", cols: 4, traps: 1 },
  medium: { label: "Medium", cols: 3, traps: 1 },
  hard: { label: "Hard", cols: 2, traps: 1 },
  expert: { label: "Expert", cols: 3, traps: 2 },
  master: { label: "Master", cols: 4, traps: 3 },
};

export function calcTowerMultiplier(
  difficulty: TowerDifficulty,
  clearedRows: number
): number {
  if (clearedRows <= 0) return 1.0;
  const { cols, traps } = TOWER_CONFIG[difficulty];
  const safe = cols - traps;
  const raw = (1 - HOUSE_EDGE) * Math.pow(cols / safe, clearedRows);
  return Math.max(1.0, Math.floor(raw * 100) / 100);
}

/**
 * Generates deterministic trap column indices for each of the 9 rows (0 = bottom, 8 = top).
 */
export async function generateTowerTraps(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  difficulty: TowerDifficulty
): Promise<Set<number>[]> {
  const { cols, traps } = TOWER_CONFIG[difficulty];
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:tower`);
  const board: Set<number>[] = [];

  for (let r = 0; r < TOWER_ROWS; r++) {
    const pool = Array.from({ length: cols }, (_, i) => i);
    for (let t = 0; t < traps; t++) {
      const byteVal = bytes[(r * 3 + t) % bytes.length];
      const swapIdx = t + (byteVal % (cols - t));
      [pool[t], pool[swapIdx]] = [pool[swapIdx], pool[t]];
    }
    board.push(new Set(pool.slice(0, traps)));
  }

  return board;
}
