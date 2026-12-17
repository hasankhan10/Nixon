"use client";

import React from "react";

export type GameId =
  | "mines"
  | "crash"
  | "dice"
  | "plinko"
  | "limbo"
  | "tower"
  | "cups"
  | "wheel";

export default function GameThumbnail({ id }: { id: GameId }) {
  switch (id) {
    case "mines":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <defs>
            <radialGradient id="mines-bg" cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#1b2e22" />
              <stop offset="100%" stopColor="#09090b" />
            </radialGradient>
          </defs>
          <rect width="320" height="180" fill="url(#mines-bg)" />
          {/* 3x3 Mini Grid */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const x = 92 + c * 48;
              const y = 24 + r * 44;
              const isGem = (r === 0 && c === 1) || (r === 1 && c === 0) || (r === 2 && c === 2);
              const isBomb = r === 1 && c === 2;
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={x}
                    y={y}
                    width="40"
                    height="36"
                    rx="8"
                    fill={isBomb ? "#2c1118" : isGem ? "#0d261a" : "#1f1f28"}
                    stroke={isBomb ? "#ff3b5c" : isGem ? "#00e701" : "#323240"}
                    strokeWidth="1.5"
                  />
                  {isGem && (
                    <path
                      d={`M${x + 20} ${y + 9} L${x + 29} ${y + 18} L${x + 20} ${y + 27} L${x + 11} ${y + 18} Z`}
                      fill="#00e701"
                    />
                  )}
                  {isBomb && (
                    <circle cx={x + 20} cy={y + 18} r="7" fill="#ff3b5c" />
                  )}
                </g>
              );
            })
          )}
          {/* High-CTR Multiplier Tag */}
          <rect x="14" y="138" width="76" height="26" rx="8" fill="#00e701" />
          <text x="52" y="155" textAnchor="middle" fill="#05130a" fontSize="12" fontWeight="900" fontFamily="monospace">
            UP TO 24×
          </text>
        </svg>
      );

    case "crash":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id="crash-area" x1="0" y1="20" x2="0" y2="170" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e5b84b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#e5b84b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="#0c0c10" />
          {/* Grid lines */}
          <line x1="20" y1="50" x2="300" y2="50" stroke="#ffffff" strokeOpacity="0.06" />
          <line x1="20" y1="95" x2="300" y2="95" stroke="#ffffff" strokeOpacity="0.06" />
          <line x1="20" y1="140" x2="300" y2="140" stroke="#ffffff" strokeOpacity="0.06" />
          {/* Curve Fill & Stroke */}
          <path
            d="M28 152 Q 160 142 262 34 L262 152 Z"
            fill="url(#crash-area)"
          />
          <path
            d="M28 152 Q 160 142 262 34"
            stroke="#f5d061"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Rocket */}
          <g transform="translate(264,32) rotate(-42)">
            <path d="M16 0 Q6 -7 -10 -5 L-10 5 Q6 7 16 0 Z" fill="#ffffff" />
            <path d="M-8 -5 L-15 -10 L-4 -5 Z" fill="#e5b84b" />
            <path d="M-8 5 L-15 10 L-4 5 Z" fill="#e5b84b" />
            <circle cx="4" cy="0" r="2.5" fill="#09090b" />
          </g>
          {/* Huge Multiplier */}
          <text x="28" y="64" fill="#ffffff" fontSize="34" fontWeight="900" fontFamily="sans-serif">
            24.80×
          </text>
          <text x="28" y="84" fill="#00e701" fontSize="11" fontWeight="700" fontFamily="monospace">
            LIVE MULTIPLIER
          </text>
        </svg>
      );

    case "dice":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <rect width="320" height="180" fill="#0b0d12" />
          {/* Win Bar */}
          <rect x="32" y="128" width="256" height="12" rx="6" fill="#2b141a" />
          <rect x="32" y="128" width="146" height="12" rx="6" fill="#00e701" />
          {/* Gold Arrow Thumb */}
          <rect x="166" y="118" width="24" height="32" rx="6" fill="#e5b84b" stroke="#fff3c4" strokeWidth="1.5" />
          {/* Dice 1 */}
          <g transform="translate(96, 34) rotate(-12)">
            <rect width="54" height="54" rx="12" fill="#181820" stroke="#e5b84b" strokeWidth="2" />
            <circle cx="16" cy="16" r="4.5" fill="#f5d061" />
            <circle cx="38" cy="16" r="4.5" fill="#f5d061" />
            <circle cx="27" cy="27" r="4.5" fill="#f5d061" />
            <circle cx="16" cy="38" r="4.5" fill="#f5d061" />
            <circle cx="38" cy="38" r="4.5" fill="#f5d061" />
          </g>
          {/* Dice 2 */}
          <g transform="translate(174, 42) rotate(14)">
            <rect width="54" height="54" rx="12" fill="#22222c" stroke="#00e701" strokeWidth="2" />
            <circle cx="18" cy="18" r="4.5" fill="#00e701" />
            <circle cx="36" cy="36" r="4.5" fill="#00e701" />
          </g>
        </svg>
      );

    case "plinko":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <rect width="320" height="180" fill="#0d0b12" />
          {/* Peg Pyramid */}
          {[0, 1, 2, 3, 4].map((r) =>
            Array.from({ length: r + 3 }, (_, c) => {
              const cx = 160 + (c - (r + 2) / 2) * 24;
              const cy = 28 + r * 22;
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={cx}
                  cy={cy}
                  r="3.2"
                  fill={r === 2 && c === 2 ? "#f5d061" : "#ffffff"}
                  fillOpacity={r === 2 && c === 2 ? 1 : 0.4}
                />
              );
            })
          )}
          {/* Falling Gold Ball */}
          <circle cx="172" cy="72" r="7" fill="#f5d061" />
          {/* Bottom Buckets */}
          {["1000×", "26×", "4×", "0.2×", "4×", "26×", "1000×"].map((label, i) => {
            const bx = 54 + i * 31;
            const isEdge = i === 0 || i === 6;
            return (
              <g key={i}>
                <rect
                  x={bx}
                  y="142"
                  width="27"
                  height="22"
                  rx="5"
                  fill={isEdge ? "#ff3b5c" : i === 1 || i === 5 ? "#e5b84b" : "#262630"}
                />
                <text
                  x={bx + 13.5}
                  y="156"
                  textAnchor="middle"
                  fill={isEdge ? "#ffffff" : i === 1 || i === 5 ? "#09090b" : "#d4d4d8"}
                  fontSize="7.5"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      );

    case "limbo":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <defs>
            <radialGradient id="limbo-glow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#e5b84b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="320" height="180" fill="url(#limbo-glow)" />
          <circle cx="160" cy="90" r="64" stroke="#e5b84b" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="160" cy="90" r="46" stroke="#00e701" strokeOpacity="0.4" strokeWidth="2" />
          <text x="160" y="98" textAnchor="middle" fill="#00e701" fontSize="38" fontWeight="900" fontFamily="sans-serif">
            100×
          </text>
          <text x="160" y="122" textAnchor="middle" fill="#e5b84b" fontSize="10" fontWeight="800" fontFamily="monospace">
            INSTANT TARGET WIN
          </text>
        </svg>
      );

    case "tower":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <rect width="320" height="180" fill="#0c0c10" />
          {/* 4 Stacked Tower Floors */}
          {[0, 1, 2, 3].map((row) => {
            const y = 24 + row * 34;
            const isActive = row === 1;
            const isCleared = row >= 2;
            return (
              <g key={row}>
                {[0, 1, 2].map((col) => {
                  const x = 86 + col * 52;
                  const hasGem = (row === 3 && col === 1) || (row === 2 && col === 2);
                  return (
                    <g key={col}>
                      <rect
                        x={x}
                        y={y}
                        width="44"
                        height="26"
                        rx="6"
                        fill={hasGem ? "#0d261a" : isActive ? "#262630" : "#16161c"}
                        stroke={hasGem ? "#00e701" : isActive ? "#e5b84b" : "#2c2c38"}
                        strokeWidth={isActive ? "1.8" : "1.2"}
                      />
                      {hasGem && (
                        <path
                          d={`M${x + 22} ${y + 6} L${x + 29} ${y + 13} L${x + 22} ${y + 20} L${x + 15} ${y + 13} Z`}
                          fill="#00e701"
                        />
                      )}
                    </g>
                  );
                })}
                <text
                  x="74"
                  y={y + 17}
                  textAnchor="end"
                  fill={isCleared ? "#00e701" : isActive ? "#e5b84b" : "#71717a"}
                  fontSize="10"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  {row === 0 ? "11.2×" : row === 1 ? "5.62×" : row === 2 ? "2.81×" : "1.48×"}
                </text>
              </g>
            );
          })}
        </svg>
      );

    case "cups":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <rect width="320" height="180" fill="#0b0b0f" />
          {/* Table ellipse */}
          <ellipse cx="160" cy="144" rx="126" ry="20" fill="#e5b84b" fillOpacity="0.08" stroke="#e5b84b" strokeOpacity="0.2" />
          {/* Left Cup */}
          <path d="M58 68 H92 L100 136 H50 Z" fill="#181820" stroke="#e5b84b" strokeOpacity="0.6" strokeWidth="1.5" />
          <ellipse cx="75" cy="68" rx="17" ry="4" fill="#e5b84b" />
          {/* Center Lifted Cup + Gold Ball */}
          <circle cx="160" cy="132" r="13" fill="#f5d061" />
          <path d="M142 36 H178 L187 104 H133 Z" fill="#22222c" stroke="#00e701" strokeWidth="2" />
          <ellipse cx="160" cy="36" rx="18" ry="4.5" fill="#e5b84b" />
          {/* Right Cup */}
          <path d="M228 68 H262 L270 136 H220 Z" fill="#181820" stroke="#e5b84b" strokeOpacity="0.6" strokeWidth="1.5" />
          <ellipse cx="245" cy="68" rx="17" ry="4" fill="#e5b84b" />
          {/* Multiplier Pill */}
          <rect x="232" y="14" width="72" height="22" rx="7" fill="#e5b84b" />
          <text x="268" y="29" textAnchor="middle" fill="#09090b" fontSize="11" fontWeight="900" fontFamily="monospace">
            UP TO 3.96×
          </text>
        </svg>
      );

    case "wheel":
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full" fill="none">
          <defs>
            <radialGradient id="wheel-bg" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#261f10" />
              <stop offset="100%" stopColor="#09090b" />
            </radialGradient>
          </defs>
          <rect width="320" height="180" fill="url(#wheel-bg)" />
          <g transform="translate(160,94)">
            <circle r="66" fill="#181820" stroke="#e5b84b" strokeWidth="5" />
            {/* Colored Jackpot Wedges */}
            <path d="M0 0 L0 -63 A63 63 0 0 1 37 -51 Z" fill="#ff3b5c" />
            <path d="M0 0 L54 -32 A63 63 0 0 1 63 0 Z" fill="#e5b84b" />
            <path d="M0 0 L37 51 A63 63 0 0 1 0 63 Z" fill="#10b981" />
            <path d="M0 0 L-54 32 A63 63 0 0 1 -63 0 Z" fill="#e5b84b" />
            <path d="M0 0 L-37 -51 A63 63 0 0 1 0 -63 Z" fill="#10b981" />
            {/* Hub */}
            <circle r="18" fill="#09090b" stroke="#e5b84b" strokeWidth="3" />
            <text y="4" textAnchor="middle" fill="#f5d061" fontSize="10" fontWeight="900" fontFamily="sans-serif">
              49.5×
            </text>
          </g>
          {/* Top Pointer */}
          <path d="M160 34 L152 16 L168 16 Z" fill="#f5d061" stroke="#09090b" strokeWidth="1.5" />
        </svg>
      );
  }
}
