import type { GameModule } from '../../core/types';
import { DotsBoard } from './Board';
import { tutorial } from './tutorial';
import * as rules from './rules';
import type { DotsOptions, DotsState } from './rules';
import './board.css';

export const dots: GameModule<DotsState, number, DotsOptions> = {
  id: 'dots',
  name: 'Dots and boxes',
  description: 'Draw lines between dots. Close a box to claim it and go again.',
  tutorial,
  minPlayers: 2,
  maxPlayers: 4,
  defaultOptions: { size: 4 },
  optionFields: [
    {
      key: 'size',
      label: 'Board size',
      choices: [3, 4, 5, 6].map((n) => ({ value: n, label: `${n}×${n}` })),
    },
  ],
  init: (players, options) => rules.init(players.length, options),
  currentPlayer: (s) => s.turn,
  legalMoves: rules.legalMoves,
  applyMove: rules.applyMove,
  scores: rules.scores,
  result: (s) => {
    if (!rules.isOver(s)) return null;
    const sc = rules.scores(s);
    const best = Math.max(...sc);
    return { kind: 'win', winners: sc.flatMap((v, i) => (v === best ? [i] : [])) };
  },
  Board: DotsBoard,
};
