import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { BackgammonBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { BgMove, BgOptions, BgState } from './rules';
import './board.css';

export const backgammon: GameModule<BgState, BgMove, BgOptions> = {
  id: 'backgammon',
  name: 'Backgammon',
  description: 'Race all 15 checkers home and off the board. Hit lone checkers to send them back.',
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
  scores: (s) => [s.off[0], s.off[1]],
  playerStatus: (s, i) => {
    if (rules.winner(s) !== null) return undefined;
    if (s.skipped?.player === i) return 'No moves';
    if (s.lastHit === i) return 'Hit! Back to the bar';
    const pips = `${rules.pips(s, i as 0 | 1)} pips`;
    return s.turn === i && s.started ? `Your turn · ${pips}` : pips;
  },
  result: (s) => {
    const w = rules.winner(s);
    return w === null ? null : { kind: 'win', winners: [w] };
  },
  Board: BackgammonBoard,
};
