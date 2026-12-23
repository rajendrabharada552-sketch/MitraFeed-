import { useEffect, useState } from 'react';
import { Bell, BellRing, Clock, Film, Users, X } from 'lucide-react';

export interface ReelReminderSettings {
  enabled: boolean;
  timeHHMM: string;
  message: string;
  remindFollowers: boolean;
  lastDismissedDate: string;
}

export const REEL_REMINDER_STORAGE_KEY = 'mitrafeed_reel_reminder_v1';

export const DEFAULT_REEL_REMINDER: ReelReminderSettings = {
  enabled: true,
  timeHHMM: '18:30',
  message: 'Reels chadhane ka samay ho gaya hai!',
  remindFollowers: true,
  lastDismissedDate: '',
};

export function loadReelReminder(): ReelReminderSettings {
  try {
    const raw = localStorage.getItem(REEL_REMINDER_STORAGE_KEY);
    if (!raw) return DEFAULT_REEL_REMINDER;
    return { ...DEFAULT_REEL_REMINDER, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_REEL_REMINDER;
  }
}

export function saveReelReminder(next: ReelReminderSettings): void {
  try {
    localStorage.setItem(REEL_REMINDER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime12h(date: Date, includeSeconds = false): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: true,
  });
}

export function formatHHMM12h(hhmm: string): string {
  const [hStr, mStr] = (hhmm || '18:30').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const dt = new Date();
  dt.setHours(h, m, 0, 0);
  return formatTime12h(dt, false);
}

export function getReminderCountdownText(now: Date, timeHHMM: string): {
  isDue: boolean;
  label: string;
} {
  const [hStr, mStr] = (timeHHMM || '18:30').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return { isDue: false, label: 'Set a valid time' };
  }
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { isDue: true, label: 'Samay ho gaya hai — upload now!' };
  }
  const totalMins = Math.ceil(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return { isDue: false, label: `${mins} min baaki` };
  if (mins === 0) return { isDue: false, label: `${hrs}h baaki` };
  return { isDue: false, label: `${hrs}h ${mins}m baaki` };
}

interface ReelReminderModalProps {
  settings: ReelReminderSettings;
  accentButtonClass: string;
  onChange: (next: ReelReminderSettings) => void;
  onUploadReelNow: () => void;
  onNotifyFollowers: (msg: string) => void;
  onClose: () => void;
}

const QUICK_TIMES = [
  { label: '9:00 AM', value: '09:00' },
  { label: '1:00 PM', value: '13:00' },
  { label: '6:30 PM', value: '18:30' },
  { label: '9:00 PM', value: '21:00' },
];

export function ReelReminderModal({
  settings,
  accentButtonClass,
  onChange,
  onUploadReelNow,
  onNotifyFollowers,
  onClose,
}: ReelReminderModalProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = getReminderCountdownText(now, settings.timeHHMM);

  const handleEnableNotifications = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden animate-sheet-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Reel Time &amp; Reminder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder settings"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82dvh] overflow-y-auto">
          {/* Live Clock Display */}
          <div className="rounded-2xl bg-slate-950 text-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Live Time
              </p>
              <p className="text-2xl font-bold tabular-nums tracking-tight mt-0.5">
                {formatTime12h(now, true)}
              </p>
              <p className="text-xs text-white/65 mt-0.5">
                {now.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span
                className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  settings.enabled && countdown.isDue
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/15 text-white'
                }`}
              >
                {settings.enabled ? countdown.label : 'Paused'}
              </span>
              {settings.enabled && (
                <p className="text-[11px] text-white/60 mt-1">
                  Target: {formatHHMM12h(settings.timeHHMM)}
                </p>
              )}
            </div>
          </div>

          {/* Daily Reminder Toggle */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-slate-500" />
                Daily Reel Upload Reminder
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Samay hone par yaad dilayega ki Reel upload karni hai
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              onClick={() => {
                const next = { ...settings, enabled: !settings.enabled };
                onChange(next);
                if (next.enabled) handleEnableNotifications();
              }}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                settings.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Time Picker + Quick presets */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Reel upload time chunein
            </label>
            <input
              type="time"
              value={settings.timeHHMM}
              onChange={(e) =>
                onChange({
                  ...settings,
                  timeHHMM: e.target.value,
                  lastDismissedDate: '',
                })
              }
              className="w-full h-11 px-4 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {QUICK_TIMES.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      timeHHMM: preset.value,
                      enabled: true,
                      lastDismissedDate: '',
                    })
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    settings.timeHHMM === preset.value
                      ? accentButtonClass
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reminder Message */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Yaad dilane wala message
            </label>
            <input
              type="text"
              value={settings.message}
              maxLength={100}
              onChange={(e) => onChange({ ...settings, message: e.target.value })}
              placeholder="Reels chadhane ka samay ho gaya hai!"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* Remind Followers Toggle */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-500" />
                Aage walon ko bhi yaad dilayein
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Followers ko agla Reel upload time badge dikhega
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.remindFollowers}
              onClick={() =>
                onChange({ ...settings, remindFollowers: !settings.remindFollowers })
              }
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                settings.remindFollowers ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.remindFollowers ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onNotifyFollowers(
                  `${settings.message || 'Reels chadhane ka samay ho gaya hai!'} (${formatHHMM12h(settings.timeHHMM)})`
                );
                onClose();
              }}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center gap-1.5"
            >
              <BellRing className="w-4 h-4" />
              Remind Everyone Now
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onUploadReelNow();
              }}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${accentButtonClass}`}
            >
              <Film className="w-4 h-4" />
              Upload Reel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
