import type { TutorialStep } from '../../core/types';

export const tutorial: TutorialStep[] = [
  { title: 'The goal', text: 'Collect the most seeds in your store, the long pit on your right.' },
  { title: 'Your pits', text: 'The row of six pits nearest you is yours. The numbers show how many seeds are in each pit.' },
  { title: 'Sowing', text: 'Tap one of your pits. All its seeds are picked up and dropped one at a time into the next pits, going right, into your store, then around the other side.' },
  { title: 'Go again!', text: 'If your last seed lands in your own store, you get another turn.' },
  { title: 'Capture', text: 'If your last seed lands in an empty pit on your side, you capture it plus every seed in the pit straight across. They all go into your store.' },
  { title: 'The end', text: 'When one side has no seeds left, the game ends. Each player keeps the seeds still on their side. Most seeds wins.' },
];
