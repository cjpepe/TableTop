import { useRef } from 'preact/hooks';
import { randomD6, useTumble } from './motion';
import './die.css';

/** Pip positions on a 3x3 grid; face 0 is a blank die (not rolled yet). */
const PIPS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Where a die came to rest in a tray: centre (cqmin) and angle (deg). */
export interface Spot { x: number; y: number; r: number }

/**
 * Shared die for dice games. Sizes come from the `.die` CSS (container-relative).
 * `rolling` at mount makes it tumble in from the roller's side (key the die by roll number).
 * `at` places it at a scattered spot inside a `.dice-tray` (see useScatter).
 */
export function Die({ face, selected, small, rolling, at, onClick }: {
  face: number; selected?: boolean; small?: boolean; rolling?: boolean; at?: Spot; onClick?: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const shown = useTumble(ref, !!rolling && face > 0, face, randomD6, 38, 'cqmin');
  const cls = ['die', small && 'die--small', selected && 'die--selected', onClick && 'die--tap'].filter(Boolean).join(' ');
  const die = (
    <button ref={ref} class={cls} onClick={onClick} disabled={!onClick} aria-label={face ? `Die showing ${face}` : 'Die'}>
      {Array.from({ length: 9 }, (_, k) => <span class={PIPS[shown].includes(k) ? 'pip' : ''} />)}
    </button>
  );
  if (!at) return die;
  return <div class="die-spot" style={{ left: `${at.x}cqmin`, top: `${at.y}cqmin`, '--tilt': `${at.r}deg` }}>{die}</div>;
}

/**
 * Random resting spots for `n` dice of `size` in a `w`×`h` tray (all cqmin), like dice
 * thrown on a table: scattered, turned at odd angles, never overlapping. A new layout is
 * made whenever `rollKey` changes; dice with `keep[i]` set (held through the roll) stay put.
 */
export function useScatter(rollKey: unknown, n: number, w: number, h: number, size: number, keep?: boolean[]): Spot[] {
  const memo = useRef<{ key: unknown; spots: Spot[] } | null>(null);
  if (!memo.current || memo.current.key !== rollKey || memo.current.spots.length !== n) {
    const prev = memo.current?.spots;
    memo.current = { key: rollKey, spots: scatter(n, w, h, size, (i) => (keep?.[i] && prev?.[i]) || null) };
  }
  return memo.current.spots;
}

function scatter(n: number, w: number, h: number, size: number, fixed: (i: number) => Spot | null): Spot[] {
  // Centres far enough apart that tilted dice don't touch; edges keep corners inside the tray.
  const gap = size * 1.25;
  const edge = size * 0.62;
  const spot = (): Spot => ({ x: edge + Math.random() * (w - 2 * edge), y: edge + Math.random() * (h - 2 * edge), r: Math.random() * 70 - 35 });
  const nearest = (s: Spot, others: (Spot | null)[]) =>
    Math.min(Infinity, ...others.map((o) => (o ? Math.hypot(o.x - s.x, o.y - s.y) : Infinity)));

  // Drop dice one at a time where they fit; if the tray jams, start over. Keep the roomiest attempt.
  let best: Spot[] = [], bestRoom = -1;
  for (let attempt = 0; attempt < 30 && bestRoom < gap; attempt++) {
    const spots: (Spot | null)[] = Array.from({ length: n }, (_, i) => fixed(i));
    let room = Infinity;
    for (let i = 0; i < n; i++) {
      if (spots[i]) continue;
      let pick = spot(), pickRoom = nearest(pick, spots);
      for (let t = 0; t < 60 && pickRoom < gap; t++) {
        const s = spot(), r = nearest(s, spots);
        if (r > pickRoom) { pick = s; pickRoom = r; }
      }
      spots[i] = pick;
      room = Math.min(room, pickRoom);
    }
    if (room > bestRoom) { best = spots as Spot[]; bestRoom = room; }
  }
  return best;
}
