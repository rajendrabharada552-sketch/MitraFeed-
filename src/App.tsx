import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BellRing,
  Camera,
  ChevronDown,
  Compass,
  Heart,
  Home,
  LogIn,
  MessageSquare,
  Plus,
  PlusSquare,
  Search,
  Send,
  Upload,
  User as UserIcon,
  Wallpaper,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  AppTab,
  BlockedUserEntry,
  ChatMessageItem,
  CommentItem,
  FeedFilter,
  FilterName,
  GbPreferences,
  PostCategory,
  PostItem,
  ReportReason,
  SongInfo,
  StoryItem,
  UserProfileData,
} from './types';
import {
  ACCENT_OPTIONS,
  ASSETS,
  BACKGROUND_PRESETS,
  DEFAULT_PREFERENCES,
  INITIAL_COMMENTS,
  INITIAL_MESSAGES,
  INITIAL_POSTS,
  INITIAL_STORIES,
  INITIAL_THREADS,
} from './data/presets';
import {
  fileToCompressedDataUrl,
  getLocalImage,
  saveLocalImage,
} from './utils/localMedia';
import { StoryViewer } from './components/StoryViewer';
import { PostCard } from './components/PostCard';
import { CreatePostModal } from './components/CreatePostModal';
import { BackgroundStudio } from './components/BackgroundStudio';
import { ExploreView } from './components/ExploreView';
import { ReelsView } from './components/ReelsView';
import { ChatView } from './components/ChatView';
import { ProfileView } from './components/ProfileView';
import { ReelsIcon } from './components/ReelsIcon';
import { ReportPostModal } from './components/ReportPostModal';
import {
  formatHHMM12h,
  getReminderCountdownText,
  getTodayKey,
  loadReelReminder,
  ReelReminderModal,
  ReelReminderSettings,
  saveReelReminder,
} from './components/ReelReminderModal';
import { SongPickerModal } from './components/SongPickerModal';
import { StoryCameraModal, StoryCameraMode } from './components/StoryCameraModal';

const PREFS_STORAGE_KEY = 'mitrafeed_prefs_v2';
const LOCAL_POSTS_KEY = 'gb_ig_local_posts_v1';
const LOCAL_SAVED_KEY = 'gb_ig_local_saved_v1';
const LOCAL_LIKED_KEY = 'gb_ig_local_liked_v1';
const LOCAL_PROFILE_KEY = 'gb_ig_local_profile_v1';
const LOCAL_BLOCKED_KEY = 'mitrafeed_blocked_v1';
const LOCAL_REPOSTED_KEY = 'mitrafeed_reposted_v1';
const LOCAL_SHARE_COUNTS_KEY = 'mitrafeed_share_counts_v1';
const LOCAL_POST_TAGS_KEY = 'mitrafeed_post_tags_v1';

const GUEST_PROFILE: UserProfileData = {
  uid: 'guest',
  username: 'mitra_member',
  displayName: 'Mitra Member',
  bio: 'Apni feed, apni community — sharing photos, reels, and community help on MitraFeed.',
  avatarUrl: ASSETS.creatorDusk,
  followersCount: 1240,
  followingCount: 186,
};

const FEED_FILTERS: FeedFilter[] = ['All', 'Photos', 'Reels', 'Community Help'];

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [preferences, setPreferences] = useState<GbPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...readJsonStorage<Partial<GbPreferences>>(PREFS_STORAGE_KEY, {}),
  }));

  const [profile, setProfile] = useState<UserProfileData>(() =>
    readJsonStorage<UserProfileData>(LOCAL_PROFILE_KEY, GUEST_PROFILE)
  );

  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customChatBgUrl, setCustomChatBgUrl] = useState<string | null>(null);
  const [localMediaMap, setLocalMediaMap] = useState<Record<string, string>>({});

  const [cloudPosts, setCloudPosts] = useState<PostItem[]>([]);
  const [localPosts, setLocalPosts] = useState<PostItem[]>(() =>
    readJsonStorage<PostItem[]>(LOCAL_POSTS_KEY, [])
  );

  const [likedIds, setLikedIds] = useState<Set<string>>(
    () => new Set(readJsonStorage<string[]>(LOCAL_LIKED_KEY, []))
  );
  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set(readJsonStorage<string[]>(LOCAL_SAVED_KEY, []))
  );
  const [repostedIds, setRepostedIds] = useState<Set<string>>(
    () => new Set(readJsonStorage<string[]>(LOCAL_REPOSTED_KEY, []))
  );
  const [shareOffsets, setShareOffsets] = useState<Record<string, number>>(
    () => readJsonStorage<Record<string, number>>(LOCAL_SHARE_COUNTS_KEY, {})
  );
  const [taggedUsersByPost, setTaggedUsersByPost] = useState<Record<string, string[]>>(
    () => readJsonStorage<Record<string, string[]>>(LOCAL_POST_TAGS_KEY, {})
  );
  const [exploreInitialSearch, setExploreInitialSearch] = useState('');
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
  const [demoLikeOffsets, setDemoLikeOffsets] = useState<Record<string, number>>({});

  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>(() => {
    const mapped: Record<string, CommentItem[]> = {};
    for (const [postId, list] of Object.entries(INITIAL_COMMENTS)) {
      mapped[postId] = list.map((c) => ({
        id: c.id,
        postId,
        authorId: 'demo',
        authorUsername: c.authorUsername,
        text: c.text,
        createdAtMs: c.createdAtMs,
      }));
    }
    return mapped;
  });

  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [viewedStoryIds, setViewedStoryIds] = useState<Set<string>>(new Set());
  const [openStoryIndex, setOpenStoryIndex] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>(INITIAL_MESSAGES);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createInitialType, setCreateInitialType] = useState<'photo' | 'reel' | 'story'>('photo');
  const [showDirectCamera, setShowDirectCamera] = useState(false);
  const [directCameraMode, setDirectCameraMode] = useState<StoryCameraMode>('story');
  const [showReelReminderModal, setShowReelReminderModal] = useState(false);
  const [reelReminder, setReelReminder] = useState<ReelReminderSettings>(loadReelReminder);
  const [reelReminderDueBanner, setReelReminderDueBanner] = useState(false);
  const [postSongs, setPostSongs] = useState<Record<string, SongInfo | null>>(() =>
    readJsonStorage<Record<string, SongInfo | null>>('mitrafeed_post_songs_v1', {})
  );
  const [songPickerPost, setSongPickerPost] = useState<PostItem | null>(null);
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showFeedSearchBar, setShowFeedSearchBar] = useState(false);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('All');
  const [feedSearch, setFeedSearch] = useState('');
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserEntry[]>(() =>
    readJsonStorage<BlockedUserEntry[]>(LOCAL_BLOCKED_KEY, [])
  );
  const [reportTarget, setReportTarget] = useState<PostItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const quickUploadRef = useRef<HTMLInputElement>(null);

  const openCreateWithType = (type: 'photo' | 'reel' | 'story' = 'photo') => {
    setCreateInitialType(type);
    setShowCreateModal(true);
  };

  const handleUpdateReelReminder = (next: ReelReminderSettings) => {
    setReelReminder(next);
    saveReelReminder(next);
    const check = getReminderCountdownText(new Date(), next.timeHHMM);
    setReelReminderDueBanner(
      next.enabled && check.isDue && next.lastDismissedDate !== getTodayKey()
    );
  };

  // Check scheduled Reel upload time periodically
  useEffect(() => {
    const checkDue = () => {
      if (!reelReminder.enabled) {
        setReelReminderDueBanner(false);
        return;
      }
      const todayKey = getTodayKey();
      const status = getReminderCountdownText(new Date(), reelReminder.timeHHMM);
      if (status.isDue && reelReminder.lastDismissedDate !== todayKey) {
        setReelReminderDueBanner(true);
      } else {
        setReelReminderDueBanner(false);
      }
    };
    checkDue();
    const id = window.setInterval(checkDue, 15000);
    return () => window.clearInterval(id);
  }, [reelReminder]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  };

  // Sync Tailwind dark class + CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const accent = ACCENT_OPTIONS[preferences.accentColor];
    root.style.setProperty('--accent-main', accent.hex);
    root.style.setProperty('--accent-soft', accent.soft);
    root.style.setProperty('--card-bg-opacity', String(preferences.cardOpacity / 100));
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // ignore quota errors
    }
  }, [preferences]);

  // Load saved custom photo backgrounds from IndexedDB
  useEffect(() => {
    getLocalImage('gb_custom_bg').then((url) => {
      if (url) setCustomBgUrl(url);
    });
    getLocalImage('gb_custom_chat_bg').then((url) => {
      if (url) setCustomChatBgUrl(url);
    });
  }, []);

  // Load any local uploaded images & custom song audio referenced by posts
  useEffect(() => {
    const all = [...localPosts, ...cloudPosts];
    all.forEach((p) => {
      if (p.mediaUrl.startsWith('local:') && !localMediaMap[p.mediaUrl]) {
        const key = p.mediaUrl.slice(6);
        getLocalImage(key).then((url) => {
          if (url) {
            setLocalMediaMap((prev) => ({ ...prev, [p.mediaUrl]: url }));
          }
        });
      }
    });
    Object.values(postSongs).forEach((s) => {
      const ref = s?.customAudioUrl;
      if (ref && ref.startsWith('local:') && !localMediaMap[ref]) {
        const key = ref.slice(6);
        getLocalImage(key).then((url) => {
          if (url) {
            setLocalMediaMap((prev) => ({ ...prev, [ref]: url }));
          }
        });
      }
    });
  }, [localPosts, cloudPosts, postSongs]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load public posts from Firestore once auth is ready (gracefully falls back to demo feed)
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    async function loadFeed() {
      try {
        const q = query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          limit(40)
        );
        const snap = await getDocs(q);
        const loaded: PostItem[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: data.id || d.id,
            authorId: data.authorId,
            authorUsername: data.authorUsername,
            authorDisplayName: data.authorDisplayName,
            authorAvatar: data.authorAvatar || '',
            caption: data.caption || '',
            location: data.location || '',
            mediaUrl: data.mediaUrl,
            mediaType: data.mediaType || 'photo',
            filterName: data.filterName || 'Normal',
            category: data.category || 'Lifestyle',
            likesCount: Number(data.likesCount || 0),
            commentsCount: Number(data.commentsCount || 0),
            visibility: data.visibility || 'public',
            allowDownload: Boolean(data.allowDownload),
            createdAtMs: created,
          };
        });
        if (active) {
          setCloudPosts(loaded.sort((a, b) => b.createdAtMs - a.createdAtMs));
        }
      } catch (err) {
        console.warn('Public feed fetch skipped:', err);
      }
    }
    loadFeed();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  // Load signed-in user profile, private preferences, savedPosts, likedPosts, chatMessages
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    let active = true;

    async function hydrateUser() {
      try {
        // Profile
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists() && active) {
          const data = userSnap.data();
          setProfile({
            uid,
            username: data.username || 'mitra_user',
            displayName: data.displayName || user?.displayName || 'Mitra User',
            bio: data.bio || '',
            avatarUrl: data.avatarUrl || user?.photoURL || ASSETS.creatorDusk,
            followersCount: Number(data.followersCount || 0),
            followingCount: Number(data.followingCount || 0),
          });
        } else {
          const cleanUsername = (user?.email?.split('@')[0] || 'gb_user')
            .replace(/[^a-zA-Z0-9_]/g, '_')
            .slice(0, 28);
          const fresh: UserProfileData = {
            uid,
            username: cleanUsername.length >= 2 ? cleanUsername : 'gb_user',
            displayName: (user?.displayName || 'Mitra Member').slice(0, 50),
            bio: 'Apni feed, apni community — sharing moments on MitraFeed.',
            avatarUrl: (user?.photoURL || ASSETS.creatorDusk).slice(0, 500),
            followersCount: 0,
            followingCount: 0,
          };
          await setDoc(userRef, {
            ...fresh,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (active) setProfile(fresh);
        }

        // Preferences
        const prefRef = doc(db, 'users', uid, 'private', 'preferences');
        const prefSnap = await getDoc(prefRef);
        if (prefSnap.exists() && active) {
          const p = prefSnap.data();
          setPreferences({
            bgPresetId: p.bgPresetId || DEFAULT_PREFERENCES.bgPresetId,
            chatBgPresetId: p.chatBgPresetId || DEFAULT_PREFERENCES.chatBgPresetId,
            bgBlur: Number(p.bgBlur ?? DEFAULT_PREFERENCES.bgBlur),
            bgDim: Number(p.bgDim ?? DEFAULT_PREFERENCES.bgDim),
            cardOpacity: Number(p.cardOpacity ?? DEFAULT_PREFERENCES.cardOpacity),
            accentColor: p.accentColor || DEFAULT_PREFERENCES.accentColor,
            themeMode: p.themeMode || DEFAULT_PREFERENCES.themeMode,
            hideSeenReceipts: Boolean(p.hideSeenReceipts),
            hideTypingIndicator: Boolean(p.hideTypingIndicator),
            ghostStoryView: Boolean(p.ghostStoryView),
            showDownloadButton: Boolean(p.showDownloadButton),
            doubleTapLike: Boolean(p.doubleTapLike),
          });
        } else {
          await setDoc(prefRef, {
            ownerId: uid,
            ...preferences,
            updatedAt: serverTimestamp(),
          });
        }

        // Liked & Saved
        const likedSnap = await getDocs(
          query(collection(db, 'users', uid, 'likedPosts'), where('ownerId', '==', uid), limit(100))
        );
        const savedSnap = await getDocs(
          query(collection(db, 'users', uid, 'savedPosts'), where('ownerId', '==', uid), limit(100))
        );
        if (active) {
          setLikedIds((prev) => {
            const merged = new Set(prev);
            likedSnap.docs.forEach((d) => merged.add(d.data().postId || d.id));
            return merged;
          });
          setSavedIds((prev) => {
            const merged = new Set(prev);
            savedSnap.docs.forEach((d) => merged.add(d.data().postId || d.id));
            return merged;
          });
        }

        // Owner private posts
        const ownPostsSnap = await getDocs(
          query(collection(db, 'posts'), where('authorId', '==', uid), limit(40))
        );
        if (active && !ownPostsSnap.empty) {
          const ownPosts: PostItem[] = ownPostsSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              authorId: data.authorId,
              authorUsername: data.authorUsername,
              authorDisplayName: data.authorDisplayName,
              authorAvatar: data.authorAvatar || '',
              caption: data.caption || '',
              location: data.location || '',
              mediaUrl: data.mediaUrl,
              mediaType: data.mediaType || 'photo',
              filterName: data.filterName || 'Normal',
              category: data.category || 'Lifestyle',
              likesCount: Number(data.likesCount || 0),
              commentsCount: Number(data.commentsCount || 0),
              visibility: data.visibility || 'public',
              allowDownload: Boolean(data.allowDownload),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          setCloudPosts((prev) => {
            const map = new Map<string, PostItem>();
            [...ownPosts, ...prev].forEach((p) => map.set(p.id, p));
            return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
          });
        }

        // Chat messages
        const msgSnap = await getDocs(
          query(collection(db, 'users', uid, 'chatMessages'), where('ownerId', '==', uid), limit(100))
        );
        if (active && !msgSnap.empty) {
          const cloudMsgs: ChatMessageItem[] = msgSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              threadId: data.threadId,
              sender: data.sender,
              senderName: data.senderName,
              text: data.text,
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          setMessages([...INITIAL_MESSAGES, ...cloudMsgs.sort((a, b) => a.createdAtMs - b.createdAtMs)]);
        }

        // Blocked users
        const blockedSnap = await getDocs(
          query(collection(db, 'users', uid, 'blockedUsers'), where('ownerId', '==', uid), limit(100))
        );
        if (active && !blockedSnap.empty) {
          const cloudBlocked: BlockedUserEntry[] = blockedSnap.docs.map((d) => {
            const data = d.data();
            return {
              blockedId: data.blockedId || d.id,
              username: data.username || d.id,
            };
          });
          setBlockedUsers((prev) => {
            const map = new Map<string, BlockedUserEntry>();
            [...prev, ...cloudBlocked].forEach((b) => map.set(b.blockedId, b));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        console.warn('User hydration warning:', err);
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  // Persist local fallbacks
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_BLOCKED_KEY, JSON.stringify(blockedUsers));
    } catch {
      // ignore
    }
  }, [blockedUsers]);
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(localPosts));
    } catch {
      // ignore
    }
  }, [localPosts]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(Array.from(savedIds)));
    } catch {
      // ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_LIKED_KEY, JSON.stringify(Array.from(likedIds)));
    } catch {
      // ignore
    }
  }, [likedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_REPOSTED_KEY, JSON.stringify(Array.from(repostedIds)));
    } catch {
      // ignore
    }
  }, [repostedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_SHARE_COUNTS_KEY, JSON.stringify(shareOffsets));
    } catch {
      // ignore
    }
  }, [shareOffsets]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_POST_TAGS_KEY, JSON.stringify(taggedUsersByPost));
    } catch {
      // ignore
    }
  }, [taggedUsersByPost]);

  // Combine posts neatly, hiding any blocked creators
  const blockedIdSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedId)),
    [blockedUsers]
  );

  const allPosts = useMemo(() => {
    const map = new Map<string, PostItem>();
    [...localPosts, ...cloudPosts, ...INITIAL_POSTS].forEach((p) => {
      if (blockedIdSet.has(p.authorId)) return;
      if (!map.has(p.id)) {
        const offset = p.isDemo ? demoLikeOffsets[p.id] || 0 : 0;
        map.set(p.id, {
          ...p,
          likesCount: Math.max(0, p.likesCount + offset),
          taggedUsers: taggedUsersByPost[p.id] || p.taggedUsers || [],
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [localPosts, cloudPosts, demoLikeOffsets, blockedIdSet, taggedUsersByPost]);

  const creatorDirectory = useMemo(() => {
    const map = new Map<string, { id: string; username: string; displayName: string; avatarUrl: string }>();
    INITIAL_THREADS.forEach((t) => {
      map.set(t.username.toLowerCase(), {
        id: t.id,
        username: t.username,
        displayName: t.displayName,
        avatarUrl: t.avatarUrl,
      });
    });
    stories.forEach((s) => {
      if (s.isOwn) return;
      if (!map.has(s.username.toLowerCase())) {
        map.set(s.username.toLowerCase(), {
          id: s.id,
          username: s.username,
          displayName: s.displayName,
          avatarUrl: s.avatarUrl,
        });
      }
    });
    allPosts.forEach((p) => {
      if (!map.has(p.authorUsername.toLowerCase())) {
        map.set(p.authorUsername.toLowerCase(), {
          id: p.authorId,
          username: p.authorUsername,
          displayName: p.authorDisplayName,
          avatarUrl: p.authorAvatar || ASSETS.creatorDusk,
        });
      }
    });
    return Array.from(map.values());
  }, [stories, allPosts]);

  const filteredFeedPosts = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    return allPosts.filter((post) => {
      const catMatch =
        feedFilter === 'All' ||
        (feedFilter === 'Photos' && post.mediaType === 'photo' && post.category !== 'Community Help') ||
        (feedFilter === 'Reels' && post.mediaType === 'reel') ||
        (feedFilter === 'Community Help' && post.category === 'Community Help');
      const searchMatch =
        !q ||
        post.caption.toLowerCase().includes(q) ||
        post.authorUsername.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [allPosts, feedFilter, feedSearch]);

  const userPosts = useMemo(
    () =>
      allPosts.filter(
        (p) => (user && p.authorId === user.uid) || (!user && p.authorId === 'guest')
      ),
    [allPosts, user]
  );

  const savedPosts = useMemo(
    () => allPosts.filter((p) => savedIds.has(p.id)),
    [allPosts, savedIds]
  );

  const resolveMediaUrl = (post: PostItem): string => {
    if (post.mediaUrl.startsWith('local:')) {
      return localMediaMap[post.mediaUrl] || ASSETS.twilightLake;
    }
    return post.mediaUrl;
  };

  // Resolve active full-bleed app photo background
  const activeBgPreset = BACKGROUND_PRESETS.find((p) => p.id === preferences.bgPresetId);
  const activeBgUrl = activeBgPreset?.isCustom ? customBgUrl : activeBgPreset?.imageUrl || null;
  const activeBgGradient = activeBgPreset?.gradient || null;

  // Resolve active chat photo background
  const activeChatPreset = BACKGROUND_PRESETS.find((p) => p.id === preferences.chatBgPresetId);
  const activeChatBgUrl = activeChatPreset?.isCustom
    ? customChatBgUrl
    : activeChatPreset?.imageUrl || ASSETS.monsoonBokeh;

  const accent = ACCENT_OPTIONS[preferences.accentColor];

  const handleUpdatePreferences = (partial: Partial<GbPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...partial };
      if (user) {
        const prefRef = doc(db, 'users', user.uid, 'private', 'preferences');
        updateDoc(prefRef, {
          ...partial,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          setDoc(prefRef, {
            ownerId: user.uid,
            ...next,
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/preferences`));
        });
      }
      return next;
    });
  };

  const handleUploadCustomBg = async (file: File) => {
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1600, 0.85);
      await saveLocalImage('gb_custom_bg', dataUrl);
      setCustomBgUrl(dataUrl);
      handleUpdatePreferences({ bgPresetId: 'custom-photo' });
      showToast('Custom photo background applied');
    } catch {
      showToast('Could not read that photo');
    }
  };

  const handleUploadCustomChatBg = async (file: File) => {
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1400, 0.84);
      await saveLocalImage('gb_custom_chat_bg', dataUrl);
      setCustomChatBgUrl(dataUrl);
      handleUpdatePreferences({ chatBgPresetId: 'custom-photo' });
      showToast('Chat photo wallpaper updated');
    } catch {
      showToast('Could not read that photo');
    }
  };

  const handleSetPostAsBackground = async (_post: PostItem, url: string) => {
    const presetMatch = BACKGROUND_PRESETS.find((p) => p.imageUrl === url);
    if (presetMatch) {
      handleUpdatePreferences({ bgPresetId: presetMatch.id });
    } else {
      await saveLocalImage('gb_custom_bg', url);
      setCustomBgUrl(url);
      handleUpdatePreferences({ bgPresetId: 'custom-photo' });
    }
    showToast('MitraFeed background updated');
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to MitraFeed');
    } catch {
      showToast('Sign-in was cancelled');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(readJsonStorage<UserProfileData>(LOCAL_PROFILE_KEY, GUEST_PROFILE));
    showToast('Signed out');
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    username: string;
    bio: string;
  }) => {
    const next = { ...profile, ...updates };
    setProfile(next);
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    } else {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(next));
    }
    showToast('Profile saved');
  };

  const handlePublishPost = async (payload: {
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
  }) => {
    if (payload.mediaType === 'story') {
      const ownStory: StoryItem = {
        id: 'story-me',
        username: profile.username || 'aapki_story',
        displayName: 'Your Story',
        avatarUrl: profile.avatarUrl,
        imageUrl: payload.mediaUrl,
        caption: payload.caption || 'Shared on MitraFeed Story',
        location: payload.location || 'MitraFeed',
        timeAgo: 'Just now',
        allowDownload: payload.allowDownload,
        isOwn: true,
        mentions: payload.taggedUsers,
        isHighlighted: false,
        song: payload.song || undefined,
      };
      setStories((prev) => {
        const others = prev.filter((s) => !s.isOwn);
        return [ownStory, ...others];
      });
      setOpenStoryIndex(0);
      showToast(
        payload.taggedUsers.length > 0
          ? `Story shared with @${payload.taggedUsers.join(', @')}`
          : 'Story shared'
      );
      return;
    }

    const postId = makeId('post');
    let storedMediaUrl = payload.mediaUrl;
    if (payload.isLocalUpload) {
      const localKey = `media_${postId}`;
      await saveLocalImage(localKey, payload.mediaUrl);
      storedMediaUrl = `local:${localKey}`;
      setLocalMediaMap((prev) => ({ ...prev, [storedMediaUrl]: payload.mediaUrl }));
    }

    if (payload.song) {
      let songToSave: SongInfo = { ...payload.song };
      if (songToSave.customAudioUrl && songToSave.customAudioUrl.startsWith('data:audio/')) {
        const audioKey = `audio_${postId}`;
        await saveLocalImage(audioKey, songToSave.customAudioUrl);
        setLocalMediaMap((prev) => ({
          ...prev,
          [`local:${audioKey}`]: songToSave.customAudioUrl!,
        }));
        songToSave = {
          ...songToSave,
          customAudioUrl: `local:${audioKey}`,
        };
      }
      setPostSongs((prev) => {
        const next = { ...prev, [postId]: songToSave };
        try {
          localStorage.setItem('mitrafeed_post_songs_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }

    if (payload.taggedUsers.length > 0) {
      setTaggedUsersByPost((prev) => ({ ...prev, [postId]: payload.taggedUsers }));
    }

    const newPost: PostItem = {
      id: postId,
      authorId: user ? user.uid : 'guest',
      authorUsername: profile.username,
      authorDisplayName: profile.displayName,
      authorAvatar: profile.avatarUrl,
      caption: payload.caption,
      location: payload.location,
      mediaUrl: storedMediaUrl,
      mediaType: payload.mediaType,
      filterName: payload.filterName,
      category: payload.category,
      likesCount: 0,
      commentsCount: 0,
      visibility: payload.visibility,
      allowDownload: payload.allowDownload,
      taggedUsers: payload.taggedUsers,
      song: payload.song || undefined,
      createdAtMs: Date.now(),
    };

    if (user) {
      try {
        await setDoc(doc(db, 'posts', postId), {
          id: newPost.id,
          authorId: newPost.authorId,
          authorUsername: newPost.authorUsername,
          authorDisplayName: newPost.authorDisplayName,
          authorAvatar: newPost.authorAvatar.slice(0, 500),
          caption: newPost.caption,
          location: newPost.location,
          mediaUrl: newPost.mediaUrl.slice(0, 500),
          mediaType: newPost.mediaType,
          filterName: newPost.filterName,
          category: newPost.category,
          likesCount: 0,
          commentsCount: 0,
          visibility: newPost.visibility,
          allowDownload: Boolean(newPost.allowDownload),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCloudPosts((prev) => [newPost, ...prev]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
      }
    } else {
      setLocalPosts((prev) => [newPost, ...prev]);
    }
    setActiveTab('feed');
    showToast(
      payload.taggedUsers.length > 0
        ? `Post shared with @${payload.taggedUsers.join(', @')}`
        : 'Post shared'
    );
  };

  const handleMentionInStory = (username: string) => {
    const cleaned = username.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 32);
    if (!cleaned) return;
    setStories((prev) => {
      const ownIdx = prev.findIndex((s) => s.isOwn);
      if (ownIdx >= 0) {
        return prev.map((s, idx) =>
          idx === ownIdx
            ? { ...s, mentions: Array.from(new Set([...(s.mentions || []), cleaned])) }
            : s
        );
      }
      return [
        {
          id: 'story-me',
          username: profile.username || 'aapki_story',
          displayName: 'Your Story',
          avatarUrl: profile.avatarUrl,
          imageUrl: ASSETS.twilightLake,
          caption: `Mentioned @${cleaned} on MitraFeed`,
          location: 'MitraFeed',
          timeAgo: 'Just now',
          allowDownload: false,
          isOwn: true,
          mentions: [cleaned],
        },
        ...prev,
      ];
    });
    setOpenStoryIndex(0);
    showToast(`@${cleaned} added to Your Story`);
  };

  const handleSelectMention = (username: string) => {
    setExploreInitialSearch(`@${username}`);
    setActiveTab('explore');
  };

  const handleDeletePost = async (post: PostItem) => {
    if (user && !post.isDemo && post.authorId === user.uid) {
      try {
        await deleteDoc(doc(db, 'posts', post.id));
        setCloudPosts((prev) => prev.filter((p) => p.id !== post.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `posts/${post.id}`);
      }
    } else {
      setLocalPosts((prev) => prev.filter((p) => p.id !== post.id));
    }
    showToast('Post deleted');
  };

  const handleToggleLike = async (post: PostItem) => {
    const alreadyLiked = likedIds.has(post.id);
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (alreadyLiked) next.delete(post.id);
      else next.add(post.id);
      return next;
    });

    if (post.isDemo || !user) {
      setDemoLikeOffsets((prev) => ({
        ...prev,
        [post.id]: (prev[post.id] || 0) + (alreadyLiked ? -1 : 1),
      }));
      return;
    }

    const batch = writeBatch(db);
    const postRef = doc(db, 'posts', post.id);
    const likedRef = doc(db, 'users', user.uid, 'likedPosts', post.id);
    if (alreadyLiked) {
      batch.delete(likedRef);
      batch.update(postRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likedRef, {
        ownerId: user.uid,
        postId: post.id,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      setCloudPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: Math.max(0, p.likesCount + (alreadyLiked ? -1 : 1)) }
            : p
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}`);
    }
  };

  const handleToggleSave = async (post: PostItem) => {
    const alreadySaved = savedIds.has(post.id);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (alreadySaved) next.delete(post.id);
      else next.add(post.id);
      return next;
    });
    showToast(alreadySaved ? 'Removed from saved' : 'Saved to profile');

    if (user && !post.isDemo) {
      const ref = doc(db, 'users', user.uid, 'savedPosts', post.id);
      try {
        if (alreadySaved) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            postId: post.id,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/savedPosts/${post.id}`);
      }
    }
  };

  const handleToggleRepost = (post: PostItem) => {
    const already = repostedIds.has(post.id);
    setRepostedIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(post.id);
      else next.add(post.id);
      return next;
    });
    showToast(already ? 'Repost removed' : 'Reposted to your feed');
  };

  const handleSharePost = async (post: PostItem) => {
    const shareText = `${post.authorUsername}: ${post.caption}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `MitraFeed · @${post.authorUsername}`, text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
    setShareOffsets((prev) => ({
      ...prev,
      [post.id]: (prev[post.id] || 0) + 1,
    }));
    showToast('Share count updated');
  };

  const handleAddComment = async (post: PostItem, text: string) => {
    const commentId = makeId('cmt');
    const newComment: CommentItem = {
      id: commentId,
      postId: post.id,
      authorId: user ? user.uid : 'guest',
      authorUsername: profile.username,
      text,
      createdAtMs: Date.now(),
    };
    setCommentsByPost((prev) => ({
      ...prev,
      [post.id]: [...(prev[post.id] || []), newComment],
    }));

    if (user && !post.isDemo) {
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'posts', post.id, 'comments', commentId), {
          postId: post.id,
          authorId: user.uid,
          authorUsername: profile.username,
          text,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'posts', post.id), {
          commentsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `posts/${post.id}/comments/${commentId}`);
      }
    }
  };

  const handleSendMessage = async (threadId: string, text: string) => {
    const msgId = makeId('msg');
    const newMsg: ChatMessageItem = {
      id: msgId,
      threadId,
      sender: 'me',
      senderName: profile.displayName,
      text,
      createdAtMs: Date.now(),
    };
    setMessages((prev) => [...prev, newMsg]);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'chatMessages', msgId), {
          ownerId: user.uid,
          threadId,
          sender: 'me',
          senderName: profile.displayName,
          text,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/chatMessages/${msgId}`);
      }
    }
  };

  const handleStoryReply = (story: StoryItem, text: string) => {
    const targetThread =
      INITIAL_THREADS.find((t) => t.username === story.username)?.id || INITIAL_THREADS[0].id;
    handleSendMessage(targetThread, `Replied to story: ${text}`);
    showToast('Reply sent to chat');
  };

  const handleSubmitReport = async (post: PostItem, reason: ReportReason, details: string) => {
    const reportId = makeId('rpt');
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'reports', reportId), {
          ownerId: user.uid,
          targetPostId: post.id,
          targetUsername: post.authorUsername.slice(0, 32),
          reason,
          details,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/reports/${reportId}`);
      }
    }
    showToast(`Report saved for @${post.authorUsername}`);
  };

  const handleBlockUser = async (post: PostItem) => {
    const entry: BlockedUserEntry = {
      blockedId: post.authorId,
      username: post.authorUsername.slice(0, 32),
    };
    setBlockedUsers((prev) =>
      prev.some((b) => b.blockedId === entry.blockedId) ? prev : [...prev, entry]
    );
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'blockedUsers', entry.blockedId), {
          ownerId: user.uid,
          blockedId: entry.blockedId,
          username: entry.username,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `users/${user.uid}/blockedUsers/${entry.blockedId}`
        );
      }
    }
    showToast(`Blocked @${post.authorUsername}`);
  };

  const handleUnblockUser = async (entry: BlockedUserEntry) => {
    setBlockedUsers((prev) => prev.filter((b) => b.blockedId !== entry.blockedId));
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'blockedUsers', entry.blockedId));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `users/${user.uid}/blockedUsers/${entry.blockedId}`
        );
      }
    }
    showToast(`Unblocked @${entry.username}`);
  };

  const handleToggleAllowDownload = async (post: PostItem) => {
    const nextVal = !post.allowDownload;
    if (user && !post.isDemo && post.authorId === user.uid) {
      setCloudPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, allowDownload: nextVal } : p))
      );
      try {
        await updateDoc(doc(db, 'posts', post.id), {
          allowDownload: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
      }
    } else {
      setLocalPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, allowDownload: nextVal } : p))
      );
    }
    showToast(nextVal ? 'Downloads allowed for this post' : 'Downloads locked for this post');
  };

  const handleBlockedDownloadAttempt = () => {
    showToast('Owner ki permission ke bina yeh photo download nahi ho sakti');
  };

  const currentUserId = user ? user.uid : 'guest';

  const navItems: { id: AppTab; label: string; icon: typeof Home | typeof ReelsIcon }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'reels', label: 'Reels', icon: ReelsIcon },
    { id: 'chat', label: 'Messages', icon: MessageSquare },
    { id: 'studio', label: 'BG Studio', icon: Wallpaper },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* FULL-BLEED MITRAFEED PHOTO BACKGROUND LAYER */}
      <div className="fixed inset-0 -z-20 overflow-hidden bg-slate-950">
        {activeBgUrl ? (
          <img
            src={activeBgUrl}
            alt="MitraFeed background"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105 transition-all duration-300"
            style={{ filter: `blur(${preferences.bgBlur}px)` }}
          />
        ) : activeBgGradient ? (
          <div className="w-full h-full" style={{ background: activeBgGradient }} />
        ) : null}
      </div>
      <div
        className="fixed inset-0 -z-10 transition-colors duration-200 pointer-events-none"
        style={{
          backgroundColor:
            preferences.themeMode === 'dark'
              ? `rgba(8, 12, 20, ${preferences.bgDim / 100})`
              : `rgba(241, 245, 249, ${Math.min(0.86, (preferences.bgDim + 12) / 100)})`,
        }}
      />

      {/* MOBILE TOP BAR (h-11 = 44px) — hidden on Profile, Explore, Reels, and Chat tabs */}
      <header className={`${activeTab === 'profile' || activeTab === 'explore' || activeTab === 'reels' || activeTab === 'chat' ? 'hidden' : 'flex'} lg:hidden sticky top-0 z-30 h-11 px-2 items-center justify-between bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-white/10`}>
        <button
          type="button"
          onClick={() => {
            setDirectCameraMode('story');
            setShowDirectCamera(true);
          }}
          aria-label="Open MitraFeed camera"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-950 dark:text-white active:scale-95 transition-transform"
        >
          <Plus className="w-[26px] h-[26px] stroke-[1.9]" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowHeaderMenu((prev) => !prev)}
            className="min-h-[40px] px-2 flex items-center gap-1 text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="font-logo text-[30px] leading-none">MitraFeed</span>
            <ChevronDown className="w-3.5 h-3.5 mt-0.5 opacity-65" />
          </button>

          {showHeaderMenu && (
            <div className="absolute left-1/2 -translate-x-1/2 top-11 z-40 w-52 rounded-2xl gb-glass-strong border border-slate-900/15 dark:border-white/15 shadow-2xl p-1.5 space-y-0.5">
              {FEED_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFeedFilter(cat);
                    setActiveTab('feed');
                    setShowHeaderMenu(false);
                  }}
                  className={`w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-left flex items-center justify-between ${
                    feedFilter === cat
                      ? accent.buttonClass
                      : 'text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <span>{cat}</span>
                </button>
              ))}
              <div className="my-1 border-t border-slate-900/10 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setShowFeedSearchBar((v) => !v);
                  setActiveTab('feed');
                  setShowHeaderMenu(false);
                }}
                className="w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10 flex items-center gap-2 text-left"
              >
                <Search className="w-3.5 h-3.5" />
                {showFeedSearchBar ? 'Hide search' : 'Search feed'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirectCameraMode('reel');
                  setShowDirectCamera(true);
                  setShowHeaderMenu(false);
                }}
                className="w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10 flex items-center gap-2 text-left"
              >
                <Camera className="w-3.5 h-3.5" />
                Open Camera (Effects)
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('studio');
                  setShowHeaderMenu(false);
                }}
                className="w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10 flex items-center gap-2 text-left"
              >
                <Wallpaper className="w-3.5 h-3.5" />
                Photo BG Studio
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowActivityDrawer(true)}
          aria-label="Likes and activity"
          className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-950 dark:text-white active:scale-95 transition-transform"
        >
          <Heart className="w-6 h-6 stroke-[2]" />
        </button>
      </header>

      {/* MAIN RESPONSIVE 3-COLUMN WORKSPACE */}
      <div className={`max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 pt-0 lg:pt-6 ${activeTab === 'reels' ? 'pb-0 lg:pb-10' : 'pb-20 lg:pb-10'} grid grid-cols-1 lg:grid-cols-[240px_minmax(0,540px)_280px] gap-0 lg:gap-5 justify-center items-start`}>
        {/* LEFT NAVIGATION RAIL (Desktop) */}
        <aside className="hidden lg:flex flex-col sticky top-6 gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-4 space-y-5">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="px-3 py-1 text-left space-y-0.5"
          >
            <span className="block font-logo text-4xl leading-none text-slate-950 dark:text-white whitespace-nowrap">
              MitraFeed
            </span>
            <span className="block text-xs text-slate-600 dark:text-slate-400">
              Apni feed, apni community
            </span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? `${accent.buttonClass} shadow-sm`
                      : 'text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <PlusSquare className="w-[18px] h-[18px] shrink-0" />
              <span>Create Post</span>
            </button>
          </nav>

          <div className="pt-4 border-t border-slate-900/10 dark:border-white/10">
            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="w-full flex items-center gap-2.5 p-2 rounded-2xl hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors text-left"
              >
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {profile.displayName}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    @{profile.username}
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-900/15 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            )}
          </div>
        </aside>

        {/* CENTER CONTENT COLUMN */}
        <main className="min-w-0 w-full">
          {activeTab === 'feed' && (
            <div className="space-y-0 sm:space-y-3.5">
              {/* Stories Row — crisp full-width white strip on mobile matching reference */}
              <section className="bg-white dark:bg-slate-950/90 sm:gb-glass sm:rounded-3xl border-b sm:border border-slate-200/80 dark:border-white/10 px-2.5 py-2">
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
                  {stories.map((story, idx) => {
                    const viewed = viewedStoryIds.has(story.id);
                    const isMe = idx === 0;
                    return (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => setOpenStoryIndex(idx)}
                        className="flex flex-col items-center gap-1 shrink-0 w-[68px]"
                      >
                        <div className="relative">
                          <div
                            className={`p-[2.5px] rounded-full ${
                              viewed
                                ? 'bg-slate-300 dark:bg-white/20'
                                : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-500'
                            }`}
                          >
                            <img
                              src={story.avatarUrl}
                              alt={story.displayName}
                              referrerPolicy="no-referrer"
                              className="w-[58px] h-[58px] rounded-full object-cover border-2 border-white dark:border-slate-950"
                            />
                          </div>
                          {isMe && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                setDirectCameraMode('story');
                                setShowDirectCamera(true);
                              }}
                              aria-label="Open story camera"
                              className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-2 border-white dark:border-slate-950 flex items-center justify-center shadow"
                            >
                              <Plus className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate w-full text-center">
                          {story.displayName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Desktop category strip; on mobile filters live inside the MitraFeed v header dropdown for an unobstructed feed */}
              <div className={`${feedFilter === 'All' ? 'hidden lg:flex' : 'flex'} items-center justify-between gap-2 px-3 py-2 lg:px-1 lg:py-0 bg-white dark:bg-slate-950/80 lg:bg-transparent`}>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {FEED_FILTERS.map((cat) => {
                    const active = feedFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFeedFilter(cat)}
                        className={`min-h-[32px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? accent.buttonClass
                            : 'bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowFeedSearchBar((v) => !v)}
                  aria-label="Toggle feed search"
                  className="hidden lg:flex min-w-[34px] min-h-[34px] items-center justify-center rounded-full gb-glass border border-slate-900/10 dark:border-white/15 text-slate-800 dark:text-slate-200 shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Optional expandable search bar */}
              {showFeedSearchBar && (
                <div className="relative px-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-4.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={feedSearch}
                    onChange={(e) => setFeedSearch(e.target.value)}
                    placeholder="Search photos, reels, help, or creators..."
                    aria-label="Search MitraFeed"
                    className="w-full h-11 pl-10 pr-10 rounded-full gb-glass border border-slate-900/15 dark:border-white/15 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  {feedSearch && (
                    <button
                      type="button"
                      onClick={() => setFeedSearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full text-slate-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              {/* Feed Posts */}
              {filteredFeedPosts.length === 0 ? (
                <div className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-10 text-center space-y-2">
                  <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    No posts found
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Try clearing your search or switching to All categories.
                  </p>
                </div>
              ) : (
                filteredFeedPosts.map((post, idx) => {
                  const baseReposts = post.isDemo ? Math.max(1, Math.round(post.likesCount * 0.04)) : 0;
                  const baseShares = post.isDemo ? Math.max(1, Math.round(post.likesCount * 0.012)) : 0;
                  const isReposted = repostedIds.has(post.id);
                  const repostsCount = baseReposts + (isReposted ? 1 : 0);
                  const sharesCount = baseShares + (shareOffsets[post.id] || 0);
                  const visibleSuggestions = INITIAL_THREADS.filter(
                    (c) => !dismissedSuggestions.has(c.id)
                  );

                  return (
                    <div key={post.id} className="space-y-2 sm:space-y-3.5">
                      <PostCard
                        post={post}
                        resolvedMediaUrl={resolveMediaUrl(post)}
                        isLiked={likedIds.has(post.id)}
                        isSaved={savedIds.has(post.id)}
                        isReposted={isReposted}
                        repostsCount={repostsCount}
                        sharesCount={sharesCount}
                        isOwner={Boolean((user && post.authorId === user.uid) || (!user && post.authorId === 'guest'))}
                        comments={commentsByPost[post.id] || []}
                        doubleTapEnabled={preferences.doubleTapLike}
                        showDownloadButton={preferences.showDownloadButton}
                        accentTextClass={accent.textClass}
                        accentButtonClass={accent.buttonClass}
                        onToggleLike={handleToggleLike}
                        onToggleSave={handleToggleSave}
                        onToggleRepost={handleToggleRepost}
                        onSharePost={handleSharePost}
                        onAddComment={handleAddComment}
                        onDeletePost={handleDeletePost}
                        onSetAsBackground={handleSetPostAsBackground}
                        onReportPost={(target) => setReportTarget(target)}
                        onBlockUser={handleBlockUser}
                        onToggleAllowDownload={handleToggleAllowDownload}
                        onBlockedDownloadAttempt={handleBlockedDownloadAttempt}
                        onSelectMention={handleSelectMention}
                        song={Object.prototype.hasOwnProperty.call(postSongs, post.id) ? postSongs[post.id] : post.song}
                        resolvedSongAudioUrl={(() => {
                          const s = postSongs[post.id] || post.song;
                          if (s?.customAudioUrl?.startsWith('local:')) {
                            return localMediaMap[s.customAudioUrl] || null;
                          }
                          return s?.customAudioUrl || null;
                        })()}
                        onChangeSong={(target) => setSongPickerPost(target)}
                        onSendSongToOwner={(target, songInfo) => {
                          const matchedThread =
                            INITIAL_THREADS.find(
                              (t) =>
                                t.username.toLowerCase() === target.authorUsername.toLowerCase()
                            ) || INITIAL_THREADS[0];
                          handleSendMessage(
                            matchedThread.id,
                            `🎵 Song shared for @${target.authorUsername}'s photo: "${songInfo.title}" · ${songInfo.artist}`
                          );
                          showToast(`Song @${target.authorUsername} ko bhej diya!`);
                        }}
                      />

                      {idx === 0 && visibleSuggestions.length > 0 && (
                        <section className="bg-white dark:bg-slate-950/90 sm:gb-glass sm:rounded-[24px] border-y sm:border border-slate-200/90 dark:border-white/10 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 px-0.5">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                              Suggested for you
                            </h3>
                            <button
                              type="button"
                              onClick={() => setActiveTab('explore')}
                              className={`text-xs font-semibold ${accent.textClass} hover:underline`}
                            >
                              See all
                            </button>
                          </div>
                          <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                            {visibleSuggestions.map((creator) => (
                              <div
                                key={creator.id}
                                className="relative w-[156px] shrink-0 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-3 flex flex-col items-center text-center gap-2"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDismissedSuggestions((prev) => new Set(prev).add(creator.id))
                                  }
                                  aria-label={`Dismiss ${creator.displayName}`}
                                  className="absolute top-1.5 right-1.5 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <img
                                  src={creator.avatarUrl}
                                  alt={creator.displayName}
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-20 h-20 rounded-full object-cover border border-slate-900/10 dark:border-white/15 protect-media"
                                />
                                <div className="min-w-0 w-full">
                                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                    {creator.username}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {creator.displayName}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('chat')}
                                  className={`w-full min-h-[34px] rounded-xl text-xs font-semibold transition-colors ${accent.buttonClass}`}
                                >
                                  Message
                                </button>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'explore' && (
            <ExploreView
              posts={allPosts}
              currentUserId={currentUserId}
              resolveMediaUrl={resolveMediaUrl}
              accentButtonClass={accent.buttonClass}
              accentTextClass={accent.textClass}
              onSetAsBackground={handleSetPostAsBackground}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onToggleRepost={handleToggleRepost}
              onSharePost={handleSharePost}
              onAddComment={handleAddComment}
              onBlockedDownloadAttempt={handleBlockedDownloadAttempt}
              likedPostIds={likedIds}
              savedPostIds={savedIds}
              repostedIds={repostedIds}
              shareOffsets={shareOffsets}
              commentsByPost={commentsByPost}
              creatorDirectory={creatorDirectory}
              initialSearch={exploreInitialSearch}
              onMentionInStory={handleMentionInStory}
            />
          )}

          {activeTab === 'reels' && (
            <ReelsView
              posts={allPosts}
              currentUserId={currentUserId}
              resolveMediaUrl={resolveMediaUrl}
              likedPostIds={likedIds}
              savedPostIds={savedIds}
              repostedIds={repostedIds}
              shareOffsets={shareOffsets}
              commentsByPost={commentsByPost}
              showDownloadButton={preferences.showDownloadButton}
              accentTextClass={accent.textClass}
              accentButtonClass={accent.buttonClass}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onToggleRepost={handleToggleRepost}
              onSharePost={handleSharePost}
              onAddComment={handleAddComment}
              onSetAsBackground={handleSetPostAsBackground}
              onBlockedDownloadAttempt={handleBlockedDownloadAttempt}
              onToggleAllowDownload={handleToggleAllowDownload}
              onMentionInStory={handleMentionInStory}
              onSelectMention={handleSelectMention}
              onOpenCreate={() => openCreateWithType('reel')}
              reelReminder={reelReminder}
              onOpenReminder={() => setShowReelReminderModal(true)}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              threads={INITIAL_THREADS}
              messages={messages}
              chatBgUrl={activeChatBgUrl}
              chatBgPresetId={preferences.chatBgPresetId}
              hideSeenReceipts={preferences.hideSeenReceipts}
              hideTypingIndicator={preferences.hideTypingIndicator}
              accentButtonClass={accent.buttonClass}
              currentUsername={profile.username}
              onSendMessage={handleSendMessage}
              onChangeChatBgPreset={(presetId) =>
                handleUpdatePreferences({ chatBgPresetId: presetId })
              }
              onUploadCustomChatBg={handleUploadCustomChatBg}
            />
          )}

          {activeTab === 'studio' && (
            <BackgroundStudio
              preferences={preferences}
              customBgUrl={customBgUrl}
              customChatBgUrl={customChatBgUrl}
              onChangePreferences={handleUpdatePreferences}
              onUploadCustomBg={handleUploadCustomBg}
              onUploadCustomChatBg={handleUploadCustomChatBg}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              isSignedIn={Boolean(user)}
              profile={profile}
              preferences={preferences}
              userPosts={userPosts}
              savedPosts={savedPosts}
              repostedPosts={allPosts.filter((p) => repostedIds.has(p.id))}
              likedCount={likedIds.size}
              blockedUsers={blockedUsers}
              resolveMediaUrl={resolveMediaUrl}
              accentButtonClass={accent.buttonClass}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveProfile}
              onChangePreferences={handleUpdatePreferences}
              onOpenStudio={() => setActiveTab('studio')}
              onCreatePost={() => setShowCreateModal(true)}
              onSetAsBackground={handleSetPostAsBackground}
              onUnblockUser={handleUnblockUser}
              onBlockedDownloadAttempt={handleBlockedDownloadAttempt}
            />
          )}
        </main>

        {/* RIGHT QUICK PHOTO BACKGROUND PANEL (Desktop) */}
        <aside className="hidden lg:flex flex-col sticky top-6 gap-4">
          <div className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Photo Background
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className={`text-xs font-semibold ${accent.textClass} hover:underline`}
              >
                Customize
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {BACKGROUND_PRESETS.slice(0, 6).map((preset) => {
                const active = preferences.bgPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleUpdatePreferences({ bgPresetId: preset.id })}
                    title={preset.label}
                    className={`aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all ${
                      active
                        ? 'border-amber-400 scale-[0.98]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={preset.imageUrl}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <input
              ref={quickUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadCustomBg(file);
              }}
            />
            <button
              type="button"
              onClick={() => quickUploadRef.current?.click()}
              className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${accent.buttonClass}`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Background Photo
            </button>

            <div className="space-y-2 pt-2 border-t border-slate-900/10 dark:border-white/10">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span>Blur</span>
                <span className="tabular-nums">{preferences.bgBlur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={preferences.bgBlur}
                onChange={(e) => handleUpdatePreferences({ bgBlur: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span>Dim</span>
                <span className="tabular-nums">{preferences.bgDim}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                value={preferences.bgDim}
                onChange={(e) => handleUpdatePreferences({ bgDim: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="gb-glass rounded-3xl border border-slate-900/10 dark:border-white/10 p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Suggested Creators
            </h3>
            <div className="space-y-2.5">
              {INITIAL_THREADS.map((creator) => (
                <div key={creator.id} className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={creator.avatarUrl}
                      alt={creator.displayName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {creator.username}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {creator.displayName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className={`text-xs font-semibold ${accent.textClass} hover:underline whitespace-nowrap shrink-0`}
                  >
                    Message
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM DOCK — crisp white Instagram dock matching reference: Home | Reels | Send | Search | Profile */}
      <nav className="lg:hidden fixed bottom-2 inset-x-3 z-30 h-[52px] px-2 grid grid-cols-5 items-center rounded-full bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-200/90 dark:border-white/15 shadow-lg shadow-black/15">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          aria-label="Home feed"
          className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 ${
            activeTab === 'feed'
              ? 'text-slate-950 dark:text-white'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Home className={`w-6 h-6 ${activeTab === 'feed' ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          aria-label="Reels"
          className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 ${
            activeTab === 'reels'
              ? 'text-slate-950 dark:text-white'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <ReelsIcon className="w-[23px] h-[23px]" active={activeTab === 'reels'} />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          aria-label="Messages"
          className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 ${
            activeTab === 'chat'
              ? 'text-slate-950 dark:text-white'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Send className={`w-[22px] h-[22px] ${activeTab === 'chat' ? 'stroke-[2.5]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          aria-label="Search and explore"
          className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 ${
            activeTab === 'explore'
              ? 'text-slate-950 dark:text-white'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Search className={`w-6 h-6 ${activeTab === 'explore' ? 'stroke-[2.6]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          aria-label="Profile"
          className="min-h-[44px] flex items-center justify-center transition-transform active:scale-90"
        >
          <img
            src={profile.avatarUrl}
            alt="Profile"
            referrerPolicy="no-referrer"
            className={`w-7 h-7 rounded-full object-cover border-2 ${
              activeTab === 'profile'
                ? 'border-slate-950 dark:border-white'
                : 'border-transparent'
            }`}
          />
        </button>
      </nav>

      {/* ACTIVITY / LIKES DRAWER (opened by top-right Heart button) */}
      {showActivityDrawer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-6">
          <div className="animate-sheet-in gb-glass-strong w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-900/10 dark:border-white/15 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-900/10 dark:border-white/10">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Activity
              </h2>
              <button
                type="button"
                onClick={() => setShowActivityDrawer(false)}
                aria-label="Close activity"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3 max-h-[65vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setShowActivityDrawer(false);
                  setActiveTab('studio');
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-900/5 dark:bg-white/5 hover:bg-slate-900/10 dark:hover:bg-white/10 flex items-center gap-3 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                  <Wallpaper className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Customize Photo Background
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Upload your own wallpaper, adjust blur &amp; glass mode
                  </p>
                </div>
              </button>

              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1 pt-1">
                Your Liked Posts ({likedIds.size})
              </p>
              {likedIds.size === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400 px-1 py-4">
                  Double-tap any photo or tap the Heart button to see liked posts here.
                </p>
              ) : (
                allPosts
                  .filter((p) => likedIds.has(p.id))
                  .slice(0, 8)
                  .map((p) => (
                    <div key={p.id} className="flex items-center gap-3 px-1">
                      <img
                        src={resolveMediaUrl(p)}
                        alt={p.caption}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          @{p.authorUsername}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          You liked this {p.category.toLowerCase()} post
                        </p>
                      </div>
                      <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" />
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreatePostModal
          accentButtonClass={accent.buttonClass}
          creatorDirectory={creatorDirectory}
          initialMediaType={createInitialType}
          onClose={() => {
            setShowCreateModal(false);
            setCreateInitialType('photo');
          }}
          onPublish={handlePublishPost}
        />
      )}

      {songPickerPost && (
        <SongPickerModal
          title={`Song for @${songPickerPost.authorUsername}'s photo`}
          selectedSong={
            Object.prototype.hasOwnProperty.call(postSongs, songPickerPost.id)
              ? postSongs[songPickerPost.id]
              : songPickerPost.song || null
          }
          accentButtonClass={accent.buttonClass}
          onSelect={async (song) => {
            const postId = songPickerPost.id;
            let songToSave = song;
            if (song && song.customAudioUrl?.startsWith('data:audio/')) {
              const audioKey = `audio_${postId}`;
              await saveLocalImage(audioKey, song.customAudioUrl);
              setLocalMediaMap((prev) => ({
                ...prev,
                [`local:${audioKey}`]: song.customAudioUrl!,
              }));
              songToSave = { ...song, customAudioUrl: `local:${audioKey}` };
            }
            setPostSongs((prev) => {
              const next = { ...prev, [postId]: songToSave };
              try {
                localStorage.setItem('mitrafeed_post_songs_v1', JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
            showToast(song ? `Song set: ${song.title}` : 'Song removed');
          }}
          onSendSongSuggestion={(song) => {
            const matchedThread =
              INITIAL_THREADS.find(
                (t) =>
                  t.username.toLowerCase() === songPickerPost.authorUsername.toLowerCase()
              ) || INITIAL_THREADS[0];
            handleSendMessage(
              matchedThread.id,
              `🎵 Song suggestion: "${song.title}" · ${song.artist}`
            );
            showToast(`Song suggestion @${songPickerPost.authorUsername} ko bhej di!`);
          }}
          onClose={() => setSongPickerPost(null)}
        />
      )}

      {showReelReminderModal && (
        <ReelReminderModal
          settings={reelReminder}
          accentButtonClass={accent.buttonClass}
          onChange={handleUpdateReelReminder}
          onUploadReelNow={() => openCreateWithType('reel')}
          onNotifyFollowers={(msg) => {
            handleSendMessage(INITIAL_THREADS[0].id, `⏰ ${msg}`);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try {
                new Notification('MitraFeed Reel Reminder', { body: msg });
              } catch {
                // ignore browser notification failures
              }
            }
            showToast(`Reminder bhej diya: ${msg}`);
          }}
          onClose={() => setShowReelReminderModal(false)}
        />
      )}

      {reportTarget && (
        <ReportPostModal
          post={reportTarget}
          accentButtonClass={accent.buttonClass}
          onClose={() => setReportTarget(null)}
          onSubmit={handleSubmitReport}
        />
      )}

      {openStoryIndex !== null && (
        <StoryViewer
          stories={stories}
          initialIndex={openStoryIndex}
          ghostMode={preferences.ghostStoryView}
          showDownloadButton={preferences.showDownloadButton}
          onClose={() => setOpenStoryIndex(null)}
          onReply={handleStoryReply}
          onBlockedDownloadAttempt={handleBlockedDownloadAttempt}
          onAddMention={(storyId, username) => {
            setStories((prev) =>
              prev.map((s) =>
                s.id === storyId
                  ? {
                      ...s,
                      mentions: Array.from(new Set([...(s.mentions || []), username])),
                    }
                  : s
              )
            );
          }}
          onRemoveMention={(storyId, username) => {
            setStories((prev) =>
              prev.map((s) =>
                s.id === storyId
                  ? { ...s, mentions: (s.mentions || []).filter((m) => m !== username) }
                  : s
              )
            );
          }}
          onToggleHighlight={(storyId) => {
            setStories((prev) =>
              prev.map((s) => (s.id === storyId ? { ...s, isHighlighted: !s.isHighlighted } : s))
            );
          }}
          onToggleAllowDownload={(storyId) => {
            setStories((prev) =>
              prev.map((s) => (s.id === storyId ? { ...s, allowDownload: !s.allowDownload } : s))
            );
          }}
          onShareToChat={(story) => {
            handleSendMessage(INITIAL_THREADS[0].id, `Shared story: ${story.caption}`);
          }}
          onAddNewStory={() => {
            setCreateInitialType('story');
            setShowCreateModal(true);
          }}
          onPublishStoryDirect={({ imageUrl, caption, song, allowDownload }) => {
            const newStory: StoryItem = {
              id: `story-own-${Date.now()}`,
              username: profile.username || 'mitra_user',
              displayName: 'Your Story',
              avatarUrl: profile.avatarUrl || ASSETS.creatorDusk,
              imageUrl,
              caption,
              location: '',
              timeAgo: 'Just now',
              allowDownload,
              isOwn: true,
              song: song || undefined,
            };
            setStories((prev) => [newStory, ...prev]);
            setOpenStoryIndex(0);
            showToast('Story added to Your Story');
          }}
          onSwitchToCreate={(mediaType) => {
            setCreateInitialType(mediaType);
            setShowCreateModal(true);
          }}
          onDeleteStory={(storyId) => {
            setOpenStoryIndex(null);
            setStories((prev) => prev.filter((s) => s.id !== storyId));
            showToast('Story removed');
          }}
          onViewed={(storyId) => {
            setViewedStoryIds((prev) => new Set(prev).add(storyId));
            setStories((prev) =>
              prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
            );
          }}
        />
      )}

      {showDirectCamera && (
        <StoryCameraModal
          initialMode={directCameraMode}
          accentButtonClass={accent.buttonClass}
          onPublishStory={({ imageUrl, caption, song, allowDownload, targetMode }) => {
            if (targetMode === 'reel') {
              const newReel: PostItem = {
                id: `local-reel-${Date.now()}`,
                authorId: user?.uid || 'local-user',
                authorUsername: profile.username || 'mitra_user',
                authorDisplayName: profile.displayName || 'Mitra User',
                authorAvatar: profile.avatarUrl || ASSETS.creatorDusk,
                caption,
                location: 'MitraFeed Camera',
                mediaUrl: imageUrl,
                mediaType: 'reel',
                filterName: 'Normal',
                category: 'Lifestyle',
                likesCount: 0,
                commentsCount: 0,
                visibility: 'public',
                allowDownload,
                song: song || undefined,
                createdAtMs: Date.now(),
              };
              setLocalPosts((prev) => [newReel, ...prev]);
              setActiveTab('reels');
              showToast('Reel published from Camera!');
              return;
            }
            const newStory: StoryItem = {
              id: `story-own-${Date.now()}`,
              username: profile.username || 'mitra_user',
              displayName: 'Your Story',
              avatarUrl: profile.avatarUrl || ASSETS.creatorDusk,
              imageUrl,
              caption,
              location: '',
              timeAgo: 'Just now',
              allowDownload,
              isOwn: true,
              song: song || undefined,
            };
            setStories((prev) => [newStory, ...prev]);
            setOpenStoryIndex(0);
            showToast('Story added to Your Story');
          }}
          onSwitchToCreate={(mediaType) => {
            setCreateInitialType(mediaType);
            setShowCreateModal(true);
          }}
          onClose={() => setShowDirectCamera(false)}
        />
      )}

      {/* Live Reel Upload Time Due Reminder Banner */}
      {reelReminderDueBanner && !showCreateModal && !showReelReminderModal && (
        <div className="fixed top-12 lg:top-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md rounded-2xl bg-slate-950/95 text-white border border-amber-400/40 shadow-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <BellRing className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">
                {reelReminder.message || 'Reels chadhane ka samay ho gaya hai!'}
              </p>
              <p className="text-[11px] text-white/65 truncate">
                Scheduled: {formatHHMM12h(reelReminder.timeHHMM)}
                {reelReminder.remindFollowers ? ' · Followers notified' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleUpdateReelReminder({
                  ...reelReminder,
                  lastDismissedDate: getTodayKey(),
                });
                openCreateWithType('reel');
              }}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold ${accent.buttonClass}`}
            >
              Upload
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateReelReminder({
                  ...reelReminder,
                  lastDismissedDate: getTodayKey(),
                })
              }
              aria-label="Dismiss reel reminder"
              className="min-h-[30px] px-2 rounded-lg text-[11px] text-white/70 hover:text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Brief toast feedback */}
      {toast && (
        <div className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-950/90 text-white text-xs font-medium shadow-xl border border-white/15 backdrop-blur-md whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
