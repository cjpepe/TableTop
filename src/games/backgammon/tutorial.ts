import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Be the first to move all 15 of your checkers into your home corner (bottom right, nearest you) and then off the board.' },
  { title: 'Who starts', text: 'Tap “Roll to start”. Each player gets one die, and the higher number goes first using both dice.' },
  { title: 'Moving', text: 'Each die is a separate move. Move one checker by one die and another checker (or the same one) by the other. Roll doubles and you play that number four times!' },
  { title: 'Which way', text: 'Your checkers travel around the board toward your home corner. Tap a checker and the triangles you can move to light up. Then tap one.' },
  { title: 'Blocked points', text: 'You can’t land on a triangle with 2 or more of your opponent’s checkers on it.' },
  { title: 'Hitting', text: 'Land on a triangle with just one opponent checker to hit it. It goes to the bar in the middle and has to start over.' },
  { title: 'The bar', text: 'If one of your checkers is on the bar, you must bring it back onto the board before moving anything else.' },
  { title: 'Bearing off', text: 'Once all 15 of your checkers are in your home corner, you can move them off the board into your tray. First to get all 15 off wins!' },
];
