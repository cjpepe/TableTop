import type { BoardProps } from '../../core/types';
import { PlacedMark } from '../../shell/PlayerMark';
import type { ReversiState } from './rules';

type Props = BoardProps<ReversiState, number>;

const PAD = 4;
const N = 8;

export function ReversiBoard({ state, players, current, legalMoves, onMove }: Props) {
  const sq = (100 - 2 * PAD) / N;
  const tl = (i: number) => [PAD + (i % N) * sq, PAD + Math.floor(i / N) * sq];
  const flipped = new Set(state.flipped);

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <rect x={PAD} y={PAD} width={100 - 2 * PAD} height={100 - 2 * PAD} class="reversi-felt" />
      <g class="board__lines" stroke-width="0.35" opacity="0.5">
        {Array.from({ length: N + 1 }, (_, k) => (
          <>
            <line x1={PAD + k * sq} y1={PAD} x2={PAD + k * sq} y2={100 - PAD} />
            <line x1={PAD} y1={PAD + k * sq} x2={100 - PAD} y2={PAD + k * sq} />
          </>
        ))}
      </g>

      {state.cells.map((v, i) => {
        if (v === null) return null;
        const [x, y] = tl(i);
        const p = players[v];
        const cx = x + sq / 2, cy = y + sq / 2;
        return (
          <g class={flipped.has(i) || i === state.last ? 'reversi-pop' : undefined}>
            <circle cx={cx} cy={cy} r={sq * 0.4} fill={p.color} />
            {/* Dark inner mark keeps sides distinguishable without color. */}
            <PlacedMark shape={p.shape} color="rgba(0,0,0,0.45)" cx={cx} cy={cy} size={sq * 0.42} />
            {i === state.last && <circle cx={cx} cy={cy} r={sq * 0.46} fill="none" stroke="var(--line)" stroke-width="0.5" />}
          </g>
        );
      })}

      {/* Legal-move hints + tap targets */}
      {legalMoves.map((m) => {
        const [x, y] = tl(m);
        return (
          <g class="reversi-hit" onClick={() => onMove(m)}>
            <rect x={x} y={y} width={sq} height={sq} fill="transparent" />
            <circle cx={x + sq / 2} cy={y + sq / 2} r={sq * 0.12} fill={players[current].color} class="reversi-hint" />
          </g>
        );
      })}
    </svg>
  );
}
