/**
 * Animation helpers that make pieces feel physical. Boards use them with
 * `BoardProps.justMoved`, so only moves made just now animate (never loading or take-back).
 * Everything uses the Web Animations API on SVG/DOM elements; coordinates are in the
 * element's own user units, so they work inside rotated board groups.
 */
import type { ComponentChildren, RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

export type Pt = [number, number];

/** Time for a piece to hop one space (ms). */
export const STEP_MS = 170;
/** Time for dice to tumble in and settle (ms). */
export const TUMBLE_MS = 800;

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const pieceBox = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

/** Duration of a Glide along `path`, for sequencing what happens after it lands. */
export const glideMs = (path: Pt[] | null, stepMs = STEP_MS) => (path && path.length > 1 ? (path.length - 1) * stepMs : 0);

/**
 * Wraps a piece drawn at its final spot and, when `id` changes, makes it hop there along
 * `path` (start ... final), lifting slightly mid-hop as if picked up and set down.
 */
export function Glide({ path, id, delay = 0, stepMs = STEP_MS, lift = 1.18, children }: {
  path: Pt[] | null; id?: number; delay?: number; stepMs?: number; lift?: number; children: ComponentChildren;
}) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !path || path.length < 2 || reducedMotion()) return;
    const [fx, fy] = path[path.length - 1];
    const at = ([x, y]: Pt, s: number) => `translate(${x - fx}px, ${y - fy}px) scale(${s})`;
    const frames: Keyframe[] = [];
    path.forEach((p, k) => {
      if (k > 0) {
        const q = path[k - 1];
        frames.push({ transform: at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], lift), easing: 'ease-in' });
      }
      frames.push({ transform: at(p, 1), easing: 'ease-out' });
    });
    const a = el.animate(frames, { duration: glideMs(path, stepMs), delay, fill: 'backwards' });
    return () => a.cancel();
  }, [id]);
  return <g ref={ref} style={pieceBox}>{children}</g>;
}

/** A piece that was just captured: shrinks and fades out after `delay`. Render it from the previous state. */
export function Vanish({ id, delay = 0, children }: { id?: number; delay?: number; children: ComponentChildren }) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = el.animate(
      [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.3 }, { opacity: 0, transform: 'scale(0.3)' }],
      { duration: reducedMotion() ? 1 : 320, delay: reducedMotion() ? 0 : delay, fill: 'both', easing: 'ease-in' },
    );
    return () => a.cancel();
  }, [id]);
  return <g ref={ref} style={pieceBox} pointer-events="none">{children}</g>;
}

/** A piece being set down onto the board (placed, not moved). */
export function DropIn({ id, active, delay = 0, children }: {
  id?: number; active: boolean; delay?: number; children: ComponentChildren;
}) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !active || reducedMotion()) return;
    const a = el.animate(
      [
        { opacity: 0, transform: 'scale(1.7)' },
        { opacity: 1, transform: 'scale(0.92)', offset: 0.75 },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 280, delay, easing: 'ease-in', fill: 'backwards' },
    );
    return () => a.cancel();
  }, [id]);
  return <g ref={ref} style={pieceBox}>{children}</g>;
}

/**
 * Dice: when `active` at mount, the element tumbles in from the roller's side (+y in its
 * own coordinates), spinning and bouncing to rest while the shown face flicks through
 * random values. Key the die by roll so each roll remounts it. Returns the face to draw.
 * `distance` is in `unit`s ('px' = SVG user units, or 'cqmin' inside a size container).
 */
export function useTumble<T>(ref: RefObject<Element | null>, active: boolean, face: T, randomFace: () => T,
  distance: number, unit: 'px' | 'cqmin'): T {
  const [tumbling] = useState(() => active && !reducedMotion());
  const [shown, setShown] = useState<T | null>(() => (tumbling ? randomFace() : null));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !tumbling) return;
    const d = distance;
    const sx = (Math.random() - 0.5) * d;
    const spin = (Math.random() < 0.5 ? -1 : 1) * (420 + Math.random() * 300);
    const t = (x: number, y: number, r: number) => `translate(${x}${unit}, ${y}${unit}) rotate(${r}deg)`;
    const delay = Math.random() * 120;
    const a = el.animate(
      [
        { transform: t(sx, d, spin), opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { transform: t(sx * 0.12, -d * 0.1, spin * 0.1), offset: 0.58 },
        { transform: t(0, d * 0.04, -spin * 0.02), offset: 0.78 },
        { transform: t(0, 0, 0) },
      ],
      { duration: TUMBLE_MS, delay, easing: 'cubic-bezier(.2,.65,.35,1)', fill: 'backwards' },
    );
    // Faces change quickly at first, then slow down, and settle before the die stops.
    let elapsed = 0, gap = 50;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      elapsed += gap;
      gap *= 1.25;
      if (elapsed + gap > TUMBLE_MS * 0.7) return setShown(null);
      setShown(randomFace());
      timer = setTimeout(tick, gap);
    };
    timer = setTimeout(tick, delay + gap);
    return () => {
      a.cancel();
      clearTimeout(timer);
    };
  }, []);
  return shown ?? face;
}

export const randomD6 = () => 1 + Math.floor(Math.random() * 6);

/**
 * Steps through frames 0..count-1, one every `stepMs`, whenever `id` changes. Returns the
 * current frame, or null when idle (draw the real state then).
 */
export function useFrames(id: number | undefined, count: number, stepMs: number): number | null {
  const [frame, setFrame] = useState<number | null>(null);
  const startedFor = useRef(id);
  const animates = id !== undefined && count > 0 && !reducedMotion();
  useLayoutEffect(() => {
    startedFor.current = id;
    if (!animates) return setFrame(null);
    let k = 0;
    setFrame(k);
    const timer = setInterval(() => {
      k++;
      if (k >= count) {
        clearInterval(timer);
        setFrame(null);
      } else setFrame(k);
    }, stepMs);
    return () => clearInterval(timer);
  }, [id]);
  // On the render that brings a new move (before the effect runs), show frame 0, not the end state.
  if (animates && startedFor.current !== id) return 0;
  return animates ? frame : null;
}
