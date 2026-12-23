import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Globe2,
  Loader2,
  Music2,
  Pause,
  Play,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SongInfo } from '../types';
import {
  fileToAudioDataUrl,
  musicPlayer,
  SONG_PRESETS,
} from '../utils/musicEngine';
import {
  COUNTRY_OPTIONS,
  CountryOption,
  CountrySongResult,
  countrySongToSongInfo,
  getCountryByCode,
  searchSongsByCountry,
} from '../utils/countrySongs';

interface SongPickerModalProps {
  title?: string;
  selectedSong?: SongInfo | null;
  accentButtonClass: string;
  onSelect: (song: SongInfo | null) => void;
  onSendSongSuggestion?: (song: SongInfo) => void;
  onClose: () => void;
}

type PickerTab = 'country' | 'library' | 'upload';

const LAST_COUNTRY_KEY = 'mitrafeed_song_country_v1';

export function SongPickerModal({
  title = 'Choose Song',
  selectedSong,
  accentButtonClass,
  onSelect,
  onSendSongSuggestion,
  onClose,
}: SongPickerModalProps) {
  const [activeTab, setActiveTab] = useState<PickerTab>('country');
  const [activePreviewKey, setActivePreviewKey] = useState<string | null>(null);

  // Country search state
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(() => {
    try {
      const saved = localStorage.getItem(LAST_COUNTRY_KEY);
      if (saved) return getCountryByCode(saved);
    } catch {
      // ignore storage errors
    }
    return getCountryByCode(selectedSong?.countryCode || 'IN');
  });
  const [showCountryMenu, setShowCountryMenu] = useState(false);
  const [countryFilter, setCountryFilter] = useState('');
  const [songQuery, setSongQuery] = useState('');
  const [activeChip, setActiveChip] = useState('Trending');
  const [results, setResults] = useState<CountrySongResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Upload state
  const [customTitle, setCustomTitle] = useState('');
  const [customArtist, setCustomArtist] = useState('');
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = musicPlayer.subscribe((key) => setActivePreviewKey(key));
    return () => {
      unsub();
      if (musicPlayer.getActiveKey()?.startsWith('picker:')) {
        musicPlayer.stop();
      }
    };
  }, []);

  // Live debounced country song search
  useEffect(() => {
    if (activeTab !== 'country') return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError('');
      try {
        const effectiveQuery =
          songQuery.trim() ||
          (activeChip === 'Trending' ? selectedCountry.defaultQuery : `${activeChip} ${selectedCountry.name}`);
        const list = await searchSongsByCountry(
          selectedCountry.code,
          effectiveQuery,
          20,
          controller.signal
        );
        setResults(list);
      } catch (err) {
        if (controller.signal.aborted) return;
        setSearchError(
          err instanceof Error
            ? 'Songs load nahi ho paye. Internet check karein ya Mitra Audio tab use karein.'
            : 'Songs load nahi ho paye.'
        );
        setResults([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, songQuery.trim() ? 360 : 80);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeTab, selectedCountry, activeChip, songQuery]);

  const filteredCountries = useMemo(() => {
    const q = countryFilter.trim().toLowerCase();
    if (!q) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.quickChips.some((chip) => chip.toLowerCase().includes(q))
    );
  }, [countryFilter]);

  const handleChooseCountry = (country: CountryOption) => {
    setSelectedCountry(country);
    setActiveChip('Trending');
    setSongQuery('');
    setShowCountryMenu(false);
    setCountryFilter('');
    try {
      localStorage.setItem(LAST_COUNTRY_KEY, country.code);
    } catch {
      // ignore
    }
  };

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await fileToAudioDataUrl(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 40) || 'My Song';
      const nextSong: SongInfo = {
        title: customTitle.trim() || cleanName,
        artist: customArtist.trim() || 'Uploaded Audio',
        customAudioUrl: dataUrl,
        isCustom: true,
      };
      musicPlayer.play('picker:custom', nextSong, dataUrl);
      onSelect(nextSong);
      onClose();
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not read audio file. Please pick an MP3 or M4A song.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md h-[86dvh] sm:h-[640px] max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden animate-sheet-in">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Music2 className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">{title}</h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {selectedSong && (
              <button
                type="button"
                onClick={() => {
                  onSelect(null);
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close song picker"
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-white/5">
            {([
              { id: 'country', label: 'World Songs', icon: Globe2 },
              { id: 'library', label: 'Mitra Audio', icon: Music2 },
              { id: 'upload', label: 'Upload MP3', icon: Upload },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setShowCountryMenu(false);
                  }}
                  className={`min-h-[36px] rounded-xl text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 space-y-3">
          {activeTab === 'country' && (
            <>
              {/* Country selector + Song search bar */}
              <div className="space-y-2 sticky top-0 z-10 bg-white dark:bg-slate-950 pt-1 pb-1.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCountryMenu((v) => !v)}
                    className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
                  >
                    <span className="text-base leading-none">{selectedCountry.flag}</span>
                    <span className="max-w-[92px] truncate">{selectedCountry.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={songQuery}
                      onChange={(e) => setSongQuery(e.target.value)}
                      placeholder={`Search song in ${selectedCountry.name}...`}
                      className="w-full h-10 pl-9 pr-8 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />
                    {songQuery && (
                      <button
                        type="button"
                        onClick={() => setSongQuery('')}
                        aria-label="Clear song search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline searchable Country Picker */}
                {showCountryMenu && (
                  <div className="rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-xl p-2.5 space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={countryFilter}
                        onChange={(e) => setCountryFilter(e.target.value)}
                        placeholder="Country search karein (India, Pakistan, Korea, Dubai...)"
                        className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-100 dark:bg-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                        autoFocus
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1 max-h-52 overflow-y-auto pr-0.5">
                      {filteredCountries.map((c) => {
                        const isCurrent = c.code === selectedCountry.code;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => handleChooseCountry(c)}
                            className={`px-2.5 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-colors ${
                              isCurrent
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold'
                                : 'hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <span className="text-base leading-none shrink-0">{c.flag}</span>
                            <span className="truncate">{c.name}</span>
                          </button>
                        );
                      })}
                      {filteredCountries.length === 0 && (
                        <p className="col-span-2 text-center text-xs text-slate-500 py-4">
                          Koi country nahi mila
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Quick language / genre chips for selected country */}
                {!showCountryMenu && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {selectedCountry.quickChips.map((chip) => {
                      const active = !songQuery.trim() && activeChip === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setSongQuery('');
                            setActiveChip(chip);
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Search status / Results */}
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                  <p className="text-xs font-medium">
                    {selectedCountry.flag} {selectedCountry.name} ke songs dhundh rahe hain...
                  </p>
                </div>
              ) : searchError ? (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center space-y-2">
                  <p className="text-xs text-rose-600 dark:text-rose-300">{searchError}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('library')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${accentButtonClass}`}
                  >
                    Open Mitra Audio
                  </button>
                </div>
              ) : results.length === 0 ? (
                <div className="py-12 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Koi song nahi mila
                  </p>
                  <p className="text-xs text-slate-500">
                    Dusra song naam, singer, ya country try karein.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-500 px-1">
                    {selectedCountry.flag} {selectedCountry.name} · {results.length} playable songs (30s preview)
                  </p>
                  {results.map((item) => {
                    const previewKey = `picker:world:${item.id}`;
                    const isPlaying = activePreviewKey === previewKey;
                    const songInfo = countrySongToSongInfo(item);
                    const isSelected =
                      selectedSong?.previewUrl === item.previewUrl ||
                      (selectedSong?.title === item.title &&
                        selectedSong?.countryCode === item.countryCode);

                    return (
                      <div
                        key={item.id}
                        className={`p-2 rounded-2xl border flex items-center gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-amber-500/10 border-amber-500/50'
                            : 'bg-slate-50 dark:bg-white/5 border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => musicPlayer.toggle(previewKey, songInfo, item.previewUrl)}
                          aria-label={isPlaying ? `Pause ${item.title}` : `Preview ${item.title}`}
                          className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-slate-900 active:scale-95 transition-transform"
                        >
                          {item.artworkUrl ? (
                            <img
                              src={item.artworkUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-500 to-rose-500 text-white">
                              <Music2 className="w-5 h-5" />
                            </div>
                          )}
                          <span
                            className={`absolute inset-0 flex items-center justify-center transition-colors ${
                              isPlaying ? 'bg-amber-500/70 text-slate-950' : 'bg-black/35 text-white'
                            }`}
                          >
                            {isPlaying ? (
                              <Pause className="w-5 h-5 fill-current" />
                            ) : (
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            )}
                          </span>
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.artist}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {item.countryFlag} {item.genre}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {onSendSongSuggestion && (
                            <button
                              type="button"
                              onClick={() => {
                                onSendSongSuggestion(songInfo);
                                onClose();
                              }}
                              title="Send this song to ID owner"
                              className="min-h-[34px] px-2 rounded-xl bg-slate-200/80 dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(songInfo);
                              onClose();
                            }}
                            className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold ${
                              isSelected ? 'bg-emerald-600 text-white' : accentButtonClass
                            }`}
                          >
                            {isSelected ? 'Added' : 'Use'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'library' && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                Built-in offline tunes (always ready)
              </p>
              {SONG_PRESETS.map((preset) => {
                const previewKey = `picker:${preset.id}`;
                const isPlaying = activePreviewKey === previewKey;
                const isSelected = selectedSong?.presetId === preset.id;
                const songInfo: SongInfo = {
                  presetId: preset.id,
                  title: preset.title,
                  artist: preset.artist,
                };

                return (
                  <div
                    key={preset.id}
                    className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2.5 transition-colors ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/50'
                        : 'bg-slate-50 dark:bg-white/5 border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => musicPlayer.toggle(previewKey, songInfo)}
                      aria-label={isPlaying ? `Pause ${preset.title}` : `Preview ${preset.title}`}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-90 ${
                        isPlaying
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {preset.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {preset.artist} · {preset.mood}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onSendSongSuggestion && (
                        <button
                          type="button"
                          onClick={() => {
                            onSendSongSuggestion(songInfo);
                            onClose();
                          }}
                          title="Send this song to ID owner"
                          className="min-h-[34px] px-2.5 rounded-xl bg-slate-200/80 dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          Send
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(songInfo);
                          onClose();
                        }}
                        className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold ${
                          isSelected ? 'bg-emerald-600 text-white' : accentButtonClass
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Use'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="pt-2 space-y-3">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Phone se apna song upload karein
                </p>
                <p className="text-xs text-slate-500">
                  MP3, M4A, WAV ya OGG file chunein (max 15MB).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    maxLength={40}
                    placeholder="Song name (optional)"
                    className="h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={customArtist}
                    onChange={(e) => setCustomArtist(e.target.value)}
                    maxLength={32}
                    placeholder="Singer / Artist"
                    className="h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleUploadAudio}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={`w-full min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 ${accentButtonClass}`}
                >
                  <Upload className="w-4 h-4" />
                  Upload Song from Phone
                </button>
                {uploadError && <p className="text-xs text-rose-500">{uploadError}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
