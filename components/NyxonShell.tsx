"use client";

import { useState, ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Gamepad2,
  Info,
  Bomb,
  TrendingUp,
  Dices,
  CircleDot,
  Rocket,
  Layers,
  Eye,
  Disc3,
  Wallet,
  Menu,
  X,
} from "lucide-react";
import { useNyxon } from "@/components/NyxonProvider";
import { WalletModal, FairnessModal } from "@/components/Modals";
import NyxonLogo from "@/components/NyxonLogo";
import { formatCurrency } from "@/lib/mines";
import { sound } from "@/lib/sound";

export default function NyxonShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    walletMode,
    setWalletMode,
    demoBalance,
    setDemoBalance,
    realBalance,
    balance,
    walletOpen,
    setWalletOpen,
    fairnessOpen,
    setFairnessOpen,
    serverSeedHash,
    previousServerSeed,
    clientSeed,
    setClientSeed,
    nonce,
    rotateSeed,
  } = useNyxon();

  const navLinks = [
    { href: "/", label: "Home", icon: Home },
    { href: "/#games", label: "Games", icon: Gamepad2 },
    { href: "/about", label: "About", icon: Info },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#101014] border-r border-white/[0.06] flex flex-col justify-between p-4 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1.5">
            <Link
              href="/"
              onClick={() => {
                sound.playClick();
                setSidebarOpen(false);
              }}
            >
              <NyxonLogo size={34} />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-zinc-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.replace("/#", "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    sound.playClick();
                    setSidebarOpen(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#1e1e26] text-white border border-[#e5b84b]/25"
                      : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-[#e5b84b]" : ""}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 px-2 mb-2">
              Nyxon Originals
            </div>
            <div className="space-y-1">
              <Link
                href="/games/mines"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/mines"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Bomb className="w-4 h-4 text-[#e5b84b]" />
                  Mines
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/crash"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/crash"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <TrendingUp className="w-4 h-4 text-[#e5b84b]" />
                  Crash
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/dice"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/dice"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Dices className="w-4 h-4 text-[#e5b84b]" />
                  Dice
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/plinko"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/plinko"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <CircleDot className="w-4 h-4 text-[#e5b84b]" />
                  Plinko
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/limbo"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/limbo"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Rocket className="w-4 h-4 text-[#e5b84b]" />
                  Limbo
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/tower"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/tower"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-[#e5b84b]" />
                  Tower
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/cups"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/cups"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#e5b84b]" />
                  Cups
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
              <Link
                href="/games/wheel"
                onClick={() => {
                  sound.playClick();
                  setSidebarOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  pathname === "/games/wheel"
                    ? "bg-[#1e1e26] text-white border border-[#e5b84b]/40"
                    : "text-zinc-400 hover:bg-[#16161c] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Disc3 className="w-4 h-4 text-[#e5b84b]" />
                  Wheel
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#e5b84b]/15 text-[#e5b84b]">
                  LIVE
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[#16161c] border border-white/[0.06] rounded-xl p-3 text-xs">
          <div className="font-semibold text-white mb-0.5">
            {walletMode === "demo" ? "Demo Mode Active" : "Real Mode Active"}
          </div>
          <p className="text-zinc-400 text-[11px] leading-relaxed">
            {walletMode === "demo"
              ? "Playing with free virtual credits. Switch to Real Mode anytime."
              : "Deposit real ₹ via UPI in Wallet to play for real payouts."}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pl-60 flex flex-col min-h-screen min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#101014]/90 backdrop-blur-md border-b border-white/[0.06] px-4 sm:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-[#16161c] text-zinc-400"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="ml-auto flex items-center gap-2">
            {/* Demo / Real Mode Toggle */}
            <div className="flex items-center bg-[#16161c] border border-white/[0.08] rounded-xl p-0.5 text-[11px] font-bold">
              {(["demo", "real"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setWalletMode(m);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg capitalize transition cursor-pointer ${
                    walletMode === m
                      ? m === "real"
                        ? "bg-[#00e701] text-[#05130a]"
                        : "bg-[#262630] text-[#e5b84b]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-[#16161c] border border-white/[0.08] rounded-xl p-1 pl-3.5 gap-3">
              <span className="text-sm font-bold tabular-nums text-white">
                ₹{formatCurrency(balance)}
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setWalletOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#f5d061] to-[#e5b84b] hover:brightness-110 text-[#09090b] text-xs font-bold transition cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                {walletMode === "real" ? "Deposit" : "Wallet"}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-8">
          {children}
        </main>

        <footer className="border-t border-white/[0.06] px-4 sm:px-6 py-4 text-xs text-zinc-500 flex flex-wrap items-center justify-between gap-3 max-w-6xl w-full mx-auto">
          <span>© 2026 Nyxon. Play responsibly.</span>
          <div className="flex items-center gap-4">
            <Link
              href="/about"
              onClick={() => sound.playClick()}
              className="hover:text-white transition"
            >
              About
            </Link>
            <Link
              href="/privacy"
              onClick={() => sound.playClick()}
              className="hover:text-[#e5b84b] transition"
            >
              Privacy Policy
            </Link>
          </div>
        </footer>
      </div>

      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        walletMode={walletMode}
        onChangeMode={setWalletMode}
        demoBalance={demoBalance}
        realBalance={realBalance}
        onTopUpDemo={(amt) => {
          sound.playTopUp();
          setDemoBalance((b) => +(b + amt).toFixed(2));
        }}
        onResetDemo={() => {
          sound.playClick();
          setDemoBalance(1000.0);
        }}
      />

      <FairnessModal
        open={fairnessOpen}
        onClose={() => setFairnessOpen(false)}
        serverSeedHash={serverSeedHash}
        previousServerSeed={previousServerSeed}
        clientSeed={clientSeed}
        nonce={nonce}
        onUpdateClientSeed={setClientSeed}
        onRotateSeed={rotateSeed}
      />
    </div>
  );
}
