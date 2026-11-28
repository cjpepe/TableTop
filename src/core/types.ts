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
  /**
   * The move that was just made, for animating it: the state before it, the move, and an id
   * that is new for every move. Absent after loading, take-back or restart (no animation).
   */
  justMoved?: { from: S; move: M; id: number };
}

/** One setup choice. `key` must be an option name and each `value` must fit that option. */
export type OptionField<O = Record<string, unknown>> = {
  [K in keyof O & string]: { key: K; label: string; choices: { value: O[K]; label: string }[] };
}[keyof O & string];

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
  /**
   * Saved games store only the moves and replay them through the rules. Bump this (default 1)
   * when a change would make an old save replay differently: a new move format, different
   * dice, a rule that changes what a move does. Saves from another version are discarded.
   * Adding a new option doesn't need a bump: old saves get its default.
   */
  version?: number;
  minPlayers: number;
  maxPlayers: number;
  seatConstraint?: 'opposite';
  defaultOptions: O;
  optionFields?: OptionField<O>[];
  /** Called once when a game (or rematch) is created, e.g. to pick a random seed. init() must stay deterministic. */
  prepareOptions?(options: O): O;
  /** Extra content on the setup screen (e.g. a leaderboard for the chosen options). */
  SetupExtra?: ComponentType<{ options: O }>;
  /** Validates free-form moves (e.g. a timed result) instead of matching against legalMoves(). */
  acceptsMove?(state: S, move: M): boolean;
  /**
   * Required with acceptsMove: some valid moves for the current state, so the automated
   * playthrough test (games.test.ts) can play the game. Not used by the app.
   */
  sampleMoves?(state: S, rand: () => number): M[];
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
