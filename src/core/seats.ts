import type { Edge, Shape } from './types';
import { PALETTE } from '../theme';

/** Degrees to rotate UI so it reads upright for a player seated at this edge. */
export const EDGE_ROTATION: Record<Edge, number> = { S: 0, W: 90, N: 180, E: 270 };

/** Clockwise order around the table, viewed from above with S at the bottom. */
export const CLOCKWISE: Edge[] = ['S', 'W', 'N', 'E'];

export const EDGE_LABEL: Record<Edge, string> = { S: 'Bottom', W: 'Left', N: 'Top', E: 'Right' };

export const OPPOSITE: Record<Edge, Edge> = { S: 'N', N: 'S', E: 'W', W: 'E' };

/** Default seats by player count. */
export const DEFAULT_EDGES: Record<number, Edge[]> = {
  1: ['S'],
  2: ['S', 'N'],
  3: ['S', 'W', 'N'],
  4: ['S', 'W', 'N', 'E'],
};

/** Default look per seat; colors are the first four theme palette colors. */
export const PLAYER_STYLES: { readonly color: string; shape: Shape }[] = (['circle', 'cross', 'square', 'triangle'] as Shape[]).map(
  (shape, i) => ({ shape, get color() { return PALETTE[i]; } }),
);
