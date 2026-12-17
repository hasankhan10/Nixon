import React from "react";

interface NyxonLogoProps {
  showWordmark?: boolean;
  size?: number;
}

export default function NyxonLogo({ showWordmark = true, size = 34 }: NyxonLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Nyxon Logo"
        className="shrink-0 drop-shadow-[0_0_12px_rgba(229,184,75,0.28)]"
      >
        <defs>
          <linearGradient id="nyxon-gold" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FCE38A" />
            <stop offset="50%" stopColor="#E5B84B" />
            <stop offset="100%" stopColor="#B8861B" />
          </linearGradient>
          <linearGradient id="nyxon-obsidian" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#18181D" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
        </defs>

        {/* Chamfered Octagonal Vault Frame */}
        <path
          d="M12 2.5H28L37.5 12V28L28 37.5H12L2.5 28V12L12 2.5Z"
          fill="url(#nyxon-obsidian)"
          stroke="url(#nyxon-gold)"
          strokeWidth="1.75"
        />

        {/* Left & Right Geometric Blades forming 'N' */}
        <path
          d="M12 29V11H16.2L23.8 22.4V11H28V29H23.8L16.2 17.6V29H12Z"
          fill="url(#nyxon-gold)"
        />

        {/* Center Diamond Cut Accent */}
        <path
          d="M20 17.2L22.2 20L20 22.8L17.8 20L20 17.2Z"
          fill="#09090B"
        />
      </svg>

      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-[0.12em] bg-gradient-to-r from-[#FCE38A] via-[#E5B84B] to-[#C8962E] bg-clip-text text-transparent">
          NYXON
        </span>
      )}
    </div>
  );
}
