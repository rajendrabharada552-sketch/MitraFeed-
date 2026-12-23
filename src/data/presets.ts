import {
  AccentColorKey,
  BackgroundPreset,
  ChatMessageItem,
  ChatThread,
  FilterName,
  GbPreferences,
  PostItem,
  StoryItem,
} from '../types';

export const ASSETS = {
  twilightLake: '/src/assets/images/bg_twilight_lake_1798002689781.jpg',
  monsoonBokeh: '/src/assets/images/bg_monsoon_bokeh_1798002689511.jpg',
  heritageArch: '/src/assets/images/post_heritage_arch_1798002689628.jpg',
  morningEspresso: '/src/assets/images/post_morning_espresso_1798002691231.jpg',
  mountainPass: '/src/assets/images/post_mountain_pass_1798002691928.jpg',
  creatorDusk: '/src/assets/images/post_creator_dusk_1798002692820.jpg',
} as const;

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'twilight-lake',
    label: 'Twilight Lake',
    subtitle: 'Alpine dusk mist',
    imageUrl: ASSETS.twilightLake,
  },
  {
    id: 'monsoon-bokeh',
    label: 'Monsoon Lights',
    subtitle: 'Rain window bokeh',
    imageUrl: ASSETS.monsoonBokeh,
  },
  {
    id: 'mountain-pass',
    label: 'Himalayan Pass',
    subtitle: 'Sunrise highway',
    imageUrl: ASSETS.mountainPass,
  },
  {
    id: 'heritage-arch',
    label: 'Jaipur Sandstone',
    subtitle: 'Golden courtyard',
    imageUrl: ASSETS.heritageArch,
  },
  {
    id: 'creator-dusk',
    label: 'Rooftop Dusk',
    subtitle: 'Urban evening glow',
    imageUrl: ASSETS.creatorDusk,
  },
  {
    id: 'morning-espresso',
    label: 'Morning Café',
    subtitle: 'Warm walnut tones',
    imageUrl: ASSETS.morningEspresso,
  },
  {
    id: 'custom-photo',
    label: 'My Photo',
    subtitle: 'Uploaded background',
    isCustom: true,
  },
  {
    id: 'clean-studio',
    label: 'Clean Solid',
    subtitle: 'No background photo',
    gradient: 'linear-gradient(145deg, #0c111a 0%, #161e2c 55%, #0f1722 100%)',
  },
];

export const ACCENT_OPTIONS: Record<
  AccentColorKey,
  { label: string; hex: string; soft: string; ring: string; buttonClass: string; textClass: string }
> = {
  amber: {
    label: 'Amber',
    hex: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.16)',
    ring: 'ring-amber-400',
    buttonClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
    textClass: 'text-amber-500 dark:text-amber-400',
  },
  rose: {
    label: 'Rose',
    hex: '#f43f5e',
    soft: 'rgba(244, 63, 94, 0.16)',
    ring: 'ring-rose-400',
    buttonClass: 'bg-rose-500 hover:bg-rose-400 text-white',
    textClass: 'text-rose-500 dark:text-rose-400',
  },
  emerald: {
    label: 'Emerald',
    hex: '#10b981',
    soft: 'rgba(16, 185, 129, 0.16)',
    ring: 'ring-emerald-400',
    buttonClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  sky: {
    label: 'Sky',
    hex: '#38bdf8',
    soft: 'rgba(56, 189, 248, 0.16)',
    ring: 'ring-sky-400',
    buttonClass: 'bg-sky-500 hover:bg-sky-400 text-slate-950',
    textClass: 'text-sky-600 dark:text-sky-400',
  },
  violet: {
    label: 'Violet',
    hex: '#a78bfa',
    soft: 'rgba(167, 139, 250, 0.16)',
    ring: 'ring-violet-400',
    buttonClass: 'bg-violet-500 hover:bg-violet-400 text-white',
    textClass: 'text-violet-600 dark:text-violet-400',
  },
};

export type FilterCategory = 'All' | 'Selfie' | 'Warm' | 'Cine' | 'Cool' | 'B&W';

export const FILTER_CATEGORIES: FilterCategory[] = ['All', 'Selfie', 'Warm', 'Cine', 'Cool', 'B&W'];

export const FILTER_OPTIONS: {
  name: FilterName;
  className: string;
  cssFilter: string;
  category: Exclude<FilterCategory, 'All'> | 'All';
}[] = [
  { name: 'Normal', className: 'filter-normal', cssFilter: 'none', category: 'All' },
  {
    name: 'Selfie Glow',
    className: 'filter-selfie-glow',
    cssFilter: 'brightness(1.08) contrast(1.03) saturate(1.1) sepia(0.06)',
    category: 'Selfie',
  },
  {
    name: 'Peach',
    className: 'filter-peach',
    cssFilter: 'brightness(1.07) saturate(1.16) sepia(0.16) hue-rotate(-10deg) contrast(1.02)',
    category: 'Selfie',
  },
  {
    name: 'Soft Skin',
    className: 'filter-soft-skin',
    cssFilter: 'brightness(1.09) contrast(0.95) saturate(1.04) sepia(0.05)',
    category: 'Selfie',
  },
  {
    name: 'Rose Gold',
    className: 'filter-rose-gold',
    cssFilter: 'brightness(1.06) saturate(1.18) sepia(0.22) hue-rotate(-18deg) contrast(1.04)',
    category: 'Selfie',
  },
  {
    name: 'Golden',
    className: 'filter-golden',
    cssFilter: 'sepia(0.22) saturate(1.32) contrast(1.06) brightness(1.04)',
    category: 'Warm',
  },
  {
    name: 'Sunset',
    className: 'filter-sunset',
    cssFilter: 'sepia(0.28) saturate(1.42) hue-rotate(-12deg) contrast(1.08) brightness(1.02)',
    category: 'Warm',
  },
  {
    name: 'Vintage',
    className: 'filter-vintage',
    cssFilter: 'sepia(0.36) contrast(0.94) brightness(1.01) saturate(0.86)',
    category: 'Warm',
  },
  {
    name: 'Retro 90s',
    className: 'filter-retro-90s',
    cssFilter: 'contrast(1.06) brightness(1.02) sepia(0.2) saturate(1.12) hue-rotate(-4deg)',
    category: 'Warm',
  },
  {
    name: 'Film',
    className: 'filter-film',
    cssFilter: 'contrast(0.94) brightness(1.03) saturate(0.88) sepia(0.14)',
    category: 'Cine',
  },
  {
    name: 'Cinema',
    className: 'filter-cinema',
    cssFilter: 'contrast(1.22) brightness(0.96) saturate(0.92) sepia(0.12) hue-rotate(8deg)',
    category: 'Cine',
  },
  {
    name: 'Moody',
    className: 'filter-moody',
    cssFilter: 'contrast(1.18) brightness(0.92) saturate(0.82)',
    category: 'Cine',
  },
  {
    name: 'Neon Pop',
    className: 'filter-neon-pop',
    cssFilter: 'saturate(1.62) contrast(1.18) hue-rotate(12deg) brightness(1.04)',
    category: 'Cine',
  },
  {
    name: 'Vivid',
    className: 'filter-vivid',
    cssFilter: 'saturate(1.42) contrast(1.08)',
    category: 'Cine',
  },
  {
    name: 'Cool Mint',
    className: 'filter-cool-mint',
    cssFilter: 'brightness(1.05) contrast(1.03) saturate(1.08) hue-rotate(14deg)',
    category: 'Cool',
  },
  {
    name: 'Arctic',
    className: 'filter-arctic',
    cssFilter: 'brightness(1.07) contrast(1.08) saturate(0.82) hue-rotate(18deg)',
    category: 'Cool',
  },
  {
    name: 'Emerald',
    className: 'filter-emerald',
    cssFilter: 'contrast(1.08) saturate(1.24) hue-rotate(24deg) brightness(0.99)',
    category: 'Cool',
  },
  {
    name: 'B&W',
    className: 'filter-bw',
    cssFilter: 'grayscale(1) contrast(1.14)',
    category: 'B&W',
  },
  {
    name: 'Noir',
    className: 'filter-noir',
    cssFilter: 'grayscale(1) contrast(1.42) brightness(0.9)',
    category: 'B&W',
  },
];

export function getFilterClass(filterName: FilterName): string {
  return FILTER_OPTIONS.find((f) => f.name === filterName)?.className || 'filter-normal';
}

export function getFilterCssValue(filterName: FilterName): string {
  return FILTER_OPTIONS.find((f) => f.name === filterName)?.cssFilter || 'none';
}

export const DEFAULT_PREFERENCES: GbPreferences = {
  bgPresetId: 'twilight-lake',
  chatBgPresetId: 'monsoon-bokeh',
  bgBlur: 8,
  bgDim: 16,
  cardOpacity: 96,
  accentColor: 'amber',
  themeMode: 'light',
  hideSeenReceipts: true,
  hideTypingIndicator: false,
  ghostStoryView: true,
  showDownloadButton: true,
  doubleTapLike: true,
};

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: 'story-me',
    username: 'aapki_story',
    displayName: 'Your Story',
    avatarUrl: ASSETS.creatorDusk,
    imageUrl: ASSETS.twilightLake,
    caption: 'Set any photo as your MitraFeed background from BG Studio.',
    location: 'Twilight Lake',
    timeAgo: 'Just now',
    allowDownload: true,
    isOwn: true,
    mentions: ['ananya.lens'],
    isHighlighted: false,
  },
  {
    id: 'story-ananya',
    username: 'ananya.lens',
    displayName: 'Ananya',
    avatarUrl: ASSETS.creatorDusk,
    imageUrl: ASSETS.heritageArch,
    caption: 'Golden light hits different inside old Jaipur havelis.',
    location: 'Jaipur, RJ',
    timeAgo: '18m',
    allowDownload: false,
  },
  {
    id: 'story-rohan',
    username: 'rohan.rides',
    displayName: 'Rohan',
    avatarUrl: ASSETS.mountainPass,
    imageUrl: ASSETS.mountainPass,
    caption: '6:10 AM above the clouds before the valley wakes up.',
    location: 'Himachal Pass',
    timeAgo: '1h',
    allowDownload: false,
  },
  {
    id: 'story-kabir',
    username: 'kabir.roasts',
    displayName: 'Kabir',
    avatarUrl: ASSETS.morningEspresso,
    imageUrl: ASSETS.morningEspresso,
    caption: 'Morning pour-over & almond croissant ritual.',
    location: 'Bandra, Mumbai',
    timeAgo: '2h',
    allowDownload: false,
  },
  {
    id: 'story-meera',
    username: 'meera.nights',
    displayName: 'Meera',
    avatarUrl: ASSETS.monsoonBokeh,
    imageUrl: ASSETS.monsoonBokeh,
    caption: 'First monsoon shower through the studio window.',
    location: 'Pune, MH',
    timeAgo: '3h',
    allowDownload: false,
  },
];

export const INITIAL_POSTS: PostItem[] = [
  {
    id: 'demo-post-1',
    authorId: 'creator-ananya',
    authorUsername: 'ananya.lens',
    authorDisplayName: 'Ananya Sharma',
    authorAvatar: ASSETS.creatorDusk,
    caption: 'Late afternoon shadows across hand-carved sandstone. Shot on 35mm right before dusk turned the courtyard amber.',
    location: 'Old City, Jaipur',
    mediaUrl: ASSETS.heritageArch,
    mediaType: 'photo',
    filterName: 'Golden',
    category: 'Architecture',
    likesCount: 1284,
    commentsCount: 2,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 52,
    isDemo: true,
  },
  {
    id: 'demo-post-2',
    authorId: 'creator-rohan',
    authorUsername: 'rohan.rides',
    authorDisplayName: 'Rohan Verma',
    authorAvatar: ASSETS.mountainPass,
    caption: 'Zero traffic, crisp mountain air, and a blanket of clouds rolling underneath every hairpin bend.',
    location: 'Spiti Highway, HP',
    mediaUrl: ASSETS.mountainPass,
    mediaType: 'reel',
    filterName: 'Vivid',
    category: 'Travel',
    likesCount: 3420,
    commentsCount: 1,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 145,
    isDemo: true,
  },
  {
    id: 'demo-post-3',
    authorId: 'creator-kabir',
    authorUsername: 'kabir.roasts',
    authorDisplayName: 'Kabir Mehta',
    authorAvatar: ASSETS.morningEspresso,
    caption: 'Slow Sunday starts with window stripes on walnut wood and a fresh speckled cup of flat white.',
    location: 'Kala Ghoda, Mumbai',
    mediaUrl: ASSETS.morningEspresso,
    mediaType: 'photo',
    filterName: 'Film',
    category: 'Coffee',
    likesCount: 862,
    commentsCount: 1,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 260,
    isDemo: true,
  },
  {
    id: 'demo-post-4',
    authorId: 'creator-meera',
    authorUsername: 'meera.nights',
    authorDisplayName: 'Meera Joshi',
    authorAvatar: ASSETS.monsoonBokeh,
    caption: 'City glow after midnight rain. Tip: try setting this frame as your MitraFeed chat wallpaper for calm night reading.',
    location: 'Marine Drive, Mumbai',
    mediaUrl: ASSETS.monsoonBokeh,
    mediaType: 'reel',
    filterName: 'Moody',
    category: 'Lifestyle',
    likesCount: 2195,
    commentsCount: 1,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 410,
    isDemo: true,
  },
  {
    id: 'demo-post-help-1',
    authorId: 'creator-seva',
    authorUsername: 'jaipur.mitraseva',
    authorDisplayName: 'Jaipur Mitra Seva',
    authorAvatar: ASSETS.heritageArch,
    caption: 'Community Help: Free school textbooks & stationery drive this Sunday from 9 AM to 1 PM near Bapu Nagar library gate. Drop a comment or DM here to coordinate — please do not post phone numbers or home addresses publicly.',
    location: 'Bapu Nagar, Jaipur',
    mediaUrl: ASSETS.heritageArch,
    mediaType: 'photo',
    filterName: 'Normal',
    category: 'Community Help',
    likesCount: 418,
    commentsCount: 1,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 32,
    isDemo: true,
  },
  {
    id: 'demo-post-help-2',
    authorId: 'creator-trail',
    authorUsername: 'pahadi.helpdesk',
    authorDisplayName: 'Pahadi Helpdesk',
    authorAvatar: ASSETS.mountainPass,
    caption: 'Community Help: Morning road update — fog clears around 7:30 AM near the upper hairpin bend. Drive slow and message this account inside MitraFeed if you need verified route tips.',
    location: 'Himachal Valley',
    mediaUrl: ASSETS.mountainPass,
    mediaType: 'photo',
    filterName: 'Normal',
    category: 'Community Help',
    likesCount: 534,
    commentsCount: 0,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 95,
    isDemo: true,
  },
  {
    id: 'demo-post-5',
    authorId: 'creator-ananya',
    authorUsername: 'ananya.lens',
    authorDisplayName: 'Ananya Sharma',
    authorAvatar: ASSETS.creatorDusk,
    caption: 'Testing the classic rangefinder during blue hour. Rooftop breeze and warm street bokeh never disappoint.',
    location: 'Dadar West, Mumbai',
    mediaUrl: ASSETS.creatorDusk,
    mediaType: 'photo',
    filterName: 'Normal',
    category: 'Portraits',
    likesCount: 1749,
    commentsCount: 1,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 640,
    isDemo: true,
  },
  {
    id: 'demo-post-6',
    authorId: 'creator-rohan',
    authorUsername: 'rohan.rides',
    authorDisplayName: 'Rohan Verma',
    authorAvatar: ASSETS.twilightLake,
    caption: 'Mirror stillness at twilight. Default photo background inside MitraFeed is inspired by this exact evening frame.',
    location: 'Pangong Basin',
    mediaUrl: ASSETS.twilightLake,
    mediaType: 'photo',
    filterName: 'Normal',
    category: 'Travel',
    likesCount: 4108,
    commentsCount: 0,
    visibility: 'public',
    allowDownload: false,
    createdAtMs: Date.now() - 1000 * 60 * 960,
    isDemo: true,
  },
];

export const INITIAL_COMMENTS: Record<string, { id: string; authorUsername: string; text: string; createdAtMs: number }[]> = {
  'demo-post-1': [
    { id: 'c1', authorUsername: 'kabir.roasts', text: 'Warm sandstone tones look straight out of a film magazine.', createdAtMs: Date.now() - 1000 * 60 * 40 },
    { id: 'c2', authorUsername: 'rohan.rides', text: 'That brass lantern shadow detail is unreal.', createdAtMs: Date.now() - 1000 * 60 * 24 },
  ],
  'demo-post-2': [
    { id: 'c3', authorUsername: 'meera.nights', text: 'Saving this for my next road trip background.', createdAtMs: Date.now() - 1000 * 60 * 90 },
  ],
  'demo-post-3': [
    { id: 'c4', authorUsername: 'ananya.lens', text: 'Need the name of this café before the weekend!', createdAtMs: Date.now() - 1000 * 60 * 180 },
  ],
  'demo-post-4': [
    { id: 'c5', authorUsername: 'kabir.roasts', text: 'Looks gorgeous behind the dark glass chat theme.', createdAtMs: Date.now() - 1000 * 60 * 220 },
  ],
  'demo-post-5': [
    { id: 'c6', authorUsername: 'rohan.rides', text: 'Great portrait framing on the rooftop.', createdAtMs: Date.now() - 1000 * 60 * 300 },
  ],
  'demo-post-help-1': [
    { id: 'c7', authorUsername: 'ananya.lens', text: 'I can bring 15 extra notebooks on Sunday morning!', createdAtMs: Date.now() - 1000 * 60 * 18 },
  ],
};

export const INITIAL_THREADS: ChatThread[] = [
  {
    id: 'thread-ananya',
    username: 'ananya.lens',
    displayName: 'Ananya Sharma',
    avatarUrl: ASSETS.creatorDusk,
    lastActive: 'Active 4m ago',
  },
  {
    id: 'thread-rohan',
    username: 'rohan.rides',
    displayName: 'Rohan Verma',
    avatarUrl: ASSETS.mountainPass,
    lastActive: 'Active 22m ago',
  },
  {
    id: 'thread-meera',
    username: 'meera.nights',
    displayName: 'Meera Joshi',
    avatarUrl: ASSETS.monsoonBokeh,
    lastActive: 'Active 1h ago',
  },
];

export const INITIAL_MESSAGES: ChatMessageItem[] = [
  {
    id: 'm1',
    threadId: 'thread-ananya',
    sender: 'them',
    senderName: 'Ananya',
    text: 'Hey! Which photo background are you using on MitraFeed right now?',
    createdAtMs: Date.now() - 1000 * 60 * 35,
  },
  {
    id: 'm2',
    threadId: 'thread-ananya',
    sender: 'me',
    senderName: 'You',
    text: 'Twilight Lake for the main feed and Monsoon Lights inside chats. Feels super calm.',
    createdAtMs: Date.now() - 1000 * 60 * 28,
  },
  {
    id: 'm3',
    threadId: 'thread-rohan',
    sender: 'them',
    senderName: 'Rohan',
    text: 'Just posted the mountain pass frame. Download it if you want a sunrise wallpaper.',
    createdAtMs: Date.now() - 1000 * 60 * 75,
  },
  {
    id: 'm4',
    threadId: 'thread-meera',
    sender: 'them',
    senderName: 'Meera',
    text: 'Community Help filters and Report/Block controls feel really clean in MitraFeed.',
    createdAtMs: Date.now() - 1000 * 60 * 140,
  },
];

export function formatCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 10_000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return Math.max(0, Math.floor(num)).toLocaleString('en-US');
}

export function formatTimeAgo(ms: number): string {
  const diff = Math.max(1000, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
