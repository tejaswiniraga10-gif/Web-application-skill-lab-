import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Trash2, Upload, X } from 'lucide-react';
import { RiddleAttempt, UserProfile } from '../types/riddle';
import { exportBackupPayload, parseBackupPayload } from '../utils/storage';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  attempts: Record<string, RiddleAttempt>;
  onClose: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onRestoreBackup: (
    profile: UserProfile,
    attempts: Record<string, RiddleAttempt>
  ) => void;
  onClearProgress: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  attempts,
  onClose,
  onUpdateProfile,
  onRestoreBackup,
  onClearProgress,
}) => {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [importText, setImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setNameInput(profile.displayName);
    setStatusMessage(null);
    setConfirmClear(false);
  }, [profile.displayName, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onUpdateProfile({ ...profile, displayName: trimmed.slice(0, 40) });
    setStatusMessage({ type: 'success', text: 'Display name updated.' });
  };

  const handleDownloadBackup = () => {
    const json = exportBackupPayload(profile, attempts);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `riddlewright-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyBackup = async () => {
    const json = exportBackupPayload(profile, attempts);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedBackup(true);
      window.setTimeout(() => setCopiedBackup(false), 2000);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Clipboard access blocked. Use Download Backup instead.',
      });
    }
  };

  const handleImportSubmit = () => {
    const parsed = parseBackupPayload(importText);
    if (!parsed) {
      setStatusMessage({
        type: 'error',
        text: 'Invalid backup file. Paste valid Riddlewright JSON.',
      });
      return;
    }
    onRestoreBackup(parsed.profile, parsed.attempts);
    setImportText('');
    setStatusMessage({
      type: 'success',
      text: 'Progress and streak restored.',
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBackupPayload(content);
      if (!parsed) {
        setStatusMessage({
          type: 'error',
          text: 'Could not read that backup file.',
        });
        return;
      }
      onRestoreBackup(parsed.profile, parsed.attempts);
      setStatusMessage({
        type: 'success',
        text: 'Backup file restored successfully.',
      });
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2
              id="profile-modal-title"
              className="font-display text-xl font-semibold text-slate-900"
            >
              Player Profile &amp; Backup
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your streak and puzzle history save automatically in this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {statusMessage && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                statusMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Display Name */}
          <form onSubmit={handleSaveName} className="space-y-2">
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Display Name
            </label>
            <div className="flex gap-2">
              <input
                id="profile-display-name"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#4338CA] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
              >
                Save Name
              </button>
            </div>
          </form>

          {/* Cross-device transfer */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-700">
                Transfer Streak Between Devices
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Export your local save as JSON to move your streak and solved archive to another browser or device.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Backup</span>
              </button>
              <button
                type="button"
                onClick={handleCopyBackup}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedBackup ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload File</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="pt-2">
              <textarea
                rows={3}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Or paste exported backup JSON here..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-800 focus:border-[#4338CA] focus:outline-none"
              />
              {importText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="mt-2 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Restore Pasted Backup
                </button>
              )}
            </div>
          </div>

          {/* Danger Zone */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              Clear all solved puzzles and streaks
            </span>
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  window.setTimeout(() => setConfirmClear(false), 3500);
                  return;
                }
                setConfirmClear(false);
                onClearProgress();
                setStatusMessage({
                  type: 'success',
                  text: 'Local player progress cleared.',
                });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                confirmClear
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'text-rose-600 hover:bg-rose-50'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{confirmClear ? 'Confirm Clear All' : 'Reset Progress'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
