import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  Riddle,
  RiddleCategory,
  RiddleDifficulty,
  ValidationResult,
} from '../types/riddle';
import { computeStructuralHint, validateGuess } from '../utils/answerMatcher';
import {
  formatDisplayDate,
  getTodayDateKey,
  offsetDateKey,
} from '../utils/dateUtils';

interface AdminDashboardProps {
  riddles: Riddle[];
  onSaveRiddle: (riddle: Riddle) => void;
  onDeleteRiddle: (id: string) => void;
  onResetDefaults: () => void;
  onPreviewRiddle: (id: string) => void;
}

type ScheduleFilter = 'all' | 'scheduled' | 'today' | 'archived';

interface EditorDraft {
  id?: string;
  puzzleNumber: number;
  releaseDate: string;
  category: RiddleCategory;
  difficulty: RiddleDifficulty;
  prompt: string;
  primaryAnswer: string;
  acceptedAnswersRaw: string;
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  riddles,
  onSaveRiddle,
  onDeleteRiddle,
  onResetDefaults,
  onPreviewRiddle,
}) => {
  const [filter, setFilter] = useState<ScheduleFilter>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);

  // Live answer test state inside editor
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState<ValidationResult | null>(null);

  const todayKey = getTodayDateKey();

  const sortedRiddles = useMemo(() => {
    return [...riddles].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  }, [riddles]);

  const counts = useMemo(() => {
    let scheduled = 0;
    let today = 0;
    let archived = 0;
    for (const r of riddles) {
      if (r.releaseDate > todayKey) scheduled++;
      else if (r.releaseDate === todayKey) today++;
      else archived++;
    }
    return { total: riddles.length, scheduled, today, archived };
  }, [riddles, todayKey]);

  const visibleRiddles = useMemo(() => {
    return sortedRiddles.filter((r) => {
      if (filter === 'scheduled') return r.releaseDate > todayKey;
      if (filter === 'today') return r.releaseDate === todayKey;
      if (filter === 'archived') return r.releaseDate < todayKey;
      return true;
    });
  }, [sortedRiddles, filter, todayKey]);

  const getNextAvailableDate = (): string => {
    if (riddles.length === 0) return todayKey;
    const maxDate = riddles.reduce(
      (max, r) => (r.releaseDate > max ? r.releaseDate : max),
      todayKey
    );
    return offsetDateKey(maxDate, 1);
  };

  const getNextPuzzleNumber = (): number => {
    if (riddles.length === 0) return 1;
    return Math.max(...riddles.map((r) => r.puzzleNumber)) + 1;
  };

  const openNewEditor = () => {
    setDraft({
      puzzleNumber: getNextPuzzleNumber(),
      releaseDate: getNextAvailableDate(),
      category: 'Wordplay',
      difficulty: 'Medium',
      prompt: '',
      primaryAnswer: '',
      acceptedAnswersRaw: '',
      hint1: '',
      hint2: '',
      hint3: '',
      explanation: '',
    });
    setFormError(null);
    setTestInput('');
    setTestResult(null);
    setEditorOpen(true);
  };

  const openEditEditor = (r: Riddle) => {
    setDraft({
      id: r.id,
      puzzleNumber: r.puzzleNumber,
      releaseDate: r.releaseDate,
      category: r.category,
      difficulty: r.difficulty,
      prompt: r.prompt,
      primaryAnswer: r.primaryAnswer,
      acceptedAnswersRaw: r.acceptedAnswers.join(', '),
      hint1: r.hints[0],
      hint2: r.hints[1],
      hint3: r.hints[2],
      explanation: r.explanation,
    });
    setFormError(null);
    setTestInput('');
    setTestResult(null);
    setEditorOpen(true);
  };

  const handleAutoHint2 = () => {
    if (!draft || !draft.primaryAnswer.trim()) return;
    setDraft({
      ...draft,
      hint2: computeStructuralHint(draft.primaryAnswer),
    });
  };

  const handleRunTestMatch = () => {
    if (!draft) return;
    const tempRiddle: Riddle = {
      id: draft.id ?? 'test',
      puzzleNumber: draft.puzzleNumber,
      releaseDate: draft.releaseDate,
      category: draft.category,
      difficulty: draft.difficulty,
      prompt: draft.prompt,
      primaryAnswer: draft.primaryAnswer,
      acceptedAnswers: draft.acceptedAnswersRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      hints: [draft.hint1, draft.hint2, draft.hint3],
      explanation: draft.explanation,
    };
    setTestResult(validateGuess(testInput, tempRiddle));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    if (!draft.prompt.trim()) {
      setFormError('Riddle prompt is required.');
      return;
    }
    if (!draft.primaryAnswer.trim()) {
      setFormError('Primary answer is required.');
      return;
    }
    if (!draft.releaseDate) {
      setFormError('Release date is required.');
      return;
    }
    if (!draft.explanation.trim()) {
      setFormError('Solution explanation is required.');
      return;
    }

    const acceptedList = draft.acceptedAnswersRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const saved: Riddle = {
      id: draft.id ?? `riddle-${Date.now()}`,
      puzzleNumber: Number(draft.puzzleNumber) || getNextPuzzleNumber(),
      releaseDate: draft.releaseDate,
      category: draft.category,
      difficulty: draft.difficulty,
      prompt: draft.prompt.trim(),
      primaryAnswer: draft.primaryAnswer.trim(),
      acceptedAnswers: acceptedList,
      hints: [
        draft.hint1.trim() || `Think within the ${draft.category.toLowerCase()} category.`,
        draft.hint2.trim() || computeStructuralHint(draft.primaryAnswer),
        draft.hint3.trim() || 'Re-read the phrasing carefully for a double meaning.',
      ],
      explanation: draft.explanation.trim(),
    };

    onSaveRiddle(saved);
    setEditorOpen(false);
    setDraft(null);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Puzzle Manager
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Write, edit, test answer matching, and schedule upcoming daily riddles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!resetConfirm) {
                setResetConfirm(true);
                window.setTimeout(() => setResetConfirm(false), 4000);
                return;
              }
              setResetConfirm(false);
              onResetDefaults();
            }}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              resetConfirm
                ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{resetConfirm ? 'Confirm Reset Bank' : 'Reset Default Bank'}</span>
          </button>

          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Riddle</span>
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Riddles</p>
          <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Live Today</p>
          <p className="font-mono-tabular mt-1 text-2xl font-semibold text-[#4338CA]">
            {counts.today}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Scheduled Queue</p>
          <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
            {counts.scheduled}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Archived Past</p>
          <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
            {counts.archived}
          </p>
        </div>
      </div>

      {/* Editor Drawer / Panel */}
      {editorOpen && draft && (
        <div className="mt-8 rounded-xl border border-[#4338CA]/30 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {draft.id ? `Edit Riddle #${draft.puzzleNumber}` : `Schedule New Riddle #${draft.puzzleNumber}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                setDraft(null);
              }}
              aria-label="Close editor"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-6">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Puzzle #
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.puzzleNumber}
                  onChange={(e) =>
                    setDraft({ ...draft, puzzleNumber: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:border-[#4338CA] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Release Date
                </label>
                <input
                  type="date"
                  value={draft.releaseDate}
                  onChange={(e) =>
                    setDraft({ ...draft, releaseDate: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:border-[#4338CA] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      category: e.target.value as RiddleCategory,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                >
                  <option value="Wordplay">Wordplay</option>
                  <option value="Logic">Logic</option>
                  <option value="Math">Math</option>
                  <option value="Lateral">Lateral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Difficulty
                </label>
                <select
                  value={draft.difficulty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      difficulty: e.target.value as RiddleDifficulty,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Riddle Prompt
              </label>
              <textarea
                rows={3}
                value={draft.prompt}
                onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                placeholder="Write the riddle clearly..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Primary Answer
                </label>
                <input
                  type="text"
                  value={draft.primaryAnswer}
                  onChange={(e) =>
                    setDraft({ ...draft, primaryAnswer: e.target.value })
                  }
                  placeholder="e.g. A clock"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Accepted Synonyms (comma-separated)
                </label>
                <input
                  type="text"
                  value={draft.acceptedAnswersRaw}
                  onChange={(e) =>
                    setDraft({ ...draft, acceptedAnswersRaw: e.target.value })
                  }
                  placeholder="e.g. clock, watch, wristwatch, timepiece"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                />
              </div>
            </div>

            {/* Progressive Hints */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold text-slate-700">
                Progressive Hints
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-slate-500">
                    Hint 1 (Category Clue)
                  </label>
                  <input
                    type="text"
                    value={draft.hint1}
                    onChange={(e) => setDraft({ ...draft, hint1: e.target.value })}
                    placeholder="Broad conceptual nudge"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs text-slate-500">
                      Hint 2 (Letter / Structure)
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoHint2}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:text-[#312E81]"
                    >
                      <Wand2 className="h-3 w-3" aria-hidden="true" />
                      <span>Auto-fill</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draft.hint2}
                    onChange={(e) => setDraft({ ...draft, hint2: e.target.value })}
                    placeholder='e.g. 5 letters, starts with "C"'
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-500">
                    Hint 3 (Deep Clue)
                  </label>
                  <input
                    type="text"
                    value={draft.hint3}
                    onChange={(e) => setDraft({ ...draft, hint3: e.target.value })}
                    placeholder="Specific wordplay clue"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Solution Explanation
              </label>
              <textarea
                rows={2}
                value={draft.explanation}
                onChange={(e) =>
                  setDraft({ ...draft, explanation: e.target.value })
                }
                placeholder="Explain why the answer works..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
              />
            </div>

            {/* Live Answer Tester */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-700">
                Test Answer Flexibility
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Check how typos, articles (&quot;a&quot;/&quot;the&quot;), or synonyms are graded before saving.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={testInput}
                  onChange={(e) => {
                    setTestInput(e.target.value);
                    setTestResult(null);
                  }}
                  placeholder="Try a sample player guess..."
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRunTestMatch}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Test Match
                </button>
              </div>
              {testResult && (
                <p
                  className={`mt-2 text-xs font-medium ${
                    testResult.outcome === 'correct'
                      ? 'text-emerald-700'
                      : testResult.outcome === 'close'
                      ? 'text-amber-700'
                      : 'text-slate-600'
                  }`}
                >
                  Result: {testResult.outcome.toUpperCase()} — {testResult.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setEditorOpen(false);
                  setDraft(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3730A3]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Save Riddle</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mt-8 flex items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter puzzle schedule"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: 'today', label: 'Live Today' },
              { id: 'archived', label: 'Archived' },
            ] as { id: ScheduleFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Puzzle Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
              <th className="px-4 py-3.5">#</th>
              <th className="px-4 py-3.5">Release Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Category / Difficulty</th>
              <th className="px-4 py-3.5">Riddle &amp; Answer</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleRiddles.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No riddles found in this view.
                </td>
              </tr>
            ) : (
              visibleRiddles.map((r) => {
                const statusLabel =
                  r.releaseDate > todayKey
                    ? 'Scheduled'
                    : r.releaseDate === todayKey
                    ? 'Live Today'
                    : 'Archived';
                const statusColor =
                  r.releaseDate > todayKey
                    ? 'text-amber-700'
                    : r.releaseDate === todayKey
                    ? 'text-[#4338CA] font-semibold'
                    : 'text-slate-500';

                return (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-4 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                      #{r.puzzleNumber}
                    </td>
                    <td className="px-4 py-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      {formatDisplayDate(r.releaseDate)}
                    </td>
                    <td className={`px-4 py-4 text-xs whitespace-nowrap ${statusColor}`}>
                      {statusLabel}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                      {r.category} · {r.difficulty}
                    </td>
                    <td className="px-4 py-4 max-w-md">
                      <p className="line-clamp-1 font-medium text-slate-900">
                        {r.prompt}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Answer: <span className="font-medium text-slate-700">{r.primaryAnswer}</span>
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPreviewRiddle(r.id)}
                          title="Open in player"
                          aria-label={`Open puzzle #${r.puzzleNumber} in player`}
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditEditor(r)}
                          title="Edit riddle"
                          aria-label={`Edit puzzle #${r.puzzleNumber}`}
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {deleteConfirmId === r.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmId(null);
                              onDeleteRiddle(r.id);
                            }}
                            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmId(r.id);
                              window.setTimeout(() => setDeleteConfirmId(null), 3500);
                            }}
                            title="Delete riddle"
                            aria-label={`Delete puzzle #${r.puzzleNumber}`}
                            className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
