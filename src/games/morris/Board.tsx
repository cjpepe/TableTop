import { useEffect, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { PieceStamp } from '../../shell/PlayerMark';
import { DropIn, Glide, Vanish, type Pt } from '../../shell/motion';
import { MILLS, POINTS, type MorrisMove, type MorrisState } from './rules';

type Props = BoardProps<MorrisState, MorrisMove>;

const PAD = 10;
const STEP = (100 - 2 * PAD) / 6;
const pos = (i: number) => [PAD + POINTS[i][0] * STEP, PAD + POINTS[i][1] * STEP];

/** Tap to place; tap a piece then a point to move; tap an opposing piece to remove. */
export function MorrisBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => setSelected(null), [state]);

  // The move just made: a placed piece is set down, a moved one slides, a removed one vanishes.
  const mv = justMoved?.move;
  const slideTo = mv?.t === 'move' ? mv.to : null;
  const slide = mv?.t === 'move' ? [pos(mv.from), pos(mv.to)] as Pt[] : null;
  const placedAt = mv?.t === 'place' ? mv.to : null;
  const removed = mv?.t === 'remove' ? { at: mv.at, owner: justMoved!.from.board[mv.at] } : null;

  const color = players[current].color;
  const movable = new Set(legalMoves.flatMap((m) => (m.t === 'move' ? [m.from] : [])));
  const targets = new Set(
    legalMoves.flatMap((m) => (m.t === 'place' ? [m.to] : m.t === 'move' && m.from === selected ? [m.to] : [])),
  );
  const removable = new Set(legalMoves.flatMap((m) => (m.t === 'remove' ? [m.at] : [])));
  const lastTo = state.last && (state.last.t === 'remove' ? null : state.last.to);

  const tap = (i: number) => {
    const m = legalMoves.find((m) =>
      (m.t === 'place' && m.to === i) ||
      (m.t === 'remove' && m.at === i) ||
      (m.t === 'move' && m.from === selected && m.to === i));
    if (m) return onMove(m);
    setSelected(movable.has(i) ? i : null);
  };

  // Lines: every mill is a straight segment between its end points.
  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g class="board__lines" stroke-width="0.9">
        {MILLS.map((m) => {
          const [x1, y1] = pos(m[0]), [x2, y2] = pos(m[2]);
          return <line x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      {POINTS.map((_, i) => {
        const [x, y] = pos(i);
        const v = state.board[i];
        return (
          <g onClick={() => tap(i)} class="mr-point">
            <circle cx={x} cy={y} r={STEP * 0.45} fill="transparent" />
            {v === null && <circle cx={x} cy={y} r="1.5" fill="var(--line)" />}
            {targets.has(i) && <circle cx={x} cy={y} r="2.4" fill={color} opacity="0.75" />}
            {v !== null && (
              <>
                {i === selected && <circle cx={x} cy={y} r="6.2" fill="none" stroke="var(--line)" stroke-width="0.8" />}
                {i === lastTo && <circle cx={x} cy={y} r="6.2" fill="none" stroke="var(--line)" stroke-width="0.4" stroke-dasharray="1 1" />}
                <DropIn id={justMoved?.id} active={i === placedAt}>
                  <Glide id={justMoved?.id} path={i === slideTo ? slide : null} stepMs={260}>
                    <circle cx={x} cy={y} r="5" fill={players[v].color} stroke="rgba(0,0,0,0.4)" stroke-width="0.5" />
                    <PieceStamp player={players[v]} cx={x} cy={y} size={5.5} />
                  </Glide>
                </DropIn>
                {movable.has(i) && selected === null && <circle cx={x} cy={y} r="5.9" fill="none" stroke="var(--line)" stroke-width="0.4" opacity="0.5" />}
                {removable.has(i) && <circle cx={x} cy={y} r="6.4" fill="none" stroke="var(--danger)" stroke-width="0.9" class="mr-remove" />}
              </>
            )}
          </g>
        );
      })}
      {removed && removed.owner !== null && (() => {
        const [x, y] = pos(removed.at);
        return (
          <Vanish id={justMoved!.id}>
            <circle cx={x} cy={y} r="5" fill={players[removed.owner].color} stroke="rgba(0,0,0,0.4)" stroke-width="0.5" />
            <PieceStamp player={players[removed.owner]} cx={x} cy={y} size={5.5} />
          </Vanish>
        );
      })()}
    </svg>
  );
}
