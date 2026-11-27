import type { Edge, Shape } from './types';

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

export const PLAYER_STYLES: { color: string; shape: Shape }[] = [
  { color: '#4fa3ff', shape: 'circle' },
  { color: '#ff6b5b', shape: 'cross' },
  { color: '#3ddc97', shape: 'square' },
  { color: '#ffc53d', shape: 'triangle' },
];
