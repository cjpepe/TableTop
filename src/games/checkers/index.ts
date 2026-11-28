import type { GameModule } from '../../core/types';
import { CheckersBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { CheckersMove, CheckersOptions, CheckersState } from './rules';
import './board.css';

export const checkers: GameModule<CheckersState, CheckersMove, CheckersOptions> = {
  id: 'checkers',
  name: 'Checkers',
  description: 'Jump and capture all your opponent’s pieces. Reach the far side to crown a king.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  seatConstraint: 'opposite',
  defaultOptions: { forcedCapture: true },
  optionFields: [
    {
      key: 'forcedCapture',
      label: 'Captures',
      choices: [
        { value: true, label: 'Must jump if you can' },
        { value: false, label: 'Jumping is optional' },
      ],
    },
  ],
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: rules.counts,
  playerStatus: (s, i) => (s.chain !== null && s.turn === i ? 'Keep jumping!' : undefined),
  result: (s) => {
    if (rules.isDraw(s)) return { kind: 'draw' };
    // A player with no legal move (no pieces, or all blocked) loses.
    if (rules.legalMoves(s).length === 0) return { kind: 'win', winners: [1 - s.turn] };
    return null;
  },
  Board: CheckersBoard,
};
