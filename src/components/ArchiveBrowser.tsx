import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Search, XCircle } from 'lucide-react';
import {
  Riddle,
  RiddleAttempt,
  RiddleCategory,
  RiddleDifficulty,
} from '../types/riddle';
import { formatDisplayDate, getTodayDateKey } from '../utils/dateUtils';
import { MAX_GUESSES } from '../utils/storage';

interface ArchiveBrowserProps {
  riddles: Riddle[];
  attempts: Record<string, RiddleAttempt>;
  onSelectRiddle: (riddleId: string) => void;
}

type StatusFilter = 'all' | 'unsolved' | 'solved';
type CategoryFilter = 'All' | RiddleCategory;
type SortOrder = 'newest' | 'oldest' | 'easiest' | 'hardest';

const DIFFICULTY_RANK: Record<RiddleDifficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

export const ArchiveBrowser: React.FC<ArchiveBrowserProps> = ({
  riddles,
  attempts,
  onSelectRiddle,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  const todayKey = getTodayDateKey();

  const publishedRiddles = useMemo(() => {
    return riddles.filter((r) => r.releaseDate <= todayKey);
  }, [riddles, todayKey]);

  const filteredRiddles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return publishedRiddles
      .filter((r) => {
        const attempt = attempts[r.id];
        const isSolved = attempt?.status === 'solved';

        if (statusFilter === 'solved' && !isSolved) return false;
        if (statusFilter === 'unsolved' && isSolved) return false;
        if (categoryFilter !== 'All' && r.category !== categoryFilter) {
          return false;
        }
        if (q) {
          const matchesNumber = `#${r.puzzleNumber}`.includes(q) || String(r.puzzleNumber) === q;
          const matchesText = r.prompt.toLowerCase().includes(q);
          const matchesCategory = r.category.toLowerCase().includes(q);
          if (!matchesNumber && !matchesText && !matchesCategory) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') {
          return b.releaseDate.localeCompare(a.releaseDate);
        }
        if (sortOrder === 'oldest') {
          return a.releaseDate.localeCompare(b.releaseDate);
        }
        if (sortOrder === 'easiest') {
          return (
            DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] ||
            b.releaseDate.localeCompare(a.releaseDate)
          );
        }
        return (
          DIFFICULTY_RANK[b.difficulty] - DIFFICULTY_RANK[a.difficulty] ||
          b.releaseDate.localeCompare(a.releaseDate)
        );
      });
  }, [publishedRiddles, attempts, statusFilter, categoryFilter, sortOrder, searchQuery]);

  const solvedCount = publishedRiddles.filter(
    (r) => attempts[r.id]?.status === 'solved'
  ).length;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
              Riddle Archive
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Catch up on past daily brain teasers or revisit favorites sorted by date or difficulty.
            </p>
          </div>
          <p className="font-mono-tabular text-sm text-slate-500">
            {solvedCount} of {publishedRiddles.length} solved
          </p>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Segmented Control */}
            <div
              role="group"
              aria-label="Filter by completion status"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(['all', 'unsolved', 'solved'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Category Segmented Control */}
            <div
              role="group"
              aria-label="Filter by category"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(['All', 'Wordplay', 'Logic', 'Math', 'Lateral'] as CategoryFilter[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search # or keyword..."
                aria-label="Search archive riddles"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
              />
            </div>

            <label htmlFor="archive-sort" className="sr-only">
              Sort riddles
            </label>
            <select
              id="archive-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="easiest">Easiest First</option>
              <option value="hardest">Hardest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Riddle Grid */}
      {filteredRiddles.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No riddles match your current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setCategoryFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 text-sm font-semibold text-[#4338CA] hover:text-[#312E81]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRiddles.map((r) => {
            const attempt = attempts[r.id];
            const status = attempt?.status;
            const isToday = r.releaseDate === todayKey;

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectRiddle(r.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#4338CA]/50 hover:bg-slate-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
              >
                <div>
                  {/* Zero-pill quiet metadata line */}
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      #{r.puzzleNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{r.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.difficulty}</span>
                    {isToday && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#4338CA]">Today</span>
                      </>
                    )}
                  </div>

                  <p className="font-display mt-3 line-clamp-3 text-base font-medium leading-snug text-slate-900">
                    {r.prompt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                  <span className="text-slate-400">
                    {formatDisplayDate(r.releaseDate)}
                  </span>

                  {status === 'solved' ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Solved ({attempt.guesses.length}/{MAX_GUESSES})
                      </span>
                    </span>
                  ) : status === 'failed' ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Missed</span>
                    </span>
                  ) : status === 'in_progress' ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                      <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        In progress ({attempt.guesses.length}/{MAX_GUESSES})
                      </span>
                    </span>
                  ) : (
                    <span className="font-semibold text-[#4338CA] group-hover:underline">
                      Play Riddle →
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
