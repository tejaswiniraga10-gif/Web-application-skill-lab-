import { generateSeedRiddles } from '../data/seedRiddles';
import {
  PlayerStats,
  Riddle,
  RiddleAttempt,
  RiddleCategory,
  UserProfile,
} from '../types/riddle';
import { getTodayDateKey, offsetDateKey } from './dateUtils';

const PUZZLES_KEY = 'riddlewright_puzzles_v1';
const ATTEMPTS_KEY = 'riddlewright_attempts_v1';
const PROFILE_KEY = 'riddlewright_profile_v1';

export const MAX_GUESSES = 5;

export function loadRiddles(): Riddle[] {
  try {
    const raw = localStorage.getItem(PUZZLES_KEY);
    if (!raw) {
      const seeded = generateSeedRiddles();
      localStorage.setItem(PUZZLES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Riddle[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = generateSeedRiddles();
      localStorage.setItem(PUZZLES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    return generateSeedRiddles();
  }
}

export function saveRiddles(riddles: Riddle[]): void {
  localStorage.setItem(PUZZLES_KEY, JSON.stringify(riddles));
}

export function resetRiddlesToDefault(): Riddle[] {
  const seeded = generateSeedRiddles();
  saveRiddles(seeded);
  return seeded;
}

export function loadAttempts(): Record<string, RiddleAttempt> {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, RiddleAttempt>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAttempts(attempts: Record<string, RiddleAttempt>): void {
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      const profile: UserProfile = {
        displayName: 'Guest Solver',
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      return profile;
    }
    return JSON.parse(raw) as UserProfile;
  } catch {
    return {
      displayName: 'Guest Solver',
      createdAt: new Date().toISOString(),
    };
  }
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function getTodaysRiddle(riddles: Riddle[]): Riddle {
  const today = getTodayDateKey();
  const exact = riddles.find((r) => r.releaseDate === today);
  if (exact) return exact;

  // Fallback to most recent released riddle if user visits far in future
  const released = riddles
    .filter((r) => r.releaseDate <= today)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  if (released.length > 0) return released[0];

  // Ultimate fallback
  if (riddles.length === 0) {
    return generateSeedRiddles()[14];
  }
  return [...riddles].sort((a, b) => a.puzzleNumber - b.puzzleNumber)[0];
}

export function computePlayerStats(
  riddles: Riddle[],
  attempts: Record<string, RiddleAttempt>
): PlayerStats {
  const riddleMap = new Map(riddles.map((r) => [r.id, r]));
  const completedAttempts = Object.values(attempts).filter(
    (a) => a.status === 'solved' || a.status === 'failed'
  );

  const solvedAttempts = completedAttempts.filter((a) => a.status === 'solved');
  const totalPlayed = completedAttempts.length;
  const totalSolved = solvedAttempts.length;
  const winRate = totalPlayed > 0 ? Math.round((totalSolved / totalPlayed) * 100) : 0;

  const totalHints = completedAttempts.reduce((acc, a) => acc + a.hintsUnlocked, 0);
  const averageHints =
    totalPlayed > 0 ? Number((totalHints / totalPlayed).toFixed(1)) : 0;

  const totalGuessesOnSolved = solvedAttempts.reduce(
    (acc, a) => acc + a.guesses.length,
    0
  );
  const averageGuesses =
    totalSolved > 0 ? Number((totalGuessesOnSolved / totalSolved).toFixed(1)) : 0;

  const guessDistribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const a of solvedAttempts) {
    const idx = Math.min(Math.max(a.guesses.length - 1, 0), 4);
    guessDistribution[idx] += 1;
  }

  const categoryStats: Record<RiddleCategory, { played: number; solved: number }> = {
    Wordplay: { played: 0, solved: 0 },
    Logic: { played: 0, solved: 0 },
    Math: { played: 0, solved: 0 },
    Lateral: { played: 0, solved: 0 },
  };

  for (const a of completedAttempts) {
    const r = riddleMap.get(a.riddleId);
    if (!r) continue;
    categoryStats[r.category].played += 1;
    if (a.status === 'solved') {
      categoryStats[r.category].solved += 1;
    }
  }

  // Calculate daily streaks from solvedOnDay dates
  const solvedDaySet = new Set(
    solvedAttempts.filter((a) => a.solvedOnDay).map((a) => a.releaseDate)
  );
  const sortedDates = Array.from(solvedDaySet).sort();

  let bestStreak = 0;
  let running = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const expectedNext = offsetDateKey(sortedDates[i - 1], 1);
      if (sortedDates[i] === expectedNext) {
        running += 1;
      } else {
        running = 1;
      }
    }
    if (running > bestStreak) bestStreak = running;
  }

  const today = getTodayDateKey();
  const yesterday = offsetDateKey(today, -1);
  let currentStreak = 0;
  let cursor = solvedDaySet.has(today) ? today : solvedDaySet.has(yesterday) ? yesterday : '';
  while (cursor && solvedDaySet.has(cursor)) {
    currentStreak += 1;
    cursor = offsetDateKey(cursor, -1);
  }

  // If user solved archive puzzles today without any daily streak, keep daily streak accurate
  return {
    totalPlayed,
    totalSolved,
    winRate,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    averageHints,
    averageGuesses,
    guessDistribution,
    categoryStats,
  };
}

export function buildShareSummary(
  riddle: Riddle,
  attempt: RiddleAttempt,
  currentStreak: number
): string {
  const guessCells = Array.from({ length: MAX_GUESSES }, (_, i) => {
    if (i < attempt.guesses.length - 1) return '🟥';
    if (i === attempt.guesses.length - 1) {
      return attempt.status === 'solved' ? '🟩' : '🟥';
    }
    return '⬜';
  }).join('');

  const hintCells = Array.from({ length: 3 }, (_, i) =>
    i < attempt.hintsUnlocked ? '💡' : '▫️'
  ).join('');

  const outcomeLine =
    attempt.status === 'solved'
      ? `Solved in ${attempt.guesses.length}/${MAX_GUESSES} · ${attempt.hintsUnlocked} hint${attempt.hintsUnlocked === 1 ? '' : 's'}`
      : `Missed (${MAX_GUESSES}/${MAX_GUESSES}) · ${attempt.hintsUnlocked} hint${attempt.hintsUnlocked === 1 ? '' : 's'}`;

  const lines = [
    `Riddlewright #${riddle.puzzleNumber} (${riddle.category} · ${riddle.difficulty})`,
    outcomeLine,
    `${guessCells} | ${hintCells}`,
  ];

  if (currentStreak > 0) {
    lines.push(`Streak: ${currentStreak} day${currentStreak === 1 ? '' : 's'}`);
  }

  return lines.join('\n');
}

export function exportBackupPayload(
  profile: UserProfile,
  attempts: Record<string, RiddleAttempt>
): string {
  return JSON.stringify(
    {
      app: 'Riddlewright',
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      attempts,
    },
    null,
    2
  );
}

export function parseBackupPayload(jsonText: string): {
  profile: UserProfile;
  attempts: Record<string, RiddleAttempt>;
} | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || parsed.app !== 'Riddlewright' || !parsed.attempts) {
      return null;
    }
    return {
      profile: {
        displayName:
          typeof parsed.profile?.displayName === 'string' && parsed.profile.displayName.trim()
            ? parsed.profile.displayName.trim().slice(0, 40)
            : 'Guest Solver',
        createdAt:
          typeof parsed.profile?.createdAt === 'string'
            ? parsed.profile.createdAt
            : new Date().toISOString(),
      },
      attempts: parsed.attempts as Record<string, RiddleAttempt>,
    };
  } catch {
    return null;
  }
}
