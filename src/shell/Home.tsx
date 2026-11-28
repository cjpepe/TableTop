import { useState } from 'preact/hooks';
import type { AnyGame } from '../core/types';
import { deleteSave, listSaves, type SavedGame } from '../core/storage';
import { canResume } from '../core/replay';
import { GAMES, getGame } from '../games';
import { PlayerBadge } from './PlayerMark';

interface Props {
  onPick: (game: AnyGame) => void;
  onResume: (save: SavedGame) => void;
  onProfiles: () => void;
}

export function Home({ onPick, onResume, onProfiles }: Props) {
  const [saves, setSaves] = useState(() =>
    listSaves().filter((s) => {
      // Saves the current rules can't replay (game removed, or its version bumped) are discarded.
      if (canResume(getGame(s.gameId), s)) return true;
      deleteSave(s.id);
      return false;
    }),
  );

  const remove = (id: string) => {
    deleteSave(id);
    setSaves(saves.filter((s) => s.id !== id));
  };

  return (
    <div class="screen">
      <header class="screen__header">
        <h1>TableTop</h1>
        <span class="strip__spacer" />
        <button class="btn btn--sm" onClick={onProfiles}>Players</button>
      </header>

      {saves.length > 0 && (
        <section>
          <h2>Resume</h2>
          {saves.map((s) => (
            <div class="save-row">
              <button class="save-row__main" onClick={() => onResume(s)}>
                <strong>{getGame(s.gameId)!.name}</strong>
                <span class="save-row__players">
                  {s.players.map((p) => (
                    <span><PlayerBadge player={p} /> {p.name}</span>
                  ))}
                </span>
                <span class="hint">{timeAgo(s.updatedAt)}</span>
              </button>
              <button class="btn btn--sm" onClick={() => remove(s.id)}>Delete</button>
            </div>
          ))}
        </section>
      )}

      <section>
        <h2>New game</h2>
        <div class="game-grid">
          {GAMES.map((g) => (
            <button class="game-card" onClick={() => onPick(g)}>
              <strong>{g.name}</strong>
              <span class="hint">
                {g.minPlayers === g.maxPlayers ? `${g.minPlayers} players` : `${g.minPlayers}–${g.maxPlayers} players`}
              </span>
              <span>{g.description}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function timeAgo(t: number): string {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  return new Date(t).toLocaleDateString();
}
