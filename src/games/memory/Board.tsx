import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { PlayerGlyph } from '../../shell/PlayerMark';
import { CONTINUE, SYMBOLS, type MemoryState } from './rules';

type Props = BoardProps<MemoryState, number>;

/**
 * Cards in a grid; face-up pictures rotate to face the current player.
 * After a miss, both cards stay up until anyone taps the board.
 */
export function MemoryBoard({ state, players, current, legalMoves, onMove }: Props) {
  const legal = new Set(legalMoves);
  const waiting = legal.has(CONTINUE);
  const rot = EDGE_ROTATION[players[current].edge];

  return (
    <div
      class={`mem ${waiting ? 'mem--waiting' : ''}`}
      style={{ '--cols': state.cols, '--rows': state.rows, '--rot': `${rot}deg`, '--player-color': players[current].color }}
      onClick={waiting ? () => onMove(CONTINUE) : undefined}
    >
      {state.cards.map((sym, i) => {
        const owner = state.owner[i];
        const faceUp = owner !== null || state.up.includes(i);
        const miss = waiting && state.up.includes(i);
        return (
          <button
            class={`mem-card ${faceUp ? 'mem-card--up' : ''} ${owner !== null ? 'mem-card--matched' : ''} ${miss ? 'mem-card--miss' : ''}`}
            style={owner !== null ? { '--owner': players[owner].color } : undefined}
            // Not `disabled`: taps on any card must still reach the "continue" handler.
            aria-disabled={!legal.has(i) && !waiting}
            onClick={(e) => {
              e.stopPropagation();
              if (waiting) onMove(CONTINUE);
              else if (legal.has(i)) onMove(i);
            }}
          >
            <span class="mem-card__inner">
              <span class="mem-card__back" />
              <span class="mem-card__front">
                <span class="mem-card__symbol">{SYMBOLS[sym]}</span>
                {owner !== null && (
                  <span class="mem-card__owner">
                    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
                      <PlayerGlyph player={players[owner]} cx={12} cy={12} size={22} />
                    </svg>
                  </span>
                )}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
