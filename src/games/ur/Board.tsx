import type { BoardProps, Player } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { useRef } from 'preact/hooks';
import { PieceStamp } from '../../shell/PlayerMark';
import { Glide, glideMs, useTumble, type Pt } from '../../shell/motion';
import { HOME, PIECES, isShared, rollValue, type Side, type UrMove, type UrState } from './rules';

type Props = BoardProps<UrState, UrMove>;

// Canonical layout: player 0's private lane at the bottom, player 1's at the top.
const C = 10.5;
const X0 = 50 - 4 * C;
const ROW_Y: Record<Side | 'shared', number> = { 0: 50 + C, shared: 50, 1: 50 - C };

/** Board cell (col, row-y) for a path position 1..14. */
function cellFor(p: Side, pos: number): [number, number] {
  if (isShared(pos)) return [pos - 5, ROW_Y.shared];
  const col = pos <= 4 ? 4 - pos : 20 - pos;
  return [col, ROW_Y[p]];
}
const center = (p: Side, pos: number): [number, number] => {
  const [col, y] = cellFor(p, pos);
  return [X0 + (col + 0.5) * C, y];
};

/** Board squares: private lanes have no squares in columns 4-5. */
const SQUARES: [number, number][] = [];
for (let col = 0; col < 8; col++) {
  SQUARES.push([col, ROW_Y.shared]);
  if (col < 4 || col > 5) {
    SQUARES.push([col, ROW_Y[0]]);
    SQUARES.push([col, ROW_Y[1]]);
  }
}
const ROSETTE_CELLS = [[0, ROW_Y[0]], [0, ROW_Y[1]], [3, ROW_Y.shared], [6, ROW_Y[0]], [6, ROW_Y[1]]];

// Edge piles, in each side's own (flipped for player 1) coordinates.
const PILE_Y = 50 + 2.35 * C;
const waitingSpot = (i: number): Pt => [X0 + 4 + i * 3.6, PILE_Y];
const doneSpot = (i: number): Pt => [100 - X0 - 4 - i * 3.6, PILE_Y];
/** Player 1's piles are drawn rotated 180° about the centre; this maps between the two (it's its own inverse). */
const sideToBoard = (side: Side, [x, y]: Pt): Pt => (side === 1 ? [100 - x, 100 - y] : [x, y]);
const count = (s: UrState, p: Side, at: number) => s.pos[p].filter((x) => x === at).length;

/** Paths for the move just made: the mover hopping square by square, and a captured piece going home. */
function movePaths(before: UrState, after: UrState, from: number) {
  const p = before.turn;
  const o = (1 - p) as Side;
  const to = after.last!.to;
  const path: Pt[] = [from === 0 ? sideToBoard(p, waitingSpot(count(before, p, 0) - 1)) : center(p, from)];
  for (let s = from + 1; s <= Math.min(to, HOME - 1); s++) path.push(center(p, s));
  if (to === HOME) path.push(sideToBoard(p, doneSpot(count(after, p, HOME) - 1)));
  const hit = after.last!.captured ? [center(p, to), sideToBoard(o, waitingSpot(count(after, o, 0) - 1))] : null;
  return { p, o, to, path, hit };
}

export function UrBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const rot = EDGE_ROTATION[players[0].edge];
  const froms = new Map(legalMoves.flatMap((m) => (m.t === 'move' ? [[m.from, m] as const] : [])));
  const roll = rollValue(state);
  const me = current as Side;
  const canRoll = legalMoves.some((m) => m.t === 'roll');
  const id = justMoved?.id;
  const anim = justMoved?.move.t === 'move' ? movePaths(justMoved.from, state, justMoved.move.from) : null;
  const hitDelay = anim ? glideMs(anim.path) : 0;
  const freshRoll = justMoved?.move.t === 'roll';

  return (
    <svg class="board__svg" viewBox="0 0 100 100">
      <rect class="board__bg" width="100" height="100" rx="5" />
      <g transform={`rotate(${rot} 50 50)`}>
        {SQUARES.map(([col, y]) => (
          <rect x={X0 + col * C + 0.4} y={y - C / 2 + 0.4} width={C - 0.8} height={C - 0.8} rx="1.2" class="ur-sq" />
        ))}
        {ROSETTE_CELLS.map(([col, y]) => <Rosette cx={X0 + (col + 0.5) * C} cy={y} />)}

        {/* Destination hints */}
        {[...froms.keys()].map((from) => {
          const to = from + roll;
          if (to >= HOME) return null;
          const [x, y] = center(me, to);
          return <circle cx={x} cy={y} r="1.6" fill={players[me].color} opacity="0.8" />;
        })}

        {/* Pieces on the board */}
        {([0, 1] as Side[]).flatMap((p) =>
          state.pos[p].map((pos) => {
            if (pos === 0 || pos === HOME) return null;
            const [x, y] = center(p, pos);
            const m = p === me ? froms.get(pos) : undefined;
            return (
              <Glide id={id} path={anim && anim.p === p && anim.to === pos ? anim.path : null}>
                <Piece player={players[p]} x={x} y={y} r={C * 0.36} movable={!!m} onClick={m && (() => onMove(m))} />
              </Glide>
            );
          }),
        )}

        {([0, 1] as Side[]).map((p) => (
          <Side_ side={p} state={state} player={players[p]} active={p === me}
            enter={p === me ? froms.get(0) : undefined} onMove={onMove}
            canRoll={canRoll && p === me} roll={roll} id={id} freshRoll={freshRoll}
            arriving={anim && anim.p === p && anim.to === HOME ? anim.path.map((q) => sideToBoard(p, q)) : null}
            returning={anim?.hit && anim.o === p ? anim.hit.map((q) => sideToBoard(p, q)) : null}
            returnDelay={hitDelay} />
        ))}
      </g>
    </svg>
  );
}

/** Waiting pile, finished pile and dice/roll control along one player's edge. */
function Side_({ side, state, player, active, enter, onMove, canRoll, roll, id, freshRoll, arriving, returning, returnDelay }: {
  side: Side; state: UrState; player: Player; active: boolean; enter?: UrMove;
  onMove: (m: UrMove) => void; canRoll: boolean; roll: number;
  /** Animation of the move just made, in this side's coordinates. */
  id?: number; freshRoll: boolean; arriving: Pt[] | null; returning: Pt[] | null; returnDelay: number;
}) {
  // Everything for player 1 is drawn rotated 180° about the board centre, so it faces them.
  const flip = side === 1 ? 'rotate(180 50 50)' : undefined;
  const y = PILE_Y;
  const waiting = count(state, side, 0);
  const done = count(state, side, HOME);
  const dice = active ? state.dice : state.skipped?.player === side ? state.skipped.dice : null;

  return (
    <g transform={flip}>
      {/* Waiting pieces (left) */}
      <g onClick={enter && (() => onMove(enter))} class={enter ? 'ur-tap' : undefined}>
        <rect x={X0} y={y - 4.5} width={30} height={9} rx="4.5" class={`ur-pile ${enter ? 'ur-pile--movable' : ''}`}
          style={{ '--player-color': player.color }} />
        {Array.from({ length: waiting }, (_, i) => (
          <Glide id={id} path={i === waiting - 1 ? returning : null} delay={returnDelay} stepMs={320}>
            <Piece player={player} x={waitingSpot(i)[0]} y={y} r={2.6} />
          </Glide>
        ))}
      </g>
      {/* Finished pieces (right) */}
      <rect x={100 - X0 - 30} y={y - 4.5} width={30} height={9} rx="4.5" class="ur-pile" />
      {Array.from({ length: done }, (_, i) => (
        <Glide id={id} path={i === done - 1 ? arriving : null}>
          <Piece player={player} x={doneSpot(i)[0]} y={y} r={2.6} />
        </Glide>
      ))}
      <text x={100 - X0 - 15} y={y + 8.2} class="ur-label" text-anchor="middle">{done}/{PIECES} home</text>

      {/* Dice / roll button (centre) */}
      {canRoll ? (
        <g class="ur-tap" onClick={() => onMove({ t: 'roll' })}>
          <rect x="41" y={y - 5} width="18" height="10" rx="2.5" class="ur-roll" style={{ '--player-color': player.color }} />
          <text x="50" y={y + 1.4} text-anchor="middle" class="ur-roll-text">Roll</text>
        </g>
      ) : dice ? (
        <g>
          {dice.map((d, i) => <Pyramid key={`${state.rolls}-${i}`} x={42.5 + i * 5} y={y} marked={d === 1} tumble={freshRoll} />)}
          <text x="50" y={y + 8.2} text-anchor="middle" class="ur-label">
            {active ? `Move ${roll}` : state.skipped?.player === side ? state.skipped.reason : ''}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function Piece({ player, x, y, r, movable, onClick }: {
  player: Player; x: number; y: number; r: number; movable?: boolean; onClick?: () => void;
}) {
  return (
    <g onClick={onClick} class={onClick ? 'ur-tap' : undefined}>
      {movable && <circle cx={x} cy={y} r={r + 1.1} fill="none" stroke="var(--line)" stroke-width="0.6" class="ur-movable" />}
      <circle cx={x} cy={y} r={r} fill={player.color} stroke="rgba(0,0,0,0.4)" stroke-width="0.4" />
      <PieceStamp player={player} cx={x} cy={y} size={r * 1.1} />
    </g>
  );
}

/** A four-sided die; tumbles in from the roller's edge when just rolled. */
function Pyramid({ x, y, marked, tumble }: { x: number; y: number; marked: boolean; tumble: boolean }) {
  const ref = useRef<SVGGElement>(null);
  const shown = useTumble(ref, tumble, marked, () => Math.random() < 0.5, 16, 'px');
  return (
    <g ref={ref} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
      <path d={`M${x} ${y - 2.6} L${x + 2.3} ${y + 1.6} L${x - 2.3} ${y + 1.6} Z`} class="ur-die" />
      {shown && <circle cx={x} cy={y - 2.1} r="0.75" fill="#fff" />}
    </g>
  );
}

function Rosette({ cx, cy }: { cx: number; cy: number }) {
  const r = C * 0.36;
  return (
    <g class="ur-rosette" pointer-events="none">
      {[0, 45, 90, 135].map((a) => (
        <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.32} transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.25} />
    </g>
  );
}
