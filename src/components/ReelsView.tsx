import { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  BellRing,
  Bookmark,
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  Heart,
  Lock,
  MessageCircle,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Repeat2,
  Send,
  Unlock,
  Volume2,
  VolumeX,
  Wallpaper,
  X,
} from 'lucide-react';
import { CommentItem, LIMITS, PostItem } from '../types';
import { formatCount, formatTimeAgo, getFilterClass } from '../data/presets';
import { downloadImageAsset, isVideoMediaUrl } from '../utils/localMedia';
import { getDefaultSongForPostId, musicPlayer } from '../utils/musicEngine';
import {
  formatTime12h,
  getReminderCountdownText,
  ReelReminderSettings,
} from './ReelReminderModal';

interface ReelsViewProps {
  posts: PostItem[];
  currentUserId: string;
  resolveMediaUrl: (post: PostItem) => string;
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
  repostedIds: Set<string>;
  shareOffsets: Record<string, number>;
  commentsByPost: Record<string, CommentItem[]>;
  showDownloadButton: boolean;
  accentTextClass: string;
  accentButtonClass: string;
  onToggleLike: (post: PostItem) => void;
  onToggleSave: (post: PostItem) => void;
  onToggleRepost: (post: PostItem) => void;
  onSharePost: (post: PostItem) => void;
  onAddComment: (post: PostItem, text: string) => void;
  onSetAsBackground: (post: PostItem, url: string) => void;
  onBlockedDownloadAttempt: () => void;
  onToggleAllowDownload?: (post: PostItem) => void;
  onMentionInStory?: (username: string) => void;
  onSelectMention?: (username: string) => void;
  onOpenCreate?: () => void;
  reelReminder?: ReelReminderSettings;
  onOpenReminder?: () => void;
}

const FOLLOWING_STORAGE_KEY = 'mitrafeed_following_v1';

function loadFollowingSet(): Set<string> {
  try {
    const raw = localStorage.getItem(FOLLOWING_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : ['thread-ananya', 'thread-rohan']);
  } catch {
    return new Set(['thread-ananya', 'thread-rohan']);
  }
}

export function ReelsView({
  posts,
  currentUserId,
  resolveMediaUrl,
  likedPostIds,
  savedPostIds,
  repostedIds,
  shareOffsets,
  commentsByPost,
  showDownloadButton,
  accentTextClass,
  accentButtonClass,
  onToggleLike,
  onToggleSave,
  onToggleRepost,
  onSharePost,
  onAddComment,
  onSetAsBackground,
  onBlockedDownloadAttempt,
  onToggleAllowDownload,
  onMentionInStory,
  onSelectMention,
  onOpenCreate,
  reelReminder,
  onOpenReminder,
}: ReelsViewProps) {
  const [openCommentsPost, setOpenCommentsPost] = useState<PostItem | null>(null);
  const [openMenuPost, setOpenMenuPost] = useState<PostItem | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [expandedCaptions, setExpandedCaptions] = useState<Set<string>>(new Set());
  const [pausedIds, setPausedIds] = useState<Set<string>>(new Set());
  const [isMuted, setIsMuted] = useState(true);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [followingSet, setFollowingSet] = useState<Set<string>>(loadFollowingSet);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);

  useEffect(() => {
    return musicPlayer.subscribe((key) => setActiveAudioKey(key));
  }, []);

  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const singleTapTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const reelPosts = posts.filter((p) => p.mediaType === 'reel');
  const displayList = reelPosts.length > 0 ? reelPosts : posts;
  const activePost = displayList[activeReelIdx];
  const isActivePaused = activePost ? pausedIds.has(activePost.id) : false;
  const activeUrl = activePost ? resolveMediaUrl(activePost) : '';
  const isActiveRealVideo = isVideoMediaUrl(activeUrl);

  // Live clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Reset & sync real <video> playback when active reel or pause/mute changes
  useEffect(() => {
    setProgress(0);
  }, [activeReelIdx]);

  useEffect(() => {
    displayList.forEach((p, idx) => {
      const vid = videoRefs.current[p.id];
      if (!vid) return;
      vid.muted = isMuted;
      const shouldPlay = idx === activeReelIdx && !pausedIds.has(p.id) && !openCommentsPost && !openMenuPost;
      if (shouldPlay) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [activeReelIdx, pausedIds, isMuted, openCommentsPost, openMenuPost, displayList]);

  // Smooth simulated progress bar for photo/demo reels
  useEffect(() => {
    if (!activePost || isActiveRealVideo || isActivePaused || openCommentsPost || openMenuPost) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.25));
    }, 150);
    return () => window.clearInterval(timer);
  }, [activePost, isActiveRealVideo, isActivePaused, openCommentsPost, openMenuPost]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || el.clientHeight === 0) return;
    const nextIdx = Math.round(el.scrollTop / el.clientHeight);
    if (nextIdx !== activeReelIdx && nextIdx >= 0 && nextIdx < displayList.length) {
      setActiveReelIdx(nextIdx);
    }
  };

  const toggleFollow = (authorKey: string) => {
    setFollowingSet((prev) => {
      const next = new Set(prev);
      if (next.has(authorKey)) next.delete(authorKey);
      else next.add(authorKey);
      try {
        localStorage.setItem(FOLLOWING_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleToggleCaption = (id: string) => {
    setExpandedCaptions((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleMediaTap = (post: PostItem) => {
    const now = Date.now();
    if (lastTapRef.current.id === post.id && now - lastTapRef.current.time < 270) {
      // Double tap -> Like + heart pop burst
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (!likedPostIds.has(post.id)) {
        onToggleLike(post);
      }
      setHeartBurstId(post.id);
      window.setTimeout(() => {
        setHeartBurstId((curr) => (curr === post.id ? null : curr));
      }, 650);
      lastTapRef.current = { id: '', time: 0 };
      return;
    }

    lastTapRef.current = { id: post.id, time: now };
    if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = window.setTimeout(() => {
      setPausedIds((prev) => {
        const next = new Set(prev);
        if (next.has(post.id)) next.delete(post.id);
        else next.add(post.id);
        return next;
      });
    }, 250);
  };

  const handleCopyId = (username: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`@${username}`).catch(() => {});
    }
    setCopiedId(username);
    window.setTimeout(() => setCopiedId((c) => (c === username ? null : c)), 1400);
  };

  const renderCaptionWithMentions = (text: string) => {
    const parts = text.split(/(@[a-zA-Z0-9._]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('@') && part.length > 1) {
        const username = part.slice(1);
        return (
          <button
            key={`${part}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectMention?.(username);
            }}
            className="font-semibold text-white underline-offset-2 hover:underline"
          >
            {part}
          </button>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  if (displayList.length === 0) {
    return (
      <div className="h-[100dvh] lg:h-[calc(100dvh-64px)] bg-black flex flex-col items-center justify-center text-white px-6 text-center space-y-3 lg:rounded-3xl">
        <p className="text-base font-semibold">No reels yet</p>
        <p className="text-xs text-white/65">
          Tap the + button to share your first reel on MitraFeed.
        </p>
        {onOpenCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            className={`min-h-[40px] px-5 rounded-full text-xs font-semibold ${accentButtonClass}`}
          >
            Create Reel
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full lg:max-w-[440px] lg:mx-auto">
      {/* Vertical full-screen snap-scrolling Reels player */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="h-[100dvh] lg:h-[calc(100dvh-64px)] overflow-y-auto snap-y snap-mandatory no-scrollbar bg-black lg:rounded-3xl lg:border lg:border-white/15 lg:shadow-2xl"
      >
        {displayList.map((post, idx) => {
          const url = resolveMediaUrl(post);
          const liked = likedPostIds.has(post.id);
          const saved = savedPostIds.has(post.id);
          const reposted = repostedIds.has(post.id);
          const comments = commentsByPost[post.id] || [];
          const baseReposts = post.isDemo ? Math.max(1, Math.round(post.likesCount * 0.04)) : 0;
          const baseShares = post.isDemo ? Math.max(1, Math.round(post.likesCount * 0.012)) : 0;
          const baseSaves = post.isDemo ? Math.max(1, Math.round(post.likesCount * 0.032)) : 0;
          const repostsCount = baseReposts + (reposted ? 1 : 0);
          const sharesCount = baseShares + (shareOffsets[post.id] || 0);
          const savesCount = baseSaves + (saved ? 1 : 0);
          const isOwner = post.authorId === currentUserId;
          const canDownload = isOwner || Boolean(post.allowDownload);
          const isPaused = pausedIds.has(post.id);
          const isExpanded = expandedCaptions.has(post.id);
          const authorFollowKey = post.authorId || post.authorUsername;
          const isFollowing =
            followingSet.has(authorFollowKey) ||
            followingSet.has(post.authorUsername) ||
            followingSet.has(`thread-${post.authorUsername.split('.')[0]}`);

          return (
            <article
              key={post.id}
              onContextMenu={(e) => {
                if (!canDownload) {
                  e.preventDefault();
                  onBlockedDownloadAttempt();
                }
              }}
              className="relative w-full h-[100dvh] lg:h-[calc(100dvh-64px)] snap-start snap-always bg-black overflow-hidden select-none protect-media"
            >
              {/* Full-bleed video / cover layer */}
              {isVideoMediaUrl(url) ? (
                <video
                  ref={(el) => {
                    videoRefs.current[post.id] = el;
                  }}
                  src={url}
                  playsInline
                  loop
                  autoPlay={idx === activeReelIdx}
                  muted={isMuted}
                  controlsList="nodownload"
                  disablePictureInPicture
                  onClick={() => handleMediaTap(post)}
                  onTimeUpdate={(e) => {
                    if (idx !== activeReelIdx) return;
                    const vid = e.currentTarget;
                    if (vid.duration > 0) {
                      setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
                    }
                  }}
                  className={`w-full h-full object-cover protect-media cursor-pointer transition-transform duration-300 ${
                    isPaused ? 'scale-[1.01] brightness-90' : ''
                  } ${getFilterClass(post.filterName)}`}
                />
              ) : (
                <img
                  src={url}
                  alt={post.caption}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  onClick={() => handleMediaTap(post)}
                  className={`w-full h-full object-cover protect-media cursor-pointer transition-transform duration-300 ${
                    isPaused ? 'scale-[1.01] brightness-90' : ''
                  } ${getFilterClass(post.filterName)}`}
                />
              )}

              {/* Subtle top & bottom gradient scrims so overlaid icons & white text always read clearly */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

              {/* Center Play/Pause indicator */}
              {isPaused && (
                <button
                  type="button"
                  onClick={() => handleMediaTap(post)}
                  aria-label="Resume reel"
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <span className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center">
                    <Play className="w-7 h-7 fill-white ml-1" />
                  </span>
                </button>
              )}

              {/* Double-tap heart pop animation */}
              {heartBurstId === post.id && (
                <Heart className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-2xl animate-heart-pop" />
              )}

              {/* Top Overlay: Reels label + Live Clock/Reminder pill + Mute/Camera controls */}
              <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[20px] font-bold tracking-tight text-white drop-shadow">
                    Reels
                  </span>
                  {onOpenReminder && (
                    <button
                      type="button"
                      onClick={onOpenReminder}
                      aria-label="Open reel upload time and reminder"
                      className={`min-h-[30px] px-2.5 rounded-full backdrop-blur-sm border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-transform active:scale-95 ${
                        reelReminder?.enabled &&
                        getReminderCountdownText(nowClock, reelReminder.timeHHMM).isDue
                          ? 'bg-amber-400/90 border-amber-200 text-slate-950'
                          : 'bg-black/35 border-white/25 text-white'
                      }`}
                    >
                      {reelReminder?.enabled ? (
                        <BellRing className="w-3 h-3 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 shrink-0" />
                      )}
                      <span className="tabular-nums">{formatTime12h(nowClock, false)}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                    className="min-w-[38px] min-h-[38px] rounded-full bg-black/30 backdrop-blur-sm text-white flex items-center justify-center active:scale-90 transition-transform"
                  >
                    {isMuted ? (
                      <VolumeX className="w-5 h-5" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                  {onOpenCreate && (
                    <button
                      type="button"
                      onClick={onOpenCreate}
                      aria-label="Create new reel"
                      className="min-w-[38px] min-h-[38px] rounded-full bg-black/30 backdrop-blur-sm text-white flex items-center justify-center active:scale-90 transition-transform"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              {/* RIGHT-SIDE VERTICAL ACTION RAIL OVERLAID ON VIDEO (Matches Instagram Reels screenshot!) */}
              <div className="absolute right-2.5 bottom-[74px] lg:bottom-5 z-10 flex flex-col items-center gap-3.5">
                {/* 1. Like + count */}
                <button
                  type="button"
                  onClick={() => onToggleLike(post)}
                  aria-label={liked ? 'Unlike reel' : 'Like reel'}
                  className="flex flex-col items-center gap-1 text-white active:scale-90 transition-transform"
                >
                  <Heart
                    className={`w-[28px] h-[28px] drop-shadow ${
                      liked ? 'text-rose-500 fill-rose-500' : 'text-white stroke-[2]'
                    }`}
                  />
                  <span className="text-[12px] font-semibold leading-none tabular-nums drop-shadow">
                    {formatCount(post.likesCount)}
                  </span>
                </button>

                {/* 2. Comment + count */}
                <button
                  type="button"
                  onClick={() => setOpenCommentsPost(post)}
                  aria-label="Open comments"
                  className="flex flex-col items-center gap-1 text-white active:scale-90 transition-transform"
                >
                  <MessageCircle className="w-[27px] h-[27px] stroke-[2] drop-shadow" />
                  <span className="text-[12px] font-semibold leading-none tabular-nums drop-shadow">
                    {formatCount(comments.length)}
                  </span>
                </button>

                {/* 3. Repost (Gola) + count */}
                <button
                  type="button"
                  onClick={() => onToggleRepost(post)}
                  aria-label={reposted ? 'Undo repost' : 'Repost'}
                  className="flex flex-col items-center gap-1 text-white active:scale-90 transition-transform"
                >
                  <Repeat2
                    className={`w-[27px] h-[27px] drop-shadow ${
                      reposted ? 'text-emerald-400 stroke-[2.6]' : 'text-white stroke-[2]'
                    }`}
                  />
                  <span className="text-[12px] font-semibold leading-none tabular-nums drop-shadow">
                    {formatCount(repostsCount)}
                  </span>
                </button>

                {/* 4. Share + count */}
                <button
                  type="button"
                  onClick={() => onSharePost(post)}
                  aria-label="Share reel"
                  className="flex flex-col items-center gap-1 text-white active:scale-90 transition-transform"
                >
                  <Send className="w-[25px] h-[25px] stroke-[2] drop-shadow" />
                  <span className="text-[12px] font-semibold leading-none tabular-nums drop-shadow">
                    {formatCount(sharesCount)}
                  </span>
                </button>

                {/* 5. Bookmark (Save) + count */}
                <button
                  type="button"
                  onClick={() => onToggleSave(post)}
                  aria-label={saved ? 'Remove bookmark' : 'Save reel'}
                  className="flex flex-col items-center gap-1 text-white active:scale-90 transition-transform"
                >
                  <Bookmark
                    className={`w-[26px] h-[26px] drop-shadow ${
                      saved ? 'fill-white text-white' : 'text-white stroke-[2]'
                    }`}
                  />
                  <span className="text-[12px] font-semibold leading-none tabular-nums drop-shadow">
                    {formatCount(savesCount)}
                  </span>
                </button>

                {/* 6. More menu (Download lock / BG / Mention / Copy ID) */}
                <button
                  type="button"
                  onClick={() => setOpenMenuPost(post)}
                  aria-label="More reel options"
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <MoreVertical className="w-5 h-5 drop-shadow" />
                </button>

                {/* 7. Rotating Audio Cover Tile */}
                <div className="w-8 h-8 rounded-lg overflow-hidden border-[1.5px] border-white/85 shadow-lg mt-0.5">
                  <img
                    src={post.authorAvatar || url}
                    alt="Original audio"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className={`w-full h-full object-cover protect-media ${
                      !isPaused && idx === activeReelIdx ? 'animate-spin [animation-duration:8s]' : ''
                    }`}
                  />
                </div>
              </div>

              {/* BOTTOM-LEFT OVERLAY: Avatar + ID + Follow + Caption (likhawat) + Audio/Location */}
              <div className="absolute left-3.5 right-[72px] bottom-[76px] lg:bottom-6 z-10 space-y-2 text-white">
                {/* Row 1: Creator avatar + @ID + Follow button */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectMention?.(post.authorUsername)}
                    className="flex items-center gap-2 min-w-0 text-left"
                  >
                    <img
                      src={post.authorAvatar || url}
                      alt={post.authorDisplayName}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-9 h-9 rounded-full object-cover border-[1.5px] border-white/90 shrink-0 protect-media"
                    />
                    <span className="text-[14px] font-bold text-white truncate drop-shadow">
                      {post.authorUsername}
                    </span>
                  </button>

                  {!isOwner && (
                    <button
                      type="button"
                      onClick={() => toggleFollow(authorFollowKey)}
                      className={`min-h-[28px] px-3 rounded-lg text-[12px] font-semibold border transition-colors shrink-0 ${
                        isFollowing
                          ? 'bg-white/20 border-white/40 text-white backdrop-blur-sm'
                          : 'bg-transparent border-white/85 text-white hover:bg-white/15'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                {/* Row 2: Caption (likhawat) with tap-to-expand & clickable @mentions */}
                {post.caption && (
                  <div
                    onClick={() => handleToggleCaption(post.id)}
                    className="cursor-pointer"
                  >
                    <p
                      className={`text-[13.5px] leading-snug text-white/95 drop-shadow ${
                        isExpanded ? 'max-h-32 overflow-y-auto pr-1' : 'line-clamp-2'
                      }`}
                    >
                      {renderCaptionWithMentions(post.caption)}
                    </p>
                  </div>
                )}

                {/* Row 3: Tagged IDs if present */}
                {post.taggedUsers && post.taggedUsers.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {post.taggedUsers.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onSelectMention?.(tag)}
                        className="px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-sm border border-white/20 text-[11px] font-medium text-white inline-flex items-center gap-0.5"
                      >
                        @{tag}
                      </button>
                    ))}
                  </div>
                )}

                {/* Row 4: Playable Song / Audio & location pill */}
                {(() => {
                  const reelSong = post.song || getDefaultSongForPostId(post.id);
                  const reelAudioKey = `reel:${post.id}`;
                  const isReelSongPlaying = activeAudioKey === reelAudioKey;
                  return (
                    <div className="flex items-center gap-2 min-w-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          musicPlayer.toggle(reelAudioKey, reelSong, reelSong.customAudioUrl)
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-sm border text-[11.5px] font-medium truncate max-w-full transition-colors ${
                          isReelSongPlaying
                            ? 'bg-amber-400/90 border-amber-200 text-slate-950 font-semibold'
                            : 'bg-black/35 border-white/15 text-white/95 hover:bg-black/55'
                        }`}
                      >
                        {isReelSongPlaying ? (
                          <Pause className="w-3 h-3 shrink-0 fill-current" />
                        ) : (
                          <Music2 className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">
                          {reelSong.title} · {reelSong.artist}
                          {post.location ? ` · ${post.location}` : ''}
                        </span>
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* Slim live playback progress line along bottom edge */}
              <div className="pointer-events-none absolute inset-x-0 bottom-[64px] lg:bottom-0 h-[2.5px] bg-white/25 z-20">
                <div
                  className="h-full bg-white transition-all duration-150 ease-linear"
                  style={{ width: idx === activeReelIdx ? `${progress}%` : '0%' }}
                />
              </div>
            </article>
          );
        })}
      </div>

      {/* SLIDE-UP COMMENTS SHEET */}
      {openCommentsPost && (() => {
        const comments = commentsByPost[openCommentsPost.id] || [];
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
            <div
              className="absolute inset-0"
              onClick={() => setOpenCommentsPost(null)}
            />
            <div className="relative w-full max-w-lg max-h-[72dvh] rounded-t-3xl bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-white/10 flex flex-col overflow-hidden animate-sheet-in">
              <div className="pt-2.5 pb-2 px-4 border-b border-slate-200 dark:border-white/10 flex flex-col items-center gap-2 shrink-0">
                <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/25" />
                <div className="w-full flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Comments ({formatCount(comments.length)})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOpenCommentsPost(null)}
                    aria-label="Close comments"
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {comments.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      No comments yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Start the conversation about @{openCommentsPost.authorUsername}&apos;s reel.
                    </p>
                  </div>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="space-y-0.5">
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-snug">
                        <span className="font-semibold text-slate-950 dark:text-white mr-1.5">
                          {c.authorUsername}
                        </span>
                        {c.text}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatTimeAgo(c.createdAtMs)}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = commentDraft.trim();
                  if (!trimmed) return;
                  onAddComment(openCommentsPost, trimmed.slice(0, LIMITS.COMMENT_MAX));
                  setCommentDraft('');
                }}
                className="p-3 border-t border-slate-200 dark:border-white/10 flex items-center gap-2 shrink-0 bg-white dark:bg-slate-950"
              >
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  maxLength={LIMITS.COMMENT_MAX}
                  placeholder={`Add a comment for @${openCommentsPost.authorUsername}...`}
                  className="flex-1 h-10 px-4 rounded-full bg-slate-100 dark:bg-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className={`h-10 px-4 rounded-full text-xs font-semibold shrink-0 disabled:opacity-40 ${accentButtonClass}`}
                >
                  Post
                </button>
              </form>
            </div>
          </div>
        );
      })()}

      {/* SLIDE-UP REEL OPTIONS SHEET (Download Lock / Use BG / Story Mention / Copy ID) */}
      {openMenuPost && (() => {
        const isOwner = openMenuPost.authorId === currentUserId;
        const canDownload = isOwner || Boolean(openMenuPost.allowDownload);
        const url = resolveMediaUrl(openMenuPost);
        const isPaused = pausedIds.has(openMenuPost.id);

        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
            <div className="absolute inset-0" onClick={() => setOpenMenuPost(null)} />
            <div className="relative w-full max-w-lg rounded-t-3xl bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-white/10 p-4 space-y-2 animate-sheet-in">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/25 mx-auto mb-2" />

              <button
                type="button"
                onClick={() => {
                  handleMediaTap(openMenuPost);
                  setOpenMenuPost(null);
                }}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-white/5 text-sm font-medium text-slate-900 dark:text-white flex items-center gap-3"
              >
                {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                {isPaused ? 'Resume reel' : 'Pause reel'}
              </button>

              {onMentionInStory && (
                <button
                  type="button"
                  onClick={() => {
                    onMentionInStory(openMenuPost.authorUsername);
                    setOpenMenuPost(null);
                  }}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-white/5 text-sm font-medium text-slate-900 dark:text-white flex items-center gap-3"
                >
                  <AtSign className="w-5 h-5" />
                  Mention @{openMenuPost.authorUsername} in Story
                </button>
              )}

              <button
                type="button"
                onClick={() => handleCopyId(openMenuPost.authorUsername)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-white/5 text-sm font-medium text-slate-900 dark:text-white flex items-center gap-3"
              >
                {copiedId === openMenuPost.authorUsername ? (
                  <Check className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Copy className="w-5 h-5" />
                )}
                {copiedId === openMenuPost.authorUsername
                  ? `Copied @${openMenuPost.authorUsername}`
                  : `Copy ID @${openMenuPost.authorUsername}`}
              </button>

              {isOwner && onToggleAllowDownload && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleAllowDownload(openMenuPost);
                    setOpenMenuPost(null);
                  }}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-white/5 text-sm font-medium text-slate-900 dark:text-white flex items-center gap-3"
                >
                  {openMenuPost.allowDownload ? (
                    <Lock className="w-5 h-5" />
                  ) : (
                    <Unlock className="w-5 h-5" />
                  )}
                  {openMenuPost.allowDownload
                    ? 'Lock downloads for everyone'
                    : 'Allow downloads for everyone'}
                </button>
              )}

              {canDownload ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onSetAsBackground(openMenuPost, url);
                      setOpenMenuPost(null);
                    }}
                    className={`w-full min-h-[46px] px-4 rounded-2xl text-sm font-semibold flex items-center gap-3 ${accentButtonClass}`}
                  >
                    <Wallpaper className="w-5 h-5" />
                    Set as MitraFeed Background
                  </button>
                  {showDownloadButton && (
                    <button
                      type="button"
                      onClick={() => {
                        downloadImageAsset(url, `${openMenuPost.authorUsername}-reel.jpg`);
                        setOpenMenuPost(null);
                      }}
                      className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-white/5 text-sm font-medium text-slate-900 dark:text-white flex items-center gap-3"
                    >
                      <Download className="w-5 h-5" />
                      Download reel cover
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onBlockedDownloadAttempt();
                    setOpenMenuPost(null);
                  }}
                  className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 dark:border-white/15 text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-3"
                >
                  <Lock className="w-5 h-5" />
                  Downloads locked by owner
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpenMenuPost(null)}
                className={`w-full min-h-[44px] rounded-2xl text-sm font-semibold ${accentTextClass}`}
              >
                Cancel
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
