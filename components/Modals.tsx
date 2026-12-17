"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Wallet,
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { formatCurrency } from "@/lib/mines";
import { WalletMode } from "@/components/NyxonProvider";
import { sound } from "@/lib/sound";

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
  walletMode: WalletMode;
  onChangeMode: (mode: WalletMode) => void;
  demoBalance: number;
  realBalance: number;
  onTopUpDemo: (amount: number) => void;
  onResetDemo: () => void;
}

export function WalletModal({
  open,
  onClose,
  walletMode,
  onChangeMode,
  demoBalance,
  realBalance,
  onTopUpDemo,
  onResetDemo,
}: WalletModalProps) {
  const [activeTab, setActiveTab] = useState<WalletMode>(walletMode);
  const [realAction, setRealAction] = useState<"deposit" | "withdraw">("deposit");
  const [upiAmount, setUpiAmount] = useState("500");
  const [upiId, setUpiId] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const handleRealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    if (realAction === "deposit") {
      setNotice(
        "Real UPI deposits activate once your Supabase backend & UPI gateway keys are connected."
      );
    } else {
      setNotice(
        realBalance < 200
          ? "Minimum withdrawal is ₹200.00 in Real Mode."
          : "Withdrawal request queued (connect Supabase + UPI Payout API to process)."
      );
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="w-full max-w-md bg-[#16161c] border border-[#e5b84b]/25 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Wallet className="w-5 h-5 text-[#e5b84b]" />
                <h2 className="font-display text-base font-bold text-white">Nyxon Wallet</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#09090b] p-1 rounded-xl border border-white/[0.06] mb-5">
              {(["demo", "real"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveTab(m);
                    onChangeMode(m);
                    setNotice(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                    activeTab === m
                      ? m === "real"
                        ? "bg-[#00e701] text-[#05130a]"
                        : "bg-gradient-to-r from-[#f5d061] to-[#e5b84b] text-[#09090b]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {m === "demo" ? "Demo Wallet" : "Real Wallet (₹)"}
                </button>
              ))}
            </div>

            {activeTab === "demo" ? (
              <>
                <div className="bg-[#09090b] border border-white/[0.06] rounded-xl p-4 mb-4">
                  <div className="text-xs text-zinc-400">Demo Balance (Virtual Credits)</div>
                  <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
                    ₹{formatCurrency(demoBalance)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <button
                    type="button"
                    onClick={() => onTopUpDemo(1000)}
                    className="py-3 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] font-bold text-sm transition cursor-pointer"
                  >
                    +₹1,000 Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => onTopUpDemo(5000)}
                    className="py-3 rounded-xl bg-[#262630] hover:bg-[#31313d] text-white font-bold text-sm transition cursor-pointer"
                  >
                    +₹5,000 Demo
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onResetDemo}
                  className="w-full py-2.5 rounded-xl bg-[#09090b] hover:bg-[#1e1e26] text-xs font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  Reset Demo Balance to ₹1,000.00
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#09090b] border border-[#00e701]/25 rounded-xl p-4">
                  <div className="text-xs text-zinc-400">Real INR Balance</div>
                  <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
                    ₹{formatCurrency(realBalance)}
                  </div>
                </div>

                {/* Deposit / Withdraw Tabs */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRealAction("deposit");
                      setNotice(null);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      realAction === "deposit"
                        ? "bg-[#262630] text-white ring-1 ring-[#00e701]/50"
                        : "bg-[#09090b] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5 text-[#00e701]" />
                    Deposit UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRealAction("withdraw");
                      setNotice(null);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      realAction === "withdraw"
                        ? "bg-[#262630] text-white ring-1 ring-[#e5b84b]/50"
                        : "bg-[#09090b] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#e5b84b]" />
                    Withdraw UPI
                  </button>
                </div>

                <form onSubmit={handleRealSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-zinc-400 mb-1">
                      Amount (₹) {realAction === "withdraw" && "• Min ₹200"}
                    </label>
                    <input
                      type="number"
                      min={realAction === "withdraw" ? 200 : 100}
                      value={upiAmount}
                      onChange={(e) => setUpiAmount(e.target.value)}
                      className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm font-bold text-white tabular-nums outline-none focus:border-[#e5b84b]/60"
                    />
                  </div>

                  {realAction === "deposit" ? (
                    <div className="grid grid-cols-4 gap-1.5">
                      {["100", "500", "1000", "5000"].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setUpiAmount(amt);
                          }}
                          className="py-1.5 rounded-lg bg-[#09090b] hover:bg-[#1e1e26] text-[11px] font-semibold text-zinc-300 tabular-nums cursor-pointer"
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-zinc-400 mb-1">Your UPI ID</label>
                      <input
                        type="text"
                        placeholder="name@okaxis"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-[#e5b84b]/60"
                      />
                    </div>
                  )}

                  {notice && (
                    <div className="flex items-start gap-2 bg-[#09090b] border border-[#e5b84b]/30 rounded-xl p-2.5 text-[11px] text-[#e5b84b]">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{notice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#00e701] hover:bg-[#1fff20] text-[#05130a] font-bold text-sm transition cursor-pointer"
                  >
                    {realAction === "deposit" ? `Deposit ₹${upiAmount} via UPI` : "Request UPI Withdrawal"}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface FairnessModalProps {
  open: boolean;
  onClose: () => void;
  serverSeedHash: string;
  previousServerSeed: string | null;
  clientSeed: string;
  nonce: number;
  onUpdateClientSeed: (seed: string) => void;
  onRotateSeed: () => void;
}

export function FairnessModal({
  open,
  onClose,
  serverSeedHash,
  previousServerSeed,
  clientSeed,
  nonce,
  onUpdateClientSeed,
  onRotateSeed,
}: FairnessModalProps) {
  const [draftSeed, setDraftSeed] = useState(clientSeed);
  const [copied, setCopied] = useState(false);

  const copyHash = () => {
    navigator.clipboard.writeText(serverSeedHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="w-full max-w-lg bg-[#16161c] border border-[#e5b84b]/25 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#e5b84b]" />
                <h2 className="font-display text-base font-bold text-white">Provably Fair</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1.5">
                  Active Server Seed (SHA-256 Hash)
                </label>
                <div className="flex items-center gap-2 bg-[#09090b] border border-white/[0.06] rounded-xl px-3 py-2.5">
                  <span className="font-mono text-white/90 truncate flex-1">
                    {serverSeedHash}
                  </span>
                  <button
                    type="button"
                    onClick={copyHash}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#00e701]" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1.5">Client Seed</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draftSeed}
                    onChange={(e) => setDraftSeed(e.target.value)}
                    className="flex-1 bg-[#09090b] border border-white/[0.06] rounded-xl px-3 py-2.5 font-mono text-white outline-none focus:border-[#e5b84b]/60"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateClientSeed(draftSeed || "nyxon-player")}
                    className="px-4 rounded-xl bg-[#262630] hover:bg-[#31313d] font-semibold text-white cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#09090b] border border-white/[0.06] rounded-xl px-3.5 py-2.5">
                <span className="text-zinc-400">Total Bets (Nonce)</span>
                <span className="font-mono font-bold text-white tabular-nums">{nonce}</span>
              </div>

              {previousServerSeed && (
                <div className="bg-[#09090b] border border-[#e5b84b]/30 rounded-xl p-3">
                  <div className="text-[#e5b84b] font-semibold mb-1">
                    Previous Server Seed (Revealed)
                  </div>
                  <div className="font-mono text-white/80 break-all">{previousServerSeed}</div>
                </div>
              )}

              <button
                type="button"
                onClick={onRotateSeed}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Rotate Server Seed & Reveal Previous
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
