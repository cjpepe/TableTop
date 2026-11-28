import { useEffect, useRef, useState } from 'preact/hooks';
import type { Edge, Player } from '../core/types';
import { EDGE_ROTATION } from '../core/seats';
import { CELEBRATIONS, PARTY } from './celebrations';
import { PlayerBadge } from './PlayerMark';
import { reducedMotion } from './motion';
import './celebration.css';

/** Wait for the winning move's own animation before celebrating (ms). */
const START_DELAY = 650;

/** Direction from the centre toward each edge; every copy of the banner sits on its reader's side. */
const TOWARD: Record<Edge, [number, number]> = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
const ACROSS = (e: Edge) => (e === 'N' || e === 'S' ? 'NS' : 'EW');

/**
 * Win overlay: a random full-screen animation oriented toward the winner, plus one copy of
 * the banner facing each seat so everyone can read it.
 * Taps pass through to the player strips (Rematch/Home); tapping a banner closes it.
 */
export function Celebration({ winners, edges, onClose }: { winners: Player[]; edges: Edge[]; onClose: () => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), START_DELAY);
    return () => clearTimeout(t);
  }, []);
  if (!shown) return null;

  const seats = [...new Set(edges)];
  // Seats on both axes (3-4 players, or side-by-side) need smaller banners pushed further
  // out so the rotated copies don't collide in the middle.
  const compact = new Set(seats.map(ACROSS)).size > 1;
  const single = seats.length === 1;
  const tie = winners.length > 1;
  const color = winners[0].color;

  return (
    <div class={`celebrate ${compact ? 'celebrate--compact' : ''}`}>
      {!reducedMotion() && <Sky edge={winners[0].edge} colors={[...winners.map((p) => p.color), ...PARTY]} />}
      {seats.map((edge) => {
        const [dx, dy] = single ? [0, 0] : TOWARD[edge];
        return (
          <div class="celebrate__spot" style={{ '--rot': `${EDGE_ROTATION[edge]}deg`, '--dx': dx, '--dy': dy }}>
            <button class="celebrate__banner" style={{ '--player-color': color }} onClick={onClose}>
              <span class="celebrate__badges">{winners.map((p) => <PlayerBadge player={p} size="1.5em" />)}</span>
              <span class="celebrate__title">{tie ? 'Tie!' : `${winners[0].name} wins!`}</span>
              {tie && <span class="celebrate__name">{winners.map((p) => p.name).join(' & ')}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Canvas running one randomly chosen celebration, rotated so "down" is toward `edge`. */
function Sky({ edge, colors }: { edge: Edge; colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d')!;
    const effects = Object.values(CELEBRATIONS);
    const step = effects[Math.floor(Math.random() * effects.length)](w, h, colors);

    let raf = 0, start = 0, last = 0;
    const frame = (now: number) => {
      if (!start) start = last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (step(ctx, dt, (now - start) / 1000)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  const side = edge === 'E' || edge === 'W';
  return <canvas ref={ref} class={`celebrate__sky ${side ? 'celebrate__sky--side' : ''}`}
    style={{ '--rot': `${EDGE_ROTATION[edge]}deg` }} />;
}
