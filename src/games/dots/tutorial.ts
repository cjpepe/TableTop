import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Claim more boxes than anyone else.' },
  { title: 'Draw a line', text: 'On your turn, tap between two dots that are next to each other to draw a line in your color.' },
  { title: 'Close a box', text: 'If your line finishes the fourth side of a box, that box is yours and you get another turn!' },
  { title: 'Careful!', text: 'Try not to draw the third side of a box. That lets the next player close it and steal it.' },
  { title: 'Chains', text: 'Sometimes closing one box sets up the next one. Keep going as long as you can close boxes.' },
  { title: 'The end', text: 'When every box is claimed, the player with the most boxes wins.' },
];
