import React from 'react';
import { PlayerStats, RiddleCategory } from '../types/riddle';

interface StatsViewProps {
  stats: PlayerStats;
  onPlayToday: () => void;
}

const CATEGORIES: RiddleCategory[] = ['Wordplay', 'Logic', 'Math', 'Lateral'];

export const StatsView: React.FC<StatsViewProps> = ({ stats, onPlayToday }) => {
  const maxDistCount = Math.max(1, ...stats.guessDistribution);

  const summaryItems = [
    { label: 'Daily Streak', value: `${stats.currentStreak}`, unit: 'days' },
    { label: 'Best Streak', value: `${stats.bestStreak}`, unit: 'days' },
    { label: 'Riddles Solved', value: `${stats.totalSolved}`, unit: `of ${stats.totalPlayed}` },
    { label: 'Win Rate', value: `${stats.winRate}%`, unit: 'completed' },
    { label: 'Avg Hints Used', value: `${stats.averageHints}`, unit: 'per game' },
  ];

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="border-b border-slate-200 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Your Statistics
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Daily streaks track consecutive on-day solves. Archive solves count toward your total solved and win rate.
          </p>
        </div>
        <button
          type="button"
          onClick={onPlayToday}
          className="rounded-lg bg-[#4338CA] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] whitespace-nowrap shrink-0"
        >
          Play Today&apos;s Riddle
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {summaryItems.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="font-mono-tabular mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-400">{item.unit}</p>
          </div>
        ))}
      </div>

      {/* Guess Distribution & Category Breakdown */}
      <div className="mt-8 grid gap-6 md:grid-cols-2 items-stretch">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Guess Distribution
            </h2>
            <span className="font-mono-tabular text-xs text-slate-500">
              Avg {stats.averageGuesses} guesses
            </span>
          </div>

          {stats.totalSolved === 0 ? (
            <div className="mt-8 py-8 text-center text-sm text-slate-500">
              Solve your first riddle to see your guess distribution.
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {stats.guessDistribution.map((count, idx) => {
                const widthPct = Math.round((count / maxDistCount) * 100);
                return (
                  <div key={idx} className="flex items-center gap-3 text-sm">
                    <span className="font-mono-tabular w-4 text-right font-medium text-slate-600">
                      {idx + 1}
                    </span>
                    <div className="flex-1 rounded-md bg-slate-100 p-0.5">
                      <div
                        className="flex h-7 items-center justify-end rounded bg-[#4338CA] px-2.5 text-xs font-mono-tabular font-semibold text-white transition-all"
                        style={{ width: `${Math.max(widthPct, count > 0 ? 12 : 0)}%`, minWidth: count > 0 ? '2rem' : '0' }}
                      >
                        {count > 0 ? count : ''}
                      </div>
                    </div>
                    {count === 0 && (
                      <span className="font-mono-tabular w-6 text-right text-xs text-slate-400">
                        0
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Performance by Category
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Accuracy across riddle disciplines.
          </p>

          <div className="mt-6 divide-y divide-slate-100">
            {CATEGORIES.map((category) => {
              const catData = stats.categoryStats[category];
              const pct =
                catData.played > 0
                  ? Math.round((catData.solved / catData.played) * 100)
                  : 0;
              return (
                <div
                  key={category}
                  className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {category}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-500">
                      {catData.solved} solved / {catData.played} played
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tabular text-base font-semibold text-slate-900">
                      {catData.played > 0 ? `${pct}%` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
