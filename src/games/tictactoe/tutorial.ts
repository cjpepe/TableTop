import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Get three of your marks in a row: across, up and down, or corner to corner.' },
  { title: 'Your turn', text: 'Tap any empty square to put your mark there. Then it’s the other player’s turn. The glowing bar by the board points at whoever’s turn it is.' },
  { title: 'Block!', text: 'If the other player has two in a row, put your mark in the empty spot to stop them.' },
  { title: 'Bigger boards', text: 'On the 4×4 board you need four in a row instead of three.' },
  { title: 'Ultimate', text: 'In Ultimate, the big board is made of 9 small boards. Win a small board to claim it, and win three small boards in a row to win the game.' },
  { title: 'Ultimate: where to play', text: 'The square you pick sends your opponent to the matching small board, which is tinted in their color. If that board is already finished, they can play anywhere.' },
  { title: 'Oops!', text: 'Tapped the wrong square? Tap “Take back” on your side before the next player moves.' },
];
