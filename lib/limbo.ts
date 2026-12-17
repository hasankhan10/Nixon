// Exact Stake-style Limbo math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

import { hmacSha256Bytes } from "@/lib/mines";

export async function generateLimboResult(
  serverSeed: string,
  clientSeed: string,
  nonce: number
): Promise<number> {
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:limbo`);

  let h = 0;
  for (let i = 0; i < 6; i++) {
    h = h * 256 + bytes[i];
  }
  h = h * 16 + (bytes[6] >> 4);

  const u = h / 4503599627370496; // 2^52
  if (u < 0.01) return 1.0;

  const raw = 0.99 / (1 - u);
  return Math.max(1.0, Math.min(1000000, Math.floor(raw * 100) / 100));
}

export function calcLimboWinChance(targetMultiplier: number): number {
  const clamped = Math.max(1.01, targetMultiplier);
  return Math.min(98.02, +(99 / clamped).toFixed(2));
}
