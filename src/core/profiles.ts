/** Saved player profiles (name, emoji icon, favorite color), stored on the device. */
import { newId, readJSON, writeJSON } from './storage';
import { PALETTE } from '../theme';

const KEY = 'profiles';

export interface Profile {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const PROFILE_ICONS = [
  '🐶', '🐱', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐵',
  '🐧', '🦉', '🦄', '🐙', '🦈', '🐢', '🦖', '🐝', '🦋', '🐞',
  '🚀', '🛸', '🌟', '🌈', '⚡', '🔥', '🌵', '🍕', '🍩', '🍓',
  '🍉', '🎈', '🎸', '⚽', '🏀', '🎮', '👑', '🤖', '👻', '💎',
];

/**
 * Player colors (from the theme): the first four are the seat defaults. Players are also
 * told apart by icon/shape, never by color alone.
 */
export { PALETTE };

export const listProfiles = (): Profile[] => readJSON<Profile[]>(KEY, []);

export function saveProfile(p: Profile) {
  const list = listProfiles();
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p;
  else list.push(p);
  writeJSON(KEY, list);
}

export function deleteProfile(id: string) {
  writeJSON(KEY, listProfiles().filter((p) => p.id !== id));
}

export const newProfileId = () => newId('p');

/**
 * Assign colors so no two players share one. Profiles (`favored`) claim their favorite
 * first, in seat order; everyone else keeps their color if still free, otherwise gets
 * the next free palette color.
 */
export function resolveColors(preferred: string[], favored: boolean[] = []): string[] {
  const used = new Set<string>();
  const out: string[] = Array(preferred.length);
  const order = preferred.map((_, i) => i).sort((a, b) => Number(!!favored[b]) - Number(!!favored[a]) || a - b);
  for (const i of order) {
    const c = used.has(preferred[i]) ? PALETTE.find((p) => !used.has(p))! : preferred[i];
    used.add(c);
    out[i] = c;
  }
  return out;
}
