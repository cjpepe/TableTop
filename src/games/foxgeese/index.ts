import type { GameModule } from '../../core/types';
import { FoxBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { FoxMove, FoxOptions, FoxState } from './rules';
import './board.css';

export const foxgeese: GameModule<FoxState, FoxMove, FoxOptions> = {
  id: 'foxgeese',
  name: 'Fox and Geese',
  description: 'One fox against a flock. Geese try to trap the fox; the fox jumps to catch geese.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  seatConstraint: 'opposite',
  defaultOptions: { geese: 13 },
  optionFields: [
    {
      key: 'geese',
      label: 'Geese',
      choices: [
        { value: 13, label: '13 (balanced)' },
        { value: 17, label: '17 (easier for geese)' },
      ],
    },
  ],
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: (s) => [s.geese.length, s.captured],
  // Always show each player's role; rematch swaps roles.
  playerStatus: (s, i) => {
    const role = i === rules.GEESE ? 'Geese' : 'Fox';
    if (rules.outcome(s) !== null || s.turn !== i) return role;
    return i === rules.FOX && s.chain ? 'Fox: keep jumping!' : `${role}: your turn`;
  },
  result: (s) => {
    const o = rules.outcome(s);
    return o === null ? null : o === 'draw' ? { kind: 'draw' } : { kind: 'win', winners: [o] };
  },
  Board: FoxBoard,
};
