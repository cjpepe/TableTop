import { useState } from 'preact/hooks';
import type { Edge } from '../core/types';
import { EDGE_ROTATION } from '../core/seats';

interface Props {
  /** Edge of the player who opened the menu; the panel faces them. */
  edge: Edge;
  onClose: () => void;
  onHowToPlay: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function Menu({ edge, onClose, onHowToPlay, onRestart, onHome }: Props) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  return (
    <div class="overlay" onClick={onClose}>
      <div class="menu" style={{ '--rot': `${EDGE_ROTATION[edge]}deg` }} onClick={(e) => e.stopPropagation()}>
        <button class="btn btn--primary" onClick={onClose}>Back to game</button>
        <button class="btn" onClick={onHowToPlay}>How to play</button>
        <button class={`btn ${confirmRestart ? 'btn--danger' : ''}`}
          onClick={() => (confirmRestart ? onRestart() : setConfirmRestart(true))}>
          {confirmRestart ? 'Tap again to restart' : 'Restart'}
        </button>
        <button class="btn" onClick={onHome}>Home (game is saved)</button>
      </div>
    </div>
  );
}
