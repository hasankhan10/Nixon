// Exact Stake-style Dice math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

import { hmacSha256Bytes } from "@/lib/mines";

export type DiceMode = "under" | "over";

/**
 * Generates a deterministic roll in [0.00, 99.99] from (serverSeed, clientSeed, nonce).
 */
export async function generateDiceRoll(
  serverSeed: string,
  clientSeed: string,
  nonce: number
): Promise<number> {
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:dice`);
  const uint32 =
    ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  const roll = Math.floor((uint32 / 4294967296) * 10000) / 100;
  return Math.min(99.99, Math.max(0, roll));
}

export function calcDiceMultiplier(winChance: number): number {
  const clamped = Math.min(98, Math.max(1, winChance));
  return Math.max(1.01, Math.floor((99 / clamped) * 100) / 100);
}

export function calcWinChanceFromMultiplier(multiplier: number): number {
  const clamped = Math.min(99, Math.max(1.01, multiplier));
  return Math.min(98, Math.max(1, +(99 / clamped).toFixed(2)));
}

export function isDiceWin(roll: number, winChance: number, mode: DiceMode): boolean {
  if (mode === "under") {
    return roll < winChance;
  }
  const target = +(100 - winChance).toFixed(2);
  return roll >= target;
}
