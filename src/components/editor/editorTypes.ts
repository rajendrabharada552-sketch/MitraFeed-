import { FilterName, SongInfo } from '../../types';
import { getFilterCssValue } from '../../data/presets';
import { SONG_PRESETS } from '../../utils/musicEngine';

export type EditorRatio = '1:1' | '4:5' | '9:16' | '4:3';
export type EditorTool =
  | 'templates'
  | 'trim'
  | 'adjust'
  | 'filters'
  | 'text'
  | 'stickers'
  | 'draw'
  | 'audio'
  | 'slides';

export type TextFontStyle = 'modern' | 'bold-hindi' | 'script' | 'classic';

export interface TextOverlayItem {
  id: string;
  text: string;
  color: string;
  font: TextFontStyle;
  size: number; // 16..42
  yPct: number; // 10..88
  xPct: number; // 12..88
  bgPill: boolean;
}

export interface StickerOverlayItem {
  id: string;
  emoji: string;
  xPct: number;
  yPct: number;
  scale: number;
}

export interface DrawStroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface EditorState {
  slides: string[];
  activeSlideIndex: number;
  mediaKind: 'photo' | 'video';
  aspectRatio: EditorRatio;
  rotation: 0 | 90 | 180 | 270;
  cropZoom: number;
  brightness: number; // 50..160
  contrast: number; // 50..160
  saturation: number; // 0..200
  bgBlur: number; // 0..18
  filterName: FilterName;
  trimStartPct: number; // 0..90
  trimEndPct: number; // 10..100
  speed: 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;
  volume: number; // 0..100
  muted: boolean;
  beatSyncEnabled: boolean;
  autoCaptionsEnabled: boolean;
  autoCaptionLines: string[];
  song: SongInfo | null;
  voiceoverUrl: string | null;
  voiceoverDurationSec: number;
  textOverlays: TextOverlayItem[];
  stickers: StickerOverlayItem[];
  drawStrokes: DrawStroke[];
  activeTemplateId: string | null;
}

export interface EditorDraft {
  id: string;
  label: string;
  updatedAtMs: number;
  mediaType: 'photo' | 'reel' | 'story';
  caption: string;
  state: EditorState;
}

export const EDITOR_DRAFTS_KEY = 'mitrafeed_editor_drafts_v1';

export interface ReelTemplatePreset {
  id: string;
  name: string;
  subtitle: string;
  aspectRatio: EditorRatio;
  filterName: FilterName;
  brightness: number;
  contrast: number;
  saturation: number;
  speed: 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;
  bgBlur: number;
  beatSyncEnabled: boolean;
  presetSongId: string;
  sampleText: string;
  sampleFont: TextFontStyle;
}

export const REEL_TEMPLATES: ReelTemplatePreset[] = [
  {
    id: 'travel-beat',
    name: 'Travel Beat',
    subtitle: '9:16 · Vivid · Beat Sync',
    aspectRatio: '9:16',
    filterName: 'Vivid',
    brightness: 108,
    contrast: 112,
    saturation: 128,
    speed: 1.25,
    bgBlur: 8,
    beatSyncEnabled: true,
    presetSongId: 'highway-sunset',
    sampleText: 'Safar Shuru ✨',
    sampleFont: 'bold-hindi',
  },
  {
    id: 'warm-retro',
    name: 'Warm Retro',
    subtitle: '4:5 · Golden · Film Glow',
    aspectRatio: '4:5',
    filterName: 'Golden',
    brightness: 106,
    contrast: 104,
    saturation: 118,
    speed: 1,
    bgBlur: 4,
    beatSyncEnabled: true,
    presetSongId: 'jaipur-evening',
    sampleText: 'Shaam E Vibes',
    sampleFont: 'script',
  },
  {
    id: 'slowmo-calm',
    name: 'Slow-Mo Calm',
    subtitle: '9:16 · 0.5x · Dreamy',
    aspectRatio: '9:16',
    filterName: 'Film',
    brightness: 105,
    contrast: 98,
    saturation: 108,
    speed: 0.5,
    bgBlur: 12,
    beatSyncEnabled: false,
    presetSongId: 'monsoon-flute',
    sampleText: 'Peaceful Moment',
    sampleFont: 'classic',
  },
  {
    id: 'punchy-reel',
    name: 'Punchy Reel',
    subtitle: '9:16 · 1.5x · Beat Cut',
    aspectRatio: '9:16',
    filterName: 'Moody',
    brightness: 102,
    contrast: 122,
    saturation: 115,
    speed: 1.5,
    bgBlur: 6,
    beatSyncEnabled: true,
    presetSongId: 'night-beats',
    sampleText: 'ENERGY 🔥',
    sampleFont: 'modern',
  },
  {
    id: 'clean-square',
    name: 'Clean Feed',
    subtitle: '1:1 · Balanced · Crisp',
    aspectRatio: '1:1',
    filterName: 'Normal',
    brightness: 104,
    contrast: 108,
    saturation: 110,
    speed: 1,
    bgBlur: 0,
    beatSyncEnabled: false,
    presetSongId: 'coffee-lofi',
    sampleText: 'MitraFeed Day',
    sampleFont: 'modern',
  },
];

export const STICKER_PALETTE = [
  '✨', '🔥', '❤️', '🎵', '😎', '🌟',
  '🇮🇳', '☕', '🚀', '💯', '😍', '🎉',
  '📸', '🌈', '🙏', '💫', '👑', '⚡',
];

export const TEXT_COLORS = [
  '#ffffff', '#0f172a', '#fbbf24', '#f43f5e',
  '#34d399', '#38bdf8', '#a78bfa', '#fb923c',
];

export const BRUSH_COLORS = [
  '#ffffff', '#fbbf24', '#f43f5e', '#34d399',
  '#38bdf8', '#a78bfa', '#0f172a',
];

export const SPEED_OPTIONS: (0.5 | 0.75 | 1 | 1.25 | 1.5 | 2)[] = [
  0.5, 0.75, 1, 1.25, 1.5, 2,
];

export const FONT_META: Record<TextFontStyle, { label: string; cssFamily: string; weight: string }> = {
  modern: { label: 'Modern', cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif', weight: '700' },
  'bold-hindi': { label: 'हिंदी / Bold', cssFamily: '"Outfit", "Noto Sans Devanagari", system-ui, sans-serif', weight: '800' },
  script: { label: 'Script', cssFamily: '"Grand Hotel", cursive', weight: '400' },
  classic: { label: 'Classic', cssFamily: 'Georgia, serif', weight: '700' },
};

export function createInitialEditorState(params: {
  mediaUrl: string;
  mediaKind: 'photo' | 'video';
  filterName: FilterName;
  song: SongInfo | null;
  aspectRatio?: EditorRatio;
  extraSlides?: string[];
}): EditorState {
  return {
    slides: [params.mediaUrl, ...(params.extraSlides || [])],
    activeSlideIndex: 0,
    mediaKind: params.mediaKind,
    aspectRatio: params.aspectRatio || (params.mediaKind === 'video' ? '9:16' : '4:5'),
    rotation: 0,
    cropZoom: 1,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    bgBlur: 0,
    filterName: params.filterName,
    trimStartPct: 0,
    trimEndPct: 100,
    speed: 1,
    volume: 100,
    muted: false,
    beatSyncEnabled: false,
    autoCaptionsEnabled: false,
    autoCaptionLines: [],
    song: params.song || {
      presetId: SONG_PRESETS[0].id,
      title: SONG_PRESETS[0].title,
      artist: SONG_PRESETS[0].artist,
    },
    voiceoverUrl: null,
    voiceoverDurationSec: 0,
    textOverlays: [],
    stickers: [],
    drawStrokes: [],
    activeTemplateId: null,
  };
}

export function buildFilterCss(state: EditorState): string {
  const raw = getFilterCssValue(state.filterName);
  const baseFilter = raw === 'none' ? '' : raw;
  return `brightness(${state.brightness / 100}) contrast(${state.contrast / 100}) saturate(${state.saturation / 100}) ${baseFilter}`.trim();
}

export function loadEditorDrafts(): EditorDraft[] {
  try {
    const raw = localStorage.getItem(EDITOR_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEditorDrafts(drafts: EditorDraft[]): void {
  try {
    localStorage.setItem(EDITOR_DRAFTS_KEY, JSON.stringify(drafts.slice(0, 6)));
  } catch {
    // ignore storage quota errors
  }
}
