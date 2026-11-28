import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'Two teams', text: 'One player is the Fox (the diamond). The other player controls the whole flock of Geese. Your strip shows which you are.' },
  { title: 'Geese move', text: 'Geese go first. On your turn, move one goose along a line to the next empty dot, forward or sideways but never backward. Geese can’t capture.' },
  { title: 'Fox moves', text: 'The Fox moves one step along a line in any direction.' },
  { title: 'Fox captures', text: 'The Fox jumps over a goose onto an empty dot right behind it to catch it. If it can jump again, it keeps going!' },
  { title: 'Geese win…', text: 'by trapping the Fox so it can’t move. Tip: keep geese side by side, with no gaps behind them.' },
  { title: 'Fox wins…', text: 'by catching so many geese that they can’t trap it anymore, or if the geese get stuck.' },
];
