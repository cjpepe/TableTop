import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { MemoryBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { MemoryOptions, MemoryState } from './rules';
import './board.css';

export const memory: GameModule<MemoryState, number, MemoryOptions> = {
  id: 'memory',
  name: 'Memory',
  description: 'Flip two cards to find a match. Find a pair and go again.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 4,
  // Undoing a flip would let a player peek at a card.
  noTakeBack: true,
  defaultOptions: { grid: 'small', seed: 0 },
  optionFields: [
    {
      key: 'grid',
      label: 'Cards',
      choices: [
        { value: 'small', label: '16 (8 pairs)' },
        { value: 'medium', label: '30 (15 pairs)' },
        { value: 'large', label: '36 (18 pairs)' },
      ],
    },
  ],
  prepareOptions: (o) => ({ ...o, seed: newSeed() }),
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: rules.scores,
  playerStatus: (s, i) => {
    if (rules.isOver(s) || s.last?.player !== i) return undefined;
    if (s.last.match) return 'Match! Go again';
    return s.up.length === 2 ? 'No match. Tap to continue' : undefined;
  },
  result: (s) => {
    if (!rules.isOver(s)) return null;
    const sc = rules.scores(s);
    const best = Math.max(...sc);
    return { kind: 'win', winners: sc.flatMap((v, i) => (v === best ? [i] : [])) };
  },
  Board: MemoryBoard,
};
