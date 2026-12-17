// Production-grade 3-Cup Shell Game: Cryptographic HMAC-SHA256 outcome (anti-slowmo/recording)

import { hmacSha256Bytes } from "@/lib/mines";

export type CupsDifficulty = "easy" | "medium" | "hard";

export const CUPS_CONFIG: Record<
  CupsDifficulty,
  { label: string; balls: number; swaps: number; swapMs: number; multiplier: number }
> = {
  easy: {
    label: "Easy",
    balls: 1,
    swaps: 12,
    swapMs: 115,
    multiplier: 1.98,
  },
  medium: {
    label: "Medium",
    balls: 1,
    swaps: 18,
    swapMs: 80,
    multiplier: 2.97,
  },
  hard: {
    label: "Hard",
    balls: 1,
    swaps: 26,
    swapMs: 55,
    multiplier: 3.96,
  },
};

export interface SwapStep {
  slotA: number;
  slotB: number;
}

/**
 * Generates an independent cryptographic winning slot (0..2) via HMAC-SHA256
 * plus a visual shuffle sequence—preventing screen-recording or frame-scrubbing exploits.
 */
export async function generateCupsRound(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  difficulty: CupsDifficulty
): Promise<{
  initialBallSlots: number[];
  finalWinningSlots: number[];
  swaps: SwapStep[];
}> {
  const { swaps: swapCount } = CUPS_CONFIG[difficulty];
  const outcomeBytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:cups:outcome`);
  const bytes0 = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:cups:0`);
  const bytes1 = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:cups:1`);

  const bytes = new Uint8Array(bytes0.length + bytes1.length);
  bytes.set(bytes0, 0);
  bytes.set(bytes1, bytes0.length);

  const initialCup = bytes[0] % 3;
  const finalWinningSlot = outcomeBytes[0] % 3;
  const swaps: SwapStep[] = [];

  for (let i = 0; i < swapCount; i++) {
    const b1 = bytes[(i * 2 + 1) % bytes.length];
    const b2 = bytes[(i * 2 + 2) % bytes.length];
    const slotA = b1 % 3;
    const slotB = (slotA + 1 + (b2 % 2)) % 3;
    swaps.push({ slotA, slotB });
  }

  return {
    initialBallSlots: [initialCup],
    finalWinningSlots: [finalWinningSlot],
    swaps,
  };
}
