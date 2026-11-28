/**
 * The visual theme: CSS custom properties plus the player color palette. Values live in
 * theme.json (edited with the dev-only style editor) and are applied to :root at startup.
 */
import saved from './theme.json';
import { TOKENS } from './schema';

export type ThemeValue = string | number;
export interface Theme {
  tokens: Record<string, ThemeValue>;
  palette: string[];
}

/** Player colors. Mutated in place by the editor so every importer sees changes. */
export const PALETTE: string[] = [...saved.palette];

export function cssValue(key: string, v: ThemeValue): string {
  const def = TOKENS.find((t) => t.key === key);
  return def?.kind === 'number' ? `${v}${def.unit}` : String(v);
}

export function applyTheme(t: Theme) {
  PALETTE.splice(0, PALETTE.length, ...t.palette);
  if (typeof document === 'undefined') return; // unit tests run without a page
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(t.tokens)) root.setProperty(`--${k}`, cssValue(k, v));
}

export const savedTheme = (): Theme => structuredClone(saved as Theme);

applyTheme(saved as Theme);

if (import.meta.hot) {
  // Saving from the editor rewrites theme.json; apply it without a full page reload.
  import.meta.hot.accept('./theme.json', (mod) => mod && applyTheme(mod.default as Theme));
}
