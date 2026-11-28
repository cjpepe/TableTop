import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { legalMoves as legal, STORE, type MancalaState, type Side } from './rules';

type Props = BoardProps<MancalaState, number>;

// Canonical geometry (player 0 at the bottom); the group is rotated to player 0's seat.
const ROW_Y: Record<Side, number> = { 0: 64, 1: 36 };
const PIT_R = 5.6;
const COL_X = (c: number) => 21.5 + c * 11.4;
const STORE_X: Record<Side, number> = { 0: 90, 1: 10 };

/** Pit center in canonical coords. Player 0's pits run left->right; player 1's run right->left. */
function pitPos(i: number): [number, number] {
  if (i <= 5) return [COL_X(i), ROW_Y[0]];
  return [COL_X(12 - i), ROW_Y[1]];
}

export function MancalaBoard({ state, players, current, onMove }: Props) {
  const rot = EDGE_ROTATION[players[0].edge];
  const movable = new Set(legal(state));
  const sown = new Set(state.sown);

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g transform={`rotate(${rot} 50 50)`}>
        <rect x="2.5" y="20" width="95" height="60" rx="9" class="mc-board" />

        {([0, 1] as Side[]).map((side) => {
          const x = STORE_X[side];
          const idx = STORE[side];
          return (
            <g>
              <rect x={x - 6} y="25" width="12" height="50" rx="6" class={`mc-pit ${sown.has(idx) ? 'mc-sown' : ''}`}
                style={{ '--player-color': players[side].color }} stroke={players[side].color} stroke-width="0.6" />
              <Seeds count={state.pits[idx]} cx={x} cy={50} rx={4} ry={18} seedKey={idx} />
              <Count value={state.pits[idx]} x={x} y={side === 0 ? 72 : 28} flip={side === 1} big />
            </g>
          );
        })}

        {Array.from({ length: 14 }, (_, i) => i).filter((i) => i !== 6 && i !== 13).map((i) => {
          const [cx, cy] = pitPos(i);
          const side: Side = i <= 5 ? 0 : 1;
          const canMove = movable.has(i) && state.turn === side;
          return (
            <g class={canMove ? 'mc-hit' : undefined} onClick={canMove ? () => onMove(i) : undefined}>
              <circle cx={cx} cy={cy} r={PIT_R} class={`mc-pit ${sown.has(i) ? 'mc-sown' : ''}`} />
              {canMove && <circle cx={cx} cy={cy} r={PIT_R + 0.9} fill="none" stroke={players[current].color} stroke-width="0.7" class="mc-ring" />}
              {i === state.last && <circle cx={cx} cy={cy} r={PIT_R - 0.6} fill="none" stroke="var(--line)" stroke-width="0.4" stroke-dasharray="1 1" />}
              <Seeds count={state.pits[i]} cx={cx} cy={cy} rx={PIT_R - 1.8} ry={PIT_R - 1.8} seedKey={i} />
              <Count value={state.pits[i]} x={cx} y={side === 0 ? cy + PIT_R + 4.2 : cy - PIT_R - 4.2} flip={side === 1} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** Number label; player 1's labels are flipped to face them. */
function Count({ value, x, y, flip, big }: { value: number; x: number; y: number; flip?: boolean; big?: boolean }) {
  return (
    <text x={x} y={y} class={`mc-count ${big ? 'mc-count--big' : ''}`} text-anchor="middle" dominant-baseline="central"
      transform={flip ? `rotate(180 ${x} ${y})` : undefined}>
      {value}
    </text>
  );
}

const SEED_COLORS = ['#e8d9b5', '#c9b38a', '#d9c7a0', '#b8a27a'];

/** Seeds scattered deterministically (sunflower spiral) inside an ellipse. Capped so big piles stay readable. */
function Seeds({ count, cx, cy, rx, ry, seedKey }: { count: number; cx: number; cy: number; rx: number; ry: number; seedKey: number }) {
  const shown = Math.min(count, 24);
  const r = Math.min(rx, ry) > 6 ? 1.2 : 0.95;
  return (
    <g>
      {Array.from({ length: shown }, (_, k) => {
        const t = Math.sqrt((k + 0.5) / Math.max(shown, 1));
        const a = k * 2.39996 + seedKey;
        return <circle cx={cx + Math.cos(a) * t * (rx - r)} cy={cy + Math.sin(a) * t * (ry - r)} r={r}
          fill={SEED_COLORS[(k + seedKey) % SEED_COLORS.length]} />;
      })}
    </g>
  );
}
