import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Bookmark,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  Lock,
  MessageCircle,
  Play,
  Repeat2,
  Search,
  Send,
  Wallpaper,
  X,
} from 'lucide-react';
import { CommentItem, DirectoryPerson, LIMITS, PostCategory, PostItem } from '../types';
import { formatCount, getFilterClass } from '../data/presets';
import { isVideoMediaUrl } from '../utils/localMedia';

interface ExploreViewProps {
  posts: PostItem[];
  currentUserId: string;
  resolveMediaUrl: (post: PostItem) => string;
  accentButtonClass: string;
  onSetAsBackground: (post: PostItem, url: string) => void;
  onToggleLike: (post: PostItem) => void;
  onToggleSave: (post: PostItem) => void;
  onToggleRepost: (post: PostItem) => void;
  onSharePost: (post: PostItem) => void;
  onAddComment: (post: PostItem, text: string) => void;
  onBlockedDownloadAttempt: () => void;
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
  repostedIds: Set<string>;
  shareOffsets: Record<string, number>;
  commentsByPost: Record<string, CommentItem[]>;
  accentTextClass: string;
  creatorDirectory: DirectoryPerson[];
  initialSearch?: string;
  onMentionInStory: (username: string) => void;
}

type RecentSearchEntry =
  | {
      id: string;
      kind: 'account';
      username: string;
      displayName: string;
      avatarUrl?: string;
      personId?: string;
    }
  | {
      id: string;
      kind: 'query';
      text: string;
    };

const RECENT_STORAGE_KEY = 'mitrafeed_recent_searches_v1';
const FOLLOWING_STORAGE_KEY = 'mitrafeed_following_v1';

const DEFAULT_RECENTS: RecentSearchEntry[] = [
  {
    id: 'acc-ananya.lens',
    kind: 'account',
    username: 'ananya.lens',
    displayName: 'Ananya Sharma',
    personId: 'thread-ananya',
  },
  {
    id: 'q-jaipur-architecture',
    kind: 'query',
    text: 'Jaipur architecture',
  },
  {
    id: 'acc-rohan.rides',
    kind: 'account',
    username: 'rohan.rides',
    displayName: 'Rohan Verma',
    personId: 'thread-rohan',
  },
  {
    id: 'q-community-help',
    kind: 'query',
    text: 'Community Help',
  },
  {
    id: 'q-mountain-pass',
    kind: 'query',
    text: 'mountain pass',
  },
];

const FILTER_TABS: ('All' | PostCategory)[] = [
  'All',
  'Community Help',
  'Travel',
  'Architecture',
  'Coffee',
  'Portraits',
  'Lifestyle',
];

function formatViews(post: PostItem): string {
  const base = Math.max(120, post.likesCount * 14 + (post.commentsCount || 0) * 9);
  if (base >= 1_000_000) return `${(base / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (base >= 1_000) return `${(base / 1_000).toFixed(base >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return String(base);
}

function loadRecents(): RecentSearchEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return DEFAULT_RECENTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return DEFAULT_RECENTS;
  } catch {
    return DEFAULT_RECENTS;
  }
}

function loadFollowingSet(): Set<string> {
  try {
    const raw = localStorage.getItem(FOLLOWING_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : ['thread-ananya', 'thread-rohan']);
  } catch {
    return new Set(['thread-ananya', 'thread-rohan']);
  }
}

export function ExploreView({
  posts,
  currentUserId,
  resolveMediaUrl,
  accentButtonClass,
  onSetAsBackground,
  onToggleLike,
  onToggleSave,
  onToggleRepost,
  onSharePost,
  onAddComment,
  onBlockedDownloadAttempt,
  likedPostIds,
  savedPostIds,
  repostedIds,
  shareOffsets,
  commentsByPost,
  accentTextClass,
  creatorDirectory,
  initialSearch = '',
  onMentionInStory,
}: ExploreViewProps) {
  const [queryText, setQueryText] = useState(initialSearch);
  const [searchActive, setSearchActive] = useState(Boolean(initialSearch));
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'All' | PostCategory>('All');
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearchEntry[]>(loadRecents);
  const [followingSet, setFollowingSet] = useState<Set<string>>(loadFollowingSet);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearch) {
      setQueryText(initialSearch);
      setSearchActive(true);
      setSavedOnly(false);
    }
  }, [initialSearch]);

  useEffect(() => {
    if (searchActive) {
      setFollowingSet(loadFollowingSet());
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchActive]);

  const persistRecents = (next: RecentSearchEntry[]) => {
    setRecentSearches(next);
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const addRecentQuery = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const id = `q-${trimmed.toLowerCase()}`;
    const entry: RecentSearchEntry = { id, kind: 'query', text: trimmed };
    persistRecents([entry, ...recentSearches.filter((r) => r.id !== id)].slice(0, 12));
  };

  const addRecentAccount = (person: DirectoryPerson) => {
    const id = `acc-${person.username.toLowerCase()}`;
    const entry: RecentSearchEntry = {
      id,
      kind: 'account',
      username: person.username,
      displayName: person.displayName,
      avatarUrl: person.avatarUrl,
      personId: person.id,
    };
    persistRecents([entry, ...recentSearches.filter((r) => r.id !== id)].slice(0, 12));
  };

  const removeRecent = (id: string) => {
    persistRecents(recentSearches.filter((r) => r.id !== id));
  };

  const clearAllRecents = () => {
    persistRecents([]);
  };

  const cleanHandle = queryText.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 32);

  const matchedAccounts = useMemo(() => {
    const q = queryText.trim().replace(/^@+/, '').toLowerCase();
    return creatorDirectory.filter((person) => {
      if (!q) return true;
      return (
        person.username.toLowerCase().includes(q) ||
        person.displayName.toLowerCase().includes(q)
      );
    });
  }, [creatorDirectory, queryText]);

  const toggleFollow = (personId: string) => {
    setFollowingSet((prev) => {
      const next = new Set(prev);
      if (next.has(personId)) next.delete(personId);
      else next.add(personId);
      try {
        localStorage.setItem(FOLLOWING_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopyId = (username: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`@${username}`).catch(() => {});
    }
    setCopiedId(username);
    window.setTimeout(() => setCopiedId((c) => (c === username ? null : c)), 1400);
  };

  const isInSearchMode = searchActive || queryText.trim().length > 0;

  const filteredPosts = useMemo(() => {
    const q = queryText.trim().replace(/^@+/, '').toLowerCase();
    return posts.filter((post) => {
      if (savedOnly && !savedPostIds.has(post.id)) return false;
      const catMatch = !isInSearchMode || activeCategory === 'All' || post.category === activeCategory;
      const textMatch =
        !q ||
        post.caption.toLowerCase().includes(q) ||
        post.authorUsername.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        (post.taggedUsers || []).some((u) => u.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [posts, queryText, activeCategory, savedOnly, savedPostIds, isInSearchMode]);

  const handleBackFromSearch = () => {
    setSearchActive(false);
    setQueryText('');
    setActiveCategory('All');
    inputRef.current?.blur();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    if (!trimmed) return;
    const lowerHandle = trimmed.replace(/^@+/, '').toLowerCase();
    const exactAccount = creatorDirectory.find(
      (p) => p.username.toLowerCase() === lowerHandle
    );
    if (exactAccount) {
      addRecentAccount(exactAccount);
    } else {
      addRecentQuery(trimmed);
    }
  };

  const renderGridTile = (post: PostItem) => {
    const url = resolveMediaUrl(post);
    const canDownload = post.authorId === currentUserId || Boolean(post.allowDownload);
    return (
      <button
        key={post.id}
        type="button"
        onClick={() => {
          setCommentsOpen(false);
          setSelectedPost(post);
        }}
        onContextMenu={(e) => {
          if (!canDownload) {
            e.preventDefault();
            onBlockedDownloadAttempt();
          }
        }}
        className="group relative aspect-[4/5] overflow-hidden bg-slate-200 dark:bg-slate-900 text-left protect-media focus:outline-none"
      >
        {isVideoMediaUrl(url) ? (
          <video
            src={url}
            playsInline
            muted
            loop
            autoPlay
            controlsList="nodownload"
            disablePictureInPicture
            className={`w-full h-full object-cover protect-media transition-transform duration-300 group-hover:scale-105 ${getFilterClass(post.filterName)}`}
          />
        ) : (
          <img
            src={url}
            alt={post.caption}
            referrerPolicy="no-referrer"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            className={`w-full h-full object-cover protect-media transition-transform duration-300 group-hover:scale-105 ${getFilterClass(post.filterName)}`}
          />
        )}
        {post.mediaType === 'reel' && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center">
            <Play className="w-3 h-3 fill-white ml-0.5" />
          </span>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 text-white text-[11px] font-semibold tracking-tight drop-shadow tabular-nums">
          <Eye className="w-3.5 h-3.5 stroke-[2.2]" />
          {formatViews(post)}
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-slate-950 pb-6 sm:rounded-3xl sm:overflow-hidden sm:border sm:border-slate-200/80 dark:sm:border-white/10">
      {/* Sticky Instagram-style Search Top Bar */}
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-950 px-3 pt-2.5 pb-2.5 border-b border-transparent">
        {isInSearchMode ? (
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBackFromSearch}
              aria-label="Back to Explore"
              className="min-w-[38px] min-h-[38px] -ml-1 flex items-center justify-center rounded-full text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2]" />
            </button>
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search followers, @ID, or places"
                className="w-full h-10 pl-10 pr-9 rounded-full bg-slate-100 dark:bg-white/10 text-[14px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-white/20"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryText('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSavedOnly(false);
                setSearchActive(true);
              }}
              className="flex-1 min-w-0 h-10 px-4 rounded-full bg-slate-100 dark:bg-white/10 flex items-center gap-2.5 text-left text-slate-500 dark:text-slate-400 active:opacity-80 transition-opacity"
            >
              <Search className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span className="text-[14px] truncate">Search followers or @ID</span>
            </button>
            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-label={savedOnly ? 'Show all Explore posts' : 'Show saved posts'}
              title={savedOnly ? 'Show all Explore posts' : 'Saved posts'}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
                savedOnly
                  ? 'text-slate-950 dark:text-white bg-slate-100 dark:bg-white/10'
                  : 'text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Bookmark className={`w-[22px] h-[22px] stroke-[1.9] ${savedOnly ? 'fill-current' : ''}`} />
            </button>
          </div>
        )}
      </div>

      {/* MODE 1: ACTIVE SEARCH (Empty input -> Recent Followers & Searches) */}
      {isInSearchMode && !queryText.trim() && (
        <section className="px-4 pt-1 pb-6 space-y-2">
          <div className="flex items-center justify-between py-1">
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Recent
            </h2>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={clearAllRecents}
                className={`text-[13px] font-semibold ${accentTextClass} hover:opacity-80`}
              >
                Clear all
              </button>
            )}
          </div>

          {recentSearches.length === 0 ? (
            <div className="py-12 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No recent searches
              </p>
              <p className="text-xs text-slate-500">
                Search for followers, @usernames, or places above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100/70 dark:divide-white/5">
              {recentSearches.map((entry) => {
                if (entry.kind === 'account') {
                  const matchedDir = creatorDirectory.find(
                    (p) => p.username.toLowerCase() === entry.username.toLowerCase()
                  );
                  const avatar = entry.avatarUrl || matchedDir?.avatarUrl;
                  const personId = entry.personId || matchedDir?.id || '';
                  const isFollowing = personId ? followingSet.has(personId) : false;

                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (matchedDir) addRecentAccount(matchedDir);
                          setQueryText(`@${entry.username}`);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        {avatar ? (
                          <img
                            src={avatar}
                            alt={entry.displayName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200 dark:border-white/15"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                            <AtSign className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
                            {entry.username}
                          </p>
                          <p className="text-[12.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {entry.displayName}
                            {isFollowing ? ' · Following' : ''}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecent(entry.id)}
                        aria-label={`Remove ${entry.username} from recent searches`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        addRecentQuery(entry.text);
                        setQueryText(entry.text);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <div className="w-11 h-11 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                        <Clock className="w-5 h-5 stroke-[1.75]" />
                      </div>
                      <span className="text-[14px] font-normal text-slate-900 dark:text-slate-100 truncate">
                        {entry.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecent(entry.id)}
                      aria-label={`Remove ${entry.text} from recent searches`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Suggested Followers list when empty search is active */}
          {creatorDirectory.length > 0 && (
            <div className="pt-4 space-y-2">
              <h3 className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                Followers & IDs
              </h3>
              <div className="space-y-1">
                {creatorDirectory.slice(0, 6).map((person) => {
                  const isFollowing = followingSet.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between gap-2.5 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          addRecentAccount(person);
                          setQueryText(`@${person.username}`);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <img
                          src={person.avatarUrl}
                          alt={person.displayName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-white/15"
                        />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">
                            {person.username}
                          </p>
                          <p className="text-[12px] text-slate-500 truncate">
                            {person.displayName}
                            {isFollowing ? ' · Following' : ''}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollow(person.id)}
                        className={`min-h-[32px] px-3.5 rounded-lg text-xs font-semibold shrink-0 ${
                          isFollowing
                            ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                            : accentButtonClass
                        }`}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODE 2: ACTIVE SEARCH WITH QUERY (Matching Followers, Custom @ID & Matching Posts) */}
      {isInSearchMode && queryText.trim().length > 0 && (
        <div className="space-y-4">
          <section className="px-4 pt-1 space-y-2.5">
            {/* Direct action card for ANY typed custom @ID */}
            {cleanHandle &&
              !matchedAccounts.some(
                (a) => a.username.toLowerCase() === cleanHandle.toLowerCase()
              ) && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-white flex items-center justify-center shrink-0">
                      <AtSign className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        @{cleanHandle}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Mention in your story or open on Instagram
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMentionInStory(cleanHandle)}
                      className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 ${accentButtonClass}`}
                    >
                      <AtSign className="w-3.5 h-3.5" />
                      Story
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyId(cleanHandle)}
                      className="min-h-[34px] px-2.5 rounded-xl bg-slate-200/70 dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1"
                    >
                      {copiedId === cleanHandle ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      ID
                    </button>
                    <a
                      href={`https://www.instagram.com/${encodeURIComponent(cleanHandle)}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-2.5 rounded-xl bg-slate-200/70 dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1"
                    >
                      IG
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

            {matchedAccounts.length > 0 && (
              <div className="space-y-1.5">
                {matchedAccounts.slice(0, 12).map((person) => {
                  const isFollowing = followingSet.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between gap-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => addRecentAccount(person)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <img
                          src={person.avatarUrl}
                          alt={person.displayName}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200 dark:border-white/15"
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
                            @{person.username}
                          </p>
                          <p className="text-[12px] text-slate-500 truncate mt-0.5">
                            {person.displayName}
                            {isFollowing ? ' · Following' : ''}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMentionInStory(person.username)}
                          title={`Mention @${person.username} in story`}
                          className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-white/10 text-[11px] font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1"
                        >
                          <AtSign className="w-3 h-3" />
                          Story
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFollow(person.id)}
                          className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                            isFollowing
                              ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                              : accentButtonClass
                          }`}
                        >
                          {isFollowing ? 'Following' : 'Follow'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyId(person.username)}
                          aria-label={`Copy @${person.username}`}
                          title="Copy ID"
                          className="min-w-[30px] min-h-[32px] rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center"
                        >
                          {copiedId === person.username ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={`https://www.instagram.com/${encodeURIComponent(person.username)}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open @${person.username} on Instagram`}
                          title="Open on Instagram"
                          className="min-w-[30px] min-h-[32px] rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Category filter strip shown during active search */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={`min-h-[32px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === tab
                      ? accentButtonClass
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </section>

          {filteredPosts.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-1.5">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No matching posts
              </p>
              <p className="text-xs text-slate-500">
                Try another keyword or switch category to All.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-[2px] bg-white dark:bg-slate-950">
              {filteredPosts.map(renderGridTile)}
            </div>
          )}
        </div>
      )}

      {/* MODE 3: DEFAULT EXPLORE GRID (Edge-to-edge crisp 3-col portrait grid matching screenshot) */}
      {!isInSearchMode && (
        <div>
          {savedOnly && (
            <div className="px-4 pb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Saved posts ({filteredPosts.length})
              </span>
              <button
                type="button"
                onClick={() => setSavedOnly(false)}
                className={`text-xs font-semibold ${accentTextClass}`}
              >
                Show all
              </button>
            </div>
          )}

          {filteredPosts.length === 0 ? (
            <div className="px-6 py-16 text-center space-y-2">
              <Bookmark className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {savedOnly ? 'No saved posts yet' : 'No posts to explore'}
              </p>
              <p className="text-xs text-slate-500">
                {savedOnly
                  ? 'Tap the bookmark icon under any post to save it here.'
                  : 'Check back soon for new community photos.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-[2px] bg-white dark:bg-slate-950 pt-1">
              {filteredPosts.map(renderGridTile)}
            </div>
          )}
        </div>
      )}

      {/* Detail Lightbox */}
      {selectedPost && (() => {
        const canDownloadSelected =
          selectedPost.authorId === currentUserId || Boolean(selectedPost.allowDownload);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="animate-sheet-in gb-glass-strong max-w-3xl w-full rounded-3xl border border-white/15 overflow-hidden grid grid-cols-1 md:grid-cols-2">
              <div
                onContextMenu={(e) => {
                  if (!canDownloadSelected) {
                    e.preventDefault();
                    onBlockedDownloadAttempt();
                  }
                }}
                className="relative aspect-square md:aspect-auto md:min-h-[400px] bg-slate-950 protect-media"
              >
                {isVideoMediaUrl(resolveMediaUrl(selectedPost)) ? (
                  <video
                    src={resolveMediaUrl(selectedPost)}
                    controls
                    playsInline
                    loop
                    autoPlay
                    muted
                    controlsList="nodownload"
                    disablePictureInPicture
                    className={`w-full h-full object-cover protect-media ${getFilterClass(selectedPost.filterName)}`}
                  />
                ) : (
                  <img
                    src={resolveMediaUrl(selectedPost)}
                    alt={selectedPost.caption}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    className={`w-full h-full object-cover protect-media ${getFilterClass(selectedPost.filterName)}`}
                  />
                )}
              </div>
              <div className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {selectedPost.authorUsername}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {selectedPost.location} · {selectedPost.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPost(null)}
                      aria-label="Close preview"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {selectedPost.caption}
                  </p>
                </div>
                {(() => {
                  const liked = likedPostIds.has(selectedPost.id);
                  const saved = savedPostIds.has(selectedPost.id);
                  const reposted = repostedIds.has(selectedPost.id);
                  const commentsCount = (commentsByPost[selectedPost.id] || []).length;
                  const baseReposts = selectedPost.isDemo ? Math.max(1, Math.round(selectedPost.likesCount * 0.04)) : 0;
                  const baseShares = selectedPost.isDemo ? Math.max(1, Math.round(selectedPost.likesCount * 0.012)) : 0;
                  const repostsCount = baseReposts + (reposted ? 1 : 0);
                  const sharesCount = baseShares + (shareOffsets[selectedPost.id] || 0);

                  return (
                    <div className="space-y-3 pt-3 border-t border-slate-900/10 dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleLike(selectedPost)}
                            aria-label={liked ? 'Unlike post' : 'Like post'}
                            className={`min-h-[40px] inline-flex items-center gap-1.5 transition-transform active:scale-90 whitespace-nowrap shrink-0 ${
                              liked ? 'text-rose-500' : 'text-slate-900 dark:text-white hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`w-[22px] h-[22px] ${liked ? 'fill-rose-500' : ''}`} />
                            <span className="text-xs font-semibold tabular-nums">
                              {formatCount(selectedPost.likesCount)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCommentsOpen((prev) => !prev)}
                            aria-label="Toggle comments"
                            className="min-h-[40px] inline-flex items-center gap-1.5 text-slate-900 dark:text-white hover:opacity-75 whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="w-[21px] h-[21px]" />
                            <span className="text-xs font-semibold tabular-nums">
                              {formatCount(commentsCount)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleRepost(selectedPost)}
                            aria-label={reposted ? 'Undo repost' : 'Repost'}
                            className={`min-h-[40px] inline-flex items-center gap-1.5 transition-transform active:scale-90 whitespace-nowrap shrink-0 ${
                              reposted
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400'
                            }`}
                          >
                            <Repeat2 className={`w-[21px] h-[21px] ${reposted ? 'stroke-[2.5]' : ''}`} />
                            <span className="text-xs font-semibold tabular-nums">
                              {formatCount(repostsCount)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSharePost(selectedPost)}
                            aria-label="Share post"
                            className="min-h-[40px] inline-flex items-center gap-1.5 text-slate-900 dark:text-white hover:opacity-75 transition-transform active:scale-90 whitespace-nowrap shrink-0"
                          >
                            <Send className="w-[19px] h-[19px]" />
                            <span className="text-xs font-semibold tabular-nums">
                              {formatCount(sharesCount)}
                            </span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSave(selectedPost)}
                          aria-label={saved ? 'Remove bookmark' : 'Save post'}
                          className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-transform active:scale-90 shrink-0 ${
                            saved ? accentTextClass : 'text-slate-900 dark:text-white hover:opacity-75'
                          }`}
                        >
                          <Bookmark className={`w-[21px] h-[21px] ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      {commentsOpen && (
                        <div className="space-y-2 max-h-36 overflow-y-auto pt-1">
                          {(commentsByPost[selectedPost.id] || []).length === 0 ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              No comments yet. Say something nice.
                            </p>
                          ) : (
                            (commentsByPost[selectedPost.id] || []).map((c) => (
                              <p key={c.id} className="text-xs text-slate-800 dark:text-slate-200">
                                <span className="font-semibold text-slate-950 dark:text-white mr-1">
                                  {c.authorUsername}
                                </span>
                                {c.text}
                              </p>
                            ))
                          )}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const trimmed = commentDraft.trim();
                              if (!trimmed) return;
                              onAddComment(selectedPost, trimmed.slice(0, LIMITS.COMMENT_MAX));
                              setCommentDraft('');
                            }}
                            className="flex items-center gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              maxLength={LIMITS.COMMENT_MAX}
                              placeholder="Add a comment..."
                              className="flex-1 h-9 px-3 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
                            />
                            {commentDraft.trim() && (
                              <button
                                type="submit"
                                className={`h-9 px-3 rounded-xl text-xs font-semibold shrink-0 ${accentButtonClass}`}
                              >
                                Post
                              </button>
                            )}
                          </form>
                        </div>
                      )}

                      {canDownloadSelected ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSetAsBackground(selectedPost, resolveMediaUrl(selectedPost));
                            setSelectedPost(null);
                          }}
                          className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 ${accentButtonClass}`}
                        >
                          <Wallpaper className="w-4 h-4" />
                          Set as Background
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onBlockedDownloadAttempt}
                          className="w-full min-h-[42px] px-4 rounded-xl border border-slate-900/15 dark:border-white/15 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-2"
                        >
                          <Lock className="w-4 h-4" />
                          Downloads locked by owner
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
