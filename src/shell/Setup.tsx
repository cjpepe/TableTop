import { useState } from 'preact/hooks';
import type { AnyGame, Edge, Player } from '../core/types';
import { CLOCKWISE, DEFAULT_EDGES, EDGE_LABEL, OPPOSITE, PLAYER_STYLES } from '../core/seats';
import { hasPlayed, loadRoster, saveRoster, type SeatChoice } from '../core/storage';
import { listProfiles, resolveColors } from '../core/profiles';
import { PlayerBadge } from './PlayerMark';

interface Props {
  game: AnyGame;
  onStart: (players: Player[], options: Record<string, unknown>, showTutorial: boolean) => void;
  onBack: () => void;
}

export function Setup({ game, onStart, onBack }: Props) {
  const [profiles] = useState(listProfiles);
  const profileById = (id?: string) => (id ? profiles.find((p) => p.id === id) : undefined);
  const [count, setCount] = useState(game.minPlayers);
  const [rows, setRows] = useState<SeatChoice[]>(() => {
    const roster = loadRoster();
    // Drop references to profiles that have since been deleted.
    return Array.from({ length: 4 }, (_, i) => {
      const r = roster[i] ?? { name: '' };
      return r.profileId && !profileById(r.profileId) ? { name: '' } : r;
    });
  });
  const [edges, setEdges] = useState<Edge[]>(DEFAULT_EDGES[game.minPlayers]);
  const [options, setOptions] = useState<Record<string, unknown>>({ ...game.defaultOptions });
  // Tutorial defaults on the first time a game is played on this device.
  const [tutorial, setTutorial] = useState(() => !hasPlayed(game.id));

  const counts = Array.from({ length: game.maxPlayers - game.minPlayers + 1 }, (_, i) => game.minPlayers + i);
  const seatError =
    game.seatConstraint === 'opposite' && OPPOSITE[edges[0]] !== edges[1]
      ? 'Players must sit across from each other.'
      : null;

  const chooseCount = (n: number) => {
    setCount(n);
    setEdges(DEFAULT_EDGES[n]);
  };

  // Picking a taken seat swaps the two players, so seats always stay unique.
  const chooseEdge = (i: number, e: Edge) => {
    const next = edges.slice();
    const j = next.indexOf(e);
    if (j >= 0) next[j] = next[i];
    next[i] = e;
    setEdges(next);
  };

  const setRow = (i: number, row: SeatChoice) => setRows(rows.map((r, k) => (k === i ? row : r)));

  // Quick pick: tap a profile to seat them in the first open row (adding a seat if allowed);
  // tap again to remove them.
  const pickProfile = (id: string) => {
    const seated = rows.slice(0, count).findIndex((r) => r.profileId === id);
    if (seated >= 0) return setRow(seated, { name: '' });
    const profile = profileById(id)!;
    let open = rows.slice(0, count).findIndex((r) => !r.profileId && !r.name.trim());
    if (open < 0 && count < game.maxPlayers) {
      open = count;
      chooseCount(count + 1);
    }
    if (open < 0) return;
    // A profile can only sit in one row.
    setRows(rows.map((r, k) => (k === open ? { name: profile.name, profileId: id } : r.profileId === id ? { name: '' } : r)));
  };

  // What each row will look like in the game (colors resolved so nobody shares one).
  const seatedRows = rows.slice(0, count).map((r, i) => {
    const profile = profileById(r.profileId);
    return {
      name: profile?.name ?? (r.name.trim() || `Player ${i + 1}`),
      icon: profile?.icon,
      profileId: profile?.id,
      color: profile?.color ?? PLAYER_STYLES[i].color,
      shape: PLAYER_STYLES[i].shape,
    };
  });
  const colors = resolveColors(seatedRows.map((r) => r.color), seatedRows.map((r) => !!r.profileId));

  const start = () => {
    saveRoster(rows.map((r) => ({ ...r, name: r.name.trim() })));
    const players: Player[] = seatedRows.map((r, i) => ({ ...r, color: colors[i], edge: edges[i] }));
    // Turn order goes clockwise around the table, starting with Player 1.
    const startIdx = CLOCKWISE.indexOf(players[0].edge);
    const pos = (p: Player) => (CLOCKWISE.indexOf(p.edge) - startIdx + 4) % 4;
    const prepared = game.prepareOptions ? game.prepareOptions(options) : options;
    onStart(players.sort((a, b) => pos(a) - pos(b)), prepared, tutorial);
  };

  return (
    <div class="screen">
      <header class="screen__header">
        <button class="btn btn--sm" onClick={onBack}>Back</button>
        <h1>{game.name}</h1>
      </header>

      {counts.length > 1 && (
        <section>
          <h2>Players</h2>
          <div class="segmented">
            {counts.map((n) => (
              <button class={n === count ? 'on' : ''} onClick={() => chooseCount(n)}>{n}</button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Who's playing &amp; where they sit</h2>
        {profiles.length > 0 ? (
          <div class="chips">
            {profiles.map((p) => {
              const seat = rows.slice(0, count).findIndex((r) => r.profileId === p.id);
              return (
                <button class={`chip ${seat >= 0 ? 'on' : ''}`} style={{ '--player-color': p.color }} onClick={() => pickProfile(p.id)}>
                  <span class="emoji-badge">{p.icon}</span> {p.name}
                  {seat >= 0 && <span class="chip__seat">{seat + 1}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p class="hint">Tip: save your family under <strong>Players</strong> on the home screen to pick them here with one tap.</p>
        )}
        {seatedRows.map((r, i) => (
          <div class="player-row">
            <span class="player-row__badge" style={{ '--player-color': colors[i] }}>
              <PlayerBadge player={{ icon: r.icon, shape: r.shape, color: colors[i] }} size="1.5em" />
            </span>
            {r.profileId ? (
              <span class="player-row__name">
                {r.name}
                <button class="btn btn--sm" aria-label={`Remove ${r.name}`} onClick={() => setRow(i, { name: '' })}>✕</button>
              </span>
            ) : (
              <input
                class="input"
                value={rows[i].name}
                placeholder={`Player ${i + 1} (guest)`}
                maxLength={12}
                onInput={(e) => setRow(i, { name: (e.target as HTMLInputElement).value })}
              />
            )}
            <div class="segmented segmented--sm">
              {CLOCKWISE.map((e) => (
                <button class={edges[i] === e ? 'on' : ''} onClick={() => chooseEdge(i, e)}>{EDGE_LABEL[e]}</button>
              ))}
            </div>
          </div>
        ))}
        <p class="hint">Seats are as you hold the phone now. {count > 1 ? 'Player 1 goes first; turns go clockwise.' : ''}</p>
        {seatError && <p class="error">{seatError}</p>}
      </section>

      {game.optionFields?.map((f) => (
        <section>
          <h2>{f.label}</h2>
          <div class="segmented">
            {f.choices.map((c) => (
              <button class={options[f.key] === c.value ? 'on' : ''} onClick={() => setOptions({ ...options, [f.key]: c.value })}>
                {c.label}
              </button>
            ))}
          </div>
        </section>
      ))}

      <section>
        <h2>Tutorial</h2>
        <div class="segmented">
          <button class={tutorial ? 'on' : ''} onClick={() => setTutorial(true)}>Show tutorial</button>
          <button class={!tutorial ? 'on' : ''} onClick={() => setTutorial(false)}>Skip</button>
        </div>
        <p class="hint">A quick step-by-step guide to the rules. You can always open it from the in-game menu (How to play).</p>
      </section>

      <button class="btn btn--primary btn--lg" disabled={!!seatError} onClick={start}>Start</button>

      {game.SetupExtra && <game.SetupExtra options={options} />}
    </div>
  );
}
