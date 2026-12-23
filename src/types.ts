export type AppTab = 'feed' | 'explore' | 'reels' | 'chat' | 'studio' | 'profile';

export type AccentColorKey = 'amber' | 'rose' | 'emerald' | 'sky' | 'violet';
export type ThemeMode = 'dark' | 'light';
export type FilterName =
  | 'Normal'
  | 'Selfie Glow'
  | 'Peach'
  | 'Soft Skin'
  | 'Rose Gold'
  | 'Golden'
  | 'Sunset'
  | 'Vintage'
  | 'Retro 90s'
  | 'Film'
  | 'Cinema'
  | 'Moody'
  | 'Neon Pop'
  | 'Vivid'
  | 'Cool Mint'
  | 'Arctic'
  | 'Emerald'
  | 'B&W'
  | 'Noir';
export type PostCategory = 'Travel' | 'Architecture' | 'Coffee' | 'Portraits' | 'Lifestyle' | 'Community Help';
export type FeedFilter = 'All' | 'Photos' | 'Reels' | 'Community Help';
export type ReportReason =
  | 'Spam or misleading'
  | 'Copyright / stolen content'
  | 'Harassment or hate'
  | 'Inappropriate media'
  | 'Fake help request';

export interface BlockedUserEntry {
  blockedId: string;
  username: string;
}

export interface ReportRecord {
  id: string;
  targetPostId: string;
  targetUsername: string;
  reason: ReportReason;
  details: string;
  createdAtMs: number;
}

export const REPORT_REASONS: ReportReason[] = [
  'Spam or misleading',
  'Copyright / stolen content',
  'Harassment or hate',
  'Inappropriate media',
  'Fake help request',
];

export const LIMITS = {
  USERNAME_MIN: 2,
  USERNAME_MAX: 32,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 50,
  BIO_MAX: 160,
  CAPTION_MAX: 500,
  LOCATION_MAX: 80,
  COMMENT_MAX: 300,
  CHAT_MESSAGE_MAX: 400,
  REPORT_DETAILS_MAX: 300,
  BG_BLUR_MIN: 0,
  BG_BLUR_MAX: 24,
  BG_DIM_MIN: 0,
  BG_DIM_MAX: 85,
  CARD_OPACITY_MIN: 35,
  CARD_OPACITY_MAX: 100,
} as const;

export interface GbPreferences {
  bgPresetId: string;
  chatBgPresetId: string;
  bgBlur: number;
  bgDim: number;
  cardOpacity: number;
  accentColor: AccentColorKey;
  themeMode: ThemeMode;
  hideSeenReceipts: boolean;
  hideTypingIndicator: boolean;
  ghostStoryView: boolean;
  showDownloadButton: boolean;
  doubleTapLike: boolean;
}

export interface UserProfileData {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
}

export interface SongInfo {
  presetId?: string;
  title: string;
  artist: string;
  customAudioUrl?: string;
  isCustom?: boolean;
  countryCode?: string;
  countryName?: string;
  artworkUrl?: string;
  previewUrl?: string;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatar: string;
  caption: string;
  location: string;
  mediaUrl: string;
  mediaType: 'photo' | 'reel';
  filterName: FilterName;
  category: PostCategory;
  likesCount: number;
  commentsCount: number;
  visibility: 'public' | 'private';
  allowDownload?: boolean;
  taggedUsers?: string[];
  song?: SongInfo;
  createdAtMs: number;
  isDemo?: boolean;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  text: string;
  createdAtMs: number;
}

export interface StoryItem {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  imageUrl: string;
  caption: string;
  location: string;
  timeAgo: string;
  allowDownload?: boolean;
  viewed?: boolean;
  isOwn?: boolean;
  mentions?: string[];
  isHighlighted?: boolean;
  song?: SongInfo;
}

export interface ChatThread {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  lastActive: string;
}

export interface ChatMessageItem {
  id: string;
  threadId: string;
  sender: 'me' | 'them';
  senderName: string;
  text: string;
  createdAtMs: number;
}

export interface BackgroundPreset {
  id: string;
  label: string;
  subtitle: string;
  imageUrl?: string;
  gradient?: string;
  isCustom?: boolean;
}

export interface DirectoryPerson {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}
