/**
 * Contract tests run against every game in GAMES, so a new game is covered automatically.
 * Each setup (player count x option) is played to the end several times with random legal
 * moves, checking that the game always finishes, never gets stuck, never modifies an old
 * state, and replays to the same result from its saved moves.
 */
import { describe, test } from 'vitest';
import { GAMES } from './index';
import { DEFAULT_EDGES, PLAYER_STYLES } from '../core/seats';
import { rng } from '../core/random';
import { isLegalMove, replay } from '../core/replay';
import type { SavedGame } from '../core/storage';
import type { AnyGame, Player } from '../core/types';

const MAX_MOVES = 5000;
const RUNS_PER_SETUP = 4;

function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new Error(msg);
}

const makePlayers = (n: number): Player[] =>
  DEFAULT_EDGES[n].map((edge, i) => ({ name: `P${i + 1}`, color: PLAYER_STYLES[i].color, shape: PLAYER_STYLES[i].shape, edge }));

/** The default options, plus each other choice of each option on its own. */
function optionSets(game: AnyGame): Record<string, unknown>[] {
  const sets = [game.defaultOptions];
  for (const f of game.optionFields ?? []) {
    for (const c of f.choices) {
      if (c.value !== game.defaultOptions[f.key]) sets.push({ ...game.defaultOptions, [f.key]: c.value });
    }
  }
  return sets;
}

function playthrough(game: AnyGame, playerCount: number, options: Record<string, unknown>, seed: number) {
  const rand = rng(seed);
  let opts = game.prepareOptions ? game.prepareOptions(options) : options;
  if ('seed' in opts) opts = { ...opts, seed }; // keep dice games reproducible
  const players = makePlayers(playerCount);
  const save: SavedGame = { id: 'test', gameId: game.id, options: opts, players, history: [], createdAt: 0, updatedAt: 0 };
  const where = (i: number) => `${game.id}, ${playerCount} players, options ${JSON.stringify(opts)}, move ${i}`;

  let state = replay(game, save);
  for (let i = 0; i < MAX_MOVES; i++) {
    const result = game.result(state);
    if (result) {
      if (result.kind === 'win') {
        check(result.winners.length > 0, `${where(i)}: win with no winners`);
        check(result.winners.every((w) => w >= 0 && w < playerCount), `${where(i)}: winner out of range`);
      }
      check(JSON.stringify(replay(game, save)) === JSON.stringify(state), `${where(i)}: replaying the saved moves gives a different state`);
      return;
    }

    const current = game.currentPlayer(state);
    check(Number.isInteger(current) && current >= 0 && current < playerCount, `${where(i)}: currentPlayer ${current} out of range`);
    const moves: unknown[] = game.acceptsMove ? game.sampleMoves!(state, rand) : game.legalMoves(state);
    check(moves.length > 0, `${where(i)}: no moves, but the game isn't over`);
    const move = moves[Math.floor(rand() * moves.length)];
    check(isLegalMove(game, state, move), `${where(i)}: move ${JSON.stringify(move)} was offered but is rejected`);
    check(JSON.stringify(JSON.parse(JSON.stringify(move))) === JSON.stringify(move), `${where(i)}: move doesn't survive saving as JSON`);

    const before = JSON.stringify(state);
    const next = game.applyMove(state, move);
    check(JSON.stringify(state) === before, `${where(i)}: applyMove modified the previous state`);
    save.history.push({ p: current, m: move });
    state = next;

    // Called on every render; must not throw.
    game.scores?.(state);
    players.forEach((_, p) => game.playerStatus?.(state, p));
  }
  throw new Error(`${where(MAX_MOVES)}: game didn't finish`);
}

describe.each(GAMES.map((g) => [g.id, g] as const))('%s', (_id, game) => {
  test('module definition', () => {
    check(GAMES.filter((g) => g.id === game.id).length === 1, `duplicate game id ${game.id}`);
    check(game.name && game.description, 'needs a name and description');
    check(game.tutorial.length > 0, 'needs a tutorial');
    check(game.minPlayers >= 1 && game.minPlayers <= game.maxPlayers && game.maxPlayers <= 4, 'player counts must be within 1-4');
    check(!game.acceptsMove || game.sampleMoves, 'games with acceptsMove must also define sampleMoves');
    for (const f of game.optionFields ?? []) {
      check(f.key in game.defaultOptions, `option "${f.key}" has no default`);
      check(f.choices.some((c) => c.value === game.defaultOptions[f.key]), `default for "${f.key}" isn't one of its choices`);
    }
  });

  for (let n = game.minPlayers; n <= game.maxPlayers; n++) {
    test(`random playthroughs, ${n} player${n > 1 ? 's' : ''}`, () => {
      for (const options of optionSets(game)) {
        for (let run = 0; run < RUNS_PER_SETUP; run++) playthrough(game, n, options, 1000 * n + run + 1);
      }
    });
  }
});
