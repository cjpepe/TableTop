import { useEffect, useRef, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PlayerGlyph } from '../../shell/PlayerMark';
import {
  exitCell, formatTime, isOver, OPEN_N, OPEN_W, pathWithin, startCell,
  type MazeState, type RunResult,
} from './rules';
import { addRecord, recordKey } from './recordStore';
import { Records } from './Records';

type Props = BoardProps<MazeState, RunResult>;

// Maze square inside the 100x100 board, leaving a band at the runner's edge for the timer.
const MX = 7, MY = 3, SIDE = 86, BAND_Y = 90.5;
/** Max cells a single pointer move can advance; lets fast drags round corners. */
const MAX_STEP = 4;

type Phase = 'ready' | 'running';

/**
 * One run at a time. The maze is rotated to face the runner's seat, and mirrored for
 * every other runner, so watching an earlier run doesn't hand you the route.
 * Drag from anywhere near the marker; it keeps that offset so the finger needn't cover it.
 */
export function MazeBoard({ state, players, onMove }: Props) {
  const n = state.size;
  const cell = SIDE / n;
  const over = isOver(state);
  const runnerIdx = Math.min(state.current, players.length - 1);
  const runner = players[runnerIdx];
  const mirrored = runnerIdx % 2 === 1;
  const rot = EDGE_ROTATION[runner.edge];

  const svgRef = useRef<SVGSVGElement>(null);
  const mazeRef = useRef<SVGGElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [pos, setPos] = useState(startCell(n));
  const posRef = useRef(pos);
  const [trail, setTrail] = useState<Set<number>>(() => new Set([startCell(n)]));
  const startedAt = useRef(0);
  const [now, setNow] = useState(0);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [showRecords, setShowRecords] = useState(true);
  const drag = useRef<{ id: number; ax: number; ay: number } | null>(null);

  // New runner: reset to the ready screen.
  useEffect(() => {
    setPhase('ready');
    posRef.current = startCell(n);
    setPos(startCell(n));
    setTrail(new Set([startCell(n)]));
    setConfirmQuit(false);
    drag.current = null;
  }, [state.current, n]);

  // Timer tick while running.
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, [phase]);

  const begin = () => {
    startedAt.current = performance.now();
    setNow(startedAt.current);
    setPhase('running');
  };

  const finish = (result: RunResult) => {
    setPhase('ready');
    drag.current = null;
    onMove(result);
  };

  const center = (i: number) => ({ x: MX + (i % n + 0.5) * cell, y: MY + (Math.floor(i / n) + 0.5) * cell });
  const toLocal = (e: PointerEvent) => {
    const pt = svgRef.current!.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(mazeRef.current!.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - MX) / cell), r = Math.floor((y - MY) / cell);
    return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : null;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (phase !== 'running' || drag.current) return;
    const p = toLocal(e);
    const m = center(posRef.current);
    // Generous grab radius: at least ~1.6 cells, never less than a fingertip's worth.
    if (Math.hypot(p.x - m.x, p.y - m.y) > Math.max(cell * 1.6, 6)) return;
    drag.current = { id: e.pointerId, ax: m.x - p.x, ay: m.y - p.y };
    svgRef.current!.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || phase !== 'running') return;
    const p = toLocal(e);
    const target = cellAt(p.x + d.ax, p.y + d.ay);
    if (target === null || target === posRef.current) return;
    const path = pathWithin(state.cells, n, posRef.current, target, MAX_STEP);
    if (!path?.length) return;
    const dest = path[path.length - 1];
    posRef.current = dest;
    setPos(dest);
    setTrail((t) => new Set([...t, ...path]));
    if (path.includes(exitCell(n))) {
      const ms = Math.round(performance.now() - startedAt.current);
      finish({ ms, rank: addRecord(recordKey(n, state.fog), runner.name, ms) });
    }
  };

  const onPointerEnd = (e: PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const marker = center(pos);
  const exit = center(exitCell(n));
  const start = center(startCell(n));
  const showMaze = over || phase === 'running';
  const fogged = state.fog && !over;

  return (
    <>
      <svg
        ref={svgRef}
        class="board__svg maze"
        viewBox="0 0 100 100"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <rect class="board__bg" width="100" height="100" rx="5" />
        <g transform={`rotate(${rot} 50 50)`}>
          <g ref={mazeRef} transform={mirrored ? 'translate(100 0) scale(-1 1)' : undefined}>
            {showMaze && (
              <>
                {[...trail].map((i) => {
                  const c = center(i);
                  return <rect x={c.x - cell / 2} y={c.y - cell / 2} width={cell} height={cell}
                    fill={runner.color} opacity="0.16" />;
                })}
                <rect x={start.x - cell / 2} y={start.y - cell / 2} width={cell} height={cell} class="maze-start" />
                <path d={wallPath(state.cells, n, cell)} class="maze-walls" stroke-width={Math.max(0.45, cell * 0.12)} />
                {fogged && (
                  <>
                    <mask id="maze-fog">
                      <rect x="0" y="0" width="100" height="100" fill="white" />
                      <circle cx={marker.x} cy={marker.y} r={cell * 2.6} fill="black" />
                    </mask>
                    <rect x={MX - 1} y={MY - 1} width={SIDE + 2} height={SIDE + 2} class="maze-fog" mask="url(#maze-fog)" />
                  </>
                )}
                <Goal x={exit.x} y={exit.y} r={cell * 0.4} />
                {!over && (
                  <g class="maze-marker">
                    <circle cx={marker.x} cy={marker.y} r={cell * 0.46} fill={runner.color} opacity="0.3" />
                    <PlayerGlyph player={runner} cx={marker.x} cy={marker.y} size={cell * 0.85} />
                  </g>
                )}
              </>
            )}
          </g>

          {/* Timer band at the runner's edge (not mirrored, so text reads correctly). */}
          {phase === 'running' && !over && (
            <g class="maze-band">
              <text x={MX} y={BAND_Y + 5.4} class="maze-timer">{formatTime(now - startedAt.current)}</text>
              <g class="maze-quit" onClick={() => (confirmQuit ? finish({ ms: null, rank: null }) : setConfirmQuit(true))}>
                <rect x={MX + SIDE - 26} y={BAND_Y} width="26" height="7.5" rx="2" />
                <text x={MX + SIDE - 13} y={BAND_Y + 5.1} text-anchor="middle">{confirmQuit ? 'Tap to confirm' : 'Give up'}</text>
              </g>
            </g>
          )}
        </g>
      </svg>

      {!over && phase === 'ready' && (
        <div class="maze-panel" style={{ '--rot': `${rot}deg` }}>
          <div class="maze-panel__inner">
            <p class="maze-panel__who" style={{ color: runner.color }}>{runner.name}'s run</p>
            <p class="hint">{n}×{n}{state.fog ? ' · fog' : ''}. Drag your marker to the gold goal. The clock starts when you tap Start.</p>
            <button class="btn btn--primary btn--lg" onClick={begin}>Start</button>
          </div>
        </div>
      )}

      {over && showRecords && (
        <div class="maze-panel maze-panel--results" style={{ '--rot': `${EDGE_ROTATION[players[0].edge]}deg` }}
          onClick={() => setShowRecords(false)}>
          <div class="maze-panel__inner">
            <p class="hint">Tap to see the maze</p>
            <Records size={n} fog={state.fog}
              highlight={state.runs.flatMap((r, i) => (r?.ms != null ? [{ name: players[i].name, ms: r.ms }] : []))} />
          </div>
        </div>
      )}
    </>
  );
}

/** One SVG path for all walls: each cell's north and west walls, plus the outer east and south edges. */
function wallPath(cells: number[], n: number, cell: number): string {
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = MX + c * cell, y = MY + r * cell, v = cells[r * n + c];
      if (!(v & OPEN_N)) d += `M${x} ${y}h${cell}`;
      if (!(v & OPEN_W)) d += `M${x} ${y}v${cell}`;
    }
  }
  d += `M${MX + SIDE} ${MY}v${SIDE}M${MX} ${MY + SIDE}h${SIDE}`;
  return d;
}

function Goal({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g class="maze-goal">
      <circle cx={x} cy={y} r={r} fill="none" style={{ stroke: 'var(--highlight)' }} stroke-width={r * 0.25} />
      <circle cx={x} cy={y} r={r * 0.4} style={{ fill: 'var(--highlight)' }} />
    </g>
  );
}
