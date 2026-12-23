import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  AtSign,
  Ban,
  BarChart2,
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Download,
  Globe,
  Heart,
  HeartOff,
  HelpCircle,
  Hourglass,
  Info,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Palette,
  Repeat2,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Type,
  UserCheck,
  UserCog,
  Users,
  UserX,
  VolumeX,
  Wallpaper,
  Wifi,
  X,
} from 'lucide-react';
import { BlockedUserEntry, GbPreferences, PostItem, UserProfileData } from '../types';
import { ASSETS, formatCount, INITIAL_THREADS } from '../data/presets';

const SETTINGS_STORAGE_KEY = 'mitrafeed_settings_v1';

interface LocalSettingsState {
  accountPrivate: boolean;
  accountType: 'Personal' | 'Creator' | 'Community Help';
  notificationsLikes: boolean;
  notificationsComments: boolean;
  notificationsMentions: boolean;
  notificationsCommunityHelp: boolean;
  dailyLimit: 'Off' | '30m' | '1h' | '2h';
  quietMode: boolean;
  friendsActivity: boolean;
  messagePermission: 'Everyone' | 'Followers' | 'Off';
  mentionPermission: 'Everyone' | 'Followers' | 'No one';
  commentPermission: 'Everyone' | 'Followers' | 'Off';
  allowReposts: boolean;
  defaultAllowDownloadNewPosts: boolean;
  limitInteractions: boolean;
  hiddenWords: string[];
  hideLikeCounts: boolean;
  language: 'Hinglish' | 'English' | 'हिन्दी';
  highQualityUploads: boolean;
  dataSaver: boolean;
  closeFriendsIds: string[];
  favoritesIds: string[];
  mutedIds: string[];
  restrictedIds: string[];
}

const DEFAULT_LOCAL_SETTINGS: LocalSettingsState = {
  accountPrivate: false,
  accountType: 'Creator',
  notificationsLikes: true,
  notificationsComments: true,
  notificationsMentions: true,
  notificationsCommunityHelp: true,
  dailyLimit: 'Off',
  quietMode: false,
  friendsActivity: true,
  messagePermission: 'Everyone',
  mentionPermission: 'Everyone',
  commentPermission: 'Everyone',
  allowReposts: true,
  defaultAllowDownloadNewPosts: false,
  limitInteractions: false,
  hiddenWords: [],
  hideLikeCounts: false,
  language: 'Hinglish',
  highQualityUploads: true,
  dataSaver: false,
  closeFriendsIds: ['thread-ananya', 'thread-rohan'],
  favoritesIds: ['thread-ananya'],
  mutedIds: [],
  restrictedIds: [],
};

const CREATOR_DIRECTORY = [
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

type SubPageId =
  | null
  | 'account'
  | 'archive'
  | 'activity'
  | 'notifications'
  | 'time'
  | 'dashboard'
  | 'account-type'
  | 'privacy'
  | 'close-friends'
  | 'blocked'
  | 'story-controls'
  | 'messages'
  | 'mentions'
  | 'comments'
  | 'sharing'
  | 'restricted'
  | 'limits'
  | 'hidden-words'
  | 'favorites'
  | 'muted'
  | 'content-prefs'
  | 'likes-shares'
  | 'downloading'
  | 'language'
  | 'data-quality'
  | 'safety'
  | 'status'
  | 'help'
  | 'about';

interface SettingsViewProps {
  isSignedIn: boolean;
  profile: UserProfileData;
  preferences: GbPreferences;
  userPosts: PostItem[];
  savedPosts: PostItem[];
  likedCount: number;
  repostedCount: number;
  blockedUsers: BlockedUserEntry[];
  accentButtonClass: string;
  onClose: () => void;
  onChangePreferences: (partial: Partial<GbPreferences>) => void;
  onOpenStudio: () => void;
  onOpenSaved: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onUnblockUser: (entry: BlockedUserEntry) => void;
}

function readSettings(): LocalSettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCAL_SETTINGS;
    return { ...DEFAULT_LOCAL_SETTINGS, ...(JSON.parse(raw) as Partial<LocalSettingsState>) };
  } catch {
    return DEFAULT_LOCAL_SETTINGS;
  }
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full py-3.5 px-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
        {description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </div>
      <span
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

function ChoiceList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; subtitle?: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-white/10">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className="w-full py-3.5 px-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/5"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{opt.label}</p>
              {opt.subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.subtitle}</p>
              )}
            </div>
            <span
              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                active
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface SettingRowDef {
  id: string;
  label: string;
  subtitle?: string;
  value?: string;
  icon: typeof Lock;
  onClick: () => void;
}

interface SettingGroupDef {
  title: string;
  rows: SettingRowDef[];
}

export function SettingsView({
  isSignedIn,
  profile,
  preferences,
  userPosts,
  savedPosts,
  likedCount,
  repostedCount,
  blockedUsers,
  accentButtonClass,
  onClose,
  onChangePreferences,
  onOpenStudio,
  onOpenSaved,
  onSignIn,
  onSignOut,
  onUnblockUser,
}: SettingsViewProps) {
  const [settings, setSettings] = useState<LocalSettingsState>(() => readSettings());
  const [searchQuery, setSearchQuery] = useState('');
  const [subPage, setSubPage] = useState<SubPageId>(null);
  const [wordDraft, setWordDraft] = useState('');

  const updateSettings = (partial: Partial<LocalSettingsState>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const toggleInList = (
    key: 'closeFriendsIds' | 'favoritesIds' | 'mutedIds' | 'restrictedIds',
    id: string
  ) => {
    const current = settings[key];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    updateSettings({ [key]: next } as Partial<LocalSettingsState>);
  };

  const groups: SettingGroupDef[] = [
    {
      title: 'Your account',
      rows: [
        {
          id: 'account-center',
          label: 'Account Center',
          subtitle: 'Profile, Google sign-in, security & personal details',
          icon: UserCheck,
          onClick: () => setSubPage('account'),
        },
      ],
    },
    {
      title: 'How you use MitraFeed',
      rows: [
        {
          id: 'saved',
          label: 'Saved',
          value: String(savedPosts.length),
          icon: Bookmark,
          onClick: () => {
            onClose();
            onOpenSaved();
          },
        },
        {
          id: 'archive',
          label: 'Archive',
          icon: Archive,
          onClick: () => setSubPage('archive'),
        },
        {
          id: 'activity',
          label: 'Your activity',
          icon: Clock,
          onClick: () => setSubPage('activity'),
        },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          onClick: () => setSubPage('notifications'),
        },
        {
          id: 'time',
          label: 'Time management',
          value: settings.dailyLimit,
          icon: Hourglass,
          onClick: () => setSubPage('time'),
        },
        {
          id: 'bg-studio',
          label: 'Photo Background Studio',
          value: preferences.themeMode === 'dark' ? 'Dark' : 'Light',
          icon: Wallpaper,
          onClick: () => {
            onClose();
            onOpenStudio();
          },
        },
      ],
    },
    {
      title: 'Your insights and tools',
      rows: [
        {
          id: 'dashboard',
          label: 'Professional dashboard',
          icon: BarChart2,
          onClick: () => setSubPage('dashboard'),
        },
        {
          id: 'account-type',
          label: 'Account type and tools',
          value: settings.accountType,
          icon: UserCog,
          onClick: () => setSubPage('account-type'),
        },
      ],
    },
    {
      title: 'Who can see your content',
      rows: [
        {
          id: 'privacy',
          label: 'Account privacy',
          value: settings.accountPrivate ? 'Private' : 'Public',
          icon: Lock,
          onClick: () => setSubPage('privacy'),
        },
        {
          id: 'close-friends',
          label: 'Close Friends',
          value: String(settings.closeFriendsIds.length),
          icon: Star,
          onClick: () => setSubPage('close-friends'),
        },
        {
          id: 'blocked',
          label: 'Blocked',
          value: String(blockedUsers.length),
          icon: Ban,
          onClick: () => setSubPage('blocked'),
        },
        {
          id: 'story-controls',
          label: 'Story, live and location',
          icon: MapPin,
          onClick: () => setSubPage('story-controls'),
        },
        {
          id: 'friends-activity',
          label: 'Activity in Friends tab',
          value: settings.friendsActivity ? 'On' : 'Off',
          icon: Users,
          onClick: () => updateSettings({ friendsActivity: !settings.friendsActivity }),
        },
      ],
    },
    {
      title: 'How others can interact with you',
      rows: [
        {
          id: 'messages',
          label: 'Messages and story replies',
          value: settings.messagePermission,
          icon: MessageCircle,
          onClick: () => setSubPage('messages'),
        },
        {
          id: 'mentions',
          label: 'Tags and mentions',
          value: settings.mentionPermission,
          icon: AtSign,
          onClick: () => setSubPage('mentions'),
        },
        {
          id: 'comments',
          label: 'Comments',
          value: settings.commentPermission,
          icon: MessageSquare,
          onClick: () => setSubPage('comments'),
        },
        {
          id: 'sharing',
          label: 'Sharing and reuse',
          icon: Repeat2,
          onClick: () => setSubPage('sharing'),
        },
        {
          id: 'restricted',
          label: 'Restricted',
          value: String(settings.restrictedIds.length),
          icon: UserX,
          onClick: () => setSubPage('restricted'),
        },
        {
          id: 'limits',
          label: 'Limit interactions',
          value: settings.limitInteractions ? 'On' : 'Off',
          icon: ShieldAlert,
          onClick: () => setSubPage('limits'),
        },
        {
          id: 'hidden-words',
          label: 'Hidden words',
          value: String(settings.hiddenWords.length),
          icon: Type,
          onClick: () => setSubPage('hidden-words'),
        },
      ],
    },
    {
      title: 'What you see',
      rows: [
        {
          id: 'favorites',
          label: 'Favorites',
          value: String(settings.favoritesIds.length),
          icon: Star,
          onClick: () => setSubPage('favorites'),
        },
        {
          id: 'muted',
          label: 'Muted accounts',
          value: String(settings.mutedIds.length),
          icon: VolumeX,
          onClick: () => setSubPage('muted'),
        },
        {
          id: 'content-prefs',
          label: 'Content preferences',
          icon: SlidersHorizontal,
          onClick: () => setSubPage('content-prefs'),
        },
        {
          id: 'likes-shares',
          label: 'Like and share counts',
          value: settings.hideLikeCounts ? 'Hidden' : 'Shown',
          icon: HeartOff,
          onClick: () => setSubPage('likes-shares'),
        },
      ],
    },
    {
      title: 'Your app and media',
      rows: [
        {
          id: 'theme',
          label: 'Appearance & theme',
          value: preferences.themeMode === 'dark' ? 'Dark Glass' : 'Light',
          icon: Palette,
          onClick: () =>
            onChangePreferences({
              themeMode: preferences.themeMode === 'dark' ? 'light' : 'dark',
            }),
        },
        {
          id: 'double-tap',
          label: 'Double-tap to like',
          value: preferences.doubleTapLike ? 'On' : 'Off',
          icon: Heart,
          onClick: () => onChangePreferences({ doubleTapLike: !preferences.doubleTapLike }),
        },
        {
          id: 'downloading',
          label: 'Archiving and downloading',
          icon: Download,
          onClick: () => setSubPage('downloading'),
        },
        {
          id: 'language',
          label: 'Language',
          value: settings.language,
          icon: Globe,
          onClick: () => setSubPage('language'),
        },
        {
          id: 'data-quality',
          label: 'Data usage and media quality',
          icon: Wifi,
          onClick: () => setSubPage('data-quality'),
        },
      ],
    },
    {
      title: 'More info and support',
      rows: [
        {
          id: 'safety',
          label: 'Privacy Center & Safety Rules',
          icon: ShieldCheck,
          onClick: () => setSubPage('safety'),
        },
        {
          id: 'status',
          label: 'Account status',
          icon: UserCheck,
          onClick: () => setSubPage('status'),
        },
        {
          id: 'help',
          label: 'Help',
          icon: HelpCircle,
          onClick: () => setSubPage('help'),
        },
        {
          id: 'about',
          label: 'About MitraFeed',
          icon: Info,
          onClick: () => setSubPage('about'),
        },
      ],
    },
  ];

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        rows: g.rows.filter(
          (r) =>
            r.label.toLowerCase().includes(q) ||
            (r.subtitle && r.subtitle.toLowerCase().includes(q)) ||
            g.title.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.rows.length > 0);
  }, [searchQuery, settings, preferences, blockedUsers.length, savedPosts.length]);

  const subPageTitles: Record<Exclude<SubPageId, null>, string> = {
    account: 'Account Center',
    archive: 'Archive',
    activity: 'Your activity',
    notifications: 'Notifications',
    time: 'Time management',
    dashboard: 'Professional dashboard',
    'account-type': 'Account type',
    privacy: 'Account privacy',
    'close-friends': 'Close Friends',
    blocked: 'Blocked accounts',
    'story-controls': 'Story, live and location',
    messages: 'Messages and story replies',
    mentions: 'Tags and mentions',
    comments: 'Comments',
    sharing: 'Sharing and reuse',
    restricted: 'Restricted accounts',
    limits: 'Limit interactions',
    'hidden-words': 'Hidden words',
    favorites: 'Favorites',
    muted: 'Muted accounts',
    'content-prefs': 'Content preferences',
    'likes-shares': 'Like and share counts',
    downloading: 'Archiving and downloading',
    language: 'Language',
    'data-quality': 'Data usage & media quality',
    safety: 'Privacy Center',
    status: 'Account status',
    help: 'Help',
    about: 'About MitraFeed',
  };

  const renderPeoplePicker = (
    listKey: 'closeFriendsIds' | 'favoritesIds' | 'mutedIds' | 'restrictedIds',
    description: string
  ) => (
    <div className="space-y-3 p-4">
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{description}</p>
      <div className="divide-y divide-slate-100 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
        {CREATOR_DIRECTORY.map((person) => {
          const selected = settings[listKey].includes(person.id);
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => toggleInList(listKey, person.id)}
              className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={person.avatarUrl}
                  alt={person.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {person.username}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{person.displayName}</p>
                </div>
              </div>
              <span
                className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                  selected
                    ? 'bg-amber-500 border-amber-500 text-slate-950'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderSubPage = () => {
    if (!subPage) return null;

    if (subPage === 'account') {
      return (
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4 flex items-center gap-3">
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-base font-bold text-slate-950 dark:text-white truncate">
                {profile.displayName}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                @{profile.username}
              </p>
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                {isSignedIn ? 'Synced with Google account' : 'Local guest session'}
              </p>
            </div>
          </div>
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                setSubPage(null);
              }}
              className="w-full min-h-[44px] rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Log out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className={`w-full min-h-[44px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 ${accentButtonClass}`}
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          )}
        </div>
      );
    }

    if (subPage === 'archive') {
      const privatePosts = userPosts.filter((p) => p.visibility === 'private');
      return (
        <div className="p-4 space-y-3">
          {privatePosts.length === 0 ? (
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-8 text-center space-y-1.5">
              <Archive className="w-7 h-7 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">No archived posts</p>
              <p className="text-xs text-slate-500">Private posts you create appear safely here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {privatePosts.map((p) => (
                <img
                  key={p.id}
                  src={p.mediaUrl}
                  alt={p.caption}
                  className="aspect-square object-cover rounded-lg"
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (subPage === 'activity' || subPage === 'dashboard') {
      return (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4">
              <p className="text-xs text-slate-500">Posts shared</p>
              <p className="text-2xl font-bold text-slate-950 dark:text-white tabular-nums mt-1">
                {formatCount(userPosts.length)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4">
              <p className="text-xs text-slate-500">Liked posts</p>
              <p className="text-2xl font-bold text-slate-950 dark:text-white tabular-nums mt-1">
                {formatCount(likedCount)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4">
              <p className="text-xs text-slate-500">Saved items</p>
              <p className="text-2xl font-bold text-slate-950 dark:text-white tabular-nums mt-1">
                {formatCount(savedPosts.length)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4">
              <p className="text-xs text-slate-500">Reposts</p>
              <p className="text-2xl font-bold text-slate-950 dark:text-white tabular-nums mt-1">
                {formatCount(repostedCount)}
              </p>
            </div>
          </div>
          {subPage === 'dashboard' && (
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Profile views (30 days)</p>
                <p className="text-xl font-bold text-slate-950 dark:text-white tabular-nums">611</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 text-right">Followers</p>
                <p className="text-xl font-bold text-slate-950 dark:text-white tabular-nums text-right">
                  {formatCount(profile.followersCount)}
                </p>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (subPage === 'notifications') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ToggleRow
            label="Likes"
            description="Notify when someone likes your post or story"
            checked={settings.notificationsLikes}
            onChange={(v) => updateSettings({ notificationsLikes: v })}
          />
          <ToggleRow
            label="Comments"
            description="Notify when someone replies to your post"
            checked={settings.notificationsComments}
            onChange={(v) => updateSettings({ notificationsComments: v })}
          />
          <ToggleRow
            label="Mentions (@)"
            description="Notify when someone tags you in a story or post"
            checked={settings.notificationsMentions}
            onChange={(v) => updateSettings({ notificationsMentions: v })}
          />
          <ToggleRow
            label="Community Help updates"
            description="Helpful alerts for local community drives"
            checked={settings.notificationsCommunityHelp}
            onChange={(v) => updateSettings({ notificationsCommunityHelp: v })}
          />
        </div>
      );
    }

    if (subPage === 'time') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ChoiceList
            value={settings.dailyLimit}
            onChange={(v) => updateSettings({ dailyLimit: v })}
            options={[
              { id: 'Off', label: 'No daily limit' },
              { id: '30m', label: '30 minutes' },
              { id: '1h', label: '1 hour' },
              { id: '2h', label: '2 hours' },
            ]}
          />
          <ToggleRow
            label="Quiet mode"
            description="Mute non-urgent notifications while resting"
            checked={settings.quietMode}
            onChange={(v) => updateSettings({ quietMode: v })}
          />
        </div>
      );
    }

    if (subPage === 'account-type') {
      return (
        <ChoiceList
          value={settings.accountType}
          onChange={(v) => updateSettings({ accountType: v })}
          options={[
            { id: 'Personal', label: 'Personal', subtitle: 'Simple photo & story sharing' },
            { id: 'Creator', label: 'Creator', subtitle: 'Dashboard, insights & mentions' },
            { id: 'Community Help', label: 'Community Help', subtitle: 'Local drives & verified notices' },
          ]}
        />
      );
    }

    if (subPage === 'privacy') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ToggleRow
            label="Private account"
            description="Only approved followers can see your photos, reels, and stories."
            checked={settings.accountPrivate}
            onChange={(v) => updateSettings({ accountPrivate: v })}
          />
          <div className="p-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Personal phone numbers and home addresses are never displayed publicly on MitraFeed.
          </div>
        </div>
      );
    }

    if (subPage === 'close-friends') {
      return renderPeoplePicker(
        'closeFriendsIds',
        'Share private moments and stories with a smaller group of trusted people.'
      );
    }
    if (subPage === 'favorites') {
      return renderPeoplePicker(
        'favoritesIds',
        'Posts from Favorites appear higher on your MitraFeed home feed.'
      );
    }
    if (subPage === 'muted') {
      return renderPeoplePicker(
        'mutedIds',
        'Muted accounts will stay followed, without showing up loudly in your feed.'
      );
    }
    if (subPage === 'restricted') {
      return renderPeoplePicker(
        'restrictedIds',
        'Limit unwanted comments or messages from specific accounts without blocking them.'
      );
    }

    if (subPage === 'blocked') {
      return (
        <div className="p-4 space-y-2.5">
          {blockedUsers.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              No blocked accounts. You can block any user from the ⋮ menu on their post.
            </p>
          ) : (
            blockedUsers.map((entry) => (
              <div
                key={entry.blockedId}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-100 dark:bg-white/5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    @{entry.username}
                  </p>
                  <p className="text-xs text-slate-500">Hidden from feed & comments</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUnblockUser(entry)}
                  className="min-h-[34px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white shrink-0"
                >
                  Unblock
                </button>
              </div>
            ))
          )}
        </div>
      );
    }

    if (subPage === 'story-controls') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ToggleRow
            label="Ghost story view"
            description="View others' stories privately without marking them seen"
            checked={preferences.ghostStoryView}
            onChange={(v) => onChangePreferences({ ghostStoryView: v })}
          />
          <ToggleRow
            label="Hide seen receipts"
            description="Do not show Seen status inside direct messages"
            checked={preferences.hideSeenReceipts}
            onChange={(v) => onChangePreferences({ hideSeenReceipts: v })}
          />
          <ToggleRow
            label="Hide typing indicator"
            description="Keep your typing status hidden in chats"
            checked={preferences.hideTypingIndicator}
            onChange={(v) => onChangePreferences({ hideTypingIndicator: v })}
          />
        </div>
      );
    }

    if (subPage === 'messages') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ChoiceList
            value={settings.messagePermission}
            onChange={(v) => updateSettings({ messagePermission: v })}
            options={[
              { id: 'Everyone', label: 'Everyone' },
              { id: 'Followers', label: 'Followers only' },
              { id: 'Off', label: 'Turn off message requests' },
            ]}
          />
          <ToggleRow
            label="Hide seen receipts"
            checked={preferences.hideSeenReceipts}
            onChange={(v) => onChangePreferences({ hideSeenReceipts: v })}
          />
        </div>
      );
    }

    if (subPage === 'mentions') {
      return (
        <ChoiceList
          value={settings.mentionPermission}
          onChange={(v) => updateSettings({ mentionPermission: v })}
          options={[
            { id: 'Everyone', label: 'Allow mentions from everyone' },
            { id: 'Followers', label: 'Allow mentions from followers' },
            { id: 'No one', label: 'Do not allow mentions' },
          ]}
        />
      );
    }

    if (subPage === 'comments') {
      return (
        <ChoiceList
          value={settings.commentPermission}
          onChange={(v) => updateSettings({ commentPermission: v })}
          options={[
            { id: 'Everyone', label: 'Everyone' },
            { id: 'Followers', label: 'Followers only' },
            { id: 'Off', label: 'Turn off comments' },
          ]}
        />
      );
    }

    if (subPage === 'sharing' || subPage === 'downloading') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ToggleRow
            label="Allow photo downloads on my new posts"
            description="Off by default. Nobody can download your photos without your permission."
            checked={settings.defaultAllowDownloadNewPosts}
            onChange={(v) => updateSettings({ defaultAllowDownloadNewPosts: v })}
          />
          <ToggleRow
            label="Allow reposts (gola icon)"
            description="Let others repost your public photos and reels"
            checked={settings.allowReposts}
            onChange={(v) => updateSettings({ allowReposts: v })}
          />
          <ToggleRow
            label="Show download option (when allowed)"
            description="Only displays when a photo's owner allows downloading"
            checked={preferences.showDownloadButton}
            onChange={(v) => onChangePreferences({ showDownloadButton: v })}
          />
        </div>
      );
    }

    if (subPage === 'limits') {
      return (
        <ToggleRow
          label="Limit unwanted interactions"
          description="Temporarily hide comments and replies from unfamiliar accounts"
          checked={settings.limitInteractions}
          onChange={(v) => updateSettings({ limitInteractions: v })}
        />
      );
    }

    if (subPage === 'hidden-words') {
      return (
        <div className="p-4 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const word = wordDraft.trim().toLowerCase();
              if (!word || settings.hiddenWords.includes(word)) return;
              updateSettings({ hiddenWords: [...settings.hiddenWords, word] });
              setWordDraft('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={wordDraft}
              onChange={(e) => setWordDraft(e.target.value)}
              maxLength={32}
              placeholder="Add word or phrase to hide..."
              className="flex-1 h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 text-sm text-slate-900 dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              className={`h-10 px-4 rounded-xl text-xs font-semibold shrink-0 ${accentButtonClass}`}
            >
              Add
            </button>
          </form>
          {settings.hiddenWords.length === 0 ? (
            <p className="text-xs text-slate-500">No hidden words added yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {settings.hiddenWords.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() =>
                    updateSettings({
                      hiddenWords: settings.hiddenWords.filter((item) => item !== w),
                    })
                  }
                  className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-white/10 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5"
                >
                  {w}
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (subPage === 'content-prefs') {
      return (
        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Use the <strong>MitraFeed ⌄</strong> header dropdown to switch between All, Photos, Reels, and Community Help anytime.
          </p>
          <ToggleRow
            label="Show community help posts"
            checked={settings.notificationsCommunityHelp}
            onChange={(v) => updateSettings({ notificationsCommunityHelp: v })}
          />
        </div>
      );
    }

    if (subPage === 'likes-shares') {
      return (
        <ToggleRow
          label="Hide like counts"
          description="Hide total like counts on feed posts when browsing"
          checked={settings.hideLikeCounts}
          onChange={(v) => updateSettings({ hideLikeCounts: v })}
        />
      );
    }

    if (subPage === 'language') {
      return (
        <ChoiceList
          value={settings.language}
          onChange={(v) => updateSettings({ language: v })}
          options={[
            { id: 'Hinglish', label: 'Hinglish', subtitle: 'Hindi + English mix' },
            { id: 'English', label: 'English' },
            { id: 'हिन्दी', label: 'हिन्दी' },
          ]}
        />
      );
    }

    if (subPage === 'data-quality') {
      return (
        <div className="divide-y divide-slate-100 dark:divide-white/10">
          <ToggleRow
            label="Upload at highest quality"
            description="Keep photos sharp when uploading from your phone"
            checked={settings.highQualityUploads}
            onChange={(v) => updateSettings({ highQualityUploads: v })}
          />
          <ToggleRow
            label="Data saver"
            description="Reduce heavy background media loading"
            checked={settings.dataSaver}
            onChange={(v) => updateSettings({ dataSaver: v })}
          />
        </div>
      );
    }

    if (subPage === 'safety') {
      return (
        <div className="p-4 space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3.5 space-y-1">
            <p className="font-semibold text-slate-950 dark:text-white">1. Data & Privacy Protection</p>
            <p>Only verified signed-in users can write to cloud storage. Phone numbers and home addresses are never public.</p>
          </div>
          <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3.5 space-y-1">
            <p className="font-semibold text-slate-950 dark:text-white">2. Owner Photo Download Lock</p>
            <p>Nobody can download your photos or stories unless you explicitly allow it in your post or story options.</p>
          </div>
          <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-3.5 space-y-1">
            <p className="font-semibold text-slate-950 dark:text-white">3. Report & Block Safety</p>
            <p>Every post menu includes Report and Block options to keep your community feed safe.</p>
          </div>
        </div>
      );
    }

    if (subPage === 'status') {
      return (
        <div className="p-4 space-y-3">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                Your account is in good standing
              </p>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                No violations found. Your posts and reels follow MitraFeed community guidelines.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (subPage === 'help') {
      return (
        <div className="p-4 space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-sm text-slate-950 dark:text-white">Quick Help</p>
          <p>• To change photo background: Open BG Studio from Settings or your Profile menu.</p>
          <p>• To lock downloads: Tap ⋮ on your post or story and switch Allow downloads Off.</p>
          <p>• To mention someone in your story: Open Your Story and tap the @ Mention button.</p>
        </div>
      );
    }

    return (
      <div className="p-6 text-center space-y-2">
        <p className="font-logo text-4xl text-slate-950 dark:text-white">MitraFeed</p>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Apni feed, apni community
        </p>
        <p className="text-xs text-slate-500 pt-2">Version 1.0 · Privacy-first community feed</p>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-slate-950 flex flex-col overflow-hidden">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-10 h-12 px-2 flex items-center gap-2 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => (subPage ? setSubPage(null) : onClose())}
          aria-label="Back"
          className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-slate-950 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[17px] font-bold text-slate-950 dark:text-white truncate">
          {subPage ? subPageTitles[subPage] : 'Settings and activity'}
        </h1>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-xl mx-auto pb-12">
          {subPage ? (
            renderSubPage()
          ) : (
            <>
              {/* Search Bar */}
              <div className="px-4 pt-3 pb-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search settings..."
                    className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-100 dark:bg-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] flex items-center justify-center text-slate-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Grouped Instagram Settings Sections */}
              {filteredGroups.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-10">
                  No matching settings found.
                </p>
              ) : (
                filteredGroups.map((group) => (
                  <section key={group.title} className="pt-4 border-b border-slate-100 dark:border-white/10 last:border-b-0">
                    <h2 className="px-4 pb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {group.title}
                    </h2>
                    <div>
                      {group.rows.map((row) => {
                        const Icon = row.icon;
                        return (
                          <button
                            key={row.id}
                            type="button"
                            onClick={row.onClick}
                            className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <Icon className="w-[21px] h-[21px] text-slate-800 dark:text-slate-200 shrink-0 stroke-[1.8]" />
                              <div className="min-w-0">
                                <p className="text-[14.5px] font-normal text-slate-950 dark:text-white truncate">
                                  {row.label}
                                </p>
                                {row.subtitle && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {row.subtitle}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {row.value && (
                                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {row.value}
                                </span>
                              )}
                              <ChevronRight className="w-4 h-4 text-slate-400" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}

              {/* Bottom Login / Log out Section */}
              <div className="px-4 pt-5 space-y-2">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-1">
                  Login
                </h2>
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      onClose();
                    }}
                    className="w-full min-h-[44px] text-left text-[15px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    Log out @{profile.username}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSignIn();
                      onClose();
                    }}
                    className="w-full min-h-[44px] text-left text-[15px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
