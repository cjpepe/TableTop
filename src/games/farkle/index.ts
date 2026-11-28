import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { FarkleBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { FarkleMove, FarkleOptions, FarkleState } from './rules';

export const farkle: GameModule<FarkleState, FarkleMove, FarkleOptions> = {
  id: 'farkle',
  name: 'Farkle',
  description: 'Push your luck with six dice. Bank your points before you farkle.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 4,
  // Rolls are seeded per roll number; taking back a roll would let you peek at the dice.
  noTakeBack: true,
  defaultOptions: { target: 5000, seed: 0 },
  optionFields: [
    {
      key: 'target',
      label: 'Play to',
      choices: [
        { value: 2500, label: '2,500 (quick)' },
        { value: 5000, label: '5,000' },
        { value: 10000, label: '10,000 (classic)' },
      ],
    },
  ],
  prepareOptions: (o) => ({ ...o, seed: newSeed() }),
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => s.turn,
  legalMoves: () => [],
  acceptsMove: rules.isValid,
  applyMove: rules.applyMove,
  scores: (s) => s.scores,
  playerStatus: (s, i) => {
    const e = s.lastEvent;
    if (e?.player === i) return e.kind === 'bank' ? `+${e.points.toLocaleString()}` : 'Farkle!';
    if (s.finalRound?.by === i && !s.over) return 'Reached the goal';
    return undefined;
  },
  result: (s) => (s.over ? { kind: 'win', winners: rules.winners(s) } : null),
  Board: FarkleBoard,
};
