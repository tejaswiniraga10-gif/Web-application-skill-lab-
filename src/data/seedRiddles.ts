import { Riddle } from '../types/riddle';
import { getTodayDateKey, offsetDateKey } from '../utils/dateUtils';

interface SeedTemplate {
  offsetDays: number;
  category: Riddle['category'];
  difficulty: Riddle['difficulty'];
  prompt: string;
  primaryAnswer: string;
  acceptedAnswers: string[];
  hints: [string, string, string];
  explanation: string;
}

const SEED_TEMPLATES: SeedTemplate[] = [
  // Past Archive (-14 to -1)
  {
    offsetDays: -14,
    category: 'Wordplay',
    difficulty: 'Easy',
    prompt: 'I speak without a mouth and hear without ears. I have nobody, yet I come alive with wind. What am I?',
    primaryAnswer: 'An echo',
    acceptedAnswers: ['echo', 'echoes'],
    hints: [
      'Think of a natural acoustic phenomenon.',
      '4 letters, starts with "E"',
      'You hear it bounce back in canyons and empty halls.',
    ],
    explanation: 'An echo has no body, mouth, or ears, yet repeats spoken words back when sound waves reflect off surfaces and carry on the air.',
  },
  {
    offsetDays: -13,
    category: 'Logic',
    difficulty: 'Easy',
    prompt: 'The more of them you take, the more you leave behind. What are they?',
    primaryAnswer: 'Footsteps',
    acceptedAnswers: ['footstep', 'footprints', 'footprint', 'steps'],
    hints: [
      'Think about walking across sand or snow.',
      '9 letters, starts with "F"',
      'Taking a step forward leaves a print behind you.',
    ],
    explanation: 'Every time you take a step forward, you leave a footprint or footstep behind you.',
  },
  {
    offsetDays: -12,
    category: 'Math',
    difficulty: 'Medium',
    prompt: 'I am an odd number. Take away a single letter, and I become even. What number am I?',
    primaryAnswer: 'Seven',
    acceptedAnswers: ['7', 'number seven', 'number 7'],
    hints: [
      'Look at the spelling of the number rather than arithmetic.',
      '5 letters, starts with "S"',
      'Remove the first letter from the word.',
    ],
    explanation: 'The word "SEVEN" is an odd number. Removing the "S" leaves the word "EVEN".',
  },
  {
    offsetDays: -11,
    category: 'Lateral',
    difficulty: 'Medium',
    prompt: 'A man pushes his car until he reaches a hotel and immediately realizes he is bankrupt. Why?',
    primaryAnswer: 'He is playing Monopoly',
    acceptedAnswers: ['monopoly', 'playing monopoly', 'board game', 'its monopoly'],
    hints: [
      'This is not an ordinary highway breakdown.',
      '8 letters, starts with "M"',
      'Think of classic tabletop board games with metal tokens.',
    ],
    explanation: 'He is moving the car token in a game of Monopoly and lands on a rival player’s hotel property he cannot afford.',
  },
  {
    offsetDays: -10,
    category: 'Wordplay',
    difficulty: 'Easy',
    prompt: 'I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?',
    primaryAnswer: 'A map',
    acceptedAnswers: ['map', 'atlas', 'globe', 'world map'],
    hints: [
      'Think of something used for navigation and geography.',
      '3 letters, starts with "M"',
      'It represents physical terrain on flat paper or a screen.',
    ],
    explanation: 'A map depicts labeled cities, mountain ranges, and oceans without containing any real buildings, trees, or wildlife.',
  },
  {
    offsetDays: -9,
    category: 'Logic',
    difficulty: 'Medium',
    prompt: 'Forward I am heavy, but backward I am not. What am I?',
    primaryAnswer: 'A ton',
    acceptedAnswers: ['ton', 'tons'],
    hints: [
      'Read the word both left-to-right and right-to-left.',
      '3 letters, starts with "T"',
      'It is a unit of weight whose reverse spells "not".',
    ],
    explanation: '"TON" is a heavy unit of weight. Spelled backward, "TON" literally reads "NOT".',
  },
  {
    offsetDays: -8,
    category: 'Math',
    difficulty: 'Hard',
    prompt: 'A bat and a ball together cost $1.10. The bat costs $1.00 more than the ball. How many cents does the ball cost?',
    primaryAnswer: '5 cents',
    acceptedAnswers: ['5', '5 cents', 'five', 'five cents', '0.05', '$0.05'],
    hints: [
      'Watch out for the intuitive trap of subtracting $1.00.',
      'Single-digit number, less than 10',
      'If the ball is X, then X + (X + 100) = 110.',
    ],
    explanation: 'If the ball costs 5 cents, the bat costs $1.05 ($1.00 more), making the combined total $1.10. Ten cents would make the total $1.20.',
  },
  {
    offsetDays: -7,
    category: 'Wordplay',
    difficulty: 'Medium',
    prompt: 'What 5-letter word becomes shorter when you add two letters to it?',
    primaryAnswer: 'Short',
    acceptedAnswers: ['short', 'shorter'],
    hints: [
      'Read the clue literally rather than physically.',
      '5 letters, starts with "S"',
      'Add "-er" to the end of the word.',
    ],
    explanation: 'Adding the two letters "E" and "R" to the 5-letter word "short" turns it into the word "shorter".',
  },
  {
    offsetDays: -6,
    category: 'Lateral',
    difficulty: 'Medium',
    prompt: 'A woman shoots her husband, holds him underwater for five minutes, and then hangs him. Later that evening they enjoy a lovely dinner together. How?',
    primaryAnswer: 'She is a photographer',
    acceptedAnswers: ['photographer', 'photograph', 'took a photo', 'took his picture', 'camera', 'developing film', 'darkroom'],
    hints: [
      'Nothing violent happened here.',
      '12 letters, starts with "P"',
      'Think of film photography and developing prints in a darkroom.',
    ],
    explanation: 'She snapped a photograph of him, developed the print in chemical baths ("underwater"), and hung it up to dry.',
  },
  {
    offsetDays: -5,
    category: 'Logic',
    difficulty: 'Easy',
    prompt: 'I shave every day, yet my beard stays the exact same length. Who am I?',
    primaryAnswer: 'A barber',
    acceptedAnswers: ['barber', 'hairdresser', 'stylist'],
    hints: [
      'Consider a profession rather than personal grooming.',
      '6 letters, starts with "B"',
      'He is shaving other people, not himself.',
    ],
    explanation: 'A barber shaves customers every day while keeping his own beard untouched.',
  },
  {
    offsetDays: -4,
    category: 'Math',
    difficulty: 'Medium',
    prompt: 'Two fathers and two sons go fishing together. Each catches one fish, yet they bring home only three fish total. How is that possible?',
    primaryAnswer: 'Three generations',
    acceptedAnswers: ['grandfather', 'three people', '3 people', 'grandfather father son', 'there are 3 people', '3'],
    hints: [
      'Count the people, not the labels.',
      '3 people total: a grandfather, father, and son',
      'One person in the group is both a father and a son.',
    ],
    explanation: 'There are only three people: a grandfather, his son (who is both a son and a father), and his grandson.',
  },
  {
    offsetDays: -3,
    category: 'Wordplay',
    difficulty: 'Hard',
    prompt: 'What English word retains the exact same pronunciation even after you take away four of its five letters?',
    primaryAnswer: 'Queue',
    acceptedAnswers: ['queue', 'q'],
    hints: [
      'Think of a British word for waiting in line.',
      '5 letters, starts with "Q"',
      'Four silent vowels follow the first letter.',
    ],
    explanation: '"Queue" is pronounced just like its first letter "Q", so removing "ueue" leaves the pronunciation unchanged.',
  },
  {
    offsetDays: -2,
    category: 'Lateral',
    difficulty: 'Hard',
    prompt: 'Two glasses sit side by side: one filled with water, one filled with wine. You move one spoonful of wine into the water, stir thoroughly, and move one spoonful of the mixture back into the wine. Is there more wine in the water, or more water in the wine?',
    primaryAnswer: 'Equal',
    acceptedAnswers: ['same', 'equal', 'neither', 'the same amount', 'both are equal', 'identical'],
    hints: [
      'Think about conservation of total volume in each glass.',
      '5 letters, starts with "E"',
      'Whatever volume of wine is missing from the wine glass must now sit in the water glass.',
    ],
    explanation: 'Both glasses start and end with the exact same total volume. Therefore, any missing wine in the wine glass has been replaced by an identical volume of water, and vice versa.',
  },
  {
    offsetDays: -1,
    category: 'Wordplay',
    difficulty: 'Medium',
    prompt: 'I have keys that open no locks, space without a room, and you can enter yet never go inside. What am I?',
    primaryAnswer: 'A keyboard',
    acceptedAnswers: ['keyboard', 'piano', 'computer keyboard', 'typewriter'],
    hints: [
      'You are likely using or looking at one right now.',
      '8 letters, starts with "K"',
      'Look at the Space bar and Enter key.',
    ],
    explanation: 'A computer keyboard has letter keys, a Space bar, and an Enter key—none of which are physical doors or rooms.',
  },

  // Today (Offset 0)
  {
    offsetDays: 0,
    category: 'Wordplay',
    difficulty: 'Medium',
    prompt: 'I have a face that never frowns, hands that never clap, and I run all day without ever moving an inch. What am I?',
    primaryAnswer: 'A clock',
    acceptedAnswers: ['clock', 'watch', 'wristwatch', 'timepiece', 'wall clock', 'grandfather clock'],
    hints: [
      'Think of an everyday instrument found on walls and wrists.',
      '5 letters, starts with "C"',
      'Its hour and minute pointers sweep around a numbered dial.',
    ],
    explanation: 'A clock has a dial called a face, rotating pointers called hands, and "runs" continuously to measure time while staying in one place.',
  },

  // Upcoming Scheduled (+1 to +7)
  {
    offsetDays: 1,
    category: 'Logic',
    difficulty: 'Medium',
    prompt: 'What belongs exclusively to you, yet everyone else uses it far more often than you do?',
    primaryAnswer: 'Your name',
    acceptedAnswers: ['name', 'my name', 'first name', 'your name'],
    hints: [
      'Think about how people address you in conversation.',
      '4 letters, starts with "N"',
      'People call you by it when getting your attention.',
    ],
    explanation: 'Your name belongs to you, yet other people speak it constantly when addressing or referring to you.',
  },
  {
    offsetDays: 2,
    category: 'Math',
    difficulty: 'Hard',
    prompt: 'A lily pad doubles in size every day. If it takes 48 days to cover the entire pond, on which day did it cover exactly half the pond?',
    primaryAnswer: 'Day 47',
    acceptedAnswers: ['47', 'day 47', '47th', 'forty seven', 'forty-seven'],
    hints: [
      'Work backward one day from full coverage.',
      '2-digit number in the forties',
      'Since it doubles daily, half full is just one step before full.',
    ],
    explanation: 'Because the lily pad doubles every single day, covering half the pond happens on Day 47—one day before it doubles to cover 100% on Day 48.',
  },
  {
    offsetDays: 3,
    category: 'Wordplay',
    difficulty: 'Easy',
    prompt: 'What has a neck without a head, two arms without hands, and wears whatever you wear?',
    primaryAnswer: 'A shirt',
    acceptedAnswers: ['shirt', 'sweater', 'jacket', 'coat', 'tshirt', 't shirt', 'blouse'],
    hints: [
      'Look inside your wardrobe.',
      '5 letters, starts with "S"',
      'It has a collar and sleeves.',
    ],
    explanation: 'A shirt has a neck opening (collar) and two sleeves (arms) without any head or hands.',
  },
  {
    offsetDays: 4,
    category: 'Lateral',
    difficulty: 'Medium',
    prompt: 'A man lives on the 20th floor of an apartment building. Every morning he rides the elevator down to the lobby. When returning, he takes the elevator only to the 12th floor and walks the remaining stairs—unless it is raining. Why?',
    primaryAnswer: 'He is too short',
    acceptedAnswers: ['short', 'he is short', 'cant reach', 'cannot reach', 'umbrella', 'too short to reach button', 'dwarf'],
    hints: [
      'Consider what an umbrella lets him do inside the elevator.',
      'Focus on physical height and elevator buttons',
      'He can reach button 12, and uses his umbrella handle on rainy days to press 20.',
    ],
    explanation: 'He is too short to reach the button for the 20th floor. On rainy days, he uses his umbrella to press the higher button.',
  },
  {
    offsetDays: 5,
    category: 'Logic',
    difficulty: 'Hard',
    prompt: 'You stand before three light switches outside a closed room with one bulb inside. You may flip switches as you wish, enter the room only once, and must identify which switch controls the bulb. How?',
    primaryAnswer: 'Use heat',
    acceptedAnswers: ['heat', 'feel the bulb', 'warmth', 'temperature', 'touch the bulb', 'warm bulb', 'hot bulb'],
    hints: [
      'Light bulbs emit something besides visible light.',
      '4 letters, starts with "H"',
      'Leave one switch on for a few minutes, turn it off, turn another on, then enter.',
    ],
    explanation: 'Turn Switch 1 on for five minutes, then turn it off and turn Switch 2 on. Inside the room: if the bulb is lit, it is Switch 2; if off and warm, Switch 1; if off and cold, Switch 3.',
  },
  {
    offsetDays: 6,
    category: 'Wordplay',
    difficulty: 'Medium',
    prompt: 'I have branches, yet no fruit, trunk, or leaves. What am I?',
    primaryAnswer: 'A bank',
    acceptedAnswers: ['bank', 'library', 'government', 'river'],
    hints: [
      'Think of institutions with local offices.',
      '4 letters, starts with "B"',
      'People visit its neighborhood locations to manage money.',
    ],
    explanation: 'A bank operates local "branches" in different neighborhoods without being a tree.',
  },
  {
    offsetDays: 7,
    category: 'Math',
    difficulty: 'Medium',
    prompt: 'In a race, you overtake the person currently in second place. What place are you in now?',
    primaryAnswer: 'Second place',
    acceptedAnswers: ['2nd', 'second', '2', 'second place', '2nd place'],
    hints: [
      'Picture the positions before and after you pass them.',
      '6 letters, starts with "S"',
      'You did not pass the person in first place.',
    ],
    explanation: 'If you pass the runner in second place, you take their spot—putting you in second place, still behind first.',
  },
];

export function generateSeedRiddles(): Riddle[] {
  const today = getTodayDateKey();
  const baseNumber = 128; // so offset -14 is #128 and today (0) is #142

  return SEED_TEMPLATES.map((tpl, index) => ({
    id: `riddle-${baseNumber + index}`,
    puzzleNumber: baseNumber + index,
    releaseDate: offsetDateKey(today, tpl.offsetDays),
    category: tpl.category,
    difficulty: tpl.difficulty,
    prompt: tpl.prompt,
    primaryAnswer: tpl.primaryAnswer,
    acceptedAnswers: tpl.acceptedAnswers,
    hints: tpl.hints,
    explanation: tpl.explanation,
  }));
}
