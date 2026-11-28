import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Leave your opponent with only 2 pieces, or with no moves.' },
  { title: 'Placing', text: 'First, take turns placing your 9 pieces on any empty dot. Your strip shows how many you have left to place.' },
  { title: 'Mills', text: 'Three of your pieces in a straight line along the board’s lines is a mill. Make one and you take one of your opponent’s pieces. The ones you can take blink red.' },
  { title: 'Safe in a mill', text: 'Pieces that are part of a mill are safe, unless every piece your opponent has is in a mill.' },
  { title: 'Moving', text: 'When everyone has placed their pieces, slide one of yours along a line to an empty dot next to it. Moving out of a mill and back in makes a new mill!' },
  { title: 'Flying', text: 'When you’re down to 3 pieces, you can jump to any empty dot (if “Can fly” is on). It’s your last chance!' },
];
