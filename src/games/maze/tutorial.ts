import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Get your marker through the maze to the gold goal faster than everyone else.' },
  { title: 'Your run', text: 'When it’s your turn, the maze is hidden. Tap Start. The clock starts and the maze appears, turned to face you.' },
  { title: 'Moving', text: 'Put your finger on or near your marker and drag it along the paths. Walls block you. Lift your finger any time and pick it up again.' },
  { title: 'Fair for everyone', text: 'Everyone runs the same maze, but it’s flipped for some players, so watching someone else doesn’t give away the path.' },
  { title: 'Fog', text: 'If fog is on, you can only see the part of the maze near your marker. Really stuck? Tap “Give up” twice.' },
  { title: 'Records', text: 'The fastest times ever are saved for each maze size. Can you get on the list?' },
];
