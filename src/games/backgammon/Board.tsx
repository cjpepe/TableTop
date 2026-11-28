import { useEffect, useState } from 'preact/hooks';
import type { BoardProps, Player } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PieceStamp } from '../../shell/PlayerMark';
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

export function BackgammonBoard({ state, players, current, legalMoves, onMove }: Props) {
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
                ring={froms.has(toAbs(me, a)) ? (sel === toAbs(me, a) ? 'sel' : 'movable') : undefined} />
            </g>
          );
        })}

        {/* Bar checkers: player 0's sit below the middle, player 1's above */}
        {([0, 1] as Side[]).map((p) =>
          Array.from({ length: Math.min(state.bar[p], 4) }, (_, k) => {
            const cy = p === 0 ? 62 + k * 2 * R : 38 - k * 2 * R;
            return <Checker player={players[p]} cx={BAR_CX} cy={cy} ring={k === 0 && me === p && froms.has(BAR) ? (sel === BAR ? 'sel' : 'movable') : undefined} />;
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
              {Array.from({ length: state.off[p] }, (_, k) => (
                <rect x={TRAY_X + 1} y={p === 0 ? 90.5 - k * 2.1 : 9.5 + k * 2.1 - 0} width="6" height="1.6" rx="0.5" fill={players[p].color} />
              ))}
            </g>
          );
        })}

        <Controls state={state} players={players} me={me} legalMoves={legalMoves} onMove={onMove} />
      </g>
    </svg>
  );
}

function Stack({ count, x, top, players, ring }: {
  count: number; x: number; top: boolean; players: Player[]; ring?: 'sel' | 'movable';
}) {
  if (!count) return null;
  const p: Side = count > 0 ? 0 : 1;
  const n = Math.abs(count);
  const shown = Math.min(n, 5);
  return (
    <>
      {Array.from({ length: shown }, (_, k) => {
        const cy = top ? 8 + R + k * 2 * R : 92 - R - k * 2 * R;
        return <Checker player={players[p]} cx={x} cy={cy} ring={k === shown - 1 ? ring : undefined} />;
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
function Controls({ state, players, me, legalMoves, onMove }: {
  state: BgState; players: Player[]; me: Side; legalMoves: BgMove[]; onMove: (m: BgMove) => void;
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
        <SvgDie x={cx - (shown.length * 7.5) / 2 + i * 7.5 + 0.5} y={46.25} face={d} used={used} />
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

function SvgDie({ x, y, face, used }: { x: number; y: number; face: number; used: boolean }) {
  const s = 6.5;
  return (
    <g opacity={used ? 0.3 : 1}>
      <rect x={x} y={y} width={s} height={s} rx="1.2" fill="#f4f1ea" />
      {PIPS[face].map(([px, py]) => <circle cx={x + px * s} cy={y + py * s} r="0.6" fill="#1b1d24" />)}
    </g>
  );
}
