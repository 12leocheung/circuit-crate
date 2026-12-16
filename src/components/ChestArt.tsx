import type { ChestTier } from '../lib/types';

export function ChestArt({ tier = 'standard', className = '' }: { tier?: ChestTier; className?: string }) {
  const golden = tier === 'golden';
  const dark = '#0D0F14';
  const body = golden ? '#D99A1F' : '#2E8BA6';
  const lid = golden ? '#F7C948' : '#3FA7C9';
  const band = golden ? '#FFF1B8' : '#FF8A4C';
  const latch = golden ? '#FFF6DC' : '#F4EFE6';

  return (
    <svg
      viewBox="0 0 240 200"
      className={`chest-art ${golden ? 'is-golden' : ''} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="120" cy="184" rx="92" ry="10" fill="#000000" opacity="0.28" />
      <g>
        {/* body */}
        <rect x="36" y="94" width="168" height="84" rx="18" fill={body} stroke={dark} strokeWidth="5.5" />
        <rect x="48" y="106" width="144" height="8" rx="4" fill={dark} opacity="0.16" />
        {/* side vents */}
        <rect x="52" y="126" width="26" height="9" rx="4.5" fill={dark} opacity="0.8" />
        <rect x="52" y="141" width="26" height="9" rx="4.5" fill={dark} opacity="0.8" />
        <rect x="162" y="126" width="26" height="9" rx="4.5" fill={dark} opacity="0.8" />
        <rect x="162" y="141" width="26" height="9" rx="4.5" fill={dark} opacity="0.8" />
        {/* lid dome */}
        <path
          d="M32 96 V76 C32 52 50 40 74 40 H166 C190 40 208 52 208 76 V96 Z"
          fill={lid}
          stroke={dark}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* lid band */}
        <rect x="31" y="84" width="178" height="15" fill={band} stroke={dark} strokeWidth="5" />
        {/* lid shine */}
        <path d="M56 70 C64 56 80 51 96 51" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
        {/* latch */}
        <rect x="98" y="72" width="44" height="50" rx="12" fill={latch} stroke={dark} strokeWidth="5.5" />
        <circle cx="120" cy="93" r="7" fill={dark} />
        <rect x="117" y="95" width="6" height="14" rx="3" fill={dark} />
        {/* golden sparkles */}
        {golden && (
          <g fill="#FFF6C2" stroke={dark} strokeWidth="3" strokeLinejoin="round">
            <path d="M38 42 l5.5 11 11 5.5 -11 5.5 -5.5 11 -5.5 -11 -11 -5.5 11 -5.5 Z" />
            <path d="M204 28 l4.5 9 9 4.5 -9 4.5 -4.5 9 -4.5 -9 -9 -4.5 9 -4.5 Z" />
          </g>
        )}
      </g>
    </svg>
  );
}
