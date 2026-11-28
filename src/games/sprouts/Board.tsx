import { useEffect, useRef, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { free, lineProblem, type Pt, type SproutsMove, type SproutsState } from './rules';

type Props = BoardProps<SproutsState, SproutsMove>;

/** How close (board units) a touch must start/end to a spot to count as that spot. */
const GRAB = 5;
/** Minimum spacing between recorded path points. */
const SPACING = 0.7;

/**
 * Freehand drawing: press on a spot with a free line end, draw, lift on a spot.
 * The line turns red while it's illegal; an illegal line is discarded with a message.
 */
export function SproutsBoard({ state, players, current, onMove }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draw, setDraw] = useState<{ id: number; from: number; path: Pt[] } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmStuck, setConfirmStuck] = useState(false);
  useEffect(() => { setConfirmStuck(false); setMessage(null); }, [state.turn]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 2200);
    return () => clearTimeout(t);
  }, [message]);

  const color = players[current].color;
  const over = state.stuck !== null;

  const toLocal = (e: PointerEvent): Pt => {
    const pt = svgRef.current!.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svgRef.current!.getScreenCTM()!.inverse());
    return [p.x, p.y];
  };
  const spotAt = (p: Pt, needFree: number) => {
    let best = -1, bestD = GRAB;
    state.spots.forEach((s, i) => {
      const d = Math.hypot(s[0] - p[0], s[1] - p[1]);
      if (d < bestD && free(state, i) >= needFree) { best = i; bestD = d; }
    });
    return best;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (draw || over) return;
    const p = toLocal(e);
    const from = spotAt(p, 1);
    if (from < 0) return;
    svgRef.current!.setPointerCapture(e.pointerId);
    setDraw({ id: e.pointerId, from, path: [state.spots[from], p] });
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!draw || e.pointerId !== draw.id) return;
    const p = toLocal(e);
    const lastPt = draw.path[draw.path.length - 1];
    if (Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]) < SPACING) return;
    setDraw({ ...draw, path: [...draw.path, p] });
  };

  const finish = (e: PointerEvent) => {
    if (!draw || e.pointerId !== draw.id) return;
    const end = draw.path[draw.path.length - 1];
    setDraw(null);
    // A loop back to the start spot needs two free ends there.
    const to = spotAt(end, 1);
    if (to < 0) return setMessage('End your line on a spot.');
    const path = finalPath(draw.path, state.spots[to]);
    const problem = lineProblem(state, draw.from, to, path);
    if (problem) return setMessage(problem);
    onMove({ t: 'draw', from: draw.from, to, path });
  };

  // Live feedback while drawing: red if the line so far already breaks a rule.
  const liveBad = draw && draw.path.length > 3 && (() => {
    const p = lineProblem(state, draw.from, draw.from, [...draw.path, draw.path[draw.path.length - 1]]);
    return p !== null && p !== 'Draw a longer line.' && p !== 'That spot already has 3 lines.' && p !== 'Lines can’t go through a spot.';
  })();

  return (
    <>
      <svg
        ref={svgRef}
        class="board__svg sprouts"
        viewBox="0 0 100 100"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={() => setDraw(null)}
      >
        <rect class="board__bg" width="100" height="100" rx="5" />
        {state.lines.map((l) => <polyline points={l.path.map((p) => p.join(',')).join(' ')} class="sp-line" />)}
        {draw && (
          <polyline points={draw.path.map((p) => p.join(',')).join(' ')} class="sp-line sp-line--draft"
            stroke={liveBad ? 'var(--danger)' : color} />
        )}
        {state.spots.map((s, i) => {
          const lives = free(state, i);
          return (
            <g>
              {lives > 0 && !over && <circle cx={s[0]} cy={s[1]} r="2.6" fill={color} opacity="0.15" />}
              <circle cx={s[0]} cy={s[1]} r="1.5" class={lives ? 'sp-spot' : 'sp-spot sp-spot--dead'} />
              {/* Free line ends shown as small ticks around the spot. */}
              {Array.from({ length: lives }, (_, k) => {
                const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
                return <circle cx={s[0] + Math.cos(a) * 2.5} cy={s[1] + Math.sin(a) * 2.5} r="0.35" fill="var(--muted)" />;
              })}
            </g>
          );
        })}
      </svg>

      {!over && (
        <div class="sp-controls" style={{ '--rot': `${EDGE_ROTATION[players[current].edge]}deg` }}>
          <div class="sp-controls__bar">
            <span class="sp-msg">{message ?? 'Draw a line from a spot to a spot.'}</span>
            <button class={`btn btn--sm ${confirmStuck ? 'btn--danger' : ''}`}
              onClick={() => (confirmStuck ? onMove({ t: 'stuck' }) : setConfirmStuck(true))}>
              {confirmStuck ? 'Tap again: I lose' : 'I’m stuck'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Snap the drawn path's ends exactly onto the spot centres, dropping the finger wobble
 * right around each spot so the line leaves and enters cleanly.
 */
function finalPath(raw: Pt[], end: Pt): Pt[] {
  const start = raw[0];
  const d = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let pts = raw.slice(1);
  while (pts.length > 1 && d(pts[0], start) < 1.8) pts = pts.slice(1);
  while (pts.length > 1 && d(pts[pts.length - 1], end) < 1.8) pts = pts.slice(0, -1);
  return [start, ...pts, end].map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as Pt);
}
