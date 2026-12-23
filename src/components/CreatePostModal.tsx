import { useMemo, useRef, useState } from 'react';
import { AtSign, Camera, Film, Layers, Music2, Plus, Search, Trash2, Upload, Wand2, X } from 'lucide-react';
import { DirectoryPerson, FilterName, LIMITS, PostCategory, SongInfo } from '../types';
import {
  ASSETS,
  FILTER_CATEGORIES,
  FILTER_OPTIONS,
  FilterCategory,
  getFilterClass,
} from '../data/presets';
import {
  fileToCompressedDataUrl,
  fileToVideoDataUrl,
  isVideoMediaUrl,
} from '../utils/localMedia';
import { SONG_PRESETS } from '../utils/musicEngine';
import { SongPickerModal } from './SongPickerModal';
import { MediaEditorModal } from './MediaEditorModal';
import { SelfieCameraModal } from './SelfieCameraModal';
import {
  createInitialEditorState,
  EditorDraft,
  EditorState,
  loadEditorDrafts,
  saveEditorDrafts,
} from './editor/editorTypes';

interface CreatePostModalProps {
  accentButtonClass: string;
  creatorDirectory: DirectoryPerson[];
  initialMediaType?: 'photo' | 'reel' | 'story';
  onClose: () => void;
  onPublish: (payload: {
    caption: string;
    location: string;
    filterName: FilterName;
    category: PostCategory;
    mediaType: 'photo' | 'reel' | 'story';
    visibility: 'public' | 'private';
    allowDownload: boolean;
    taggedUsers: string[];
    song: SongInfo | null;
    mediaUrl: string;
    isLocalUpload: boolean;
  }) => Promise<void>;
}

const SAMPLE_PHOTOS = [
  { label: 'Jaipur Arch', url: ASSETS.heritageArch },
  { label: 'Mountain Pass', url: ASSETS.mountainPass },
  { label: 'Morning Café', url: ASSETS.morningEspresso },
  { label: 'Monsoon Lights', url: ASSETS.monsoonBokeh },
  { label: 'Rooftop Dusk', url: ASSETS.creatorDusk },
  { label: 'Twilight Lake', url: ASSETS.twilightLake },
];

const CATEGORIES: PostCategory[] = [
  'Travel',
  'Architecture',
  'Coffee',
  'Portraits',
  'Lifestyle',
  'Community Help',
];

export function CreatePostModal({
  accentButtonClass,
  creatorDirectory,
  initialMediaType = 'photo',
  onClose,
  onPublish,
}: CreatePostModalProps) {
  const [selectedUrl, setSelectedUrl] = useState<string>(ASSETS.twilightLake);
  const [isLocalUpload, setIsLocalUpload] = useState(false);
  const [filterName, setFilterName] = useState<FilterName>('Normal');
  const [category, setCategory] = useState<PostCategory>('Travel');
  const [mediaType, setMediaType] = useState<'photo' | 'reel' | 'story'>(initialMediaType);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [allowDownload, setAllowDownload] = useState(false);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [tagQuery, setTagQuery] = useState('');
  const [taggedUsers, setTaggedUsers] = useState<string[]>([]);
  const [selectedSong, setSelectedSong] = useState<SongInfo | null>({
    presetId: SONG_PRESETS[0].id,
    title: SONG_PRESETS[0].title,
    artist: SONG_PRESETS[0].artist,
  });
  const [showSongPicker, setShowSongPicker] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showSelfieCam, setShowSelfieCam] = useState(false);
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('All');
  const [editorStateSnapshot, setEditorStateSnapshot] = useState<EditorState | null>(null);
  const [drafts, setDrafts] = useState<EditorDraft[]>(loadEditorDrafts);
  const [carouselSlides, setCarouselSlides] = useState<string[]>([]);
  const [editBadgeText, setEditBadgeText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanTagQuery = tagQuery.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 32);

  const matchedCreators = useMemo(() => {
    const q = cleanTagQuery.toLowerCase();
    return creatorDirectory
      .filter((person) => {
        if (!q) return true;
        return (
          person.username.toLowerCase().includes(q) ||
          person.displayName.toLowerCase().includes(q)
        );
      })
      .slice(0, 5);
  }, [creatorDirectory, cleanTagQuery]);

  const toggleTag = (handle: string) => {
    const normalized = handle.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 32);
    if (!normalized) return;
    setTaggedUsers((prev) =>
      prev.includes(normalized) ? prev.filter((u) => u !== normalized) : [...prev, normalized]
    );
  };

  const addCustomTag = () => {
    if (!cleanTagQuery) return;
    if (!taggedUsers.includes(cleanTagQuery)) {
      setTaggedUsers((prev) => [...prev, cleanTagQuery]);
    }
    setTagQuery('');
  };

  const insertMentionIntoCaption = (handle: string) => {
    const token = `@${handle}`;
    setCaption((prev) => (prev.includes(token) ? prev : `${prev ? `${prev.trim()} ` : ''}${token} `));
  };

  const isSelectedVideo = isVideoMediaUrl(selectedUrl);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (file.type.startsWith('video/')) {
      try {
        const videoUrl = await fileToVideoDataUrl(file);
        setSelectedUrl(videoUrl);
        setIsLocalUpload(true);
        if (mediaType === 'photo') {
          setMediaType('reel');
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Could not read that video file. Please pick an MP4 or WebM video under 25MB.'
        );
      }
      return;
    }
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1400, 0.84);
      setSelectedUrl(dataUrl);
      setIsLocalUpload(true);
    } catch {
      setErrorMsg('Could not read that image file. Please choose a JPG or PNG photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUrl) {
      setErrorMsg('Choose or upload a photo first.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onPublish({
        caption: caption.trim().slice(0, LIMITS.CAPTION_MAX),
        location: location.trim().slice(0, LIMITS.LOCATION_MAX),
        filterName,
        category,
        mediaType,
        visibility,
        allowDownload,
        taggedUsers,
        song: selectedSong,
        mediaUrl: selectedUrl,
        isLocalUpload,
      });
      onClose();
    } catch {
      setErrorMsg('Could not publish right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-6">
      <div className="animate-sheet-in gb-glass-strong w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-900/10 dark:border-white/15 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-slate-900/10 dark:border-white/10 gb-glass-strong">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {mediaType === 'story' ? 'Add to Your Story' : 'Create New Post'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create post modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Preview & picker */}
          <div className="space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900 border border-slate-900/10 dark:border-white/10">
              {isSelectedVideo ? (
                <video
                  src={selectedUrl}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  controlsList="nodownload"
                  className={`w-full h-full object-cover ${getFilterClass(filterName)}`}
                />
              ) : (
                <img
                  src={selectedUrl}
                  alt="Post preview"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${getFilterClass(filterName)}`}
                />
              )}
              {isSelectedVideo && (
                <span className="absolute left-2.5 top-2.5 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-[10px] font-semibold text-white inline-flex items-center gap-1">
                  <Film className="w-3 h-3" />
                  Video
                </span>
              )}
              {carouselSlides.length > 1 && (
                <span className="absolute right-2.5 top-2.5 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-[10px] font-semibold text-white inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  {carouselSlides.length} Slides
                </span>
              )}
              {editBadgeText && (
                <span className="absolute left-2.5 bottom-2.5 px-2 py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[10px] font-bold shadow">
                  {editBadgeText}
                </span>
              )}
              {taggedUsers.length > 0 && (
                <div className="absolute right-2.5 bottom-2.5 flex flex-wrap justify-end gap-1 max-w-[85%]">
                  {taggedUsers.map((handle) => (
                    <span
                      key={handle}
                      className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-[11px] font-semibold text-white"
                    >
                      @{handle}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={mediaType === 'photo' ? 'image/*' : 'video/*,image/*'}
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 min-h-[44px] px-2.5 rounded-xl border border-slate-900/15 dark:border-white/15 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  {mediaType === 'reel'
                    ? 'Video'
                    : mediaType === 'story'
                      ? 'Upload'
                      : 'Photo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSelfieCam(true)}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform shrink-0"
                >
                  <Camera className="w-4 h-4" />
                  Selfie Cam
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditor(true)}
                  className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform shrink-0"
                >
                  <Wand2 className="w-4 h-4" />
                  Edit Studio
                </button>
              </div>
              {mediaType === 'reel' && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Reel mein MP4/WebM video (max 25MB) ya cover photo upload karke{' '}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    Edit Studio
                  </strong>{' '}
                  mein trim, speed, beat sync &amp; AI auto-edit karein.
                </p>
              )}

              {/* Saved Drafts bar */}
              {drafts.length > 0 && (
                <div className="pt-1 space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Saved Drafts ({drafts.length})
                  </p>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {drafts.map((dr) => (
                      <div
                        key={dr.id}
                        className="inline-flex items-center rounded-full bg-slate-900/8 dark:bg-white/10 border border-slate-900/10 dark:border-white/10 pl-2.5 pr-1 py-1 gap-1.5 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMediaType(dr.mediaType);
                            setCaption(dr.caption);
                            setSelectedUrl(dr.state.slides[0] || selectedUrl);
                            setFilterName(dr.state.filterName);
                            setSelectedSong(dr.state.song);
                            setCarouselSlides(dr.state.slides);
                            setEditorStateSnapshot(dr.state);
                            setShowEditor(true);
                          }}
                          className="text-[11px] font-semibold text-slate-800 dark:text-white whitespace-nowrap"
                        >
                          {dr.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = drafts.filter((d) => d.id !== dr.id);
                            setDrafts(next);
                            saveEditorDrafts(next);
                          }}
                          aria-label="Delete draft"
                          className="w-5 h-5 rounded-full flex items-center justify-center text-slate-500 hover:text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Or pick a gallery photo
              </p>
              <div className="grid grid-cols-6 gap-2">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setSelectedUrl(sample.url);
                      setIsLocalUpload(false);
                    }}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      selectedUrl === sample.url && !isLocalUpload
                        ? 'border-amber-500'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={sample.url}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Filters ({FILTER_OPTIONS.length})
                </p>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {FILTER_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
                        filterCategory === cat
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                          : 'bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {FILTER_OPTIONS.filter(
                  (f) => filterCategory === 'All' || f.category === filterCategory || f.name === 'Normal'
                ).map((f) => {
                  const selected = filterName === f.name;
                  return (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => setFilterName(f.name)}
                      className="flex flex-col items-center gap-1 shrink-0 active:scale-95 transition-transform"
                    >
                      <div
                        className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-colors ${
                          selected
                            ? 'border-amber-500 shadow-sm'
                            : 'border-slate-900/10 dark:border-white/15 opacity-85'
                        }`}
                      >
                        {isSelectedVideo ? (
                          <img
                            src={ASSETS.creatorDusk}
                            alt={f.name}
                            className={`w-full h-full object-cover ${getFilterClass(f.name)}`}
                          />
                        ) : (
                          <img
                            src={selectedUrl}
                            alt={f.name}
                            className={`w-full h-full object-cover ${getFilterClass(f.name)}`}
                          />
                        )}
                      </div>
                      <span
                        className={`text-[10px] whitespace-nowrap ${
                          selected
                            ? 'font-bold text-amber-600 dark:text-amber-400'
                            : 'font-medium text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Metadata + Tag/Mention ID Search */}
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Format
              </label>
              <div className="flex gap-1 p-1 rounded-xl bg-slate-900/5 dark:bg-white/5">
                {(['photo', 'reel', 'story'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMediaType(type)}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      mediaType === type
                        ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Song / Music picker for Photo, Reel, and Story */}
            <div className="flex items-center justify-between gap-2.5 py-2.5 px-3 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Music2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {selectedSong ? selectedSong.title : 'Add a Song / Music'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {selectedSong
                      ? `${selectedSong.artist}${selectedSong.isCustom ? ' · Custom audio' : ''}`
                      : 'Pick from library or upload MP3'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSongPicker(true)}
                className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-900 dark:text-white shrink-0"
              >
                {selectedSong ? 'Change' : 'Add'}
              </button>
            </div>

            {/* Tag & Mention ID Search */}
            <div className="space-y-2 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 p-3">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                <AtSign className="w-3.5 h-3.5" />
                Tag &amp; Mention IDs (MitraFeed / Instagram)
              </label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={tagQuery}
                    onChange={(e) => setTagQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    placeholder="Search ID or type @username..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-900/10 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                {cleanTagQuery && (
                  <button
                    type="button"
                    onClick={addCustomTag}
                    className={`h-9 px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${accentButtonClass}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    @{cleanTagQuery}
                  </button>
                )}
              </div>

              {taggedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {taggedUsers.map((handle) => (
                    <button
                      key={handle}
                      type="button"
                      onClick={() => toggleTag(handle)}
                      className="px-2.5 py-1 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      @{handle}
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                {matchedCreators.map((person) => {
                  const selected = taggedUsers.includes(person.username);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between gap-2 py-1 px-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/5"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTag(person.username)}
                        className="flex items-center gap-2 min-w-0 text-left flex-1"
                      >
                        <img
                          src={person.avatarUrl}
                          alt={person.displayName}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                            @{person.username}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{person.displayName}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => insertMentionIntoCaption(person.username)}
                          className="px-2 py-1 rounded-md text-[10px] font-medium bg-slate-900/10 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                        >
                          +@
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTag(person.username)}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold ${
                            selected
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-900/10 dark:bg-white/10 text-slate-800 dark:text-white'
                          }`}
                        >
                          {selected ? 'Tagged' : 'Tag'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Caption
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={3}
                maxLength={LIMITS.CAPTION_MAX}
                placeholder="Write a caption and @mention anyone..."
                className="w-full p-3 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-slate-500 dark:focus:border-white/30 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={LIMITS.LOCATION_MAX}
                  placeholder="e.g. Jaipur, Mumbai"
                  className="w-full h-10 px-3 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {mediaType !== 'story' && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Visibility
                  </label>
                  <div className="flex gap-1 p-1 rounded-xl bg-slate-900/5 dark:bg-white/5">
                    {(['public', 'private'] as const).map((vis) => (
                      <button
                        key={vis}
                        type="button"
                        onClick={() => setVisibility(vis)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                          visibility === vis
                            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {vis}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {mediaType !== 'story' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                        category === cat
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                          : 'bg-slate-900/5 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 py-2 px-3 rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Allow others to download
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {allowDownload
                    ? `Anyone can save this ${isSelectedVideo ? 'video' : 'photo'}`
                    : 'Locked — only you can download'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={allowDownload}
                onClick={() => setAllowDownload((v) => !v)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  allowDownload ? 'bg-emerald-500' : 'bg-slate-400/50 dark:bg-white/20'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    allowDownload ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-900/15 dark:border-white/15 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 min-h-[44px] rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 ${accentButtonClass}`}
              >
                {submitting
                  ? 'Sharing...'
                  : mediaType === 'story'
                    ? 'Share to Story'
                    : mediaType === 'reel'
                      ? 'Share Reel'
                      : 'Share Post'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {showSongPicker && (
        <SongPickerModal
          title="Add Song"
          selectedSong={selectedSong}
          accentButtonClass={accentButtonClass}
          onSelect={(song) => setSelectedSong(song)}
          onClose={() => setShowSongPicker(false)}
        />
      )}

      {showEditor && (
        <MediaEditorModal
          initialState={
            editorStateSnapshot &&
            editorStateSnapshot.slides[0] === selectedUrl
              ? editorStateSnapshot
              : createInitialEditorState({
                  mediaUrl: selectedUrl,
                  mediaKind: isSelectedVideo ? 'video' : 'photo',
                  filterName,
                  song: selectedSong,
                  aspectRatio: mediaType === 'story' || mediaType === 'reel' ? '9:16' : '4:5',
                  extraSlides: carouselSlides.slice(1),
                })
          }
          captionHint={caption}
          accentButtonClass={accentButtonClass}
          onSaveDraft={(st) => {
            const newDraft: EditorDraft = {
              id: `draft-${Date.now()}`,
              label: `${mediaType === 'reel' ? 'Reel' : mediaType === 'story' ? 'Story' : 'Photo'} · ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
              updatedAtMs: Date.now(),
              mediaType,
              caption,
              state: st,
            };
            const next = [newDraft, ...drafts].slice(0, 6);
            setDrafts(next);
            saveEditorDrafts(next);
            setEditorStateSnapshot(st);
          }}
          onApply={({ state: nextState, exportedMediaUrl }) => {
            setEditorStateSnapshot(nextState);
            setFilterName(nextState.filterName);
            setSelectedSong(nextState.song);
            setCarouselSlides(nextState.slides);
            if (nextState.mediaKind === 'photo' && exportedMediaUrl) {
              setSelectedUrl(exportedMediaUrl);
              setIsLocalUpload(true);
            }
            const badges: string[] = ['Edited'];
            if (nextState.beatSyncEnabled) badges.push('Beat Sync');
            if (nextState.speed !== 1) badges.push(`${nextState.speed}x`);
            if (nextState.slides.length > 1) badges.push(`${nextState.slides.length} slides`);
            setEditBadgeText(badges.join(' · '));
            setShowEditor(false);
          }}
          onClose={() => setShowEditor(false)}
        />
      )}
      {showSelfieCam && (
        <SelfieCameraModal
          initialFilter={filterName === 'Normal' ? 'Selfie Glow' : filterName}
          onCapture={({ dataUrl, filterName: nextFilter, openEditor }) => {
            setSelectedUrl(dataUrl);
            setIsLocalUpload(true);
            setFilterName(nextFilter);
            setEditorStateSnapshot(null);
            setEditBadgeText('Selfie Filter');
            if (mediaType === 'reel') {
              setMediaType('photo');
            }
            setShowSelfieCam(false);
            if (openEditor) {
              setShowEditor(true);
            }
          }}
          onClose={() => setShowSelfieCam(false)}
        />
      )}
    </div>
  );
}
