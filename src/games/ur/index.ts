import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { UrBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { UrMove, UrOptions, UrState } from './rules';
import './board.css';

export const ur: GameModule<UrState, UrMove, UrOptions> = {
  id: 'ur',
  name: 'Royal Game of Ur',
  description: 'A 4,500-year-old race game. Land on rosettes to roll again; knock rivals back to start.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 2,
  seatConstraint: 'opposite',
  defaultOptions: { seed: 0 },
  prepareOptions: (o) => ({ ...o, seed: newSeed() }),
  init: (_players, options) => rules.init(options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: (s) => [rules.borneOff(s, 0), rules.borneOff(s, 1)],
  playerStatus: (s, i) => {
    if (rules.winner(s) !== null) return undefined;
    if (s.skipped?.player === i) return s.skipped.reason;
    if (s.last?.player === i) {
      if (s.last.again && s.turn === i) return 'Rosette! Roll again';
      if (s.last.captured) return 'Knocked one back!';
    }
    return undefined;
  },
  result: (s) => {
    const w = rules.winner(s);
    return w === null ? null : { kind: 'win', winners: [w] };
  },
  Board: UrBoard,
};
