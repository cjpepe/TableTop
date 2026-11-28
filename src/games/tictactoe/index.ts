import type { GameModule } from '../../core/types';
import { TttBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { TttOptions, TttState } from './rules';

export const tictactoe: GameModule<TttState, number, TttOptions> = {
  id: 'tictactoe',
  name: 'Tic-tac-toe',
  description: 'Three in a row. Or four. Or a board made of boards.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  defaultOptions: { variant: 'classic' },
  optionFields: [
    {
      key: 'variant',
      label: 'Board',
      choices: [
        { value: 'classic', label: 'Classic 3×3' },
        { value: 'big', label: '4×4' },
        { value: 'ultimate', label: 'Ultimate' },
      ],
    },
  ],
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  result: (s) =>
    s.winner !== null ? { kind: 'win', winners: [s.winner] } : s.full ? { kind: 'draw' } : null,
  Board: TttBoard,
};
