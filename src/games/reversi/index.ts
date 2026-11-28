import type { GameModule } from '../../core/types';
import { ReversiBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { ReversiState } from './rules';
import './board.css';

export const reversi: GameModule<ReversiState, number, Record<string, never>> = {
  id: 'reversi',
  name: 'Reversi',
  description: 'Trap your opponent’s discs between yours to flip them. Most discs wins.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  defaultOptions: {},
  init: () => rules.init(),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: rules.scores,
  playerStatus: (s, i) => (s.skipped === i ? 'No moves, skipped' : undefined),
  result: (s) => {
    if (!s.over) return null;
    const [a, b] = rules.scores(s);
    return a === b ? { kind: 'draw' } : { kind: 'win', winners: [a > b ? 0 : 1] };
  },
  Board: ReversiBoard,
};
