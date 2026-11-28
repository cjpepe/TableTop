import type { GameModule } from '../../core/types';
import { SproutsBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { SproutsMove, SproutsOptions, SproutsState } from './rules';
import './board.css';

export const sprouts: GameModule<SproutsState, SproutsMove, SproutsOptions> = {
  id: 'sprouts',
  name: 'Sprouts',
  description: 'Draw lines between spots without crossing. Each line sprouts a new spot. Last to move wins.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  defaultOptions: { spots: 3 },
  optionFields: [
    {
      key: 'spots',
      label: 'Starting spots',
      choices: [2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}${n === 3 ? ' (quick)' : n === 5 ? ' (longer)' : ''}` })),
    },
  ],
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => s.turn,
  legalMoves: () => [],
  acceptsMove: rules.isValid,
  // Straight lines between spots that allow one; say "stuck" only when none do.
  sampleMoves: (s) => {
    const moves: SproutsMove[] = [];
    for (let a = 0; a < s.spots.length; a++) {
      for (let b = a + 1; b < s.spots.length; b++) {
        const [[x1, y1], [x2, y2]] = [s.spots[a], s.spots[b]];
        const path = Array.from({ length: 9 }, (_, i): rules.Pt => [x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8]);
        if (rules.lineProblem(s, a, b, path) === null) moves.push({ t: 'draw', from: a, to: b, path });
      }
    }
    return moves.length ? moves : [{ t: 'stuck' }];
  },
  applyMove: rules.applyMove,
  playerStatus: (s, i) => (s.stuck === i ? 'Stuck' : undefined),
  result: (s) => {
    const l = rules.loser(s);
    return l === null ? null : { kind: 'win', winners: [1 - l] };
  },
  Board: SproutsBoard,
};
