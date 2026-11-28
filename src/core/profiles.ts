/** Saved player profiles (name, emoji icon, favorite color), stored on the device. */
const KEY = 'tabletop.profiles';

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
 * Player colors: the first four are the seat defaults. All are distinct on the dark
 * background; players are also told apart by icon/shape, never by color alone.
 */
export const PALETTE = ['#4fa3ff', '#ff6b5b', '#3ddc97', '#ffc53d', '#b38cff', '#ff8fc7', '#3dd6d0', '#ff9f40'];

export function listProfiles(): Profile[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Profile[];
  } catch {
    return [];
  }
}

function writeAll(list: Profile[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable; profiles just won't persist.
  }
}

export function saveProfile(p: Profile) {
  const list = listProfiles();
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p;
  else list.push(p);
  writeAll(list);
}

export function deleteProfile(id: string) {
  writeAll(listProfiles().filter((p) => p.id !== id));
}

export const newProfileId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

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
