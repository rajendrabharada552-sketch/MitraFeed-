import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bookmark,
  Download,
  Flag,
  Heart,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Repeat2,
  Send,
  Trash2,
  Wallpaper,
} from 'lucide-react';
import { CommentItem, LIMITS, PostItem, SongInfo } from '../types';
import { formatCount, formatTimeAgo, getFilterClass } from '../data/presets';
import { downloadImageAsset, isVideoMediaUrl } from '../utils/localMedia';
import { getDefaultSongForPostId, musicPlayer } from '../utils/musicEngine';

interface PostCardProps {
  post: PostItem;
  resolvedMediaUrl: string;
  isLiked: boolean;
  isSaved: boolean;
  isReposted: boolean;
  repostsCount: number;
  sharesCount: number;
  isOwner: boolean;
  comments: CommentItem[];
  doubleTapEnabled: boolean;
  showDownloadButton: boolean;
  accentTextClass: string;
  accentButtonClass: string;
  onToggleLike: (post: PostItem) => void;
  onToggleSave: (post: PostItem) => void;
  onToggleRepost: (post: PostItem) => void;
  onSharePost: (post: PostItem) => void;
  onAddComment: (post: PostItem, text: string) => void;
  onDeletePost: (post: PostItem) => void;
  onSetAsBackground: (post: PostItem, resolvedUrl: string) => void;
  onReportPost: (post: PostItem) => void;
  onBlockUser: (post: PostItem) => void;
  onToggleAllowDownload: (post: PostItem) => void;
  onBlockedDownloadAttempt: () => void;
  onSelectMention?: (username: string) => void;
  onOpenComments?: () => void;
  song?: SongInfo | null;
  resolvedSongAudioUrl?: string | null;
  onChangeSong?: (post: PostItem) => void;
  onSendSongToOwner?: (post: PostItem, song: SongInfo) => void;
}

export function PostCard({
  post,
  resolvedMediaUrl,
  isLiked,
  isSaved,
  isReposted,
  repostsCount,
  sharesCount,
  isOwner,
  comments,
  doubleTapEnabled,
  showDownloadButton,
  accentTextClass,
  accentButtonClass,
  onToggleLike,
  onToggleSave,
  onToggleRepost,
  onSharePost,
  onAddComment,
  onDeletePost,
  onSetAsBackground,
  onReportPost,
  onBlockUser,
  onToggleAllowDownload,
  onBlockedDownloadAttempt,
  onSelectMention,
  song,
  resolvedSongAudioUrl,
  onChangeSong,
  onSendSongToOwner,
}: PostCardProps) {
  const canDownload = isOwner || Boolean(post.allowDownload);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [bgAppliedNotice, setBgAppliedNotice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const lastTapRef = useRef(0);

  const effectiveSong = song === null ? null : song || post.song || getDefaultSongForPostId(post.id);
  const songPlayKey = `post:${post.id}`;
  const isSongPlaying = activeAudioKey === songPlayKey;

  useEffect(() => {
    return musicPlayer.subscribe((key) => setActiveAudioKey(key));
  }, []);

  const handleMediaClick = () => {
    if (!doubleTapEnabled) return;
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      if (!isLiked) onToggleLike(post);
      setShowHeartBurst(true);
      window.setTimeout(() => setShowHeartBurst(false), 740);
    }
    lastTapRef.current = now;
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(post, trimmed.slice(0, LIMITS.COMMENT_MAX));
    setCommentText('');
    setCommentsOpen(true);
  };

  const handleShare = () => {
    onSharePost(post);
  };

  const handleUseBg = () => {
    onSetAsBackground(post, resolvedMediaUrl);
    setBgAppliedNotice(true);
    window.setTimeout(() => setBgAppliedNotice(false), 1900);
  };

  return (
    <article className="bg-white dark:bg-slate-950/90 sm:gb-glass sm:rounded-[24px] border-y sm:border border-slate-200/90 dark:border-white/10 overflow-hidden transition-colors sm:shadow-lg sm:shadow-black/10">
      {/* Clean edge-to-edge media frame; square on mobile so the full 5-icon action bar sits above the fold */}
      <div
        onClick={handleMediaClick}
        onContextMenu={(e) => {
          if (!canDownload) {
            e.preventDefault();
            onBlockedDownloadAttempt();
          }
        }}
        className="relative w-full aspect-square sm:aspect-[4/5] bg-slate-950 overflow-hidden cursor-pointer select-none protect-media"
      >
        {!imgFailed && resolvedMediaUrl ? (
          isVideoMediaUrl(resolvedMediaUrl) ? (
            <video
              src={resolvedMediaUrl}
              playsInline
              loop
              muted
              autoPlay
              controlsList="nodownload"
              disablePictureInPicture
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover protect-media ${getFilterClass(post.filterName)}`}
            />
          ) : (
            <img
              src={resolvedMediaUrl}
              alt={post.caption || `Photo by ${post.authorUsername}`}
              referrerPolicy="no-referrer"
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover protect-media ${getFilterClass(post.filterName)}`}
            />
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400">
            <ImageIcon className="w-8 h-8" />
            <span className="text-xs">{post.category} photo</span>
          </div>
        )}

        {/* Top gradient scrim so overlaid creator name & menu stay crystal clear */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 via-black/35 to-transparent pointer-events-none" />

        {/* Overlaid Header */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-3.5 py-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-[2px] rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500 shrink-0">
              <img
                src={post.authorAvatar || resolvedMediaUrl}
                alt={post.authorDisplayName}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-9 h-9 rounded-full object-cover border border-black/40 protect-media"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate drop-shadow-sm">
                {post.authorUsername}
              </p>
              <p className="text-[11px] text-white/85 truncate drop-shadow-sm">
                {post.location || post.category} · {formatTimeAgo(post.createdAtMs)}
              </p>
            </div>
          </div>

          <div className="relative flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Post options"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-white hover:bg-black/35 transition-colors drop-shadow"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-10 z-20 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 space-y-0.5">
                {canDownload && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      handleUseBg();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                  >
                    <Wallpaper className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    {bgAppliedNotice ? 'Background applied' : 'Use as Background'}
                  </button>
                )}
                {showDownloadButton && resolvedMediaUrl && canDownload ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      downloadImageAsset(resolvedMediaUrl, `${post.authorUsername}-${post.id}.jpg`);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                  >
                    <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Download photo
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onBlockedDownloadAttempt();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                  >
                    <Lock className="w-4 h-4" />
                    Downloads locked by owner
                  </button>
                )}
                {isOwner && onChangeSong && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onChangeSong(post);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                  >
                    <Music2 className="w-4 h-4 text-amber-500" />
                    {effectiveSong ? 'Change song' : 'Add song'}
                  </button>
                )}
                {!isOwner && effectiveSong && onSendSongToOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSendSongToOwner(post, effectiveSong);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                  >
                    <Send className="w-4 h-4 text-amber-500" />
                    Send song to @{post.authorUsername}
                  </button>
                )}
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleAllowDownload(post);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 text-left"
                    >
                      <span className="inline-flex items-center gap-2">
                        {post.allowDownload ? (
                          <Download className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Lock className="w-4 h-4 text-amber-500" />
                        )}
                        Allow downloads
                      </span>
                      <span className="text-[11px] font-semibold">
                        {post.allowDownload ? 'On' : 'Off'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDeletePost(post);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 text-left"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete post
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onReportPost(post);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-left"
                    >
                      <Flag className="w-4 h-4 text-amber-500" />
                      Report post
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onBlockUser(post);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 text-left"
                    >
                      <Ban className="w-4 h-4" />
                      Block @{post.authorUsername}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Playable Song Pill overlaid bottom-left on photo */}
        {effectiveSong && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-3 bottom-3 z-10 max-w-[82%] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() =>
                musicPlayer.toggle(
                  songPlayKey,
                  effectiveSong,
                  resolvedSongAudioUrl || effectiveSong.customAudioUrl
                )
              }
              aria-label={isSongPlaying ? `Pause ${effectiveSong.title}` : `Play ${effectiveSong.title}`}
              className={`min-h-[30px] pl-1.5 pr-3 rounded-full backdrop-blur-md border text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-lg transition-all active:scale-95 ${
                isSongPlaying
                  ? 'bg-amber-500/90 border-amber-200/80 text-slate-950'
                  : 'bg-black/55 border-white/20 hover:bg-black/70'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  isSongPlaying ? 'bg-slate-950/15' : 'bg-white/20'
                }`}
              >
                {isSongPlaying ? (
                  <Pause className="w-2.5 h-2.5 fill-current" />
                ) : (
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                )}
              </span>
              <Music2 className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {effectiveSong.title} · {effectiveSong.artist}
              </span>
            </button>
            {!isOwner && onSendSongToOwner && (
              <button
                type="button"
                onClick={() => onSendSongToOwner(post, effectiveSong)}
                title={`Send song to @${post.authorUsername}`}
                aria-label={`Send song to @${post.authorUsername}`}
                className="w-[30px] h-[30px] rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/75 active:scale-95 transition-transform shrink-0"
              >
                <Send className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {showHeartBurst && (
          <div className="absolute left-1/2 top-1/2 pointer-events-none animate-heart-pop z-20">
            <Heart className="w-24 h-24 fill-rose-500 text-rose-500 drop-shadow-2xl" />
          </div>
        )}
      </div>

      {/* Prominent 5-icon Instagram Action Bar right below the photo: Like, Comment, Repost (Gola), Share, Save */}
      <div className="px-4 pt-2 pb-4 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onToggleLike(post)}
              aria-label={isLiked ? 'Unlike post' : 'Like post'}
              className={`min-h-[42px] px-0.5 inline-flex items-center gap-1.5 rounded-xl transition-transform active:scale-90 whitespace-nowrap shrink-0 ${
                isLiked
                  ? 'text-rose-500'
                  : 'text-slate-900 dark:text-white hover:text-rose-500'
              }`}
            >
              <Heart className={`w-[24px] h-[24px] ${isLiked ? 'fill-rose-500' : ''}`} />
              <span className="text-[13px] sm:text-sm font-semibold tabular-nums">
                {formatCount(post.likesCount)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen((prev) => !prev)}
              aria-label="Toggle comments"
              className="min-h-[42px] px-0.5 inline-flex items-center gap-1.5 rounded-xl text-slate-900 dark:text-white hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-[23px] h-[23px]" />
              <span className="text-[13px] sm:text-sm font-semibold tabular-nums">
                {formatCount(comments.length)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onToggleRepost(post)}
              aria-label={isReposted ? 'Undo repost' : 'Repost'}
              title={isReposted ? 'Reposted' : 'Repost'}
              className={`min-h-[42px] px-0.5 inline-flex items-center gap-1.5 rounded-xl transition-transform active:scale-90 whitespace-nowrap shrink-0 ${
                isReposted
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <Repeat2 className={`w-[23px] h-[23px] ${isReposted ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[13px] sm:text-sm font-semibold tabular-nums">
                {formatCount(repostsCount)}
              </span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share post"
              title="Share post"
              className="min-h-[42px] px-0.5 inline-flex items-center gap-1.5 rounded-xl text-slate-900 dark:text-white hover:opacity-75 transition-transform active:scale-90 whitespace-nowrap shrink-0"
            >
              <Send className="w-[21px] h-[21px]" />
              <span className="text-[13px] sm:text-sm font-semibold tabular-nums">
                {formatCount(sharesCount)}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(post)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
            title={isSaved ? 'Saved' : 'Save post'}
            className={`min-w-[42px] min-h-[42px] -mr-2 flex items-center justify-center rounded-xl transition-transform active:scale-90 shrink-0 ${
              isSaved
                ? accentTextClass
                : 'text-slate-900 dark:text-white hover:opacity-75'
            }`}
          >
            <Bookmark className={`w-[23px] h-[23px] ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Caption with clickable @mentions */}
        {post.caption && (
          <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
            <span className="font-semibold text-slate-950 dark:text-white mr-1.5">
              {post.authorUsername}
            </span>
            {post.caption.split(/(@[a-zA-Z0-9._]+)/g).map((part, i) =>
              part.startsWith('@') && part.length > 1 ? (
                <button
                  key={`${part}-${i}`}
                  type="button"
                  onClick={() => onSelectMention?.(part.slice(1))}
                  className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  {part}
                </button>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </p>
        )}

        {/* Tagged people row */}
        {post.taggedUsers && post.taggedUsers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {post.taggedUsers.map((handle) => (
              <button
                key={handle}
                type="button"
                onClick={() => onSelectMention?.(handle)}
                className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-semibold text-sky-700 dark:text-sky-400 hover:opacity-80"
              >
                @{handle}
              </button>
            ))}
          </div>
        )}

        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {formatTimeAgo(post.createdAtMs)}
        </p>

        {/* Comments summary */}
        {comments.length > 0 && !commentsOpen && (
          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            View {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </button>
        )}

        {commentsOpen && (
          <div className="pt-2 space-y-2 border-t border-slate-900/10 dark:border-white/10">
            {comments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No comments yet. Say something nice.</p>
            ) : (
              comments.map((c) => (
                <p key={c.id} className="text-sm text-slate-800 dark:text-slate-200 leading-snug">
                  <span className="font-semibold text-slate-950 dark:text-white mr-1.5">
                    {c.authorUsername}
                  </span>
                  {c.text}
                </p>
              ))
            )}
          </div>
        )}

        {/* Add comment */}
        <form onSubmit={handleSubmitComment} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength={LIMITS.COMMENT_MAX}
            placeholder="Add a comment..."
            className="flex-1 h-10 px-3.5 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-slate-500 dark:focus:border-white/30"
          />
          {commentText.trim() && (
            <button
              type="submit"
              className={`h-10 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${accentButtonClass}`}
            >
              Post
            </button>
          )}
        </form>
      </div>
    </article>
  );
}
