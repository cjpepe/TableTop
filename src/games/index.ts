import type { AnyGame } from '../core/types';
import { tictactoe } from './tictactoe';
import { dots } from './dots';

export const GAMES: AnyGame[] = [tictactoe, dots];

export function getGame(id: string): AnyGame | undefined {
  return GAMES.find((g) => g.id === id);
}
