/** Describes each theme token for the style editor: label, group, and how to edit it. */
export type TokenKind =
  | { kind: 'color' }
  | { kind: 'number'; min: number; max: number; step: number; unit: '' | 'px' | 'vmin' }
  | { kind: 'font' };

export type TokenDef = { key: string; label: string; group: string } & TokenKind;

const color = (key: string, label: string, group: string): TokenDef => ({ key, label, group, kind: 'color' });
const num = (key: string, label: string, group: string, min: number, max: number, step: number, unit: '' | 'px' | 'vmin'): TokenDef =>
  ({ key, label, group, kind: 'number', min, max, step, unit });

export const TOKENS: TokenDef[] = [
  color('bg', 'Background', 'General'),
  color('surface', 'Panels & boards', 'General'),
  color('surface-2', 'Buttons & raised', 'General'),
  color('border', 'Borders', 'General'),
  color('line', 'Board lines', 'General'),
  color('text', 'Text', 'General'),
  color('muted', 'Secondary text', 'General'),
  color('accent', 'Accent (primary buttons)', 'General'),
  color('danger', 'Danger / mistakes', 'General'),
  color('ink', 'Dark text on bright things', 'General'),
  color('highlight', 'Highlight (kings, last move, goal)', 'General'),

  { key: 'font', label: 'Font', group: 'Text & sizes', kind: 'font' },
  num('font-scale', 'Text size', 'Text & sizes', 0.8, 1.5, 0.05, ''),
  num('radius', 'Corner roundness', 'Text & sizes', 0, 30, 1, 'px'),
  num('btn-height', 'Button height', 'Text & sizes', 36, 72, 2, 'px'),
  num('strip-size', 'Player strip thickness', 'Text & sizes', 7, 18, 0.5, 'vmin'),
  num('board-gap', 'Space around board', 'Text & sizes', 0, 60, 2, 'px'),

  color('piece-light', 'Light pieces (geese)', 'Pieces & dice'),
  color('piece-dark', 'Dark marks on pieces', 'Pieces & dice'),
  color('die-face', 'Die face', 'Pieces & dice'),
  color('die-pip', 'Die pips', 'Pieces & dice'),
  color('die-shadow', 'Die shadow', 'Pieces & dice'),

  color('reversi-felt', 'Reversi felt', 'Reversi & checkers'),
  color('ck-dark', 'Checkers dark squares', 'Reversi & checkers'),
  color('ck-light', 'Checkers light squares', 'Reversi & checkers'),

  color('mc-board', 'Board', 'Mancala'),
  color('mc-pit', 'Pits', 'Mancala'),
  color('mc-sown', 'Pit just sown', 'Mancala'),
  color('mc-press', 'Pit pressed', 'Mancala'),
  color('mc-seed-1', 'Seed 1', 'Mancala'),
  color('mc-seed-2', 'Seed 2', 'Mancala'),
  color('mc-seed-3', 'Seed 3', 'Mancala'),
  color('mc-seed-4', 'Seed 4', 'Mancala'),

  color('mem-back', 'Card back', 'Memory'),
  color('mem-back-edge', 'Card back edge', 'Memory'),
  color('mem-front', 'Card face', 'Memory'),

  color('ur-sq', 'Squares', 'Royal Game of Ur'),
  color('ur-sq-edge', 'Square edges', 'Royal Game of Ur'),
  color('ur-die', 'Dice', 'Royal Game of Ur'),
  color('ur-die-edge', 'Dice edges', 'Royal Game of Ur'),

  color('bg-board', 'Board', 'Backgammon'),
  color('bg-bar', 'Bar & trays', 'Backgammon'),
  color('bg-tri-a', 'Points A', 'Backgammon'),
  color('bg-tri-b', 'Points B', 'Backgammon'),
];

export const FONTS: { label: string; value: string }[] = [
  { label: 'System', value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { label: 'Rounded', value: "ui-rounded, 'SF Pro Rounded', 'Varela Round', 'Nunito', system-ui, sans-serif" },
  { label: 'Serif', value: "Georgia, 'Noto Serif', 'Times New Roman', serif" },
  { label: 'Monospace', value: "ui-monospace, 'Roboto Mono', Consolas, monospace" },
  { label: 'Condensed', value: "'Roboto Condensed', 'Arial Narrow', system-ui, sans-serif" },
];
