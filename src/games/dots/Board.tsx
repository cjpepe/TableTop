import type { BoardProps } from '../../core/types';
import { PlacedMark } from '../../shell/PlayerMark';
import { lineDots, type DotsState } from './rules';

type Props = BoardProps<DotsState, number>;

const PAD = 8;

export function DotsBoard({ state, players, current, legalMoves, onMove }: Props) {
  const { n } = state;
  const sp = (100 - 2 * PAD) / n;
  const pos = (r: number, c: number) => [PAD + c * sp, PAD + r * sp];
  const ends = (m: number) => {
    const [r1, c1, r2, c2] = lineDots(n, m);
    return [...pos(r1, c1), ...pos(r2, c2)];
  };
  const dotR = Math.max(1.1, sp * 0.09);

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />

      {/* Completed boxes */}
      {state.boxes.map((owner, b) => {
        if (owner === null) return null;
        const [x, y] = pos(Math.floor(b / n), b % n);
        const p = players[owner];
        return (
          <>
            <rect x={x} y={y} width={sp} height={sp} fill={p.color} opacity="0.22" />
            <PlacedMark shape={p.shape} color={p.color} cx={x + sp / 2} cy={y + sp / 2} size={sp * 0.45} />
          </>
        );
      })}

      {/* Drawn lines, colored by who drew them */}
      {state.lines.map((who, m) => {
        if (who === null) return null;
        const [x1, y1, x2, y2] = ends(m);
        const isLast = m === state.last;
        return (
          <line x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={players[who].color} stroke-width={isLast ? dotR * 1.5 : dotR * 1.1}
            stroke-linecap="round" class={isLast ? 'dots-last' : undefined} />
        );
      })}

      {/* Dots */}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, i) => {
        const [x, y] = pos(Math.floor(i / (n + 1)), i % (n + 1));
        return <circle cx={x} cy={y} r={dotR} fill="var(--line)" />;
      })}

      {/* Tap targets: a diamond around each open line. Diamonds tile the board, so every tap picks the nearest line. */}
      {legalMoves.map((m) => {
        const [x1, y1, x2, y2] = ends(m);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, h = sp / 2;
        return (
          <g class="dots-hit" onClick={() => onMove(m)}>
            <polygon points={`${mx},${my - h} ${mx + h},${my} ${mx},${my + h} ${mx - h},${my}`} fill="transparent" />
            <line class="dots-ghost" x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={players[current].color} stroke-width={dotR * 1.1} stroke-linecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
