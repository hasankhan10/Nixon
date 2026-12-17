// Exact Stake-style Crash math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

import { hmacSha256Bytes } from "@/lib/mines";

export const CRASH_GROWTH_RATE = 0.085; // M(t) = e^(0.085 * t)

/**
 * Derives a provably fair crash point with 1% House Edge (99% RTP).
 * P(Crash >= M) = 0.99 / M for all M >= 1.00, with 1% instant-bust at 1.00x.
 */
export async function generateCrashPoint(
  serverSeed: string,
  clientSeed: string,
  nonce: number
): Promise<number> {
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:crash`);

  // Build 52-bit integer from first 7 bytes (52 bits of precision)
  let h = 0;
  for (let i = 0; i < 6; i++) {
    h = h * 256 + bytes[i];
  }
  h = h * 16 + (bytes[6] >> 4);

  const u = h / 4503599627370496; // 2^52
  if (u < 0.01) return 1.0;

  const raw = 0.99 / (1 - u);
  return Math.max(1.0, Math.min(10000, Math.floor(raw * 100) / 100));
}

export function multiplierAtTime(elapsedSeconds: number): number {
  return Math.max(1.0, Math.exp(CRASH_GROWTH_RATE * Math.max(0, elapsedSeconds)));
}

export function timeForMultiplier(multiplier: number): number {
  if (multiplier <= 1.0) return 0;
  return Math.log(multiplier) / CRASH_GROWTH_RATE;
}
