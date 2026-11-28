import type { ComponentType } from 'preact';

export type Edge = 'N' | 'E' | 'S' | 'W';

export type Shape = 'circle' | 'cross' | 'square' | 'triangle';

export interface Player {
  name: string;
  color: string;
  /** Fallback mark for guests (and when no icon is set). */
  shape: Shape;
  edge: Edge;
  /** Emoji from the player's saved profile; replaces the shape where a game shows marks. */
  icon?: string;
  profileId?: string;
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

/** One page of a game's kid-friendly walkthrough. */
export interface TutorialStep {
  title: string;
  text: string;
}

export interface GameModule<S, M, O> {
  id: string;
  name: string;
  description: string;
  /** Step-by-step rules, shown via "Show tutorial" at setup and "How to play" in the menu. */
  tutorial: TutorialStep[];
  minPlayers: number;
  maxPlayers: number;
  seatConstraint?: 'opposite';
  defaultOptions: O;
  optionFields?: OptionField[];
  /** Called once when a game (or rematch) is created, e.g. to pick a random seed. init() must stay deterministic. */
  prepareOptions?(options: O): O;
  /** Extra content on the setup screen (e.g. a leaderboard for the chosen options). */
  SetupExtra?: ComponentType<{ options: O }>;
  /** Validates free-form moves (e.g. a timed result) instead of matching against legalMoves(). */
  acceptsMove?(state: S, move: M): boolean;
  /** Disable take-back (e.g. timed runs). */
  noTakeBack?: boolean;
  /** Per-move take-back filter (e.g. allow undoing a scoring choice but not a dice roll). */
  canUndo?(move: M): boolean;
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
