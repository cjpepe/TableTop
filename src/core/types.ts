import type { ComponentType } from 'preact';

export type Edge = 'N' | 'E' | 'S' | 'W';

export type Shape = 'circle' | 'cross' | 'square' | 'triangle';

export interface Player {
  name: string;
  color: string;
  shape: Shape;
  edge: Edge;
}

export type Result =
  | { kind: 'win'; winners: number[] }
  | { kind: 'draw' };

export interface BoardProps<S, M> {
  state: S;
  players: Player[];
  /** Index of the player whose turn it is. */
  current: number;
  /** Empty when the game is over. */
  legalMoves: M[];
  onMove: (move: M) => void;
}

export interface OptionField {
  key: string;
  label: string;
  choices: { value: string | number | boolean; label: string }[];
}

export interface GameModule<S, M, O> {
  id: string;
  name: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  seatConstraint?: 'opposite';
  defaultOptions: O;
  optionFields?: OptionField[];
  init(players: Player[], options: O): S;
  currentPlayer(state: S): number;
  legalMoves(state: S): M[];
  applyMove(state: S, move: M): S;
  result(state: S): Result | null;
  scores?(state: S): number[];
  /** Optional per-player strip message (e.g. "skipped"); overrides "Your turn". */
  playerStatus?(state: S, player: number): string | undefined;
  Board: ComponentType<BoardProps<S, M>>;
}

export type AnyGame = GameModule<any, any, any>;
