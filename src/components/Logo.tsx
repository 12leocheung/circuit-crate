export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#C8FF3D" />
      <rect x="13" y="27" width="38" height="25" rx="5" fill="#0D0F14" />
      <rect x="19" y="36" width="26" height="3.5" rx="1.75" fill="#C8FF3D" />
      <rect x="19" y="43" width="17" height="3.5" rx="1.75" fill="#C8FF3D" />
      <rect x="20" y="12" width="7" height="20" rx="3.5" fill="#0D0F14" transform="rotate(-9 20 12)" />
      <rect x="32" y="9" width="7" height="23" rx="3.5" fill="#FF8A4C" transform="rotate(4 32 9)" />
      <rect x="44" y="14" width="7" height="18" rx="3.5" fill="#0D0F14" transform="rotate(12 44 14)" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <LogoMark size={compact ? 32 : 42} />
      <div className="brand-copy">
        <span className="brand-name">CIRCUIT CRATE</span>
        {!compact && <span className="brand-tag">dig · play · collect</span>}
      </div>
    </div>
  );
}
