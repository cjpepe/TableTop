import type { BoardProps, Player } from '../../core/types';
import { PlacedMark } from '../../shell/PlayerMark';
import type { TttState } from './rules';

type Props = BoardProps<TttState, number>;

export function TttBoard(props: Props) {
  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      {props.state.variant === 'ultimate' ? <Ultimate {...props} /> : <Simple {...props} />}
    </svg>
  );
}

function Mark({ player, cx, cy, size, opacity }: { player: Player; cx: number; cy: number; size: number; opacity?: number }) {
  return <PlacedMark shape={player.shape} color={player.color} cx={cx} cy={cy} size={size} opacity={opacity} />;
}

function Simple({ state, players, legalMoves, onMove }: Props) {
  const n = state.size;
  const pad = 6;
  const c = (100 - 2 * pad) / n;
  const tl = (i: number) => [pad + (i % n) * c, pad + Math.floor(i / n) * c];
  const center = (i: number) => tl(i).map((v) => v + c / 2);
  const legal = new Set(legalMoves);
  const lines = Array.from({ length: n - 1 }, (_, k) => pad + (k + 1) * c);

  return (
    <>
      <g class="board__lines" stroke-width="1.2">
        {lines.map((p) => (
          <>
            <line x1={p} y1={pad + 2} x2={p} y2={100 - pad - 2} />
            <line x1={pad + 2} y1={p} x2={100 - pad - 2} y2={p} />
          </>
        ))}
      </g>
      {state.last !== null && <LastMove x={tl(state.last)[0]} y={tl(state.last)[1]} size={c} />}
      {state.cells.map((v, i) => {
        const [cx, cy] = center(i);
        return v !== null && <Mark player={players[v]} cx={cx} cy={cy} size={c * 0.62} />;
      })}
      {state.winLine && state.winner !== null && (
        <WinLine from={center(state.winLine[0])} to={center(state.winLine[state.winLine.length - 1])} color={players[state.winner].color} />
      )}
      {state.cells.map((_, i) => {
        if (!legal.has(i)) return null;
        const [x, y] = tl(i);
        return <rect class="hit" x={x} y={y} width={c} height={c} onClick={() => onMove(i)} />;
      })}
    </>
  );
}

function Ultimate({ state, players, current, legalMoves, onMove }: Props) {
  const pad = 3;
  const B = (100 - 2 * pad) / 3;
  const g = 2.2;
  const c = (B - 2 * g) / 3;
  const origin = (b: number) => [pad + (b % 3) * B, pad + Math.floor(b / 3) * B];
  const boardCenter = (b: number) => origin(b).map((v) => v + B / 2);
  const tl = (i: number) => {
    const [ox, oy] = origin(Math.floor(i / 9));
    const l = i % 9;
    return [ox + g + (l % 3) * c, oy + g + Math.floor(l / 3) * c];
  };
  const legal = new Set(legalMoves);
  const allowedBoards = new Set(legalMoves.map((m) => Math.floor(m / 9)));

  return (
    <>
      {[...allowedBoards].map((b) => {
        const [x, y] = origin(b);
        return (
          <rect x={x + 1} y={y + 1} width={B - 2} height={B - 2} rx="2"
            fill={players[current].color} opacity="0.14" />
        );
      })}
      <g class="board__lines" stroke-width="1.4">
        {[1, 2].map((k) => (
          <>
            <line x1={pad + k * B} y1={pad} x2={pad + k * B} y2={100 - pad} />
            <line x1={pad} y1={pad + k * B} x2={100 - pad} y2={pad + k * B} />
          </>
        ))}
      </g>
      <g class="board__lines" stroke-width="0.6" opacity="0.55">
        {Array.from({ length: 9 }, (_, b) => {
          const [ox, oy] = origin(b);
          return [1, 2].map((k) => (
            <>
              <line x1={ox + g + k * c} y1={oy + g + 0.5} x2={ox + g + k * c} y2={oy + B - g - 0.5} />
              <line x1={ox + g + 0.5} y1={oy + g + k * c} x2={ox + B - g - 0.5} y2={oy + g + k * c} />
            </>
          ));
        })}
      </g>
      {state.last !== null && <LastMove x={tl(state.last)[0]} y={tl(state.last)[1]} size={c} />}
      {state.cells.map((v, i) => {
        if (v === null) return null;
        const [x, y] = tl(i);
        const decided = state.subResults[Math.floor(i / 9)] !== null;
        return <Mark player={players[v]} cx={x + c / 2} cy={y + c / 2} size={c * 0.62} opacity={decided ? 0.3 : 1} />;
      })}
      {state.subResults.map((r, b) => {
        if (r === null || r === 'draw') return null;
        const [cx, cy] = boardCenter(b);
        return <Mark player={players[r]} cx={cx} cy={cy} size={B * 0.72} />;
      })}
      {state.winLine && state.winner !== null && (
        <WinLine from={boardCenter(state.winLine[0])} to={boardCenter(state.winLine[2])} color={players[state.winner].color} />
      )}
      {state.cells.map((_, i) => {
        if (!legal.has(i)) return null;
        const [x, y] = tl(i);
        return <rect class="hit" x={x} y={y} width={c} height={c} onClick={() => onMove(i)} />;
      })}
    </>
  );
}

function LastMove({ x, y, size }: { x: number; y: number; size: number }) {
  return <rect class="last-move" x={x + size * 0.06} y={y + size * 0.06} width={size * 0.88} height={size * 0.88} rx={size * 0.12} />;
}

function WinLine({ from, to, color }: { from: number[]; to: number[]; color: string }) {
  return (
    <line class="win-line" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
      stroke={color} stroke-width="2.5" stroke-linecap="round" />
  );
}
