import type { AnyGame } from '../core/types';
import { tictactoe } from './tictactoe';

export const GAMES: AnyGame[] = [tictactoe];

export function getGame(id: string): AnyGame | undefined {
  return GAMES.find((g) => g.id === id);
}
