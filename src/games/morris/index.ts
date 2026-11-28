import type { GameModule } from '../../core/types';
import { MorrisBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { MorrisMove, MorrisOptions, MorrisState } from './rules';
import './board.css';

export const morris: GameModule<MorrisState, MorrisMove, MorrisOptions> = {
  id: 'morris',
  name: 'Nine Men’s Morris',
  description: 'Place and move pieces to make rows of three. Each row lets you take a piece.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  defaultOptions: { flying: true },
  optionFields: [
    {
      key: 'flying',
      label: 'Down to 3 pieces',
      choices: [
        { value: true, label: 'Can fly anywhere' },
        { value: false, label: 'Still move to neighbors' },
      ],
    },
  ],
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: (s) => [0, 1].map((p) => s.inHand[p] + rules.onBoard(s, p as 0 | 1)),
  playerStatus: (s, i) => {
    if (rules.isOver(s) || s.turn !== i) return undefined;
    if (s.removing) return 'Mill! Take a piece';
    if (s.inHand[i] > 0) return `Place (${s.inHand[i]} left)`;
    if (s.flying && rules.onBoard(s, i as 0 | 1) === 3) return 'Fly anywhere';
    return undefined;
  },
  result: (s) => {
    const o = rules.outcome(s);
    return o === null ? null : o === 'draw' ? { kind: 'draw' } : { kind: 'win', winners: [o] };
  },
  Board: MorrisBoard,
};
