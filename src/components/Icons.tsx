import type { Direction } from '../engine/types';

interface IconProps {
  size?: number;
  className?: string;
}

export function PlayIcon({ size = 24, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M7 4.8v14.4c0 1.2 1.3 1.9 2.3 1.3l11.2-7.2c.9-.6.9-2 0-2.6L9.3 3.5C8.3 2.9 7 3.6 7 4.8Z" />
    </svg>
  );
}

export function MapIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z" />
      <path d="M9 4v13.5" />
      <path d="M15 6.5V20" />
    </svg>
  );
}

export function BackIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function SoundOnIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.8 5.5a9.5 9.5 0 0 1 0 13" />
    </svg>
  );
}

export function SoundOffIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M16 9l5 6" />
      <path d="M21 9l-5 6" />
    </svg>
  );
}

export function UndoIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 9h10a5 5 0 1 1 0 10h-2" />
      <path d="M8 5 4 9l4 4" />
    </svg>
  );
}

export function ShuffleIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 3h5v5" />
      <path d="M4 20 21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </svg>
  );
}

export function ExtraDockIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M12 9v6" />
      <path d="M9 12h6" />
    </svg>
  );
}

export function RetryIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function StarIcon({
  size = 20,
  filled = true,
  className,
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? '#f4bc2e' : 'rgba(255,255,255,0.16)'}
      stroke={filled ? '#b57d08' : 'rgba(255,255,255,0.28)'}
      strokeWidth="1.6"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.4l2.85 5.8 6.4.92-4.63 4.5 1.1 6.38L12 17l-5.72 3 1.1-6.38-4.63-4.5 6.4-.92L12 2.4Z" />
    </svg>
  );
}

export function LockIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor" fillOpacity="0.2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function SnowflakeIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
      <path d="M12 2l-2 2.5M12 2l2 2.5M12 22l-2-2.5M12 22l2-2.5" />
    </svg>
  );
}

export function DownloadIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 19h14" />
    </svg>
  );
}

export function DirectionArrow({
  dir,
  size = 14,
  color = '#ffffff',
}: {
  dir: Direction;
  size?: number;
  color?: string;
}) {
  const rotation =
    dir === 'right' ? 0 : dir === 'down' ? 90 : dir === 'left' ? 180 : -90;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ transform: `rotate(${rotation}deg)`, display: 'block' }}
      aria-hidden="true"
    >
      <path
        d="M5 12h12m0 0-5-5m5 5-5 5"
        stroke={color}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SantaHatIcon({ size = 24, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 15c1-6 5.5-9.5 11.5-9.5 2 0 3.7.8 4.8 2.3-1.4-.5-2.8-.2-3.5 1L15.5 15H4Z" fill="#e33b4d" />
      <circle cx="19.5" cy="9.5" r="2.2" fill="#fff" />
      <rect x="2.5" y="14.5" width="14.5" height="4.2" rx="2.1" fill="#fff" />
    </svg>
  );
}

export function HeroSleighEmblem() {
  return (
    <svg viewBox="0 0 240 160" className="hero-emblem-svg" aria-hidden="true">
      {/* Glow halo */}
      <circle cx="120" cy="84" r="64" fill="rgba(244, 188, 46, 0.14)" />
      {/* Crescent moon */}
      <path
        d="M66 36a20 20 0 1 0 18 28 16 16 0 1 1-18-28Z"
        fill="#ffe283"
      />
      {/* Twinkle star */}
      <path
        d="M180 28l3.5 11 11 3.5-11 3.5-3.5 11-3.5-11-11-3.5 11-3.5 3.5-11Z"
        fill="#f4bc2e"
      />
      {/* Snowy hill */}
      <path d="M16 132 Q80 108 148 122 T228 120 L228 146 L16 146 Z" fill="#dbeaff" opacity="0.22" />
      {/* Presents */}
      <g transform="translate(88, 52)">
        <rect x="0" y="6" width="32" height="30" rx="5" fill="#20a867" />
        <rect x="13" y="6" width="6" height="30" fill="#f4bc2e" />
        <rect x="0" y="18" width="32" height="6" fill="#f4bc2e" />
        <circle cx="13" cy="5" r="4" fill="#f4bc2e" />
        <circle cx="19" cy="5" r="4" fill="#f4bc2e" />
      </g>
      <g transform="translate(124, 64)">
        <rect x="0" y="4" width="26" height="24" rx="4" fill="#f4bc2e" />
        <rect x="10.5" y="4" width="5" height="24" fill="#e33b4d" />
        <rect x="0" y="13.5" width="26" height="5" fill="#e33b4d" />
      </g>
      {/* Sleigh struts & gold runners */}
      <rect x="82" y="106" width="8" height="16" rx="3" fill="#b57d08" />
      <rect x="138" y="106" width="8" height="16" rx="3" fill="#b57d08" />
      <path
        d="M58 122 H164 C178 122 184 111 178 101"
        fill="none"
        stroke="#f4bc2e"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Candy-red sleigh shell */}
      <path
        d="M56 76 C56 68 74 68 78 76 L88 92 H152 C164 92 172 100 172 108 H66 C56 108 56 96 56 76 Z"
        fill="#e33b4d"
      />
      <path
        d="M64 102 H164"
        stroke="#ffe283"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.92"
      />
      <rect x="61" y="75" width="12" height="5" rx="2.5" fill="#ff9ca6" opacity="0.7" />
      {/* Mini pine trees */}
      <path d="M38 102 L48 124 H28 Z" fill="#20a867" />
      <path d="M198 98 L210 124 H186 Z" fill="#20a867" />
    </svg>
  );
}
