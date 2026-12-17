import type { Metadata } from "next";
import { Sora, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { NyxonProvider } from "@/components/NyxonProvider";
import NyxonShell from "@/components/NyxonShell";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nyxon — Private High-Roller Gaming",
  description: "Obsidian & Liquid Gold provably fair gaming platform. Play Mines and Nyxon Originals.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${jakarta.variable} ${jetbrains.variable} dark h-full`}
    >
      <body className="min-h-full bg-[#09090b] text-white selection:bg-[#e5b84b]/30 selection:text-white">
        <NyxonProvider>
          <NyxonShell>{children}</NyxonShell>
        </NyxonProvider>
      </body>
    </html>
  );
}
