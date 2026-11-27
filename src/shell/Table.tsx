import type { ComponentChildren } from 'preact';
import type { Edge } from '../core/types';
import { EDGE_ROTATION } from '../core/seats';

interface Props {
  /** Content for each occupied edge (already-built strips). */
  seats: Partial<Record<Edge, ComponentChildren>>;
  /** Edge and color of the player whose turn it is; drives the board-edge turn bar. */
  active?: { edge: Edge; color: string };
  children: ComponentChildren;
}

/**
 * Table layout: square board in the center, one rotated seat area per edge.
 * Each seat cell is a size container; its inner box swaps width/height for
 * E/W so the rotated strip fills the cell exactly.
 */
export function Table({ seats, active, children }: Props) {
  return (
    <div class="table">
      {(['N', 'E', 'S', 'W'] as Edge[]).map((edge) => (
        <div class={`seat seat--${edge}`} key={edge}>
          {seats[edge] && (
            <div class="seat__inner" style={{ '--rot': `${EDGE_ROTATION[edge]}deg` }}>
              {seats[edge]}
            </div>
          )}
        </div>
      ))}
      <div class="board-area">
        <div class="board">
          {children}
          {active && <div class={`turn-bar turn-bar--${active.edge}`} style={{ '--player-color': active.color }} />}
        </div>
      </div>
    </div>
  );
}
