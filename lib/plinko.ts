// Exact Stake-style Plinko math (Binomial distribution + 1% House Edge / 99% RTP)

import { hmacSha256Bytes } from "@/lib/mines";

export type PlinkoRows = 8 | 12 | 16;
export type PlinkoRisk = "low" | "medium" | "high";

const RAW_TABLES: Record<PlinkoRows, Record<PlinkoRisk, number[]>> = {
  8: {
    low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
    medium: [13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
    high: [29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
  },
  12: {
    low: [10, 3.0, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3.0, 10],
    medium: [33, 11, 4.0, 2.0, 1.1, 0.6, 0.3, 0.6, 1.1, 2.0, 4.0, 11, 33],
    high: [170, 24, 8.1, 2.0, 0.7, 0.2, 0.2, 0.2, 0.7, 2.0, 8.1, 24, 170],
  },
  16: {
    low: [16, 9.0, 2.0, 1.4, 1.4, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.4, 1.4, 2.0, 9.0, 16],
    medium: [110, 41, 10, 5.0, 3.0, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 3.0, 5.0, 10, 41, 110],
    high: [1000, 130, 26, 9.0, 4.0, 2.0, 0.2, 0.2, 0.2, 0.2, 0.2, 2.0, 4.0, 9.0, 26, 130, 1000],
  },
};

export function getPlinkoMultipliers(rows: PlinkoRows, risk: PlinkoRisk): number[] {
  return RAW_TABLES[rows][risk];
}

/**
 * Generates a deterministic array of 0 (Left) / 1 (Right) turns of length `rows`.
 * Each row is an independent 50/50 Bernoulli trial from HMAC-SHA256.
 */
export async function generatePlinkoPath(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  rows: PlinkoRows
): Promise<{ path: (0 | 1)[]; bucketIndex: number }> {
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:plinko`);
  const path: (0 | 1)[] = [];
  let bucketIndex = 0;

  for (let i = 0; i < rows; i++) {
    const bit = ((bytes[Math.floor(i / 8)] >> (i % 8)) & 1) as 0 | 1;
    path.push(bit);
    bucketIndex += bit;
  }

  return { path, bucketIndex };
}
