import type { Player, Shape } from '../core/types';

/** Shape drawn in a 24x24 coordinate box. Use inside an <svg>. `color` may be a CSS var(). */
export function MarkShape({ shape, color }: { shape: Shape; color: string }) {
  switch (shape) {
    case 'circle':
      return <circle cx="12" cy="12" r="8" fill="none" style={{ stroke: color }} stroke-width="3.5" />;
    case 'cross':
      return <path d="M5 5 L19 19 M19 5 L5 19" style={{ stroke: color }} stroke-width="3.5" stroke-linecap="round" />;
    case 'square':
      return <rect x="5" y="5" width="14" height="14" rx="2" style={{ fill: color }} />;
    case 'triangle':
      return <path d="M12 4 L21 19 L3 19 Z" style={{ fill: color }} />;
  }
}

/** Place a shape centered at (cx, cy) with the given size, inside an existing SVG. */
export function PlacedMark({ shape, color, cx, cy, size, opacity }: {
  shape: Shape; color: string; cx: number; cy: number; size: number; opacity?: number;
}) {
  return (
    <g transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`} opacity={opacity}>
      <MarkShape shape={shape} color={color} />
    </g>
  );
}

/** Emoji centered at (cx, cy) inside an SVG. */
function SvgEmoji({ icon, cx, cy, size, opacity }: { icon: string; cx: number; cy: number; size: number; opacity?: number }) {
  return (
    <text x={cx} y={cy} font-size={size * 0.85} text-anchor="middle" dominant-baseline="central"
      opacity={opacity} class="glyph">
      {icon}
    </text>
  );
}

/**
 * A player's mark inside an SVG: their profile icon if they have one, otherwise their
 * shape in their color. Use where the mark *is* the piece (tic-tac-toe, maze marker).
 */
export function PlayerGlyph({ player, cx, cy, size, opacity }: {
  player: Player; cx: number; cy: number; size: number; opacity?: number;
}) {
  if (player.icon) return <SvgEmoji icon={player.icon} cx={cx} cy={cy} size={size} opacity={opacity} />;
  return <PlacedMark shape={player.shape} color={player.color} cx={cx} cy={cy} size={size} opacity={opacity} />;
}

/**
 * Mark stamped on a colored piece (disc, checker): the profile icon, or a dark
 * outline of the player's shape for guests.
 */
export function PieceStamp({ player, cx, cy, size, color = 'rgba(0,0,0,0.45)' }: {
  player: Player; cx: number; cy: number; size: number; color?: string;
}) {
  if (player.icon) return <SvgEmoji icon={player.icon} cx={cx} cy={cy} size={size * 0.9} />;
  return <PlacedMark shape={player.shape} color={color} cx={cx} cy={cy} size={size} />;
}

/** Standalone inline shape icon (HTML context). */
export function PlayerMark({ shape, color, size = '1em' }: { shape: Shape; color: string; size?: number | string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <MarkShape shape={shape} color={color} />
    </svg>
  );
}

/** A player's icon for HTML contexts (strips, lists): emoji if set, else shape. */
export function PlayerBadge({ player, size = '1em' }: { player: Pick<Player, 'icon' | 'shape' | 'color'>; size?: string }) {
  if (player.icon) return <span class="emoji-badge" style={{ fontSize: size }} aria-hidden="true">{player.icon}</span>;
  return <PlayerMark shape={player.shape} color={player.color} size={size} />;
}
