import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { PieceStamp } from '../../shell/PlayerMark';
import { DropIn, reducedMotion } from '../../shell/motion';
import type { ReversiState } from './rules';

type Props = BoardProps<ReversiState, number>;

const PAD = 4;
const N = 8;

export function ReversiBoard({ state, players, current, legalMoves, onMove, justMoved }: Props) {
  const sq = (100 - 2 * PAD) / N;
  const tl = (i: number) => [PAD + (i % N) * sq, PAD + Math.floor(i / N) * sq];
  // Just played: the new disc is set down, then captured discs flip over in a ripple outward.
  const placed = justMoved ? justMoved.move : null;
  const flipDelay = (i: number) =>
    placed === null ? 0 : 230 + 90 * Math.max(Math.abs((i % N) - (placed % N)), Math.abs(Math.floor(i / N) - Math.floor(placed / N)));
  const flipped = new Set(placed !== null ? state.flipped : []);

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
        const cx = x + sq / 2, cy = y + sq / 2;
        // Dark inner mark keeps sides distinguishable without color.
        const disc = (owner: 0 | 1) => (
          <>
            <circle cx={cx} cy={cy} r={sq * 0.4} fill={players[owner].color} />
            <PieceStamp player={players[owner]} cx={cx} cy={cy} size={sq * 0.48} />
          </>
        );
        return (
          <g>
            {flipped.has(i)
              ? <Flip id={justMoved?.id} delay={flipDelay(i)} front={disc(v === 0 ? 1 : 0)} back={disc(v)} />
              : <DropIn id={justMoved?.id} active={i === placed}>{disc(v)}</DropIn>}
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

/** A disc turning over: `front` (old side) narrows to edge-on, then `back` (new side) widens. */
function Flip({ id, delay, front, back }: { id?: number; delay: number; front: ComponentChildren; back: ComponentChildren }) {
  const frontRef = useRef<SVGGElement>(null);
  const backRef = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const half = 150;
    const lift = (s: number) => `scale(${s * 1.12}, 1.12)`;
    const a = frontRef.current!.animate(
      [{ transform: 'scale(1, 1)', opacity: 1 }, { transform: lift(0.02), opacity: 1 }],
      { duration: half, delay, easing: 'ease-in', fill: 'both' },
    );
    const b = backRef.current!.animate(
      [{ transform: lift(0.02) }, { transform: 'scale(1, 1)' }],
      { duration: half, delay: delay + half, easing: 'ease-out', fill: 'backwards' },
    );
    const c = backRef.current!.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + half });
    return () => { a.cancel(); b.cancel(); c.cancel(); };
  }, [id]);
  const box = { transformBox: 'fill-box', transformOrigin: 'center' } as const;
  return (
    <>
      <g ref={backRef} style={box}>{back}</g>
      <g ref={frontRef} style={{ ...box, opacity: reducedMotion() ? 0 : undefined }}>{front}</g>
    </>
  );
}
