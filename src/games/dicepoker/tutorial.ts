import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Fill all 13 boxes on your scorecard. Highest total wins.' },
  { title: 'Roll', text: 'On your turn, tap Roll. You get up to three rolls.' },
  { title: 'Hold', text: 'Tap any dice you want to keep. Held dice pop up and stay the same when you roll again.' },
  { title: 'Score a box', text: 'Tap an empty box to score your dice there. Each box shows how many points you’d get. You must fill one box every turn, even if it’s worth 0.' },
  { title: 'Top boxes', text: 'Ones to Sixes add up only that number (three 4s in Fours = 12). Get 63 or more in the top boxes for a 35-point bonus.' },
  { title: 'Bottom boxes', text: '3 or 4 of a kind: add all dice. Full house (3 + 2 the same) = 25. Small straight (4 in a row) = 30. Large straight (5 in a row) = 40. Five of a kind = 50. Chance: anything, add all dice.' },
  { title: 'Oops!', text: 'Scored in the wrong box? Tap “Take back” before the next player rolls.' },
];
