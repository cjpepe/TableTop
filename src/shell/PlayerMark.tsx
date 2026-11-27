import type { Shape } from '../core/types';

/** Shape drawn in a 24x24 coordinate box. Use inside an <svg>. */
export function MarkShape({ shape, color }: { shape: Shape; color: string }) {
  switch (shape) {
    case 'circle':
      return <circle cx="12" cy="12" r="8" fill="none" stroke={color} stroke-width="3.5" />;
    case 'cross':
      return <path d="M5 5 L19 19 M19 5 L5 19" stroke={color} stroke-width="3.5" stroke-linecap="round" />;
    case 'square':
      return <rect x="5" y="5" width="14" height="14" rx="2" fill={color} />;
    case 'triangle':
      return <path d="M12 4 L21 19 L3 19 Z" fill={color} />;
  }
}

/** Place a mark centered at (cx, cy) with the given size, inside an existing SVG. */
export function PlacedMark({ shape, color, cx, cy, size, opacity }: {
  shape: Shape; color: string; cx: number; cy: number; size: number; opacity?: number;
}) {
  return (
    <g transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`} opacity={opacity}>
      <MarkShape shape={shape} color={color} />
    </g>
  );
}

/** Standalone inline icon. Color + shape so players are distinguishable without relying on color alone. */
export function PlayerMark({ shape, color, size = '1em' }: { shape: Shape; color: string; size?: number | string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <MarkShape shape={shape} color={color} />
    </svg>
  );
}
