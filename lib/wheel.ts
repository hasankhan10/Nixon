// Exact Stake-style Wheel math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

import { hmacSha256Bytes } from "@/lib/mines";

export type WheelRisk = "low" | "medium" | "high";
export type WheelSegments = 10 | 20 | 30 | 50;

/**
 * Builds deterministic, exact 99% RTP segment multiplier array for (risk, segments).
 */
export function getWheelSegments(risk: WheelRisk, segments: WheelSegments): number[] {
  if (risk === "high") {
    const jackpot = +(segments * 0.99).toFixed(2);
    return Array.from({ length: segments }, (_, i) => (i === 0 ? jackpot : 0));
  }

  if (risk === "low") {
    // Per 10 segments: 7x 1.20, 1x 1.50, 2x 0.00 -> sum = 9.90 -> exact 99% RTP
    const pattern = [1.2, 1.2, 0, 1.2, 1.5, 1.2, 1.2, 0, 1.2, 1.2];
    const repeats = segments / 10;
    return Array.from({ length: repeats }, () => pattern).flat();
  }

  // Medium: per 10 segments: 5x 0.00, 2x 1.50, 1x 1.90, 1x 2.00, 1x 3.00 -> sum = 9.90 -> exact 99% RTP
  const pattern = [0, 1.5, 0, 2.0, 0, 1.5, 0, 3.0, 0, 1.9];
  const repeats = segments / 10;
  return Array.from({ length: repeats }, () => pattern).flat();
}

export async function generateWheelSpin(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  segments: WheelSegments
): Promise<{ segmentIndex: number; subOffset: number }> {
  const bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:wheel`);
  const uint32 =
    ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  const segmentIndex = uint32 % segments;
  // Natural landing position inside the winning segment (-0.32 .. +0.32 of segment width)
  const subOffset = ((bytes[4] / 255) - 0.5) * 0.64;
  return { segmentIndex, subOffset };
}
