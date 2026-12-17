// Exact Stake-style Mines math (1% House Edge / 99% RTP) + Provably Fair Web Crypto RNG

export type GridDimension = 3 | 5 | 8;
export const HOUSE_EDGE = 0.01;

export function calcMinesMultiplier(
  mines: number,
  diamondsFound: number,
  totalTiles = 25
): number {
  if (diamondsFound <= 0) return 1.0;
  if (mines < 1 || mines >= totalTiles) return 1.0;

  let probability = 1;
  for (let i = 0; i < diamondsFound; i++) {
    probability *= (totalTiles - mines - i) / (totalTiles - i);
  }

  const raw = (1 - HOUSE_EDGE) / probability;
  return Math.max(1.0, Math.floor(raw * 100) / 100);
}

export function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hmacSha256Bytes(key: string, message: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return new Uint8Array(sig);
}

/**
 * Generates deterministic mine indices (0..totalTiles-1) from (serverSeed, clientSeed, nonce).
 * Expands HMAC-SHA256 output across blocks so even 8x8 (64 tiles) has full entropy.
 */
export async function generateMinePositions(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  minesCount: number,
  totalTiles = 25
): Promise<Set<number>> {
  const pool = Array.from({ length: totalTiles }, (_, i) => i);
  const blockCache = new Map<number, Uint8Array>();

  for (let i = 0; i < minesCount; i++) {
    const blockIdx = Math.floor(i / 16);
    let bytes = blockCache.get(blockIdx);
    if (!bytes) {
      bytes = await hmacSha256Bytes(serverSeed, `${clientSeed}:${nonce}:${blockIdx}`);
      blockCache.set(blockIdx, bytes);
    }
    const offset = (i % 16) * 2;
    const rand = ((bytes[offset] << 8) | bytes[offset + 1]) % (totalTiles - i);
    const swapIdx = i + rand;
    [pool[i], pool[swapIdx]] = [pool[swapIdx], pool[i]];
  }

  return new Set(pool.slice(0, minesCount));
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
