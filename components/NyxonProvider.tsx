"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { BetRecord } from "@/components/MinesGame";
import { randomHex, sha256Hex } from "@/lib/mines";

export type WalletMode = "demo" | "real";

const DEMO_PLAYERS = ["krypto99", "velvet_x", "apex_hi", "nyx_vip", "sol_whale", "mira_77"];

function makeSimulatedBet(): BetRecord {
  const betAmount = [50, 100, 250, 500, 1000, 2500][Math.floor(Math.random() * 6)];
  const won = Math.random() > 0.42;
  const mult = won ? +(1.14 + Math.random() * 4.5).toFixed(2) : 0;
  return {
    id: crypto.randomUUID(),
    game: "Mines",
    user: DEMO_PLAYERS[Math.floor(Math.random() * DEMO_PLAYERS.length)],
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    betAmount,
    multiplier: mult,
    payout: +(betAmount * mult).toFixed(2),
    won,
  };
}

interface NyxonContextValue {
  walletMode: WalletMode;
  setWalletMode: (mode: WalletMode) => void;
  demoBalance: number;
  setDemoBalance: React.Dispatch<React.SetStateAction<number>>;
  realBalance: number;
  setRealBalance: React.Dispatch<React.SetStateAction<number>>;
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  serverSeed: string;
  serverSeedHash: string;
  previousServerSeed: string | null;
  clientSeed: string;
  setClientSeed: (seed: string) => void;
  nonce: number;
  myBets: BetRecord[];
  allBets: BetRecord[];
  recordBet: (bet: BetRecord) => void;
  rotateSeed: () => void;
  walletOpen: boolean;
  setWalletOpen: (v: boolean) => void;
  fairnessOpen: boolean;
  setFairnessOpen: (v: boolean) => void;
}

const NyxonContext = createContext<NyxonContextValue | null>(null);

export function NyxonProvider({ children }: { children: ReactNode }) {
  const [walletMode, setWalletMode] = useState<WalletMode>("demo");
  const [demoBalance, setDemoBalance] = useState(1000.0);
  const [realBalance, setRealBalance] = useState(0.0);
  const [walletOpen, setWalletOpen] = useState(false);
  const [fairnessOpen, setFairnessOpen] = useState(false);

  const [serverSeed, setServerSeed] = useState("nyxon-demo-initial-seed-2026");
  const [serverSeedHash, setServerSeedHash] = useState("loading...");
  const [previousServerSeed, setPreviousServerSeed] = useState<string | null>(null);
  const [clientSeed, setClientSeed] = useState("nyxon-player");
  const [nonce, setNonce] = useState(0);

  const [myBets, setMyBets] = useState<BetRecord[]>([]);
  const [allBets, setAllBets] = useState<BetRecord[]>([]);

  const balance = walletMode === "demo" ? demoBalance : realBalance;
  const setBalance = walletMode === "demo" ? setDemoBalance : setRealBalance;

  useEffect(() => {
    sha256Hex(serverSeed).then(setServerSeedHash);
  }, [serverSeed]);

  useEffect(() => {
    setAllBets(Array.from({ length: 6 }, makeSimulatedBet));
    const timer = setInterval(() => {
      setAllBets((prev) => [makeSimulatedBet(), ...prev].slice(0, 20));
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const recordBet = useCallback(
    (bet: BetRecord) => {
      const taggedBet: BetRecord = {
        ...bet,
        user: walletMode === "real" ? "You (Real)" : "You (Demo)",
      };
      setNonce((n) => n + 1);
      setMyBets((prev) => [taggedBet, ...prev].slice(0, 20));
      setAllBets((prev) => [taggedBet, ...prev].slice(0, 20));
    },
    [walletMode]
  );

  const rotateSeed = useCallback(() => {
    setPreviousServerSeed(serverSeed);
    setServerSeed(randomHex(16));
    setNonce(0);
  }, [serverSeed]);

  return (
    <NyxonContext.Provider
      value={{
        walletMode,
        setWalletMode,
        demoBalance,
        setDemoBalance,
        realBalance,
        setRealBalance,
        balance,
        setBalance,
        serverSeed,
        serverSeedHash,
        previousServerSeed,
        clientSeed,
        setClientSeed,
        nonce,
        myBets,
        allBets,
        recordBet,
        rotateSeed,
        walletOpen,
        setWalletOpen,
        fairnessOpen,
        setFairnessOpen,
      }}
    >
      {children}
    </NyxonContext.Provider>
  );
}

export function useNyxon() {
  const ctx = useContext(NyxonContext);
  if (!ctx) throw new Error("useNyxon must be used inside NyxonProvider");
  return ctx;
}
