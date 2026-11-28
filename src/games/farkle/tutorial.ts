import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Be the first to reach the goal score shown at the top. When someone gets there, everyone else gets one last turn to beat them.' },
  { title: 'Roll', text: 'On your turn, tap “Roll dice” to roll all six dice.' },
  { title: 'Keep scoring dice', text: 'Tap the dice you want to keep. Each 1 = 100, each 5 = 50, and three of the same number = 100 × that number (three 1s = 1,000). Tap “Scoring” for the full list.' },
  { title: 'Big combos', text: 'Some rolls only score if you keep all six dice: three pairs, a 1-to-6 straight, two triplets, or four of a kind plus a pair. The game will point these out.' },
  { title: 'Push your luck', text: 'Now choose: roll the dice you didn’t keep to try for more points, or tap Bank to save your points and end your turn.' },
  { title: 'Farkle!', text: 'If a roll has no scoring dice at all, that’s a Farkle. You lose all the points from this turn!' },
  { title: 'Hot dice', text: 'If you manage to keep all six dice, you get to roll all six again and keep adding points.' },
];
