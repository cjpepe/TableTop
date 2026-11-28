import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Race all 7 of your pieces along the path and off the board before your opponent does.' },
  { title: 'The path', text: 'Your pieces start in the row nearest you, run all the way along the middle row, then come back into your row to finish. The middle row is shared, so that’s where you meet your opponent!' },
  { title: 'Roll', text: 'Tap Roll. Count the white dots on top of the four pyramids. That number (0 to 4) is how far you move one piece.' },
  { title: 'Move', text: 'Tap a glowing piece to move it, or tap your waiting pile to bring a new piece onto the board.' },
  { title: 'Rosettes', text: 'Land on a flower square to roll again! The flower in the middle row is safe: nobody can knock you off it.' },
  { title: 'Knock back', text: 'Land on your opponent’s piece in the middle row to send it back to the start.' },
  { title: 'Finishing', text: 'To leave the board you need the exact number. If you roll 0 or can’t move, your turn is skipped.' },
];
