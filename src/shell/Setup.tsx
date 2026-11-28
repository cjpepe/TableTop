import { useState } from 'preact/hooks';
import type { AnyGame, Edge, Player } from '../core/types';
import { CLOCKWISE, DEFAULT_EDGES, EDGE_LABEL, OPPOSITE, PLAYER_STYLES } from '../core/seats';
import { hasPlayed, loadRoster, saveRoster } from '../core/storage';
import { PlayerMark } from './PlayerMark';

interface Props {
  game: AnyGame;
  onStart: (players: Player[], options: Record<string, unknown>, showTutorial: boolean) => void;
  onBack: () => void;
}

export function Setup({ game, onStart, onBack }: Props) {
  const roster = loadRoster();
  const [count, setCount] = useState(game.minPlayers);
  const [names, setNames] = useState(() => Array.from({ length: 4 }, (_, i) => roster[i] ?? ''));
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

  const start = () => {
    const finalNames = names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`);
    saveRoster(names.map((n) => n.trim()));
    const players: Player[] = finalNames.map((name, i) => ({ name, edge: edges[i], ...PLAYER_STYLES[i] }));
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
        {Array.from({ length: count }, (_, i) => (
          <div class="player-row">
            <PlayerMark shape={PLAYER_STYLES[i].shape} color={PLAYER_STYLES[i].color} size="1.6em" />
            <input
              class="input"
              value={names[i]}
              placeholder={`Player ${i + 1}`}
              maxLength={12}
              onInput={(e) => {
                const next = names.slice();
                next[i] = (e.target as HTMLInputElement).value;
                setNames(next);
              }}
            />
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
