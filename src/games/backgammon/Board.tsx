import { useEffect, useRef, useState } from 'preact/hooks';
import type { BoardProps, Player } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PieceStamp } from '../../shell/PlayerMark';
import { Glide, glideMs, randomD6, useTumble, type Pt } from '../../shell/motion';

/** Time per point when a checker counts its way along the board (ms). */
const BG_STEP = 130;
import { BAR, OFF, toAbs, type BgMove, type BgState, type Side } from './rules';

type Props = BoardProps<BgState, BgMove>;
type Step = Extract<BgMove, { t: 'step' }>;

// Canonical layout (player 0 at the bottom, home board bottom-right).
const XL = 3, BAR_W = 6, W = 6.6;
const TRAY_X = XL + 12 * W + BAR_W + 1.5;
const R = W * 0.46;
const colX = (c: number) => XL + c * W + (c >= 6 ? BAR_W : 0);
const BAR_CX = XL + 6 * W + BAR_W / 2;

/** Column (0..11) and row of an absolute point. */
function place(a: number): { col: number; top: boolean } {
  return a <= 12 ? { col: 12 - a, top: false } : { col: a - 13, top: true };
}

const pointX = (a: number) => colX(place(a).col) + W / 2;
/** Centre of checker number k (0 = against the edge) on absolute point a. */
const checkerAt = (a: number, k: number): Pt => {
  const top = place(a).top;
  return [pointX(a), top ? 8 + R + k * 2 * R : 92 - R - k * 2 * R];
};
const topOf = (points: number[], a: number): Pt => checkerAt(a, Math.min(Math.abs(points[a]), 5) - 1);
const barAt = (p: Side, k: number): Pt => [BAR_CX, p === 0 ? 62 + k * 2 * R : 38 - k * 2 * R];
const trayAt = (p: Side, k: number): Pt => [TRAY_X + 4, p === 0 ? 91.3 - k * 2.1 : 10.3 + k * 2.1];

/** The checker just moved hops point by point (as if counting the pips); a hit blot then goes to the bar. */
function stepPaths(before: BgState, after: BgState, m: Step) {
  const p = before.turn;
  const o = (1 - p) as Side;
  const path: Pt[] = [m.from === BAR ? barAt(p, Math.min(before.bar[p], 4) - 1) : topOf(before.points, toAbs(p, m.from))];
  for (let r = m.from - 1; r > Math.max(m.to, 0); r--) path.push(checkerAt(toAbs(p, r), 0));
  path.push(m.to === OFF ? trayAt(p, after.off[p] - 1) : topOf(after.points, toAbs(p, m.to)));
  const hit = after.bar[o] > before.bar[o] && after.bar[o] <= 4
    ? [checkerAt(toAbs(p, m.to), 0), barAt(o, after.bar[o] - 1)]
    : null;
  return { p, o, path, hit, toAbs: m.to === OFF ? null : toAbs(p, m.to) };
}

export function BackgammonBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const id = justMoved?.id;
  const anim = justMoved?.move.t === 'step' ? stepPaths(justMoved.from, state, justMoved.move) : null;
  const freshRoll = justMoved?.move.t === 'roll';
  const me = current as Side;
  const steps = legalMoves.filter((m): m is Step => m.t === 'step');
  const froms = new Set(steps.map((m) => m.from));
  const [sel, setSel] = useState<number | null>(null);

  // Auto-select the bar when a checker must enter; otherwise keep the selection only if still movable.
  useEffect(() => {
    if (froms.has(BAR)) setSel(BAR);
    else setSel((cur) => (cur !== null && froms.has(cur) ? cur : null));
  }, [state]);

  const targets = steps.filter((m) => m.from === sel);
  const targetAbs = new Set(targets.flatMap((m) => (m.to === OFF ? [] : [toAbs(me, m.to)])));
  const canBearOff = targets.some((m) => m.to === OFF);

  const tapPoint = (a: number) => {
    const rel = toAbs(me, a); // the mapping is its own inverse
    const m = targets.find((t) => t.to === rel);
    if (m) return onMove(m);
    setSel(froms.has(rel) ? rel : null);
  };
  const tapBar = () => froms.has(BAR) && setSel(BAR);
  const tapTray = () => {
    const m = targets.find((t) => t.to === OFF);
    if (m) onMove(m);
  };

  const rot = EDGE_ROTATION[players[0].edge];

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g transform={`rotate(${rot} 50 50)`}>
        <rect x={XL - 1} y="6" width={12 * W + BAR_W + 2} height="88" rx="2" class="bg-board" />
        <rect x={BAR_CX - BAR_W / 2} y="6" width={BAR_W} height="88" class="bg-bar" onClick={tapBar} />

        {/* Points */}
        {Array.from({ length: 24 }, (_, i) => i + 1).map((a) => {
          const { col, top } = place(a);
          const x = colX(col);
          const yBase = top ? 8 : 92, yTip = top ? 43 : 57;
          const isTarget = targetAbs.has(a);
          return (
            <g onClick={() => tapPoint(a)} class="bg-point">
              <rect x={x} y={top ? 6 : 50} width={W} height="44" fill="transparent" />
              <path d={`M${x} ${yBase} L${x + W} ${yBase} L${x + W / 2} ${yTip} Z`}
                class={`bg-tri ${col % 2 ? 'bg-tri--a' : 'bg-tri--b'}`} />
              {isTarget && <path d={`M${x} ${yBase} L${x + W} ${yBase} L${x + W / 2} ${yTip} Z`}
                fill={players[me].color} opacity="0.45" />}
              <Stack count={state.points[a]} x={x + W / 2} top={top} players={players}
                ring={froms.has(toAbs(me, a)) ? (sel === toAbs(me, a) ? 'sel' : 'movable') : undefined}
                id={id} arriving={anim?.toAbs === a ? anim.path : null} />
            </g>
          );
        })}

        {/* Bar checkers: player 0's sit below the middle, player 1's above */}
        {([0, 1] as Side[]).map((p) =>
          Array.from({ length: Math.min(state.bar[p], 4) }, (_, k) => {
            const [cx, cy] = barAt(p, k);
            const hitHere = anim?.hit && anim.o === p && k === state.bar[p] - 1;
            return (
              <Glide id={id} path={hitHere ? anim!.hit : null} delay={glideMs(anim?.path ?? null, BG_STEP)} stepMs={360}>
                <Checker player={players[p]} cx={cx} cy={cy} ring={k === 0 && me === p && froms.has(BAR) ? (sel === BAR ? 'sel' : 'movable') : undefined} />
              </Glide>
            );
          }),
        )}
        {([0, 1] as Side[]).map((p) => state.bar[p] > 4 && (
          <text x={BAR_CX} y={p === 0 ? 62 : 38} class="bg-count" text-anchor="middle" dominant-baseline="central">{state.bar[p]}</text>
        ))}

        {/* Bear-off trays: player 0 bottom, player 1 top */}
        {([0, 1] as Side[]).map((p) => {
          const y = p === 0 ? 58 : 8;
          const hot = canBearOff && me === p;
          return (
            <g onClick={hot ? tapTray : undefined} class={hot ? 'bg-point' : undefined}>
              <rect x={TRAY_X} y={y} width="8" height="34" rx="1.5" class="bg-tray"
                style={hot ? { stroke: players[p].color, strokeWidth: 0.9 } : undefined} />
              {Array.from({ length: state.off[p] }, (_, k) => {
                const [cx, cy] = trayAt(p, k);
                const arriving = anim && anim.toAbs === null && anim.p === p && k === state.off[p] - 1;
                return (
                  <Glide id={id} path={arriving ? anim!.path : null} stepMs={BG_STEP}>
                    <rect x={cx - 3} y={cy - 0.8} width="6" height="1.6" rx="0.5" fill={players[p].color} />
                  </Glide>
                );
              })}
            </g>
          );
        })}

        <Controls state={state} players={players} me={me} legalMoves={legalMoves} onMove={onMove} freshRoll={freshRoll} />
      </g>
    </svg>
  );
}

function Stack({ count, x, top, players, ring, id, arriving }: {
  count: number; x: number; top: boolean; players: Player[]; ring?: 'sel' | 'movable';
  /** Path for the top checker if it just arrived. */
  id?: number; arriving: Pt[] | null;
}) {
  if (!count) return null;
  const p: Side = count > 0 ? 0 : 1;
  const n = Math.abs(count);
  const shown = Math.min(n, 5);
  return (
    <>
      {Array.from({ length: shown }, (_, k) => {
        const cy = top ? 8 + R + k * 2 * R : 92 - R - k * 2 * R;
        return (
          <Glide id={id} path={k === shown - 1 ? arriving : null} stepMs={BG_STEP}>
            <Checker player={players[p]} cx={x} cy={cy} ring={k === shown - 1 ? ring : undefined} />
          </Glide>
        );
      })}
      {n > 5 && (
        <text x={x} y={top ? 8 + R + 4 * 2 * R : 92 - R - 4 * 2 * R} class="bg-count" text-anchor="middle" dominant-baseline="central">{n}</text>
      )}
    </>
  );
}

function Checker({ player, cx, cy, ring }: { player: Player; cx: number; cy: number; ring?: 'sel' | 'movable' }) {
  return (
    <g pointer-events="none">
      {ring && <circle cx={cx} cy={cy} r={R + 0.8} fill="none" stroke="var(--line)" stroke-width={ring === 'sel' ? 0.8 : 0.4} opacity={ring === 'sel' ? 1 : 0.6} />}
      <circle cx={cx} cy={cy} r={R} fill={player.color} stroke="rgba(0,0,0,0.45)" stroke-width="0.4" />
      {player.icon
        ? <PieceStamp player={player} cx={cx} cy={cy} size={R * 1.3} />
        : <circle cx={cx} cy={cy} r={R * 0.55} fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="0.4" />}
    </g>
  );
}

/** Roll button / dice in the middle band of the current player's half, facing them. */
function Controls({ state, players, me, legalMoves, onMove, freshRoll }: {
  state: BgState; players: Player[]; me: Side; legalMoves: BgMove[]; onMove: (m: BgMove) => void; freshRoll: boolean;
}) {
  const canRoll = legalMoves.some((m) => m.t === 'roll');
  const flip = me === 1 ? 'rotate(180 50 50)' : undefined;
  const cx = colX(6) + 3 * W; // centre of the right half
  if (canRoll) {
    return (
      <g transform={flip} class="bg-point" onClick={() => onMove({ t: 'roll' })}>
        <rect x={cx - 11} y="45" width="22" height="10" rx="2.5" fill={players[me].color} />
        <text x={cx} y="50.3" text-anchor="middle" dominant-baseline="central" class="bg-roll">
          {state.started ? 'Roll' : 'Roll to start'}
        </text>
        {state.skipped && (
          <text x={colX(0) + 3 * W} y="50" text-anchor="middle" dominant-baseline="central" class="bg-note">
            {players[state.skipped.player].name} rolled {state.skipped.dice.join('-')}: no moves
          </text>
        )}
      </g>
    );
  }
  if (!state.rolled || !state.dice) return null;
  const full = state.rolled[0] === state.rolled[1] ? [state.rolled[0], state.rolled[0], state.rolled[0], state.rolled[0]] : state.rolled;
  // Fade the dice already played.
  const remaining = state.dice.slice();
  const shown = full.map((d) => {
    const i = remaining.indexOf(d);
    if (i >= 0) { remaining.splice(i, 1); return { d, used: false }; }
    return { d, used: true };
  });
  return (
    <g transform={flip}>
      {shown.map(({ d, used }, i) => (
        <SvgDie key={`${state.rolls}-${i}`} x={cx - (shown.length * 7.5) / 2 + i * 7.5 + 0.5} y={46.25} face={d} used={used} tumble={freshRoll} />
      ))}
    </g>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.25, 0.25], [0.75, 0.75]],
  3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.25, 0.22], [0.75, 0.22], [0.25, 0.5], [0.75, 0.5], [0.25, 0.78], [0.75, 0.78]],
};

function SvgDie({ x, y, face, used, tumble }: { x: number; y: number; face: number; used: boolean; tumble: boolean }) {
  const s = 6.5;
  const ref = useRef<SVGGElement>(null);
  const shown = useTumble(ref, tumble, face, randomD6, 22, 'px');
  return (
    <g ref={ref} opacity={used ? 0.3 : 1} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
      <rect x={x} y={y} width={s} height={s} rx="1.2" style={{ fill: 'var(--die-face)' }} />
      {PIPS[shown].map(([px, py]) => <circle cx={x + px * s} cy={y + py * s} r="0.6" style={{ fill: 'var(--die-pip)' }} />)}
    </g>
  );
}
