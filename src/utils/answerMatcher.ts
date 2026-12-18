import { Riddle, ValidationResult } from '../types/riddle';

const LEADING_ARTICLES = /^(a|an|the|my|your|his|her|its|our|their|some|one)\s+/i;

const NUMBER_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  hundred: '100',
};

export function normalizeAnswer(raw: string): string {
  let cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip leading article repeatedly if chained (e.g. "the a clock" -> "clock")
  while (LEADING_ARTICLES.test(cleaned)) {
    cleaned = cleaned.replace(LEADING_ARTICLES, '').trim();
  }

  // Convert single number word to digit if entire string is a known word
  if (NUMBER_WORDS[cleaned]) {
    cleaned = NUMBER_WORDS[cleaned];
  }

  return cleaned;
}

function singularize(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) {
    return word.slice(0, -3) + 'y';
  }
  if (word.endsWith('ses') || word.endsWith('xes') || word.endsWith('ches') || word.endsWith('shes')) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }

  return prev[n];
}

function isPurelyNumeric(value: string): boolean {
  return /^\d+(\.\d+)?$/.test(value);
}

export function validateGuess(rawGuess: string, riddle: Riddle): ValidationResult {
  const trimmed = rawGuess.trim();
  if (!trimmed) {
    return {
      outcome: 'empty',
      matchedWithTypo: false,
      message: 'Type an answer before submitting.',
    };
  }

  const normalizedGuess = normalizeAnswer(trimmed);
  const singularGuess = singularize(normalizedGuess);

  const candidateTargets = [
    riddle.primaryAnswer,
    ...riddle.acceptedAnswers,
  ]
    .map(normalizeAnswer)
    .filter(Boolean);

  // 1. Exact or singularized match
  for (const target of candidateTargets) {
    if (
      normalizedGuess === target ||
      singularGuess === target ||
      normalizedGuess === singularize(target)
    ) {
      return {
        outcome: 'correct',
        matchedWithTypo: false,
        message: 'Solved!',
      };
    }
  }

  // 2. Typo-tolerant match for alphabetic answers >= 4 chars
  if (!isPurelyNumeric(normalizedGuess)) {
    for (const target of candidateTargets) {
      if (isPurelyNumeric(target)) continue;

      const maxAllowed = target.length >= 7 ? 2 : target.length >= 4 ? 1 : 0;
      if (maxAllowed === 0) continue;

      const dist = levenshtein(normalizedGuess, target);
      if (dist <= maxAllowed) {
        return {
          outcome: 'correct',
          matchedWithTypo: true,
          message: `Solved! Accepted close spelling for "${riddle.primaryAnswer}".`,
        };
      }
    }

    // 3. Check if guess is very close (near miss) to give helpful feedback
    for (const target of candidateTargets) {
      if (isPurelyNumeric(target)) continue;
      const dist = levenshtein(normalizedGuess, target);
      const closeThreshold = target.length >= 6 ? 3 : 2;
      const isPartialWord =
        target.includes(' ') &&
        target.split(' ').some((part) => part.length >= 4 && normalizedGuess === part);

      if (dist <= closeThreshold || isPartialWord) {
        return {
          outcome: 'close',
          matchedWithTypo: false,
          message: 'Very close — double-check your phrasing or spelling.',
        };
      }
    }
  }

  return {
    outcome: 'incorrect',
    matchedWithTypo: false,
    message: 'Not quite. Try another angle or unlock a hint.',
  };
}

export function computeStructuralHint(primaryAnswer: string): string {
  const clean = normalizeAnswer(primaryAnswer);
  if (!clean) return 'Look carefully at the wording.';
  if (isPurelyNumeric(clean)) {
    return `${clean.length}-digit number`;
  }
  const words = clean.split(' ').filter(Boolean);
  if (words.length === 1) {
    const word = words[0];
    return `${word.length} letters, starts with "${word[0].toUpperCase()}"`;
  }
  const lengths = words.map((w) => w.length).join(', ');
  return `${words.length} words (${lengths} letters), starts with "${words[0][0].toUpperCase()}"`;
}
