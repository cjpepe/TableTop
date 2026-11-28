import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Capture all of your opponent’s pieces, or block them so they can’t move.' },
  { title: 'Moving', text: 'Pieces move one square diagonally forward, toward the other player. Tap a piece, then tap a dot. Or just drag it.' },
  { title: 'Jumping', text: 'If an opponent’s piece is diagonally next to yours with an empty square behind it, jump over it to capture it.' },
  { title: 'Keep jumping', text: 'After a jump, if you can jump again with the same piece, you keep going!' },
  { title: 'Must jump', text: 'With “Must jump” on, if you can capture, you have to. Pieces that can move are outlined to help you.' },
  { title: 'Kings', text: 'Reach the far side of the board and your piece becomes a king, shown with a gold ring. Kings can move forward and backward.' },
];
