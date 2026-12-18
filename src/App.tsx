/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ArchiveBrowser } from './components/ArchiveBrowser';
import { ActiveTab, Header } from './components/Header';
import { ProfileModal } from './components/ProfileModal';
import { RiddlePlayer } from './components/RiddlePlayer';
import { StatsView } from './components/StatsView';
import { Riddle, RiddleAttempt, UserProfile } from './types/riddle';
import {
  computePlayerStats,
  getTodaysRiddle,
  loadAttempts,
  loadProfile,
  loadRiddles,
  resetRiddlesToDefault,
  saveAttempts,
  saveProfile,
  saveRiddles,
} from './utils/storage';

export default function App() {
  const [riddles, setRiddles] = useState<Riddle[]>(() => loadRiddles());
  const [attempts, setAttempts] = useState<Record<string, RiddleAttempt>>(() =>
    loadAttempts()
  );
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedRiddleId, setSelectedRiddleId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const todaysRiddle = useMemo(() => getTodaysRiddle(riddles), [riddles]);

  const activeRiddle = useMemo(() => {
    if (selectedRiddleId) {
      const found = riddles.find((r) => r.id === selectedRiddleId);
      if (found) return found;
    }
    return todaysRiddle;
  }, [riddles, selectedRiddleId, todaysRiddle]);

  const stats = useMemo(
    () => computePlayerStats(riddles, attempts),
    [riddles, attempts]
  );

  const handleUpdateAttempt = (nextAttempt: RiddleAttempt) => {
    setAttempts((prev) => {
      const updated = { ...prev, [nextAttempt.riddleId]: nextAttempt };
      saveAttempts(updated);
      return updated;
    });
  };

  const handleSaveRiddle = (saved: Riddle) => {
    setRiddles((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      const next = exists
        ? prev.map((r) => (r.id === saved.id ? saved : r))
        : [...prev, saved];
      saveRiddles(next);
      return next;
    });
  };

  const handleDeleteRiddle = (id: string) => {
    setRiddles((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRiddles(next);
      return next;
    });
    if (selectedRiddleId === id) {
      setSelectedRiddleId(null);
    }
  };

  const handleResetDefaults = () => {
    const restored = resetRiddlesToDefault();
    setRiddles(restored);
    setSelectedRiddleId(null);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    if (tab === 'today') {
      setSelectedRiddleId(null);
    }
    setActiveTab(tab);
  };

  const handleSelectArchiveRiddle = (riddleId: string) => {
    setSelectedRiddleId(riddleId);
    setActiveTab('today');
  };

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    saveProfile(nextProfile);
  };

  const handleRestoreBackup = (
    nextProfile: UserProfile,
    nextAttempts: Record<string, RiddleAttempt>
  ) => {
    setProfile(nextProfile);
    setAttempts(nextAttempts);
    saveProfile(nextProfile);
    saveAttempts(nextAttempts);
  };

  const handleClearProgress = () => {
    setAttempts({});
    saveAttempts({});
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'today' && (
          <RiddlePlayer
            riddle={activeRiddle}
            isTodaysPuzzle={activeRiddle.id === todaysRiddle.id}
            attempt={attempts[activeRiddle.id]}
            currentStreak={stats.currentStreak}
            onUpdateAttempt={handleUpdateAttempt}
            onOpenArchive={() => setActiveTab('archive')}
            onReturnToToday={() => setSelectedRiddleId(null)}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveBrowser
            riddles={riddles}
            attempts={attempts}
            onSelectRiddle={handleSelectArchiveRiddle}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            stats={stats}
            onPlayToday={() => {
              setSelectedRiddleId(null);
              setActiveTab('today');
            }}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboard
            riddles={riddles}
            onSaveRiddle={handleSaveRiddle}
            onDeleteRiddle={handleDeleteRiddle}
            onResetDefaults={handleResetDefaults}
            onPreviewRiddle={(id) => {
              setSelectedRiddleId(id);
              setActiveTab('today');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Riddlewright · Daily Brain Teasers</span>
          <div className="flex items-center gap-4">
            <span className="font-mono-tabular">
              Streak: {stats.currentStreak} day{stats.currentStreak === 1 ? '' : 's'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Signed in locally as {profile.displayName}</span>
          </div>
        </div>
      </footer>

      <ProfileModal
        isOpen={profileOpen}
        profile={profile}
        attempts={attempts}
        onClose={() => setProfileOpen(false)}
        onUpdateProfile={handleUpdateProfile}
        onRestoreBackup={handleRestoreBackup}
        onClearProgress={handleClearProgress}
      />
    </div>
  );
}
