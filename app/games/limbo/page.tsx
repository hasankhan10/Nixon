"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import LimboGame from "@/components/LimboGame";
import LiveBetsTable from "@/components/LiveBetsTable";
import { useNyxon } from "@/components/NyxonProvider";
import { sound } from "@/lib/sound";

export default function LimboPage() {
  const {
    balance,
    setBalance,
    serverSeed,
    clientSeed,
    nonce,
    myBets,
    allBets,
    recordBet,
    setFairnessOpen,
    setWalletOpen,
  } = useNyxon();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          onClick={() => sound.playClick()}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#b1bad3] hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Lobby
        </Link>
        <span className="text-xs font-semibold text-[#e5b84b]">
          Limbo • 1% House Edge
        </span>
      </div>

      <LimboGame
        balance={balance}
        setBalance={setBalance}
        serverSeed={serverSeed}
        clientSeed={clientSeed}
        nonce={nonce}
        onRoundComplete={recordBet}
        onOpenFairness={() => setFairnessOpen(true)}
        onOpenWallet={() => setWalletOpen(true)}
      />

      <LiveBetsTable myBets={myBets} allBets={allBets} />
    </div>
  );
}
