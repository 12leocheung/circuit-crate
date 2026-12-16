export function CrateArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 210"
      className={`crate-illustration ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="140" cy="196" rx="106" ry="11" fill="#000000" opacity="0.24" />

      {/* Record sleeves poking out of the crate */}
      <g transform="rotate(-13 96 100)">
        <rect x="64" y="32" width="54" height="106" rx="10" fill="#C8FF3D" stroke="#0D0F14" strokeWidth="5" />
        <rect x="74" y="45" width="34" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <rect x="74" y="57" width="26" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <circle cx="91" cy="86" r="15" fill="#F4EFE6" stroke="#0D0F14" strokeWidth="5" />
        <circle cx="91" cy="86" r="4" fill="#0D0F14" />
      </g>

      <g transform="rotate(4 143 96)">
        <rect x="116" y="20" width="56" height="118" rx="10" fill="#5FC8FF" stroke="#0D0F14" strokeWidth="5" />
        <rect x="127" y="34" width="34" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <rect x="127" y="46" width="26" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <circle cx="144" cy="79" r="16" fill="#F4EFE6" stroke="#0D0F14" strokeWidth="5" />
        <circle cx="144" cy="79" r="4" fill="#0D0F14" />
      </g>

      <g transform="rotate(15 188 102)">
        <rect x="162" y="38" width="52" height="102" rx="10" fill="#FF8DB5" stroke="#0D0F14" strokeWidth="5" />
        <rect x="172" y="51" width="32" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <rect x="172" y="63" width="24" height="6" rx="3" fill="#0D0F14" opacity="0.18" />
        <circle cx="188" cy="90" r="14" fill="#F4EFE6" stroke="#0D0F14" strokeWidth="5" />
        <circle cx="188" cy="90" r="3.6" fill="#0D0F14" />
      </g>

      {/* Crate front */}
      <rect x="38" y="103" width="204" height="80" rx="15" fill="#F4EFE6" stroke="#0D0F14" strokeWidth="5.5" />
      <rect x="48" y="114" width="184" height="8" rx="4" fill="#0D0F14" opacity="0.1" />

      {/* Side vents */}
      <rect x="50" y="134" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />
      <rect x="50" y="146" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />
      <rect x="50" y="158" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />
      <rect x="202" y="134" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />
      <rect x="202" y="146" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />
      <rect x="202" y="158" width="28" height="6" rx="3" fill="#0D0F14" opacity="0.82" />

      {/* Label plate with a little waveform */}
      <rect x="86" y="126" width="108" height="46" rx="11" fill="#0D0F14" />
      <g fill="#C8FF3D">
        <rect x="98" y="145" width="5" height="8" rx="2.5" />
        <rect x="106" y="139" width="5" height="20" rx="2.5" />
        <rect x="114" y="134" width="5" height="30" rx="2.5" />
        <rect x="122" y="142" width="5" height="14" rx="2.5" />
        <rect x="130" y="149" width="5" height="4" rx="2.5" />
        <rect x="138" y="140" width="5" height="18" rx="2.5" />
        <rect x="146" y="133" width="5" height="32" rx="2.5" />
        <rect x="154" y="143" width="5" height="12" rx="2.5" />
        <rect x="162" y="138" width="5" height="22" rx="2.5" />
        <rect x="170" y="146" width="5" height="6" rx="2.5" />
      </g>
      <circle cx="181" cy="137" r="3.2" fill="#FF8A4C" />

      {/* Bolts */}
      <circle cx="63" cy="172" r="2.6" fill="#0D0F14" opacity="0.45" />
      <circle cx="217" cy="172" r="2.6" fill="#0D0F14" opacity="0.45" />
    </svg>
  );
}
