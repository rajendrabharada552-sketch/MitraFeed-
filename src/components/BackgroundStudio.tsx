import { useRef } from 'react';
import { Check, Moon, RotateCcw, Sun, Upload, Wallpaper } from 'lucide-react';
import { AccentColorKey, GbPreferences, LIMITS } from '../types';
import { ACCENT_OPTIONS, BACKGROUND_PRESETS, DEFAULT_PREFERENCES } from '../data/presets';

interface BackgroundStudioProps {
  preferences: GbPreferences;
  customBgUrl: string | null;
  customChatBgUrl: string | null;
  onChangePreferences: (next: Partial<GbPreferences>) => void;
  onUploadCustomBg: (file: File) => void;
  onUploadCustomChatBg: (file: File) => void;
}

export function BackgroundStudio({
  preferences,
  customBgUrl,
  customChatBgUrl,
  onChangePreferences,
  onUploadCustomBg,
  onUploadCustomChatBg,
}: BackgroundStudioProps) {
  const mainFileRef = useRef<HTMLInputElement>(null);
  const chatFileRef = useRef<HTMLInputElement>(null);

  const toggleItems: {
    key: keyof Pick<
      GbPreferences,
      'hideSeenReceipts' | 'hideTypingIndicator' | 'ghostStoryView' | 'showDownloadButton' | 'doubleTapLike'
    >;
    title: string;
    description: string;
  }[] = [
    {
      key: 'hideSeenReceipts',
      title: 'Hide seen receipts',
      description: 'Keep messages quiet without showing read ticks inside chats.',
    },
    {
      key: 'hideTypingIndicator',
      title: 'Hide typing status',
      description: 'Turn off live typing indicators while writing replies.',
    },
    {
      key: 'ghostStoryView',
      title: 'Ghost story view',
      description: 'Watch stories privately without marking them as viewed.',
    },
    {
      key: 'showDownloadButton',
      title: 'Photo download buttons',
      description: 'Show download icons only on your own posts or where the owner allows downloads.',
    },
    {
      key: 'doubleTapLike',
      title: 'Double-tap heart burst',
      description: 'Double-tap any photo in the feed to like it immediately.',
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Intro heading */}
      <div className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Photo Background Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            Customize the full-screen MitraFeed photo background, frosted glass depth, chat wallpaper, and privacy controls.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChangePreferences(DEFAULT_PREFERENCES)}
          className="min-h-[44px] px-4 rounded-xl border border-slate-900/15 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset defaults
        </button>
      </div>

      {/* Main app photo background picker */}
      <section className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              App Photo Background
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Choose a photo scene or upload any picture from your phone or computer.
            </p>
          </div>
          <div>
            <input
              ref={mainFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadCustomBg(file);
              }}
            />
            <button
              type="button"
              onClick={() => mainFileRef.current?.click()}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${ACCENT_OPTIONS[preferences.accentColor].buttonClass}`}
            >
              <Upload className="w-4 h-4" />
              Upload My Photo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BACKGROUND_PRESETS.map((preset) => {
            const isSelected = preferences.bgPresetId === preset.id;
            const thumbUrl = preset.isCustom ? customBgUrl : preset.imageUrl;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (preset.isCustom && !customBgUrl) {
                    mainFileRef.current?.click();
                    return;
                  }
                  onChangePreferences({ bgPresetId: preset.id });
                }}
                className={`group relative aspect-[3/4] rounded-2xl overflow-hidden text-left border-2 transition-all ${
                  isSelected
                    ? ACCENT_OPTIONS[preferences.accentColor].ring + ' border-white dark:border-white shadow-lg scale-[0.99]'
                    : 'border-slate-900/10 dark:border-white/10 hover:border-slate-900/30 dark:hover:border-white/30'
                }`}
              >
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : preset.gradient ? (
                  <div className="w-full h-full" style={{ background: preset.gradient }} />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-900/10 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                    <Wallpaper className="w-6 h-6" />
                    <span className="text-xs font-medium">Pick Photo</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                {isSelected && (
                  <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-md">
                    <Check className="w-4 h-4" />
                  </div>
                )}
                <div className="absolute inset-x-3 bottom-3">
                  <p className="text-xs font-semibold text-white truncate">{preset.label}</p>
                  <p className="text-[11px] text-white/75 truncate">{preset.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Sliders + Theme + Accent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Glass & Photo Tuning
          </h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-700 dark:text-slate-300">Background Blur</span>
              <span className="text-slate-900 dark:text-white tabular-nums">{preferences.bgBlur}px</span>
            </div>
            <input
              type="range"
              min={LIMITS.BG_BLUR_MIN}
              max={LIMITS.BG_BLUR_MAX}
              value={preferences.bgBlur}
              onChange={(e) => onChangePreferences({ bgBlur: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-700 dark:text-slate-300">Background Darkness</span>
              <span className="text-slate-900 dark:text-white tabular-nums">{preferences.bgDim}%</span>
            </div>
            <input
              type="range"
              min={LIMITS.BG_DIM_MIN}
              max={LIMITS.BG_DIM_MAX}
              value={preferences.bgDim}
              onChange={(e) => onChangePreferences({ bgDim: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-700 dark:text-slate-300">Card Glass Opacity</span>
              <span className="text-slate-900 dark:text-white tabular-nums">{preferences.cardOpacity}%</span>
            </div>
            <input
              type="range"
              min={LIMITS.CARD_OPACITY_MIN}
              max={LIMITS.CARD_OPACITY_MAX}
              value={preferences.cardOpacity}
              onChange={(e) => onChangePreferences({ cardOpacity: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </section>

        <section className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Appearance & Accent
          </h2>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Glass Mode</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangePreferences({ themeMode: 'dark' })}
                className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors ${
                  preferences.themeMode === 'dark'
                    ? 'bg-slate-900 text-white border-white/25'
                    : 'bg-slate-900/5 text-slate-700 border-slate-900/10'
                }`}
              >
                <Moon className="w-4 h-4" />
                Dark Glass
              </button>
              <button
                type="button"
                onClick={() => onChangePreferences({ themeMode: 'light' })}
                className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors ${
                  preferences.themeMode === 'light'
                    ? 'bg-white text-slate-950 border-slate-900/20 shadow-sm'
                    : 'bg-white/10 text-slate-200 border-white/10'
                }`}
              >
                <Sun className="w-4 h-4" />
                Light Glass
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Accent Color</p>
            <div className="grid grid-cols-5 gap-2">
              {(Object.keys(ACCENT_OPTIONS) as AccentColorKey[]).map((key) => {
                const option = ACCENT_OPTIONS[key];
                const active = preferences.accentColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangePreferences({ accentColor: key })}
                    className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-1 border text-[11px] font-medium transition-all ${
                      active
                        ? 'border-slate-900 dark:border-white bg-slate-900/10 dark:bg-white/15 text-slate-950 dark:text-white'
                        : 'border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: option.hex }}
                    />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Separate Chat Wallpaper */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Chat Wallpaper</p>
              <input
                ref={chatFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCustomChatBg(file);
                }}
              />
              <button
                type="button"
                onClick={() => chatFileRef.current?.click()}
                className="text-xs font-medium underline underline-offset-2 text-slate-700 dark:text-slate-300"
              >
                Upload chat photo
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {BACKGROUND_PRESETS.slice(0, 7).map((preset) => {
                const thumb = preset.isCustom ? customChatBgUrl : preset.imageUrl;
                const active = preferences.chatBgPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (preset.isCustom && !customChatBgUrl) {
                        chatFileRef.current?.click();
                        return;
                      }
                      onChangePreferences({ chatBgPresetId: preset.id });
                    }}
                    className={`w-12 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      active ? 'border-amber-500 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    title={`Chat wallpaper: ${preset.label}`}
                  >
                    {thumb ? (
                      <img src={thumb} alt={preset.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-900/20 dark:bg-white/10">
                        <Upload className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* MitraFeed Privacy Settings */}
      <section className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-6 space-y-2">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white pb-2">
          MitraFeed Privacy & Controls
        </h2>
        <div className="divide-y divide-slate-900/10 dark:divide-white/10">
          {toggleItems.map((item) => {
            const enabled = preferences[item.key];
            return (
              <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onChangePreferences({ [item.key]: !enabled })}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                    enabled ? 'bg-amber-500' : 'bg-slate-400/40 dark:bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
