import type { GameModule } from '../../core/types';
import { MancalaBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { MancalaOptions, MancalaState } from './rules';
import './board.css';

export const mancala: GameModule<MancalaState, number, MancalaOptions> = {
  id: 'mancala',
  name: 'Mancala',
  description: 'Sow seeds around the board. Land in your store to go again; capture from empty pits.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  seatConstraint: 'opposite',
  defaultOptions: { seeds: 4 },
  optionFields: [
    {
      key: 'seeds',
      label: 'Seeds per pit',
      choices: [3, 4, 5, 6].map((n) => ({ value: n, label: `${n}${n === 4 ? ' (standard)' : ''}` })),
    },
  ],
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: rules.scores,
  playerStatus: (s, i) => {
    if (s.over || s.last === null) return undefined;
    if (s.again && s.turn === i) return 'Go again!';
    if (s.captured && s.turn !== i) return `Captured ${s.captured}!`;
    return undefined;
  },
  result: (s) => {
    if (!s.over) return null;
    const [a, b] = rules.scores(s);
    return a === b ? { kind: 'draw' } : { kind: 'win', winners: [a > b ? 0 : 1] };
  },
  Board: MancalaBoard,
};
