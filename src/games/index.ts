import type { AnyGame } from '../core/types';
import { tictactoe } from './tictactoe';
import { dots } from './dots';
import { reversi } from './reversi';
import { checkers } from './checkers';
import { maze } from './maze';
import { mancala } from './mancala';
import { farkle } from './farkle';
import { memory } from './memory';
import { morris } from './morris';
import { ur } from './ur';
import { foxgeese } from './foxgeese';
import { dicepoker } from './dicepoker';
import { backgammon } from './backgammon';
import { sprouts } from './sprouts';

export const GAMES: AnyGame[] = [
  tictactoe, dots, sprouts, reversi, checkers, morris, foxgeese, mancala, backgammon, ur, memory, farkle, dicepoker, maze,
];

export function getGame(id: string): AnyGame | undefined {
  return GAMES.find((g) => g.id === id);
}
