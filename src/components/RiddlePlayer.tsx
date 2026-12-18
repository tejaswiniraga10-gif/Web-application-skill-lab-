import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HelpCircle,
  Lightbulb,
  Send,
  XCircle,
} from 'lucide-react';
import { Riddle, RiddleAttempt, ValidationResult } from '../types/riddle';
import { validateGuess } from '../utils/answerMatcher';
import {
  formatCountdown,
  formatDisplayDate,
  getSecondsUntilMidnight,
  getTodayDateKey,
} from '../utils/dateUtils';
import { playIncorrectTick, playSolveChime } from '../utils/soundFx';
import { buildShareSummary, MAX_GUESSES } from '../utils/storage';

interface RiddlePlayerProps {
  riddle: Riddle;
  isTodaysPuzzle: boolean;
  attempt: RiddleAttempt | undefined;
  currentStreak: number;
  onUpdateAttempt: (nextAttempt: RiddleAttempt) => void;
  onOpenArchive: () => void;
  onReturnToToday: () => void;
}

const HINT_LABELS = ['Category Clue', 'Letter & Structure', 'Deep Nudge'] as const;

export const RiddlePlayer: React.FC<RiddlePlayerProps> = ({
  riddle,
  isTodaysPuzzle,
  attempt,
  currentStreak,
  onUpdateAttempt,
  onOpenArchive,
  onReturnToToday,
}) => {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<ValidationResult | null>(null);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsUntilMidnight());
  const inputRef = useRef<HTMLInputElement>(null);

  const currentAttempt: RiddleAttempt = attempt ?? {
    riddleId: riddle.id,
    releaseDate: riddle.releaseDate,
    guesses: [],
    hintsUnlocked: 0,
    status: 'in_progress',
    solvedOnDay: false,
  };

  const isCompleted =
    currentAttempt.status === 'solved' || currentAttempt.status === 'failed';
  const guessesRemaining = MAX_GUESSES - currentAttempt.guesses.length;

  useEffect(() => {
    setInput('');
    setFeedback(null);
    setConfirmGiveUp(false);
    setCopied(false);
  }, [riddle.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft(getSecondsUntilMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompleted) return;

    const result = validateGuess(input, riddle);
    if (result.outcome === 'empty') {
      setFeedback(result);
      inputRef.current?.focus();
      return;
    }

    const nextGuesses = [...currentAttempt.guesses, input.trim()];
    const todayKey = getTodayDateKey();

    if (result.outcome === 'correct') {
      playSolveChime();
      setFeedback(result);
      setInput('');
      onUpdateAttempt({
        ...currentAttempt,
        guesses: nextGuesses,
        status: 'solved',
        solvedOnDay: riddle.releaseDate === todayKey,
        completedAt: new Date().toISOString(),
        matchedWithTypo: result.matchedWithTypo,
      });
      return;
    }

    playIncorrectTick();
    const outOfGuesses = nextGuesses.length >= MAX_GUESSES;

    if (outOfGuesses) {
      setFeedback({
        outcome: 'incorrect',
        matchedWithTypo: false,
        message: 'No guesses remaining — solution revealed below.',
      });
      setInput('');
      onUpdateAttempt({
        ...currentAttempt,
        guesses: nextGuesses,
        status: 'failed',
        solvedOnDay: false,
        completedAt: new Date().toISOString(),
      });
    } else {
      setFeedback(result);
      setInput('');
      onUpdateAttempt({
        ...currentAttempt,
        guesses: nextGuesses,
        status: 'in_progress',
      });
      inputRef.current?.focus();
    }
  };

  const handleUnlockHint = () => {
    if (isCompleted || currentAttempt.hintsUnlocked >= 3) return;
    onUpdateAttempt({
      ...currentAttempt,
      hintsUnlocked: currentAttempt.hintsUnlocked + 1,
    });
  };

  const handleGiveUp = () => {
    if (!confirmGiveUp) {
      setConfirmGiveUp(true);
      return;
    }
    setConfirmGiveUp(false);
    onUpdateAttempt({
      ...currentAttempt,
      status: 'failed',
      solvedOnDay: false,
      completedAt: new Date().toISOString(),
    });
  };

  const shareText = isCompleted
    ? buildShareSummary(riddle, currentAttempt, currentStreak)
    : '';

  const handleCopyShare = async () => {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Return banner if playing from Archive */}
      {!isTodaysPuzzle && (
        <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
          <button
            type="button"
            onClick={onReturnToToday}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4338CA] hover:text-[#312E81] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Today&apos;s Riddle</span>
          </button>
          <span className="text-xs font-medium text-slate-500">
            Archive Edition
          </span>
        </div>
      )}

      {/* Main Riddle Card (Single Elevation Level, Generous Whitespace) */}
      <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10">
        {/* Zero-pill quiet metadata line */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span className="font-mono-tabular font-medium text-slate-900">
              #{riddle.puzzleNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{riddle.category}</span>
            <span aria-hidden="true">·</span>
            <span>{riddle.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDisplayDate(riddle.releaseDate)}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 font-mono-tabular">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Next in {formatCountdown(secondsLeft)}</span>
          </div>
        </div>

        {/* Riddle Prompt */}
        <div className="py-8 sm:py-10">
          <h1 className="font-display text-2xl font-medium leading-[1.38] text-slate-900 sm:text-3xl sm:leading-[1.35] [text-wrap:balance]">
            {riddle.prompt}
          </h1>
        </div>

        {/* Guess Progress Slots (Non-hue-only explicit indicators) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex items-center gap-2"
            aria-label={`Guesses used: ${currentAttempt.guesses.length} of ${MAX_GUESSES}`}
          >
            {Array.from({ length: MAX_GUESSES }, (_, idx) => {
              const guessUsed = idx < currentAttempt.guesses.length;
              const isWinningSlot =
                currentAttempt.status === 'solved' &&
                idx === currentAttempt.guesses.length - 1;
              return (
                <div
                  key={idx}
                  className={`flex h-8 w-8 items-center justify-center rounded-md border text-xs font-mono-tabular font-medium transition-colors ${
                    isWinningSlot
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : guessUsed
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>
          <p className="text-sm text-slate-600 font-mono-tabular">
            {currentAttempt.status === 'solved'
              ? `Solved in ${currentAttempt.guesses.length}/${MAX_GUESSES}`
              : currentAttempt.status === 'failed'
              ? '0 guesses left'
              : `${guessesRemaining} guess${guessesRemaining === 1 ? '' : 'es'} left`}
          </p>
        </div>

        {/* Interactive Input Area (Active State) */}
        {!isCompleted && (
          <form onSubmit={handleGuessSubmit} className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="riddle-answer-input" className="sr-only">
                Your answer
              </label>
              <input
                ref={inputRef}
                id="riddle-answer-input"
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder="Type your answer (e.g. clock or a clock)..."
                autoComplete="off"
                className="min-h-[48px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
              />
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#4338CA] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Submit Guess</span>
              </button>
            </div>

            {feedback && (
              <div
                role="status"
                className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${
                  feedback.outcome === 'close'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback.message}</span>
              </div>
            )}
          </form>
        )}

        {/* Previous Guesses Log */}
        {currentAttempt.guesses.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 mb-3">
              Previous Guesses
            </h2>
            <ul className="space-y-2">
              {currentAttempt.guesses.map((g, i) => {
                const isSolvedEntry =
                  currentAttempt.status === 'solved' &&
                  i === currentAttempt.guesses.length - 1;
                return (
                  <li
                    key={`${g}-${i}`}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-sm"
                  >
                    <span className="flex items-center gap-3 text-slate-800">
                      <span className="font-mono-tabular text-xs text-slate-400">
                        {i + 1}.
                      </span>
                      <span className="font-medium">{g}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        isSolvedEntry ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {isSolvedEntry ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Progressive Hint System */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Progressive Hints
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Unlock clues step by step if you get stuck.
              </p>
            </div>

            {!isCompleted && (
              <div className="flex items-center gap-3">
                {currentAttempt.hintsUnlocked < 3 && (
                  <button
                    type="button"
                    onClick={handleUnlockHint}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 hover:border-slate-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                  >
                    <Lightbulb className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span>
                      Reveal Hint {currentAttempt.hintsUnlocked + 1} of 3
                    </span>
                  </button>
                )}

                {currentAttempt.guesses.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGiveUp}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      confirmGiveUp
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                    }`}
                  >
                    {confirmGiveUp ? 'Confirm Reveal Answer' : 'Give Up'}
                  </button>
                )}
              </div>
            )}
          </div>

          {currentAttempt.hintsUnlocked > 0 ? (
            <div className="mt-4 space-y-2.5">
              {riddle.hints.slice(0, currentAttempt.hintsUnlocked).map((hint, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-amber-200/80 bg-amber-50/50 px-4 py-3 text-sm text-slate-800"
                >
                  <span className="font-medium text-amber-900">
                    Hint {idx + 1} ({HINT_LABELS[idx]}):{' '}
                  </span>
                  <span>{hint}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-400">
              No hints unlocked yet.
            </p>
          )}
        </div>

        {/* Solution & Explanation Reveal */}
        {isCompleted && (
          <div className="mt-8 border-t border-slate-200 pt-7">
            <div
              className={`rounded-xl border p-6 ${
                currentAttempt.status === 'solved'
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {currentAttempt.status === 'solved' ? (
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="h-5 w-5 text-slate-600"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {currentAttempt.status === 'solved'
                      ? `Solved in ${currentAttempt.guesses.length} guess${
                          currentAttempt.guesses.length === 1 ? '' : 'es'
                        } · ${currentAttempt.hintsUnlocked} hint${
                          currentAttempt.hintsUnlocked === 1 ? '' : 's'
                        }`
                      : 'Solution Revealed'}
                  </span>
                </div>

                {currentAttempt.matchedWithTypo && (
                  <span className="text-xs font-medium text-emerald-800">
                    Accepted with minor spelling match
                  </span>
                )}
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">
                  Official Answer
                </p>
                <p className="font-display mt-1 text-2xl font-semibold text-slate-900">
                  {riddle.primaryAnswer}
                </p>
                {riddle.acceptedAnswers.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    Also accepted: {riddle.acceptedAnswers.slice(0, 5).join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-slate-200/70 pt-4">
                <p className="text-xs font-medium text-slate-500">
                  Why it works
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {riddle.explanation}
                </p>
              </div>
            </div>

            {/* Shareable Result Card & Next Puzzle Countdown */}
            <div className="mt-6 grid gap-6 sm:grid-cols-2 items-stretch">
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Share Spoiler-Free Result
                  </h3>
                  <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-700">
                    {shareText}
                  </pre>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3730A3] whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={xShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    Post to X
                  </a>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Next Daily Riddle
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    A fresh riddle unlocks automatically at midnight local time.
                  </p>
                  <div className="mt-4 font-mono-tabular text-3xl font-semibold tracking-tight text-slate-900">
                    {formatCountdown(secondsLeft)}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Want another challenge?
                  </span>
                  <button
                    type="button"
                    onClick={onOpenArchive}
                    className="text-xs font-semibold text-[#4338CA] hover:text-[#312E81] transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Archive →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </article>
    </section>
  );
};
