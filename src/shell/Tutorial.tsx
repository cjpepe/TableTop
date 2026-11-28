import { useState } from 'preact/hooks';
import type { Edge, TutorialStep } from '../core/types';
import { CLOCKWISE, EDGE_ROTATION } from '../core/seats';

interface Props {
  title: string;
  steps: TutorialStep[];
  /** Seat the panel faces first. */
  edge: Edge;
  /** Occupied seats, for the "Turn" button that passes the panel around the table. */
  edges: Edge[];
  onClose: () => void;
}

/** Step-by-step rules panel. Rotatable so every seat can read it. */
export function Tutorial({ title, steps, edge, edges, onClose }: Props) {
  const [i, setI] = useState(0);
  const [facing, setFacing] = useState(edge);
  const step = steps[i];
  const last = i === steps.length - 1;

  const seats = CLOCKWISE.filter((e) => edges.includes(e));
  const turn = () => setFacing(seats[(seats.indexOf(facing) + 1) % seats.length]);

  return (
    <div class="overlay">
      <div class="tutorial" style={{ '--rot': `${EDGE_ROTATION[facing]}deg` }}>
        <div class="tutorial__head">
          <span class="hint">{title} · {i + 1} of {steps.length}</span>
          {seats.length > 1 && <button class="btn btn--sm" onClick={turn}>Turn ↻</button>}
        </div>
        <h2 class="tutorial__title">{step.title}</h2>
        <p class="tutorial__text">{step.text}</p>
        <div class="tutorial__dots">
          {steps.map((_, k) => <span class={k === i ? 'on' : ''} />)}
        </div>
        <div class="tutorial__actions">
          <button class="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
          {last
            ? <button class="btn btn--primary" onClick={onClose}>Let’s play!</button>
            : <button class="btn btn--primary" onClick={() => setI(i + 1)}>Next</button>}
        </div>
        {!last && <button class="tutorial__skip" onClick={onClose}>Skip</button>}
      </div>
    </div>
  );
}
