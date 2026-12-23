import { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  BarChart3,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Lock,
  MessageCircle,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SongInfo, StoryItem } from '../types';
import { downloadImageAsset, isVideoMediaUrl } from '../utils/localMedia';
import { getDefaultSongForPostId, musicPlayer } from '../utils/musicEngine';
import { StoryCameraModal } from './StoryCameraModal';

interface StoryViewerProps {
  stories: StoryItem[];
  initialIndex: number;
  ghostMode: boolean;
  showDownloadButton: boolean;
  onClose: () => void;
  onReply: (story: StoryItem, text: string) => void;
  onViewed: (storyId: string) => void;
  onBlockedDownloadAttempt: () => void;
  onAddMention: (storyId: string, username: string) => void;
  onRemoveMention: (storyId: string, username: string) => void;
  onToggleHighlight: (storyId: string) => void;
  onToggleAllowDownload: (storyId: string) => void;
  onShareToChat: (story: StoryItem) => void;
  onAddNewStory: () => void;
  onPublishStoryDirect?: (payload: {
    imageUrl: string;
    caption: string;
    song: SongInfo | null;
    allowDownload: boolean;
  }) => void;
  onSwitchToCreate?: (mediaType: 'photo' | 'reel') => void;
  onDeleteStory: (storyId: string) => void;
}

type OwnerSheet = 'none' | 'activity' | 'insights' | 'mention' | 'more';
type WhiteSheetTab = 'insights' | 'viewers';

export function StoryViewer({
  stories,
  initialIndex,
  ghostMode,
  showDownloadButton,
  onClose,
  onReply,
  onViewed,
  onBlockedDownloadAttempt,
  onAddMention,
  onRemoveMention,
  onToggleHighlight,
  onToggleAllowDownload,
  onShareToChat,
  onAddNewStory,
  onPublishStoryDirect,
  onSwitchToCreate,
  onDeleteStory,
}: StoryViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [ownerSheet, setOwnerSheet] = useState<OwnerSheet>('none');
  const [showWhiteSheet, setShowWhiteSheet] = useState(false);
  const [whiteSheetSelection, setWhiteSheetSelection] = useState<'story' | 'camera'>('story');
  const [whiteSheetTab, setWhiteSheetTab] = useState<WhiteSheetTab>('viewers');
  const [viewerSearch, setViewerSearch] = useState('');
  const [showStorySettingsMenu, setShowStorySettingsMenu] = useState(false);
  const [showStoryCamera, setShowStoryCamera] = useState(false);
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [mentionDraft, setMentionDraft] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = musicPlayer.subscribe((key) => setActiveAudioKey(key));
    return () => {
      unsub();
      if (musicPlayer.getActiveKey()?.startsWith('story:')) {
        musicPlayer.stop();
      }
    };
  }, []);

  const story = stories[index];
  const isOwnStory = Boolean(story?.isOwn);
  const isPaused = menuOpen || inputFocused || ownerSheet !== 'none' || showWhiteSheet || showStoryCamera;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 1700);
  };

  useEffect(() => {
    if (!story) return;
    if (!ghostMode && !isOwnStory) {
      onViewed(story.id);
    }
    setProgress(0);
    setReplySent(false);
    setMenuOpen(false);
    setOwnerSheet('none');
    setMentionDraft('');
  }, [index, ghostMode]);

  useEffect(() => {
    if (!story || isPaused) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (index < stories.length - 1) {
            setIndex((curr) => curr + 1);
            return 0;
          }
          onClose();
          return 100;
        }
        return prev + 2;
      });
    }, 110);
    return () => window.clearInterval(interval);
  }, [index, stories.length, isPaused, story]);

  if (!story) return null;

  const isLiked = likedIds.has(story.id);
  const mentions = story.mentions || [];
  const otherCreators = stories.filter((s) => !s.isOwn && s.id !== story.id);
  const viewerAvatars = otherCreators.slice(0, 3);

  const toggleLike = () => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(story.id)) next.delete(story.id);
      else next.add(story.id);
      return next;
    });
  };

  const handleSendReply = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReply(story, trimmed);
    setReplyText('');
    setReplySent(true);
    inputRef.current?.blur();
    window.setTimeout(() => setReplySent(false), 1800);
  };

  const handleShareExternal = async () => {
    const text = `${story.username}: ${story.caption}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `MitraFeed Story · @${story.username}`, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // dismissed
    }
    flashNotice('Shared');
  };

  const handleShareOrSend = async () => {
    if (replyText.trim()) {
      handleSendReply();
      return;
    }
    await handleShareExternal();
  };

  const handleSubmitMention = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = mentionDraft.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 32);
    if (!cleaned) return;
    onAddMention(story.id, cleaned);
    setMentionDraft('');
    flashNotice(`@${cleaned} mentioned`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black p-0 sm:p-6">
      <div
        onContextMenu={(e) => {
          if (!isOwnStory && !story.allowDownload) {
            e.preventDefault();
            onBlockedDownloadAttempt();
          }
        }}
        onTouchStart={(e) => {
          if (isOwnStory && !showWhiteSheet && !showStoryCamera) {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }
        }}
        onTouchEnd={(e) => {
          if (!isOwnStory || touchStartYRef.current === null || showWhiteSheet || showStoryCamera) return;
          const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
          if (touchStartYRef.current - endY > 45) {
            setWhiteSheetSelection('story');
            setWhiteSheetTab('viewers');
            setShowWhiteSheet(true);
          }
          touchStartYRef.current = null;
        }}
        className="relative w-full max-w-[440px] h-full sm:h-[88vh] sm:rounded-3xl overflow-hidden bg-black shadow-2xl flex flex-col protect-media"
      >
        {/* Story media frame on pure black */}
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-black overflow-hidden">
          {isVideoMediaUrl(story.imageUrl) ? (
            <video
              src={story.imageUrl}
              playsInline
              loop
              autoPlay
              muted
              controlsList="nodownload"
              disablePictureInPicture
              className="w-full h-full object-contain protect-media"
            />
          ) : (
            <img
              src={story.imageUrl}
              alt={story.caption}
              referrerPolicy="no-referrer"
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              className="w-full h-full object-contain protect-media"
            />
          )}

          {/* Top subtle gradient */}
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/35 to-transparent pointer-events-none" />

          {/* Clean invisible tap zones for prev/next */}
          <button
            type="button"
            onClick={() => setIndex((curr) => Math.max(0, curr - 1))}
            disabled={index === 0}
            aria-label="Previous story"
            className="absolute inset-y-20 left-0 w-[30%] z-10 cursor-pointer focus:outline-none disabled:cursor-default"
          />
          <button
            type="button"
            onClick={() => {
              if (index < stories.length - 1) setIndex((curr) => curr + 1);
              else onClose();
            }}
            aria-label="Next story"
            className="absolute inset-y-20 right-0 w-[70%] z-10 cursor-pointer focus:outline-none"
          />

          {/* Subtle desktop side chevrons */}
          <button
            type="button"
            onClick={() => setIndex((curr) => Math.max(0, curr - 1))}
            disabled={index === 0}
            aria-label="Previous story"
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 items-center justify-center rounded-full bg-black/40 text-white/80 hover:bg-black/70 disabled:opacity-0 transition-opacity"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (index < stories.length - 1) setIndex((curr) => curr + 1);
              else onClose();
            }}
            aria-label="Next story"
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 items-center justify-center rounded-full bg-black/40 text-white/80 hover:bg-black/70 transition-opacity"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Overlaid @mentions on the story photo */}
          {mentions.length > 0 && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-1.5 max-w-[75%]">
              {mentions.map((handle) => (
                <button
                  key={handle}
                  type="button"
                  onClick={() => (isOwnStory ? setOwnerSheet('mention') : flashNotice(`@${handle}`))}
                  className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-md border border-white/25 text-xs font-semibold text-white drop-shadow inline-flex items-center gap-1"
                >
                  @{handle}
                </button>
              ))}
            </div>
          )}

          {/* Top Progress Bars + Minimal Instagram Header */}
          <div className="absolute inset-x-0 top-0 z-20 px-3 pt-3 space-y-2.5">
            <div className="flex items-center gap-1">
              {stories.map((item, i) => (
                <div key={item.id} className="h-[2px] flex-1 rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full bg-white transition-all duration-100 ease-linear"
                    style={{
                      width: i < index ? '100%' : i === index ? `${progress}%` : '0%',
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={story.avatarUrl}
                    alt={story.displayName}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-8 h-8 rounded-full object-cover border border-white/40 protect-media"
                  />
                  {isOwnStory && (
                    <button
                      type="button"
                      onClick={() => setShowStoryCamera(true)}
                      aria-label="Open story camera directly"
                      className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white text-black flex items-center justify-center shadow border border-black/20"
                    >
                      <Plus className="w-2.5 h-2.5 stroke-[3]" />
                    </button>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <p className="text-[13px] font-semibold text-white truncate drop-shadow">
                      {story.username}
                    </p>
                    <span className="text-xs text-white/75 whitespace-nowrap shrink-0 drop-shadow">
                      {story.timeAgo}
                    </span>
                  </div>
                  {isOwnStory && story.isHighlighted && (
                    <p className="text-[10px] font-medium text-amber-300 drop-shadow">
                      Spotlight added
                    </p>
                  )}
                  {(() => {
                    const storySong = story.song || getDefaultSongForPostId(story.id);
                    const storyAudioKey = `story:${story.id}`;
                    const isPlaying = activeAudioKey === storyAudioKey;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          musicPlayer.toggle(storyAudioKey, storySong, storySong.customAudioUrl)
                        }
                        className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium drop-shadow ${
                          isPlaying ? 'text-amber-300' : 'text-white/90'
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="w-2.5 h-2.5 fill-current shrink-0" />
                        ) : (
                          <Play className="w-2.5 h-2.5 fill-current shrink-0" />
                        )}
                        <Music2 className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate max-w-[170px]">
                          {storySong.title} · {storySong.artist}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </div>

              <div className="relative flex items-center shrink-0">
                {isOwnStory ? (
                  <button
                    type="button"
                    onClick={() => setShowStoryCamera(true)}
                    aria-label="Open camera with filters"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-white hover:bg-white/15 transition-colors"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label="Story options"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-white hover:bg-white/15 transition-colors"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close story viewer"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-white hover:bg-white/15 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                {menuOpen && !isOwnStory && (
                  <div className="absolute right-0 top-10 z-30 w-52 rounded-2xl bg-slate-900/95 border border-white/15 backdrop-blur-md shadow-2xl p-1.5 space-y-0.5">
                    {ghostMode && (
                      <div className="px-3 py-2 text-xs text-white/80 flex items-center gap-2">
                        <EyeOff className="w-4 h-4 text-white/70" />
                        Ghost view is on
                      </div>
                    )}
                    {showDownloadButton && story.allowDownload ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          downloadImageAsset(story.imageUrl, `${story.username}-story.jpg`);
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-white hover:bg-white/10 flex items-center gap-2 text-left"
                      >
                        <Download className="w-4 h-4 text-emerald-400" />
                        Download story
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onBlockedDownloadAttempt();
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-white/70 hover:bg-white/10 flex items-center gap-2 text-left"
                      >
                        <Lock className="w-4 h-4" />
                        Downloads locked by owner
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {notice && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-medium text-white whitespace-nowrap">
              {notice}
            </div>
          )}

          {/* OWNER BOTTOM SHEETS (Activity / Insights / Mention / More) */}
          {isOwnStory && ownerSheet !== 'none' && (
            <div
              onClick={() => setOwnerSheet('none')}
              className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[2px] flex items-end"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="animate-sheet-in w-full bg-slate-950 border-t border-white/15 rounded-t-3xl p-4 space-y-3 text-white max-h-[65%] overflow-y-auto"
              >
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <h3 className="text-sm font-semibold">
                    {ownerSheet === 'activity' && 'Story Activity'}
                    {ownerSheet === 'insights' && 'Story Reach & Boost'}
                    {ownerSheet === 'mention' && 'Mention people (@)'}
                    {ownerSheet === 'more' && 'Story Options'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOwnerSheet('none')}
                    aria-label="Close panel"
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-white/75 hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {ownerSheet === 'activity' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                        <p className="text-base font-semibold tabular-nums">{viewerAvatars.length + 14}</p>
                        <p className="text-[11px] text-white/65">Views</p>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                        <p className="text-base font-semibold tabular-nums">{isLiked ? 6 : 5}</p>
                        <p className="text-[11px] text-white/65">Likes</p>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                        <p className="text-base font-semibold tabular-nums">{mentions.length}</p>
                        <p className="text-[11px] text-white/65">Mentions</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {otherCreators.map((viewer) => (
                        <div key={viewer.id} className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={viewer.avatarUrl}
                              alt={viewer.displayName}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{viewer.username}</p>
                              <p className="text-[11px] text-white/60 truncate">{viewer.displayName}</p>
                            </div>
                          </div>
                          <Eye className="w-4 h-4 text-white/50 shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {ownerSheet === 'insights' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                        <p className="text-[11px] text-white/65">Accounts reached</p>
                        <p className="text-lg font-semibold tabular-nums mt-0.5">18</p>
                      </div>
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                        <p className="text-[11px] text-white/65">Interactions</p>
                        <p className="text-lg font-semibold tabular-nums mt-0.5">{7 + mentions.length}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerSheet('none');
                        flashNotice('Story spotlight boost requested');
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors"
                    >
                      Boost reach
                    </button>
                  </div>
                )}

                {ownerSheet === 'mention' && (
                  <div className="space-y-3">
                    <form onSubmit={handleSubmitMention} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={mentionDraft}
                        onChange={(e) => setMentionDraft(e.target.value)}
                        maxLength={32}
                        placeholder="Type @username to mention..."
                        className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-white/60"
                      />
                      <button
                        type="submit"
                        disabled={!mentionDraft.trim()}
                        className="h-10 px-4 rounded-xl bg-white text-slate-950 text-xs font-semibold disabled:opacity-40 shrink-0"
                      >
                        Add
                      </button>
                    </form>

                    {mentions.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-medium text-white/60">Mentioned on this story</p>
                        <div className="flex flex-wrap gap-1.5">
                          {mentions.map((handle) => (
                            <button
                              key={handle}
                              type="button"
                              onClick={() => {
                                onRemoveMention(story.id, handle);
                                flashNotice(`Removed @${handle}`);
                              }}
                              className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1 hover:bg-white/25"
                            >
                              @{handle}
                              <X className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-white/60">Suggested creators</p>
                      <div className="space-y-1.5">
                        {otherCreators.map((creator) => {
                          const alreadyAdded = mentions.includes(creator.username);
                          return (
                            <button
                              key={creator.id}
                              type="button"
                              onClick={() => {
                                if (alreadyAdded) {
                                  onRemoveMention(story.id, creator.username);
                                  flashNotice(`Removed @${creator.username}`);
                                } else {
                                  onAddMention(story.id, creator.username);
                                  flashNotice(`@${creator.username} mentioned`);
                                }
                              }}
                              className="w-full min-h-[44px] px-2.5 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2 text-left"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={creator.avatarUrl}
                                  alt={creator.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-full object-cover shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">@{creator.username}</p>
                                  <p className="text-[11px] text-white/60 truncate">{creator.displayName}</p>
                                </div>
                              </div>
                              <span
                                className={`text-[11px] font-semibold shrink-0 ${
                                  alreadyAdded ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {alreadyAdded ? 'Added' : 'Mention'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {ownerSheet === 'more' && (
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerSheet('none');
                        onClose();
                        onAddNewStory();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-medium text-white hover:bg-white/10 flex items-center gap-2.5 text-left"
                    >
                      <Plus className="w-4 h-4" />
                      Add new story photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleAllowDownload(story.id);
                        flashNotice(
                          story.allowDownload ? 'Story downloads locked' : 'Story downloads allowed'
                        );
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-medium text-white hover:bg-white/10 flex items-center justify-between gap-2.5 text-left"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {story.allowDownload ? (
                          <Download className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Lock className="w-4 h-4 text-amber-400" />
                        )}
                        Allow downloads
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.allowDownload ? 'On' : 'Off'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerSheet('none');
                        downloadImageAsset(story.imageUrl, `${story.username}-story.jpg`);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-medium text-white hover:bg-white/10 flex items-center gap-2.5 text-left"
                    >
                      <Download className="w-4 h-4" />
                      Save photo to device
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerSheet('none');
                        onDeleteStory(story.id);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 text-left"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove story
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* OWNER INSTAGRAM-STYLE WHITE SWIPE-UP SHEET (0:06–0:08 of video) */}
          {isOwnStory && showWhiteSheet && (
            <div className="absolute inset-0 z-40 bg-white text-slate-900 flex flex-col animate-sheet-in">
              {/* Top Bar: Gear | X */}
              <div className="flex items-center justify-between px-4 pt-3.5 pb-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowStorySettingsMenu((v) => !v)}
                  aria-label="Story settings"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100"
                >
                  <Settings className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowStorySettingsMenu(false);
                    setShowWhiteSheet(false);
                  }}
                  aria-label="Close story sheet"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {showStorySettingsMenu && (
                <div className="mx-4 mb-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleAllowDownload(story.id);
                      flashNotice(story.allowDownload ? 'Downloads locked' : 'Downloads allowed');
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-200/70 flex items-center justify-between text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Lock className="w-4 h-4 text-slate-600" />
                      Allow downloads
                    </span>
                    <span className={story.allowDownload ? 'text-emerald-600' : 'text-amber-600'}>
                      {story.allowDownload ? 'On' : 'Locked'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleHighlight(story.id);
                      flashNotice(story.isHighlighted ? 'Removed from Spotlight' : 'Added to Spotlight');
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-200/70 flex items-center justify-between text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-500" />
                      Highlight / Spotlight
                    </span>
                    <span className={story.isHighlighted ? 'text-amber-600' : 'text-slate-500'}>
                      {story.isHighlighted ? 'Added' : 'Off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowStorySettingsMenu(false);
                      setShowWhiteSheet(false);
                      setOwnerSheet('mention');
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-200/70 flex items-center gap-2 text-xs font-semibold"
                  >
                    <AtSign className="w-4 h-4 text-slate-600" />
                    Mention people (@)
                  </button>
                </div>
              )}

              {/* Horizontal Thumbnail Strip: Your Stories + Black Camera Card */}
              <div className="px-4 pb-3 flex items-center justify-center gap-2.5 overflow-x-auto no-scrollbar shrink-0 border-b border-slate-100">
                {stories
                  .map((s, idx) => ({ s, idx }))
                  .filter(({ s }) => s.isOwn)
                  .map(({ s, idx }) => {
                    const active = whiteSheetSelection === 'story' && idx === index;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setIndex(idx);
                          setWhiteSheetSelection('story');
                        }}
                        className={`relative w-[68px] h-[106px] rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                          active ? 'border-slate-900 scale-105 shadow-md' : 'border-transparent opacity-75'
                        }`}
                      >
                        <img
                          src={s.imageUrl}
                          alt={s.displayName}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}

                {/* Black Camera Card ("+ Camera") — opens live Story Camera with filters DIRECTLY in 1 tap! */}
                <button
                  type="button"
                  onClick={() => {
                    setShowWhiteSheet(false);
                    setShowStoryCamera(true);
                  }}
                  aria-label="Open story camera directly"
                  className="w-[68px] h-[106px] rounded-lg bg-black text-white flex flex-col items-center justify-center gap-1 shrink-0 border-2 border-white/15 hover:border-blue-500 active:scale-95 transition-all shadow-sm"
                >
                  <Camera className="w-6 h-6" />
                  <span className="text-[9.5px] font-semibold text-white/85">कैमरा</span>
                </button>
              </div>

              {/* BODY: either "अपनी स्टोरी में जोड़ें" (when Camera card active) or Insights/Viewers list */}
              {whiteSheetSelection === 'camera' ? (
                <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12 text-center gap-3.5">
                  <div className="relative">
                    <img
                      src={story.avatarUrl}
                      alt={story.displayName}
                      className="w-24 h-24 rounded-full object-cover border-2 border-slate-200 shadow-sm"
                    />
                    <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-blue-500 text-white border-2 border-white flex items-center justify-center shadow">
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                    अपनी स्टोरी में जोड़ें
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWhiteSheet(false);
                      setShowStoryCamera(true);
                    }}
                    className="text-base font-semibold text-blue-600 hover:text-blue-700 active:scale-95 transition-transform"
                  >
                    कैमरा खोलें
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWhiteSheet(false);
                      onClose();
                      onAddNewStory();
                    }}
                    className="mt-1 px-4 py-2 rounded-full bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    गैलरी से Photo / Video चुनें
                  </button>
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col">
                  {/* Tab row: Insights | Viewers count | Share & Delete */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-5">
                      <button
                        type="button"
                        onClick={() => setWhiteSheetTab('insights')}
                        aria-label="Story insights"
                        className={`pb-1 border-b-2 transition-colors ${
                          whiteSheetTab === 'insights'
                            ? 'border-slate-900 text-slate-900'
                            : 'border-transparent text-slate-400'
                        }`}
                      >
                        <BarChart3 className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setWhiteSheetTab('viewers')}
                        aria-label="Story viewers"
                        className={`pb-1 border-b-2 inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${
                          whiteSheetTab === 'viewers'
                            ? 'border-slate-900 text-slate-900'
                            : 'border-transparent text-slate-400'
                        }`}
                      >
                        <Users className="w-5 h-5" />
                        <span>{viewerAvatars.length + 14}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleShareExternal}
                        aria-label="Share story"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowWhiteSheet(false);
                          onDeleteStory(story.id);
                        }}
                        aria-label="Delete story"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {whiteSheetTab === 'insights' ? (
                    <div className="p-4 space-y-3 overflow-y-auto">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-3">
                          <p className="text-lg font-bold tabular-nums">{viewerAvatars.length + 14}</p>
                          <p className="text-[11px] text-slate-500">Views</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-3">
                          <p className="text-lg font-bold tabular-nums">{isLiked ? 6 : 5}</p>
                          <p className="text-[11px] text-slate-500">Likes</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-3">
                          <p className="text-lg font-bold tabular-nums">{mentions.length}</p>
                          <p className="text-[11px] text-slate-500">Mentions</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowWhiteSheet(false);
                          flashNotice('Story boost requested');
                        }}
                        className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                      >
                        इस स्टोरी को बूस्ट करें
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 flex flex-col px-4 pt-3 pb-4 gap-3 overflow-y-auto">
                      {/* Search viewers input ("दर्शकों को सर्च करें") */}
                      <div className="relative shrink-0">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={viewerSearch}
                          onChange={(e) => setViewerSearch(e.target.value)}
                          placeholder="दर्शकों को सर्च करें"
                          className="w-full h-10 pl-10 pr-3 rounded-xl bg-slate-100 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-300"
                        />
                      </div>

                      {/* Boost quick row */}
                      <button
                        type="button"
                        onClick={() => {
                          setWhiteSheetTab('insights');
                        }}
                        className="w-full py-2 flex items-center justify-between text-left border-b border-slate-100"
                      >
                        <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-900">
                          <TrendingUp className="w-4 h-4 text-slate-700" />
                          इस स्टोरी को बूस्ट करें
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>

                      {/* Share story row */}
                      <div className="py-1 flex items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={story.avatarUrl}
                            alt={story.displayName}
                            className="w-9 h-9 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              MitraFeed Chat par share karein
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{story.username}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onShareToChat(story);
                            flashNotice('Shared to chat');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-800 shrink-0"
                        >
                          Share
                        </button>
                      </div>

                      {/* Viewer list */}
                      <div className="space-y-2.5">
                        {otherCreators
                          .filter((v) => {
                            const q = viewerSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              v.username.toLowerCase().includes(q) ||
                              v.displayName.toLowerCase().includes(q)
                            );
                          })
                          .map((viewer, vi) => (
                            <div
                              key={viewer.id}
                              className="flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={viewer.avatarUrl}
                                  alt={viewer.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-full object-cover shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {viewer.username}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {viewer.displayName}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {vi === 0 && (
                                  <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                                )}
                                <Eye className="w-4 h-4 text-slate-400" />
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM BAR: Full 7-button "My Story" system for own story, else clean Instagram reply bar */}
        {isOwnStory ? (
          <div className="bg-black px-1.5 pt-2 pb-3.5 grid grid-cols-7 items-start gap-0.5 shrink-0 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setWhiteSheetSelection('story');
                setWhiteSheetTab('viewers');
                setShowWhiteSheet(true);
              }}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center -space-x-2">
                {viewerAvatars.map((v) => (
                  <img
                    key={v.id}
                    src={v.avatarUrl}
                    alt={v.displayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover border border-black"
                  />
                ))}
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Activity
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleHighlight(story.id);
                flashNotice(story.isHighlighted ? 'Removed from Spotlight' : 'Added to Spotlight');
              }}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <Flame
                  className={`w-[21px] h-[21px] ${
                    story.isHighlighted ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Spotlight
              </span>
            </button>

            <button
              type="button"
              onClick={handleShareExternal}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <Share2 className="w-[20px] h-[20px]" />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Share
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onShareToChat(story);
                flashNotice('Shared to chat');
              }}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <Send className="w-[19px] h-[19px]" />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Send
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOwnerSheet('insights')}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <TrendingUp className="w-[20px] h-[20px]" />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Boost
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOwnerSheet('mention')}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <AtSign
                  className={`w-[21px] h-[21px] ${mentions.length > 0 ? 'text-amber-400' : ''}`}
                />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                Mention
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOwnerSheet('more')}
              className="flex flex-col items-center gap-1 min-h-[50px] text-white active:scale-95 transition-transform"
            >
              <span className="h-7 flex items-center justify-center">
                <MoreVertical className="w-[20px] h-[20px]" />
              </span>
              <span className="text-[10px] font-medium text-white/90 leading-tight truncate max-w-full">
                More
              </span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSendReply}
            className="bg-black px-3.5 pt-2.5 pb-4 flex items-center gap-3 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              maxLength={240}
              placeholder={replySent ? 'Message bheja gaya!' : 'Message bhejein...'}
              className="flex-1 min-w-0 h-11 px-4 rounded-full bg-transparent border border-white/55 text-sm text-white placeholder:text-white/90 focus:outline-none focus:border-white"
            />

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleLike}
                aria-label={isLiked ? 'Unlike story' : 'Like story'}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-white active:scale-90 transition-transform"
              >
                <Heart className={`w-[24px] h-[24px] ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                aria-label="Reply to story"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-white active:scale-90 transition-transform"
              >
                <MessageCircle className="w-[23px] h-[23px]" />
              </button>
              <button
                type={replyText.trim() ? 'submit' : 'button'}
                onClick={replyText.trim() ? undefined : handleShareOrSend}
                aria-label={replyText.trim() ? 'Send message' : 'Share story'}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-white active:scale-90 transition-transform"
              >
                <Send className="w-[22px] h-[22px]" />
              </button>
            </div>
          </form>
        )}
      </div>

      {showStoryCamera && (
        <StoryCameraModal
          accentButtonClass="bg-blue-600 hover:bg-blue-500 text-white"
          onPublishStory={(payload) => {
            if (onPublishStoryDirect) {
              onPublishStoryDirect(payload);
            } else {
              onAddNewStory();
            }
            setShowStoryCamera(false);
          }}
          onSwitchToCreate={(mediaType) => {
            setShowStoryCamera(false);
            onClose();
            if (onSwitchToCreate) onSwitchToCreate(mediaType);
            else onAddNewStory();
          }}
          onClose={() => setShowStoryCamera(false)}
        />
      )}
    </div>
  );
}
