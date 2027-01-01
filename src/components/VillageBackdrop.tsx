interface VillageBackdropProps {
  blizzard?: boolean;
}

/**
 * Full-viewport inline SVG Christmas village backdrop:
 * Sunset-to-night gradient sky, glowing moon, twinkling stars, layered snowy hills,
 * cozy village houses with warm windows, church steeple, and evergreen forests framing
 * both sides of the centered mobile game column on desktop.
 */
export function VillageBackdrop({ blizzard = false }: VillageBackdropProps) {
  return (
    <div className="village-backdrop" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="village-svg"
      >
        <defs>
          <linearGradient id="skySunset" x1="0" y1="0" x2="0" y2="1">
            {blizzard ? (
              <>
                <stop offset="0%" stopColor="#081a38" />
                <stop offset="46%" stopColor="#143a69" />
                <stop offset="78%" stopColor="#2c6f9c" />
                <stop offset="100%" stopColor="#83c3e3" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#0e1b3d" />
                <stop offset="38%" stopColor="#272c61" />
                <stop offset="68%" stopColor="#72406e" />
                <stop offset="86%" stopColor="#d97b62" />
                <stop offset="100%" stopColor="#ffd091" />
              </>
            )}
          </linearGradient>

          <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff7cc" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#ffe283" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ffe283" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={blizzard ? '#9dc2df' : '#d8c8de'} />
            <stop offset="100%" stopColor={blizzard ? '#6e9ac0' : '#7b89b2'} />
          </linearGradient>

          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={blizzard ? '#cfe8f8' : '#f4eef7'} />
            <stop offset="100%" stopColor={blizzard ? '#99c2e0' : '#b8cbe5'} />
          </linearGradient>

          <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d6e8fb" />
          </linearGradient>
        </defs>

        {/* Sunset-to-night sky */}
        <rect width="1440" height="900" fill="url(#skySunset)" />

        {/* Stars in upper night sky */}
        {[
          [90, 95, 2.2], [180, 155, 1.8], [260, 72, 2.5], [340, 210, 1.6],
          [420, 118, 2.0], [560, 62, 1.8], [670, 134, 1.5], [820, 78, 2.3],
          [940, 165, 1.7], [1050, 98, 2.1], [1160, 195, 1.6], [1260, 82, 2.5],
          [1355, 162, 2.0], [130, 290, 1.5], [1310, 285, 1.5],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#fff9d6" opacity={0.55 + (i % 3) * 0.16} />
        ))}

        {/* Luminous Moon & halo */}
        <circle cx="1195" cy="175" r="108" fill="url(#moonGlow)" />
        <path
          d="M1208 124 A 46 46 0 1 0 1236 206 A 38 38 0 1 1 1208 124 Z"
          fill="#fff3bd"
        />

        {/* Far snowy mountains */}
        <path
          d="M0 640 Q220 500 420 590 T860 560 T1240 530 Q1350 510 1440 565 L1440 900 L0 900 Z"
          fill="url(#hillFar)"
        />

        {/* Mid rolling snowy hills */}
        <path
          d="M0 695 Q190 605 390 675 T890 660 T1440 620 L1440 900 L0 900 Z"
          fill="url(#hillMid)"
        />

        {/* Left village cluster (visible prominently on desktop sides) */}
        <g transform="translate(80, 560)">
          {/* Pine trees */}
          <path d="M-30 135 L-8 60 L14 135 Z" fill="#185c4b" />
          <path d="M-18 88 L-8 60 L2 88 Z" fill="#edf6ff" opacity="0.85" />
          <path d="M225 140 L248 55 L271 140 Z" fill="#1e6b54" />
          <path d="M235 88 L248 55 L261 88 Z" fill="#ffffff" opacity="0.85" />
          <path d="M268 148 L294 78 L320 148 Z" fill="#144e40" />

          {/* Tall cozy cottage */}
          <rect x="28" y="74" width="66" height="62" rx="4" fill="#3a2844" />
          <path d="M18 78 L61 36 L104 78 Z" fill="#2b1f38" />
          <path d="M20 77 L61 38 L102 77" fill="none" stroke="#fff7fb" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="42" y="90" width="14" height="18" rx="2" fill="#ffd970" />
          <rect x="66" y="90" width="14" height="18" rx="2" fill="#ffbe52" />
          <rect x="52" y="54" width="18" height="14" rx="2" fill="#ffe28c" />
          {/* Chimney */}
          <rect x="78" y="38" width="12" height="22" fill="#2b1f38" />
          <circle cx="86" cy="24" r="6" fill="#fff" opacity="0.35" />
          <circle cx="95" cy="12" r="9" fill="#fff" opacity="0.22" />

          {/* Village steeple */}
          <rect x="122" y="64" width="52" height="72" rx="3" fill="#2d223f" />
          <path d="M122 66 L148 0 L174 66 Z" fill="#241c33" />
          <path d="M132 54 L148 8 L164 54" fill="none" stroke="#eef5ff" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="148" cy="48" r="7" fill="#ffe07a" />
          <rect x="136" y="84" width="24" height="30" rx="12" fill="#ffcf63" />

          {/* Side bakery house */}
          <rect x="172" y="88" width="56" height="48" rx="3" fill="#462d46" />
          <path d="M164 90 L200 62 L236 90 Z" fill="#322036" />
          <path d="M166 90 L200 64 L234 90" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="186" y="102" width="12" height="14" rx="2" fill="#ffd970" />
          <rect x="204" y="102" width="12" height="14" rx="2" fill="#ffcf63" />
        </g>

        {/* Right village cluster (visible prominently on desktop sides) */}
        <g transform="translate(1060, 548)">
          <path d="M-20 148 L6 66 L32 148 Z" fill="#175948" />
          <path d="M-6 96 L6 66 L18 96 Z" fill="#f3f9ff" opacity="0.88" />
          <path d="M16 152 L38 86 L60 152 Z" fill="#1c6e55" />

          {/* Toyshop cottage */}
          <rect x="64" y="84" width="74" height="58" rx="4" fill="#3b2642" />
          <path d="M54 88 L101 46 L148 88 Z" fill="#2c1d36" />
          <path d="M56 87 L101 48 L146 87" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="78" y="100" width="16" height="18" rx="2" fill="#ffd66e" />
          <rect x="108" y="100" width="16" height="18" rx="2" fill="#ffe491" />

          {/* Red North Pole barn */}
          <rect x="158" y="70" width="84" height="72" rx="4" fill="#5e2438" />
          <path d="M148 74 L200 28 L252 74 Z" fill="#3c1b29" />
          <path d="M150 73 L200 30 L250 73" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="176" y="92" width="16" height="22" rx="2" fill="#ffd466" />
          <rect x="208" y="92" width="16" height="22" rx="2" fill="#ffbe52" />
          <rect x="190" y="52" width="20" height="18" rx="3" fill="#ffe28a" />

          {/* Far-right pines */}
          <path d="M262 146 L292 48 L322 146 Z" fill="#144e40" />
          <path d="M276 86 L292 48 L308 86 Z" fill="#eef6ff" opacity="0.88" />
          <path d="M312 152 L338 78 L364 152 Z" fill="#1c6952" />
        </g>

        {/* Near bright snowy foreground hill */}
        <path
          d="M0 770 Q260 695 560 760 T1160 740 Q1310 725 1440 755 L1440 900 L0 900 Z"
          fill="url(#hillNear)"
        />
        {/* Warm golden lamp posts along left & right snowy slopes */}
        {[[185, 738], [320, 745], [1135, 736], [1278, 728]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x}, ${y - 44})`}>
            <rect x="-2" y="8" width="4" height="36" fill="#2b2638" />
            <circle cx="0" cy="6" r="14" fill="rgba(255, 224, 118, 0.35)" />
            <circle cx="0" cy="6" r="5" fill="#fff2a8" />
          </g>
        ))}
      </svg>
    </div>
  );
}
