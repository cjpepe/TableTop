import { h } from 'preact';
import type { GameModule } from '../../core/types';
import { newSeed } from '../../core/random';
import { MazeBoard } from './Board';
import { tutorial } from './tutorial';
import { Records } from './Records';
import * as rules from './rules';
import type { MazeOptions, MazeState, RunResult } from './rules';
import './board.css';

export const maze: GameModule<MazeState, RunResult, MazeOptions> = {
  id: 'maze',
  name: 'Maze race',
  description: 'Take turns racing through the same maze. Fastest time wins.',
  tutorial,
  minPlayers: 1,
  maxPlayers: 4,
  noTakeBack: true,
  defaultOptions: { size: 12, fog: false, seed: 0 },
  optionFields: [
    {
      key: 'size',
      label: 'Size',
      choices: [
        { value: 8, label: 'Easy 8×8' },
        { value: 12, label: 'Medium 12×12' },
        { value: 16, label: 'Hard 16×16' },
        { value: 20, label: 'Expert 20×20' },
      ],
    },
    {
      key: 'fog',
      label: 'Fog',
      choices: [
        { value: false, label: 'Off' },
        { value: true, label: 'On: only see near your marker' },
      ],
    },
  ],
  prepareOptions: (o) => ({ ...o, seed: newSeed() }),
  SetupExtra: ({ options }) => h(Records, { size: options.size, fog: options.fog }),
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => Math.min(s.current, s.runs.length - 1),
  legalMoves: () => [],
  acceptsMove: (s, m) =>
    !rules.isOver(s) && typeof m === 'object' && m !== null && (m.ms === null || (typeof m.ms === 'number' && m.ms > 0)),
  sampleMoves: (_s, rand) => [{ ms: rand() < 0.1 ? null : 5000 + Math.floor(rand() * 60000), rank: null }],
  applyMove: rules.applyMove,
  playerStatus: (s, i) => {
    const run = s.runs[i];
    if (run) return run.ms === null ? 'Gave up' : rules.formatTime(run.ms) + (run.rank ? ` · #${run.rank} best` : '');
    return i === s.current ? 'Your run' : undefined;
  },
  result: (s) => {
    if (!rules.isOver(s)) return null;
    const times = s.runs.map((r) => r?.ms ?? Infinity);
    const best = Math.min(...times);
    if (best === Infinity) return { kind: 'draw' };
    return { kind: 'win', winners: times.flatMap((t, i) => (t === best ? [i] : [])) };
  },
  Board: MazeBoard,
};
