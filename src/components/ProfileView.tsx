import { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Grid,
  Link2,
  Lock,
  Menu,
  Play,
  Plus,
  Repeat2,
  Search,
  TrendingUp,
  Wallpaper,
  X,
} from 'lucide-react';
import { BlockedUserEntry, GbPreferences, LIMITS, PostItem, UserProfileData } from '../types';
import { ASSETS, formatCount, getFilterClass, INITIAL_THREADS } from '../data/presets';
import { SettingsView } from './SettingsView';
import { ReelsIcon } from './ReelsIcon';

interface ProfileViewProps {
  isSignedIn: boolean;
  profile: UserProfileData;
  preferences: GbPreferences;
  userPosts: PostItem[];
  savedPosts: PostItem[];
  repostedPosts: PostItem[];
  likedCount: number;
  blockedUsers: BlockedUserEntry[];
  resolveMediaUrl: (post: PostItem) => string;
  accentButtonClass: string;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveProfile: (updates: { displayName: string; username: string; bio: string }) => Promise<void>;
  onChangePreferences: (partial: Partial<GbPreferences>) => void;
  onOpenStudio: () => void;
  onCreatePost: () => void;
  onSetAsBackground: (post: PostItem, url: string) => void;
  onUnblockUser: (entry: BlockedUserEntry) => void;
  onBlockedDownloadAttempt: () => void;
}

interface CommunityPerson {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

const COMMUNITY_PEOPLE: CommunityPerson[] = [
  ...INITIAL_THREADS.map((t) => ({
    id: t.id,
    username: t.username,
    displayName: t.displayName,
    avatarUrl: t.avatarUrl,
  })),
  {
    id: 'person-kabir',
    username: 'kabir.roasts',
    displayName: 'Kabir Mehta',
    avatarUrl: ASSETS.morningEspresso,
  },
  {
    id: 'person-seva',
    username: 'jaipur.mitraseva',
    displayName: 'Jaipur Mitra Seva',
    avatarUrl: ASSETS.heritageArch,
  },
  {
    id: 'person-trail',
    username: 'pahadi.helpdesk',
    displayName: 'Pahadi Helpdesk',
    avatarUrl: ASSETS.mountainPass,
  },
];

const INITIAL_HIGHLIGHTS = [
  { id: 'hl-1', label: 'Travel', imageUrl: ASSETS.mountainPass },
  { id: 'hl-2', label: 'Jaipur', imageUrl: ASSETS.heritageArch },
  { id: 'hl-3', label: 'Highlights', imageUrl: ASSETS.twilightLake },
];

const NOTE_STORAGE_KEY = 'mitrafeed_profile_note_v1';
const LINK_STORAGE_KEY = 'mitrafeed_profile_link_v1';
const FOLLOWING_STORAGE_KEY = 'mitrafeed_following_v1';
const REMOVED_FOLLOWERS_KEY = 'mitrafeed_removed_followers_v1';

function readStoredList(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function ProfileView({
  isSignedIn,
  profile,
  preferences,
  userPosts,
  savedPosts,
  repostedPosts,
  likedCount,
  blockedUsers,
  resolveMediaUrl,
  accentButtonClass,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onChangePreferences,
  onOpenStudio,
  onCreatePost,
  onSetAsBackground,
  onUnblockUser,
  onBlockedDownloadAttempt,
}: ProfileViewProps) {
  const [subTab, setSubTab] = useState<'posts' | 'reels' | 'reposts' | 'saved'>('posts');
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDashboardSheet, setShowDashboardSheet] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [followSearch, setFollowSearch] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);

  const [noteText, setNoteText] = useState<string>(() => {
    try {
      return localStorage.getItem(NOTE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(noteText);

  const [profileLink, setProfileLink] = useState<string>(() => {
    try {
      return localStorage.getItem(LINK_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [linkDraft, setLinkDraft] = useState(profileLink);

  const [followingSet, setFollowingSet] = useState<Set<string>>(
    () => new Set(readStoredList(FOLLOWING_STORAGE_KEY, ['thread-ananya', 'thread-rohan', 'person-kabir']))
  );
  const [removedFollowers, setRemovedFollowers] = useState<Set<string>>(
    () => new Set(readStoredList(REMOVED_FOLLOWERS_KEY, []))
  );

  const followerCount = Math.max(0, profile.followersCount - removedFollowers.size);
  const followingDelta = followingSet.size - 3;
  const followingCount = Math.max(0, profile.followingCount + followingDelta);

  const activeGrid = useMemo(() => {
    if (subTab === 'posts') return userPosts;
    if (subTab === 'reels') return userPosts.filter((p) => p.mediaType === 'reel');
    if (subTab === 'reposts') return repostedPosts;
    return savedPosts;
  }, [subTab, userPosts, repostedPosts, savedPosts]);

  const followersList = useMemo(() => {
    const q = followSearch.trim().toLowerCase();
    return COMMUNITY_PEOPLE.filter((p) => {
      if (removedFollowers.has(p.id)) return false;
      if (!q) return true;
      return p.username.toLowerCase().includes(q) || p.displayName.toLowerCase().includes(q);
    });
  }, [followSearch, removedFollowers]);

  const followingList = useMemo(() => {
    const q = followSearch.trim().toLowerCase();
    return COMMUNITY_PEOPLE.filter((p) => {
      if (!followingSet.has(p.id)) return false;
      if (!q) return true;
      return p.username.toLowerCase().includes(q) || p.displayName.toLowerCase().includes(q);
    });
  }, [followSearch, followingSet]);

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

  const removeFollower = (personId: string) => {
    setRemovedFollowers((prev) => {
      const next = new Set(prev).add(personId);
      try {
        localStorage.setItem(REMOVED_FOLLOWERS_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const trimmedLink = linkDraft.trim().slice(0, 120);
      setProfileLink(trimmedLink);
      try {
        localStorage.setItem(LINK_STORAGE_KEY, trimmedLink);
      } catch {
        // ignore
      }
      await onSaveProfile({
        displayName: displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || profile.displayName,
        username: username.trim().replace(/\s+/g, '_').slice(0, LIMITS.USERNAME_MAX) || profile.username,
        bio: bio.trim().slice(0, LIMITS.BIO_MAX),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteDraft.trim().slice(0, 40);
    setNoteText(cleaned);
    try {
      localStorage.setItem(NOTE_STORAGE_KEY, cleaned);
    } catch {
      // ignore
    }
    setEditingNote(false);
  };

  const handleShareProfile = async () => {
    const shareText = `Follow @${profile.username} on MitraFeed`;
    try {
      if (navigator.share) {
        await navigator.share({ title: profile.displayName, text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // dismissed
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  };

  return (
    <div className="bg-white dark:bg-slate-950/90 sm:gb-glass sm:rounded-[24px] sm:border border-slate-200/90 dark:border-white/10 min-h-[calc(100vh-56px)] sm:min-h-0 overflow-hidden pb-6">
      {/* Top Instagram Profile Bar: + | username v | Hamburger Menu */}
      <div className="sticky top-0 z-20 h-12 px-2 flex items-center justify-between bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-white/10">
        <button
          type="button"
          onClick={onCreatePost}
          aria-label="Create post or story"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-950 dark:text-white active:scale-95 transition-transform"
        >
          <Plus className="w-[26px] h-[26px] stroke-[1.9]" />
        </button>

        <button
          type="button"
          onClick={() => setFollowModal('followers')}
          className="min-h-[40px] px-2 flex items-center gap-1 text-slate-950 dark:text-white"
        >
          <span className="text-[17px] font-bold tracking-tight truncate max-w-[190px]">
            {profile.username}
          </span>
          <ChevronDown className="w-4 h-4 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Profile menu"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-950 dark:text-white active:scale-95 transition-transform"
        >
          <Menu className="w-6 h-6 stroke-[1.9]" />
        </button>
      </div>

      {/* Avatar + 3-Column Stats (Posts | Followers | Following) */}
      <div className="px-4 pt-5 pb-3 space-y-3.5">
        <div className="flex items-center gap-5">
          {/* Avatar with floating Note bubble & + badge */}
          <div className="relative shrink-0 pt-2">
            <button
              type="button"
              onClick={() => {
                setNoteDraft(noteText);
                setEditingNote(true);
              }}
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 px-2.5 py-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-[10px] font-medium text-slate-600 dark:text-slate-200 whitespace-nowrap shadow-sm max-w-[92px] truncate"
            >
              {noteText || 'Apna note...'}
            </button>
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-[82px] h-[82px] rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/20"
            />
            <button
              type="button"
              onClick={onCreatePost}
              aria-label="Add story"
              className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-2 border-white dark:border-slate-950 flex items-center justify-center shadow"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>

          {/* Right Name + 3 stacked stats */}
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-[15px] font-bold text-slate-950 dark:text-white truncate">
              {profile.displayName}
            </p>
            <div className="grid grid-cols-3 gap-2 text-left">
              <button
                type="button"
                onClick={() => setSubTab('posts')}
                className="flex flex-col leading-tight active:opacity-70"
              >
                <span className="text-[17px] font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatCount(userPosts.length)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">Posts</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFollowSearch('');
                  setFollowModal('followers');
                }}
                className="flex flex-col leading-tight active:opacity-70"
              >
                <span className="text-[17px] font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatCount(followerCount)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">Followers</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFollowSearch('');
                  setFollowModal('following');
                }}
                className="flex flex-col leading-tight active:opacity-70"
              >
                <span className="text-[17px] font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatCount(followingCount)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">Following</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bio & optional Link */}
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Community Creator · MitraFeed
          </p>
          <p className="text-[13.5px] text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
            {profile.bio}
          </p>
          {profileLink && (
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400 inline-flex items-center gap-1 pt-0.5 truncate max-w-full">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{profileLink}</span>
            </p>
          )}
        </div>

        {/* Compact Your Dashboard card — matches Image 1 */}
        <button
          type="button"
          onClick={() => setShowDashboardSheet(true)}
          className="w-full rounded-2xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 px-4 py-3 text-left transition-colors"
        >
          <p className="text-[13px] font-semibold text-slate-950 dark:text-white">
            Your dashboard
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 inline-flex items-center gap-1 mt-0.5">
            <TrendingUp className="w-3.5 h-3.5" />
            611 views in the last 30 days
          </p>
        </button>

        {/* 3 Equal Profile Action Buttons — matches Image 1 */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setDisplayName(profile.displayName);
              setUsername(profile.username);
              setBio(profile.bio);
              setLinkDraft(profileLink);
              setEditing((v) => !v);
            }}
            className="min-h-[38px] px-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-[12px] font-semibold text-slate-950 dark:text-white whitespace-nowrap transition-colors"
          >
            Edit profile
          </button>
          <button
            type="button"
            onClick={handleShareProfile}
            className="min-h-[38px] px-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-[12px] font-semibold text-slate-950 dark:text-white whitespace-nowrap transition-colors"
          >
            {shareCopied ? 'Copied!' : 'Share profile'}
          </button>
          <button
            type="button"
            onClick={onOpenStudio}
            className="min-h-[38px] px-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-[12px] font-semibold text-slate-950 dark:text-white whitespace-nowrap transition-colors"
          >
            BG Studio
          </button>
        </div>

        {/* Highlights Row — matches Image 1 */}
        <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pt-1 pb-1">
          <button
            type="button"
            onClick={onCreatePost}
            className="flex flex-col items-center gap-1.5 shrink-0 w-16"
          >
            <div className="w-16 h-16 rounded-full border border-slate-300 dark:border-white/25 flex items-center justify-center text-slate-900 dark:text-white">
              <Plus className="w-6 h-6 stroke-[1.6]" />
            </div>
            <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200">New</span>
          </button>
          {INITIAL_HIGHLIGHTS.map((hl) => (
            <div key={hl.id} className="flex flex-col items-center gap-1.5 shrink-0 w-16">
              <div className="w-16 h-16 rounded-full p-[2px] border border-slate-300 dark:border-white/25">
                <img
                  src={hl.imageUrl}
                  alt={hl.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate w-full text-center">
                {hl.label}
              </span>
            </div>
          ))}
        </div>

        {/* Inline Edit Profile Form */}
        {editing && (
          <form
            onSubmit={handleSave}
            className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={LIMITS.DISPLAY_NAME_MAX}
                placeholder="Display name"
                className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={LIMITS.USERNAME_MAX}
                placeholder="Username"
                className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              maxLength={LIMITS.BIO_MAX}
              placeholder="Write a short bio..."
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none resize-none"
            />
            <input
              type="text"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              maxLength={120}
              placeholder="Website or profile link (optional)"
              className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[38px] px-4 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold ${accentButtonClass}`}
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Clean Icon-Only 4-Tab Bar directly above grid: Posts | Reels | Reposts | Saved */}
      <div className="grid grid-cols-4 border-y border-slate-200 dark:border-white/10">
        {(
          [
            { id: 'posts', label: 'Posts', icon: Grid },
            { id: 'reels', label: 'Reels', icon: ReelsIcon },
            { id: 'reposts', label: 'Reposts', icon: Repeat2 },
            { id: 'saved', label: 'Saved', icon: Bookmark },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              aria-label={tab.label}
              className={`min-h-[46px] flex items-center justify-center border-b-2 transition-colors ${
                active
                  ? 'border-slate-950 dark:border-white text-slate-950 dark:text-white'
                  : 'border-transparent text-slate-400 dark:text-slate-500'
              }`}
            >
              {tab.id === 'reels' ? (
                <ReelsIcon className="w-[22px] h-[22px]" active={active} />
              ) : (
                <Icon className="w-[22px] h-[22px]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Flush 3-Column Square Photo Grid */}
      {activeGrid.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-2">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {subTab === 'posts' && 'No posts yet'}
            {subTab === 'reels' && 'No reels yet'}
            {subTab === 'reposts' && 'No reposts yet'}
            {subTab === 'saved' && 'No saved photos yet'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {subTab === 'posts' && 'Tap + to share your first photo or reel on MitraFeed.'}
            {subTab === 'reels' && 'Reels you upload will show up here.'}
            {subTab === 'reposts' && 'Tap the Repost (gola) icon on any post to feature it here.'}
            {subTab === 'saved' && 'Tap the bookmark icon on any post to save it here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-0.5 pt-0.5">
          {activeGrid.map((post) => {
            const url = resolveMediaUrl(post);
            const canDownload = post.authorId === profile.uid || Boolean(post.allowDownload);
            return (
              <div
                key={post.id}
                onContextMenu={(e) => {
                  if (!canDownload) {
                    e.preventDefault();
                    onBlockedDownloadAttempt();
                  }
                }}
                className="group relative aspect-square bg-slate-900 overflow-hidden protect-media"
              >
                <img
                  src={url}
                  alt={post.caption}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  className={`w-full h-full object-cover protect-media ${getFilterClass(post.filterName)}`}
                />
                {post.mediaType === 'reel' && (
                  <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center">
                    <Play className="w-3 h-3 fill-white ml-0.5" />
                  </span>
                )}
                {canDownload ? (
                  <button
                    type="button"
                    onClick={() => onSetAsBackground(post, url)}
                    className="absolute inset-x-1.5 bottom-1.5 min-h-[30px] rounded-lg bg-black/70 text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center justify-center gap-1"
                  >
                    <Wallpaper className="w-3 h-3" />
                    Use BG
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onBlockedDownloadAttempt}
                    aria-label="Download locked by owner"
                    className="absolute left-1.5 bottom-1.5 w-6 h-6 rounded-full bg-black/55 text-white/85 flex items-center justify-center"
                  >
                    <Lock className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* FOLLOWERS / FOLLOWING INTERACTIVE MODAL */}
      {followModal && (
        <div
          onClick={() => setFollowModal(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-in w-full max-w-md bg-white dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden max-h-[82vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10">
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                @{profile.username}
              </h2>
              <button
                type="button"
                onClick={() => setFollowModal(null)}
                aria-label="Close followers"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setFollowModal('followers')}
                className={`min-h-[42px] text-xs font-semibold border-b-2 transition-colors ${
                  followModal === 'followers'
                    ? 'border-slate-950 dark:border-white text-slate-950 dark:text-white'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {formatCount(followerCount)} Followers
              </button>
              <button
                type="button"
                onClick={() => setFollowModal('following')}
                className={`min-h-[42px] text-xs font-semibold border-b-2 transition-colors ${
                  followModal === 'following'
                    ? 'border-slate-950 dark:border-white text-slate-950 dark:text-white'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {formatCount(followingCount)} Following
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 dark:border-white/10">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={followSearch}
                  onChange={(e) => setFollowSearch(e.target.value)}
                  placeholder="Search people..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-slate-100 dark:bg-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {(followModal === 'followers' ? followersList : followingList).length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No accounts found.
                </p>
              ) : (
                (followModal === 'followers' ? followersList : followingList).map((person) => {
                  const isFollowing = followingSet.has(person.id);
                  return (
                    <div key={person.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={person.avatarUrl}
                          alt={person.displayName}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200 dark:border-white/15"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-950 dark:text-white truncate">
                            {person.username}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {person.displayName}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {followModal === 'followers' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleFollow(person.id)}
                              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-semibold transition-colors ${
                                isFollowing
                                  ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                                  : accentButtonClass
                              }`}
                            >
                              {isFollowing ? 'Following' : 'Follow'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFollower(person.id)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-white/10 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-500"
                            >
                              Remove
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleFollow(person.id)}
                            className="min-h-[32px] px-3.5 rounded-lg bg-slate-100 dark:bg-white/10 text-[11px] font-semibold text-slate-900 dark:text-white hover:bg-rose-50 hover:text-rose-600"
                          >
                            Following
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* NOTE EDITOR SHEET */}
      {editingNote && (
        <div
          onClick={() => setEditingNote(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-in w-full max-w-xs bg-white dark:bg-slate-900 rounded-3xl p-5 space-y-3 border border-slate-200 dark:border-white/15 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              Your profile note
            </h3>
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              maxLength={40}
              placeholder="Share a short thought..."
              className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 text-sm text-slate-900 dark:text-white focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNote(false)}
                className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold ${accentButtonClass}`}
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DASHBOARD SHEET */}
      {showDashboardSheet && (
        <div
          onClick={() => setShowDashboardSheet(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-in w-full max-w-md bg-white dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/15 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Your dashboard
              </h3>
              <button
                type="button"
                onClick={() => setShowDashboardSheet(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3">
                <p className="text-lg font-bold text-slate-950 dark:text-white tabular-nums">611</p>
                <p className="text-[11px] text-slate-500">Views</p>
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3">
                <p className="text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatCount(followerCount)}
                </p>
                <p className="text-[11px] text-slate-500">Followers</p>
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3">
                <p className="text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatCount(repostedPosts.length)}
                </p>
                <p className="text-[11px] text-slate-500">Reposts</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL INSTAGRAM-STYLE SETTINGS AND ACTIVITY SYSTEM */}
      {menuOpen && (
        <SettingsView
          isSignedIn={isSignedIn}
          profile={profile}
          preferences={preferences}
          userPosts={userPosts}
          savedPosts={savedPosts}
          likedCount={likedCount}
          repostedCount={repostedPosts.length}
          blockedUsers={blockedUsers}
          accentButtonClass={accentButtonClass}
          onClose={() => setMenuOpen(false)}
          onChangePreferences={onChangePreferences}
          onOpenStudio={onOpenStudio}
          onOpenSaved={() => setSubTab('saved')}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          onUnblockUser={onUnblockUser}
        />
      )}
    </div>
  );
}
