import type { SymbolId } from '../engine/types';

interface SymbolSvgProps {
  symbol: SymbolId;
  color: string;
  size?: number | string;
  className?: string;
}

/**
 * High-contrast geometric colour-blind symbol rendered on every sleigh and elf.
 */
export function SymbolSvg({ symbol, color, size = 14, className }: SymbolSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {symbol === 'heart' && (
        <path
          d="M12 20.5c-.4 0-.8-.1-1.1-.4C6.1 16.3 3 13.4 3 9.2 3 6.3 5.2 4 8 4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.3 5 5.2 0 4.2-3.1 7.1-7.9 10.9-.3.3-.7.4-1.1.4Z"
          fill={color}
        />
      )}
      {symbol === 'triangle' && (
        <path
          d="M12 3.2 20.8 19a1.4 1.4 0 0 1-1.2 2H4.4a1.4 1.4 0 0 1-1.2-2L12 3.2Z"
          fill={color}
        />
      )}
      {symbol === 'star' && (
        <path
          d="M12 2.6l2.8 5.7 6.3.9-4.55 4.4 1.07 6.25L12 16.9l-5.62 2.95 1.07-6.25L2.9 9.2l6.3-.9L12 2.6Z"
          fill={color}
        />
      )}
      {symbol === 'diamond' && (
        <path d="M12 2.5 21.2 12 12 21.5 2.8 12 12 2.5Z" fill={color} />
      )}
      {symbol === 'hex' && (
        <path
          d="M12 2.5 20.2 7.2v9.6L12 21.5l-8.2-4.7V7.2L12 2.5Z"
          fill={color}
        />
      )}
      {symbol === 'circle' && <circle cx="12" cy="12" r="8.2" fill={color} />}
      {symbol === 'square' && (
        <rect x="4.5" y="4.5" width="15" height="15" rx="3" fill={color} />
      )}
      {symbol === 'moon' && (
        <path
          d="M16.8 15.8A7.6 7.6 0 0 1 9.5 4.6a.9.9 0 0 0-.9-1.2A8.8 8.8 0 1 0 18.6 17a.9.9 0 0 0-.9-1.2h-.9Z"
          fill={color}
        />
      )}
    </svg>
  );
}
