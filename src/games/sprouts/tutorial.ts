import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Be the last player who can draw a line. If you can’t draw one on your turn, you lose!' },
  { title: 'Draw a line', text: 'Put your finger on a spot and draw a line to another spot, or loop around back to the same spot. Lift your finger on the spot to finish.' },
  { title: 'A new spot', text: 'Every line you draw gets a new spot right in the middle of it.' },
  { title: 'Three lines max', text: 'A spot can have at most 3 lines touching it. The little dots around a spot show how many more lines it can take.' },
  { title: 'No crossing', text: 'Lines can’t cross other lines, can’t cross themselves, and can’t go through a spot. If you try, the line turns red and disappears.' },
  { title: 'Stuck?', text: 'If you can’t find any legal line on your turn, tap “I’m stuck” and the other player wins. Look carefully first: sometimes a line can sneak around the outside!' },
];
