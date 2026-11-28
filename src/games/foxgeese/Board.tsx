import { useEffect, useState } from 'preact/hooks';
import type { BoardProps, Player } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PieceStamp } from '../../shell/PlayerMark';
import { Glide, Vanish, type Pt } from '../../shell/motion';
import { N, POINTS, valid, type FoxMove, type FoxState } from './rules';

type Props = BoardProps<FoxState, FoxMove>;

const PAD = 9;
const STEP = (100 - 2 * PAD) / (N - 1);
const pos = (i: number) => [PAD + (i % N) * STEP, PAD + Math.floor(i / N) * STEP];

/** Tap a piece, then a destination. Board is rotated so the geese start nearest their player. */
export function FoxBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => setSelected(state.chain ? state.fox : null), [state]);

  // The move just made slides over; a jumped goose vanishes as the fox lands.
  const mv = justMoved?.move;
  const slide = mv ? [pos(mv.from), pos(mv.to)] as Pt[] : null;
  const jump = !!state.last?.capture && !!mv;
  const eaten = jump ? justMoved!.from.geese.filter((g) => !state.geese.includes(g)) : [];

  const rot = EDGE_ROTATION[players[0].edge];
  const movable = new Set(legalMoves.map((m) => m.from));
  const targets = legalMoves.filter((m) => m.from === selected);
  const geese = new Set(state.geese);

  const tap = (i: number) => {
    const m = targets.find((t) => t.to === i);
    if (m) return onMove(m);
    if (movable.has(i)) setSelected(i);
    else if (!state.chain) setSelected(null);
  };

  const lines: [number, number][] = [];
  for (const i of POINTS) {
    const r = Math.floor(i / N), c = i % N;
    if (valid(r, c + 1)) lines.push([i, i + 1]);
    if (valid(r + 1, c)) lines.push([i, i + N]);
  }

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g transform={`rotate(${rot} 50 50)`}>
        <g class="board__lines" stroke-width="0.7" opacity="0.7">
          {lines.map(([a, b]) => {
            const [x1, y1] = pos(a), [x2, y2] = pos(b);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
        {state.last && [state.last.from, state.last.to].map((i) => {
          const [x, y] = pos(i);
          return <circle cx={x} cy={y} r="5.2" class="fg-last" />;
        })}
        {POINTS.map((i) => {
          const [x, y] = pos(i);
          const isFox = state.fox === i;
          const isGoose = geese.has(i);
          return (
            <g onClick={() => tap(i)} class="fg-point">
              <circle cx={x} cy={y} r={STEP * 0.48} fill="transparent" />
              {!isFox && !isGoose && <circle cx={x} cy={y} r="1.2" fill="var(--line)" />}
              {targets.some((t) => t.to === i) && <circle cx={x} cy={y} r="2.3" fill={players[current].color} opacity="0.8" />}
              {i === selected && <circle cx={x} cy={y} r="5.6" fill="none" stroke="var(--line)" stroke-width="0.8" />}
              {selected === null && movable.has(i) && <circle cx={x} cy={y} r="5.3" fill="none" stroke="var(--line)" stroke-width="0.35" opacity="0.5" />}
              {(isGoose || isFox) && (
                <Glide id={justMoved?.id} path={mv?.to === i ? slide : null} stepMs={jump ? 340 : 240} lift={jump ? 1.45 : 1.15}>
                  {isGoose ? <Goose x={x} y={y} player={players[0]} /> : <Fox x={x} y={y} player={players[1]} />}
                </Glide>
              )}
            </g>
          );
        })}
        {eaten.map((g) => {
          const [x, y] = pos(g);
          return <Vanish id={justMoved?.id} delay={200}><Goose x={x} y={y} player={players[0]} /></Vanish>;
        })}
      </g>
    </svg>
  );
}

function Goose({ x, y, player }: { x: number; y: number; player: Player }) {
  return (
    <g pointer-events="none">
      <circle cx={x} cy={y} r="4.2" style={{ fill: 'var(--piece-light)' }} stroke={player.color} stroke-width="1.1" />
      {player.icon
        ? <PieceStamp player={player} cx={x} cy={y} size={5} />
        : <circle cx={x} cy={y} r="1.3" fill={player.color} />}
    </g>
  );
}

function Fox({ x, y, player }: { x: number; y: number; player: Player }) {
  // A diamond reads as "the fox" from any side of the table.
  return (
    <g pointer-events="none">
      <path d={`M${x} ${y - 5.4} L${x + 5.4} ${y} L${x} ${y + 5.4} L${x - 5.4} ${y} Z`} fill={player.color}
        stroke="rgba(0,0,0,0.45)" stroke-width="0.5" />
      {player.icon
        ? <PieceStamp player={player} cx={x} cy={y} size={5} />
        : <circle cx={x} cy={y} r="1.5" style={{ fill: 'var(--piece-dark)' }} />}
    </g>
  );
}
