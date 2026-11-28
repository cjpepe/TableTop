import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { DicePokerBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { DicePokerMove, DicePokerOptions, DicePokerState } from './rules';

export const dicepoker: GameModule<DicePokerState, DicePokerMove, DicePokerOptions> = {
  id: 'dicepoker',
  name: 'Dice Poker',
  description: 'Roll five dice up to three times and fill your 13-box scorecard. Highest total wins.',
  tutorial,
  minPlayers: 1,
  maxPlayers: 4,
  defaultOptions: { seed: 0 },
  prepareOptions: (o) => ({ ...o, seed: newSeed() }),
  // A mis-tapped box can be taken back; a roll can't (you'd already have seen the dice).
  canUndo: (m) => m.t === 'score',
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => s.turn,
  legalMoves: () => [],
  acceptsMove: rules.isValid,
  applyMove: rules.applyMove,
  scores: (s) => s.cards.map((_, p) => rules.total(s, p)),
  playerStatus: (s, i) => {
    const e = s.last;
    if (e?.player === i && !rules.isOver(s)) return `${rules.BOXES[e.box]}: ${e.points}`;
    return undefined;
  },
  result: (s) => (rules.isOver(s) ? { kind: 'win', winners: rules.winners(s) } : null),
  Board: DicePokerBoard,
};
