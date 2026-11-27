import type { AnyGame } from '../core/types';
import { tictactoe } from './tictactoe';
import { dots } from './dots';
import { reversi } from './reversi';
import { checkers } from './checkers';
import { maze } from './maze';

export const GAMES: AnyGame[] = [tictactoe, dots, reversi, checkers, maze];

export function getGame(id: string): AnyGame | undefined {
  return GAMES.find((g) => g.id === id);
}
