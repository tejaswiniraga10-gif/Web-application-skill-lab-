export type RiddleCategory = 'Wordplay' | 'Logic' | 'Math' | 'Lateral';

export type RiddleDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface Riddle {
  id: string;
  puzzleNumber: number;
  releaseDate: string; // YYYY-MM-DD local date
  category: RiddleCategory;
  difficulty: RiddleDifficulty;
  prompt: string;
  primaryAnswer: string;
  acceptedAnswers: string[];
  hints: [string, string, string]; // [Category clue, Letter/structure clue, Deep clue]
  explanation: string;
  authorNote?: string;
}

export type AttemptStatus = 'in_progress' | 'solved' | 'failed';

export interface RiddleAttempt {
  riddleId: string;
  releaseDate: string;
  guesses: string[];
  hintsUnlocked: number; // 0 to 3
  status: AttemptStatus;
  solvedOnDay: boolean; // true if solved on its actual releaseDate
  completedAt?: string; // ISO timestamp
  matchedWithTypo?: boolean;
}

export interface UserProfile {
  displayName: string;
  createdAt: string;
}

export interface PlayerStats {
  totalPlayed: number;
  totalSolved: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  averageHints: number;
  averageGuesses: number;
  guessDistribution: [number, number, number, number, number];
  categoryStats: Record<RiddleCategory, { played: number; solved: number }>;
}

export interface ValidationResult {
  outcome: 'correct' | 'close' | 'incorrect' | 'empty';
  matchedWithTypo: boolean;
  message: string;
}
