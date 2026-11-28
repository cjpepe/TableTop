import type { GameModule } from '../../core/types';
import { SproutsBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { SproutsMove, SproutsOptions, SproutsState } from './rules';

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
  applyMove: rules.applyMove,
  playerStatus: (s, i) => (s.stuck === i ? 'Stuck' : undefined),
  result: (s) => {
    const l = rules.loser(s);
    return l === null ? null : { kind: 'win', winners: [1 - l] };
  },
  Board: SproutsBoard,
};
