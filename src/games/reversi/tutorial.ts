import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Have the most discs in your color when the game ends.' },
  { title: 'Trap to place', text: 'You can only place a disc where it traps a line of the other player’s discs between your new disc and one of yours. The small dots show every place you can play.' },
  { title: 'Flip!', text: 'Every disc you trap flips to your color. Lines can go across, up and down, or diagonally, and one disc can trap in several directions at once.' },
  { title: 'No move?', text: 'If you can’t trap anything, your turn is skipped automatically. The game ends when nobody can move.' },
  { title: 'Tip', text: 'Corners can never be flipped back. Grab them when you can, and avoid the squares right next to an empty corner.' },
];
