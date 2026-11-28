import { useEffect, useRef, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PieceStamp } from '../../shell/PlayerMark';
import { Glide, Vanish, type Pt } from '../../shell/motion';
import { isDark, N, type CheckersMove, type CheckersState, type Piece } from './rules';

type Props = BoardProps<CheckersState, CheckersMove>;

const PAD = 4;
const SQ = (100 - 2 * PAD) / N;
/** How far a dragged piece floats ahead of the finger, so the finger doesn't hide it. */
const LIFT = SQ * 0.6;

interface Drag {
  id: number;
  from: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  moved: boolean;
}

/**
 * Supports both tap (piece, then destination) and drag. Rules are in canonical
 * coordinates with player 0 at the bottom; the board group is rotated so player 0's
 * home row faces their seat, and pointer positions are mapped back through it.
 */
export function CheckersBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const [selected, setSelected] = useState<number | null>(state.chain);
  const [drag, setDrag] = useState<Drag | null>(null);
  // A move made by dragging is already where it belongs; only tapped moves slide over.
  const dropped = useRef<CheckersMove | null>(null);

  useEffect(() => {
    setSelected(state.chain);
    setDrag(null);
  }, [state]);

  const rot = EDGE_ROTATION[players[0].edge];
  // "Ahead" for the current player, in canonical coordinates.
  const ahead = current === 0 ? -1 : 1;
  const movable = new Set(legalMoves.map((m) => m.from));
  const sel = drag?.from ?? selected;
  const targets = sel !== null ? legalMoves.filter((m) => m.from === sel) : [];

  const tl = (i: number) => [PAD + (i % N) * SQ, PAD + Math.floor(i / N) * SQ];

  const toLocal = (e: PointerEvent) => {
    const pt = svgRef.current!.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(gRef.current!.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - PAD) / SQ), r = Math.floor((y - PAD) / SQ);
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : null;
  };
  const moveTo = (from: number | null, to: number | null) =>
    from !== null && to !== null ? legalMoves.find((m) => m.from === from && m.to === to) : undefined;

  const onPointerDown = (e: PointerEvent) => {
    if (drag) return; // one finger at a time
    const { x, y } = toLocal(e);
    const i = cellAt(x, y);
    if (i !== null && movable.has(i)) {
      setSelected(i);
      setDrag({ id: e.pointerId, from: i, x, y, sx: x, sy: y, moved: false });
      svgRef.current!.setPointerCapture(e.pointerId);
      return;
    }
    const m = moveTo(selected, i);
    if (m) onMove(m);
    else if (state.chain === null) setSelected(null);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { x, y } = toLocal(e);
    const moved = drag.moved || Math.hypot(x - drag.sx, y - drag.sy) > SQ * 0.3;
    setDrag({ ...drag, x, y, moved });
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    setDrag(null);
    if (!drag.moved) return; // a tap: piece stays selected for tap-to-move
    const m = moveTo(drag.from, cellAt(drag.x, drag.y + ahead * LIFT));
    dropped.current = m ?? null;
    if (m) onMove(m);
  };

  // Animate the move just made: the piece hops over (higher for a jump), and a jumped piece vanishes.
  const center = (i: number): Pt => { const [x, y] = tl(i); return [x + SQ / 2, y + SQ / 2]; };
  const mv = justMoved?.move;
  const isJump = !!mv && Math.abs(Math.floor(mv.to / N) - Math.floor(mv.from / N)) === 2;
  const slide = mv && dropped.current !== mv ? [center(mv.from), center(mv.to)] : null;
  const jumped = mv && isJump ? (mv.from + mv.to) / 2 : null;
  const jumpedPiece = jumped !== null ? justMoved!.from.cells[jumped] : null;

  const dropCell = drag?.moved ? cellAt(drag.x, drag.y + ahead * LIFT) : null;

  return (
    <svg
      ref={svgRef}
      class="board__svg checkers"
      viewBox="0 0 100 100"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => setDrag(null)}
    >
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g ref={gRef} transform={`rotate(${rot} 50 50)`}>
        {Array.from({ length: N * N }, (_, i) => {
          const [x, y] = tl(i);
          return <rect x={x} y={y} width={SQ} height={SQ} class={isDark(i) ? 'ck-dark' : 'ck-light'} />;
        })}

        {state.last && [state.last.from, state.last.to].map((i) => {
          const [x, y] = tl(i);
          return <rect x={x} y={y} width={SQ} height={SQ} class="ck-last" />;
        })}

        {targets.map((m) => {
          const [x, y] = tl(m.to);
          const hot = dropCell === m.to;
          return (
            <>
              {hot && <rect x={x} y={y} width={SQ} height={SQ} fill={players[current].color} opacity="0.35" />}
              <circle cx={x + SQ / 2} cy={y + SQ / 2} r={SQ * 0.14} fill={players[current].color} opacity="0.8" />
            </>
          );
        })}

        {state.cells.map((piece, i) => {
          if (!piece) return null;
          const [x, y] = tl(i);
          const dragging = drag?.moved && drag.from === i;
          return (
            <Glide id={justMoved?.id} path={mv?.to === i ? slide : null} stepMs={isJump ? 320 : 220} lift={isJump ? 1.45 : 1.15}>
              <PieceView piece={piece} players={players} cx={x + SQ / 2} cy={y + SQ / 2}
                opacity={dragging ? 0.3 : 1}
                ring={i === sel ? 'selected' : sel === null && movable.has(i) ? 'movable' : undefined} />
            </Glide>
          );
        })}

        {jumpedPiece && (
          <Vanish id={justMoved!.id} delay={slide ? 190 : 0}>
            <PieceView piece={jumpedPiece} players={players} cx={center(jumped!)[0]} cy={center(jumped!)[1]} />
          </Vanish>
        )}

        {drag?.moved && state.cells[drag.from] && (
          <PieceView piece={state.cells[drag.from]!} players={players} cx={drag.x} cy={drag.y + ahead * LIFT} lifted />
        )}
      </g>
    </svg>
  );
}

function PieceView({ piece, players, cx, cy, opacity, ring, lifted }: {
  piece: Piece;
  players: Props['players'];
  cx: number;
  cy: number;
  opacity?: number;
  ring?: 'selected' | 'movable';
  lifted?: boolean;
}) {
  const p = players[piece.p];
  const r = SQ * 0.38;
  return (
    <g opacity={opacity} class={lifted ? 'ck-lifted' : undefined}>
      {ring && <circle cx={cx} cy={cy} r={r + 1.1} fill="none" class={`ck-ring ck-ring--${ring}`} />}
      <circle cx={cx} cy={cy} r={r} fill={p.color} stroke="rgba(0,0,0,0.4)" stroke-width="0.6" />
      {piece.k && <circle cx={cx} cy={cy} r={r * 0.78} fill="none" style={{ stroke: 'var(--highlight)' }} stroke-width="1.1" />}
      <PieceStamp player={p} color={piece.k ? 'var(--highlight)' : 'rgba(0,0,0,0.4)'} cx={cx} cy={cy} size={r * 0.95} />
    </g>
  );
}
