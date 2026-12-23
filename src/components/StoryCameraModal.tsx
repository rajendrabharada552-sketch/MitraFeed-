import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Grid3X3,
  Image as ImageIcon,
  ImagePlus,
  Infinity as InfinityIcon,
  LayoutGrid,
  Music2,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  SunMedium,
  Timer,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { FilterName, SongInfo } from '../types';
import {
  ASSETS,
  FILTER_CATEGORIES,
  FILTER_OPTIONS,
  FilterCategory,
  getFilterClass,
  getFilterCssValue,
} from '../data/presets';
import { fileToCompressedDataUrl } from '../utils/localMedia';
import { SongPickerModal } from './SongPickerModal';

export type StoryCameraMode = 'story' | 'post' | 'reel';
type ToolMode = 'camera' | 'create' | 'boomerang' | 'layout';
type SpecialEffectId =
  | 'none'
  | 'bright'
  | 'natural-fair'
  | 'deep-rich'
  | 'studio-clean'
  | 'nice-colors'
  | 'cool-shades'
  | 'grid-9'
  | 'super-8'
  | 'big-mood';

type SkinTonePreset = 'natural' | 'fair' | 'bright' | 'warm' | 'deep';

interface CameraEffectItem {
  id: string;
  label: string;
  subtitle: string;
  special?: SpecialEffectId;
  filterName?: FilterName;
  badgeColor: string;
}

const SPECIAL_EFFECTS: CameraEffectItem[] = [
  { id: 'fx-normal', label: 'Normal', subtitle: 'Original', special: 'none', filterName: 'Normal', badgeColor: 'from-slate-500 to-slate-700' },
  { id: 'fx-bright', label: 'Bright', subtitle: 'गोरा & ग्लो', special: 'bright', filterName: 'Selfie Glow', badgeColor: 'from-amber-200 to-pink-300' },
  { id: 'fx-fair', label: 'Natural Fair', subtitle: 'सॉफ्ट गोरा', special: 'natural-fair', filterName: 'Soft Skin', badgeColor: 'from-rose-200 to-amber-100' },
  { id: 'fx-deep', label: 'Deep Rich', subtitle: 'सांवला & बोल्ड', special: 'deep-rich', filterName: 'Cinema', badgeColor: 'from-amber-700 to-stone-900' },
  { id: 'fx-studio', label: 'Studio BG', subtitle: 'अच्छा बैकग्राउंड', special: 'studio-clean', filterName: 'Peach', badgeColor: 'from-sky-400 to-indigo-500' },
  { id: 'fx-nice', label: 'NICE COLORS', subtitle: 'टैप करके रंग बदलें', special: 'nice-colors', filterName: 'Vivid', badgeColor: 'from-pink-500 to-amber-400' },
  { id: 'fx-shades', label: 'Cool Shades', subtitle: 'चश्मा लुक', special: 'cool-shades', filterName: 'Golden', badgeColor: 'from-cyan-400 to-slate-900' },
  { id: 'fx-grid9', label: '9-Grid Cam', subtitle: '3×3 मल्टी फ्रेम', special: 'grid-9', filterName: 'Normal', badgeColor: 'from-zinc-400 to-zinc-800' },
  { id: 'fx-super8', label: 'Super 8mm', subtitle: 'रेट्रो फ़िल्म', special: 'super-8', filterName: 'Retro 90s', badgeColor: 'from-orange-500 to-stone-900' },
  { id: 'fx-mood', label: 'BIG MOOD', subtitle: 'ड्रामा ग्लो', special: 'big-mood', filterName: 'Moody', badgeColor: 'from-violet-600 to-fuchsia-500' },
];

const NICE_COLOR_WASHES = [
  { name: 'Peach Rose', css: 'rgba(255, 162, 130, 0.28)' },
  { name: 'Golden Sun', css: 'rgba(255, 210, 90, 0.26)' },
  { name: 'Lavender', css: 'rgba(182, 140, 255, 0.30)' },
  { name: 'Emerald', css: 'rgba(52, 211, 153, 0.26)' },
  { name: 'Cool Sky', css: 'rgba(56, 189, 248, 0.28)' },
  { name: 'Pink Neon', css: 'rgba(244, 63, 94, 0.28)' },
];

const SHADE_STYLES = [
  { name: 'Wayfarer', frame: '#0f172a', lens: 'rgba(15,23,42,0.72)' },
  { name: 'Aviator', frame: '#fbbf24', lens: 'rgba(30,58,138,0.55)' },
  { name: 'Neon Pop', frame: '#ec4899', lens: 'rgba(88,28,135,0.58)' },
];

const GREEN_SCREEN_BACKGROUNDS = [
  { id: 'none', label: 'None', url: '' },
  { id: 'jaipur', label: 'Jaipur Palace', url: ASSETS.heritageArch },
  { id: 'hills', label: 'Mountains', url: ASSETS.mountainPass },
  { id: 'lake', label: 'Twilight Lake', url: ASSETS.twilightLake },
  { id: 'lights', label: 'Bokeh Lights', url: ASSETS.monsoonBokeh },
  { id: 'cafe', label: 'Warm Café', url: ASSETS.morningEspresso },
];

const SKIN_TONE_PRESETS: { id: SkinTonePreset; label: string; filter: string; swatch: string }[] = [
  { id: 'deep', label: 'Deep', filter: 'brightness(0.95) contrast(1.12) saturate(1.08) sepia(0.1)', swatch: '#6d4c3d' },
  { id: 'warm', label: 'Warm', filter: 'brightness(1.02) contrast(1.05) saturate(1.1) sepia(0.08)', swatch: '#b07d56' },
  { id: 'natural', label: 'Natural', filter: '', swatch: '#d6a580' },
  { id: 'fair', label: 'Fair', filter: 'brightness(1.12) contrast(0.97) saturate(1.05)', swatch: '#ecc4a8' },
  { id: 'bright', label: 'Bright Glow', filter: 'brightness(1.22) contrast(0.95) saturate(1.1) sepia(0.04)', swatch: '#f7dfcf' },
];

const CREATE_GRADIENTS = [
  'linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #3b82f6 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #ef4444 55%, #ec4899 100%)',
  'linear-gradient(135deg, #10b981 0%, #0ea5e9 55%, #6366f1 100%)',
  'linear-gradient(135deg, #0f172a 0%, #334155 55%, #1e293b 100%)',
  'linear-gradient(135deg, #f97316 0%, #facc15 60%, #84cc16 100%)',
];

const FALLBACK_PHOTOS = [
  ASSETS.creatorDusk,
  ASSETS.heritageArch,
  ASSETS.mountainPass,
  ASSETS.morningEspresso,
  ASSETS.monsoonBokeh,
];

const SAVED_EFFECTS_KEY = 'mitrafeed_saved_cam_effects_v1';

interface StoryCameraModalProps {
  initialMode?: StoryCameraMode;
  accentButtonClass: string;
  onPublishStory: (payload: {
    imageUrl: string;
    caption: string;
    song: SongInfo | null;
    allowDownload: boolean;
    targetMode?: StoryCameraMode;
  }) => void;
  onSwitchToCreate?: (mediaType: 'photo' | 'reel') => void;
  onClose: () => void;
}

function renderCreateCardDataUrl(text: string, gradientCss: string): string {
  const w = 1080;
  const h = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const colors = gradientCss.match(/#[0-9a-fA-F]{6}/g) || ['#ec4899', '#8b5cf6', '#3b82f6'];
  const grad = ctx.createLinearGradient(0, 0, w, h);
  colors.forEach((c, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = text.length > 42 ? 68 : text.length > 22 ? 84 : 104;
  ctx.font = `800 ${fontSize}px "Outfit", "Noto Sans Devanagari", system-ui, sans-serif`;

  const words = (text.trim() || 'MitraFeed Story').split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 160 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const lineH = fontSize * 1.24;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, startY + i * lineH));

  return canvas.toDataURL('image/jpeg', 0.9);
}

export function StoryCameraModal({
  initialMode = 'story',
  accentButtonClass,
  onPublishStory,
  onSwitchToCreate,
  onClose,
}: StoryCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const filterStripRef = useRef<HTMLDivElement | null>(null);

  const [bottomMode, setBottomMode] = useState<StoryCameraMode>(initialMode);
  const [toolMode, setToolMode] = useState<ToolMode>('camera');
  const [showMoreTools, setShowMoreTools] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showTouchUpPanel, setShowTouchUpPanel] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('All');

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [flashOn, setFlashOn] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [timerSec, setTimerSec] = useState<0 | 3 | 5 | 15 | 30>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashBurst, setFlashBurst] = useState(false);
  const [allowDownload, setAllowDownload] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string>(FALLBACK_PHOTOS[0]);
  const [layoutSecondUrl, setLayoutSecondUrl] = useState<string>(FALLBACK_PHOTOS[1]);

  // Active Filter + Special Video Effects (starts with flattering Bright glow visible immediately)
  const [activeFilter, setActiveFilter] = useState<FilterName>('Selfie Glow');
  const [specialEffect, setSpecialEffect] = useState<SpecialEffectId>('none');
  const [niceColorIdx, setNiceColorIdx] = useState(0);
  const [shadeIdx, setShadeIdx] = useState(0);
  const [effectIntensity, setEffectIntensity] = useState<number>(65);
  const [skinTone, setSkinTone] = useState<SkinTonePreset>('natural');
  const [beautyGlow, setBeautyGlow] = useState<number>(30);
  const [greenScreenBg, setGreenScreenBg] = useState<string>('');
  const [customBgUrl, setCustomBgUrl] = useState<string>('');

  const [savedEffects, setSavedEffects] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_EFFECTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [createText, setCreateText] = useState('');
  const [gradientIdx, setGradientIdx] = useState(0);

  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [storyCaption, setStoryCaption] = useState('');
  const [selectedSong, setSelectedSong] = useState<SongInfo | null>(null);
  const [showSongPicker, setShowSongPicker] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCameraUnavailable(false);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraUnavailable(true);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1080 }, height: { ideal: 1920 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        setCameraUnavailable(true);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (toolMode === 'create' || capturedUrl) {
      stopStream();
      return;
    }
    void startCamera(facingMode);
    return () => {
      stopStream();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [facingMode, toolMode, capturedUrl, startCamera, stopStream]);

  // Immediately center filter carousel on open so filter orbs appear on BOTH sides of the white shutter button
  useEffect(() => {
    if (toolMode === 'create' || capturedUrl) return;
    const t = window.setTimeout(() => {
      const strip = filterStripRef.current;
      if (!strip) return;
      const buttons = strip.querySelectorAll('button');
      const targetBtn = buttons[3]; // index 3 puts 3 colorful orbs on the left and all remaining on the right
      if (targetBtn) {
        targetBtn.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
      }
    }, 60);
    return () => window.clearTimeout(t);
  }, [toolMode, capturedUrl, filterCategory]);

  const activeEffectId = useMemo(() => {
    if (specialEffect !== 'none') {
      return SPECIAL_EFFECTS.find((e) => e.special === specialEffect)?.id || 'fx-normal';
    }
    return `filter-${activeFilter}`;
  }, [specialEffect, activeFilter]);

  const activeEffectLabel = useMemo(() => {
    if (specialEffect !== 'none') {
      return SPECIAL_EFFECTS.find((e) => e.special === specialEffect)?.label || activeFilter;
    }
    return activeFilter;
  }, [specialEffect, activeFilter]);

  const liveCssFilter = useMemo(() => {
    const parts: string[] = [];
    const base = getFilterCssValue(activeFilter);
    if (base !== 'none') parts.push(base);

    const tone = SKIN_TONE_PRESETS.find((t) => t.id === skinTone);
    if (tone?.filter) parts.push(tone.filter);

    const intensityScale = effectIntensity / 100;
    if (specialEffect === 'bright') {
      parts.push(`brightness(${(1 + 0.24 * intensityScale).toFixed(2)}) contrast(${(1 - 0.04 * intensityScale).toFixed(2)}) saturate(${(1 + 0.14 * intensityScale).toFixed(2)})`);
    } else if (specialEffect === 'natural-fair') {
      parts.push(`brightness(${(1 + 0.16 * intensityScale).toFixed(2)}) contrast(0.96) saturate(1.06)`);
    } else if (specialEffect === 'deep-rich') {
      parts.push(`brightness(${(1 - 0.08 * intensityScale).toFixed(2)}) contrast(${(1 + 0.22 * intensityScale).toFixed(2)}) saturate(1.14) sepia(0.12)`);
    } else if (specialEffect === 'super-8') {
      parts.push('sepia(0.32) contrast(1.08) brightness(1.02) saturate(0.92)');
    } else if (specialEffect === 'big-mood') {
      parts.push('contrast(1.24) saturate(1.2) brightness(0.96)');
    }

    if (beautyGlow > 0) {
      const b = 1 + (beautyGlow / 100) * 0.14;
      const s = 1 + (beautyGlow / 100) * 0.06;
      parts.push(`brightness(${b.toFixed(2)}) saturate(${s.toFixed(2)})`);
    }

    return parts.join(' ').trim() || 'none';
  }, [activeFilter, beautyGlow, effectIntensity, skinTone, specialEffect]);

  const toggleSaveEffect = () => {
    setSavedEffects((prev) => {
      const next = prev.includes(activeEffectId)
        ? prev.filter((id) => id !== activeEffectId)
        : [...prev, activeEffectId];
      try {
        localStorage.setItem(SAVED_EFFECTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const captureNow = useCallback(async () => {
    setFlashBurst(true);
    window.setTimeout(() => setFlashBurst(false), 180);

    if (toolMode === 'create') {
      const cardUrl = renderCreateCardDataUrl(
        createText || 'आपकी स्टोरी',
        CREATE_GRADIENTS[gradientIdx]
      );
      if (cardUrl) {
        setCapturedUrl(cardUrl);
        setStoryCaption(createText.trim());
      }
      return;
    }

    const outW = 1080;
    const outH = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (url: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('load failed'));
        img.src = url;
      });

    const drawSourceInBox = (
      src: HTMLVideoElement | HTMLImageElement,
      sw: number,
      sh: number,
      bx: number,
      by: number,
      bw: number,
      bh: number,
      radius = 0
    ) => {
      ctx.save();
      if (radius > 0) {
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, radius);
        ctx.clip();
      } else {
        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.clip();
      }
      ctx.filter = liveCssFilter;
      if (mirror) {
        ctx.translate(bx + bw, by);
        ctx.scale(-1, 1);
        const scale = Math.max(bw / sw, bh / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        ctx.drawImage(src, (bw - dw) / 2, (bh - dh) / 2, dw, dh);
      } else {
        const scale = Math.max(bw / sw, bh / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        ctx.drawImage(src, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
      }
      ctx.restore();
    };

    try {
      const topSource =
        cameraReady && videoRef.current && videoRef.current.videoWidth > 0
          ? { el: videoRef.current, w: videoRef.current.videoWidth, h: videoRef.current.videoHeight }
          : await loadImg(fallbackUrl).then((el) => ({ el, w: el.width, h: el.height }));

      if (greenScreenBg) {
        // Draw crisp background photo behind rounded portrait frame
        const bgImg = await loadImg(greenScreenBg);
        ctx.save();
        ctx.filter = 'brightness(0.95) saturate(1.12)';
        const sc = Math.max(outW / bgImg.width, outH / bgImg.height);
        ctx.drawImage(bgImg, (outW - bgImg.width * sc) / 2, (outH - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
        ctx.restore();
        const padX = 95;
        const padY = 230;
        drawSourceInBox(topSource.el, topSource.w, topSource.h, padX, padY, outW - padX * 2, outH - padY * 2, 64);
      } else if (specialEffect === 'grid-9') {
        const cw = outW / 3;
        const ch = outH / 3;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            drawSourceInBox(topSource.el, topSource.w, topSource.h, c * cw, r * ch, cw, ch);
          }
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.lineWidth = 6;
        for (let i = 1; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * cw, 0);
          ctx.lineTo(i * cw, outH);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i * ch);
          ctx.lineTo(outW, i * ch);
          ctx.stroke();
        }
      } else if (toolMode === 'layout') {
        const bottomImg = await loadImg(layoutSecondUrl);
        drawSourceInBox(topSource.el, topSource.w, topSource.h, 0, 0, outW, outH / 2);
        drawSourceInBox(bottomImg, bottomImg.width, bottomImg.height, 0, outH / 2, outW, outH / 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, outH / 2 - 4, outW, 8);
      } else if (specialEffect === 'super-8') {
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, outW, outH);
        drawSourceInBox(topSource.el, topSource.w, topSource.h, 48, 340, outW - 96, outH - 680, 48);
      } else {
        drawSourceInBox(topSource.el, topSource.w, topSource.h, 0, 0, outW, outH);
      }

      // Nice Colors tint overlay baked in
      if (specialEffect === 'nice-colors') {
        ctx.fillStyle = NICE_COLOR_WASHES[niceColorIdx].css;
        ctx.fillRect(0, 0, outW, outH);
      }

      // Soft skin beauty glow veil baked in
      if (beautyGlow > 0 || specialEffect === 'bright' || specialEffect === 'natural-fair') {
        const alpha =
          specialEffect === 'bright'
            ? 0.2
            : specialEffect === 'natural-fair'
              ? 0.14
              : (beautyGlow / 100) * 0.14;
        const grad = ctx.createRadialGradient(outW / 2, outH * 0.42, 60, outW / 2, outH * 0.45, outH * 0.6);
        grad.addColorStop(0, `rgba(255,244,232,${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255,220,200,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
      }

      if (toolMode === 'boomerang') {
        setStoryCaption((prev) => prev || '∞ Boomerang');
      }
      setCapturedUrl(canvas.toDataURL('image/jpeg', 0.9));
    } catch {
      setCapturedUrl(fallbackUrl);
    }
  }, [
    beautyGlow,
    cameraReady,
    createText,
    fallbackUrl,
    gradientIdx,
    greenScreenBg,
    layoutSecondUrl,
    liveCssFilter,
    mirror,
    niceColorIdx,
    specialEffect,
    toolMode,
  ]);

  const handleShutter = () => {
    if (countdown !== null) return;
    if (timerSec === 0 || timerSec === 15 || timerSec === 30 || toolMode === 'create') {
      void captureNow();
      return;
    }
    let rem = timerSec;
    setCountdown(rem);
    timerRef.current = window.setInterval(() => {
      rem -= 1;
      if (rem <= 0) {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setCountdown(null);
        void captureNow();
      } else {
        setCountdown(rem);
      }
    }, 1000);
  };

  const handleGalleryPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1400, 0.88);
      if (toolMode === 'layout') {
        setLayoutSecondUrl(dataUrl);
      } else {
        setFallbackUrl(dataUrl);
        setCameraUnavailable(true);
        stopStream();
      }
    } catch {
      // ignore invalid file
    }
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1400, 0.86);
      setCustomBgUrl(dataUrl);
      setGreenScreenBg(dataUrl);
      setShowBgPicker(false);
    } catch {
      // ignore
    }
  };

  const handleCanvasTap = () => {
    if (specialEffect === 'nice-colors') {
      setNiceColorIdx((i) => (i + 1) % NICE_COLOR_WASHES.length);
    } else if (specialEffect === 'cool-shades') {
      setShadeIdx((i) => (i + 1) % SHADE_STYLES.length);
    }
  };

  const allCarouselItems = useMemo(() => {
    const filters: CameraEffectItem[] = FILTER_OPTIONS.filter((f) => {
      if (f.name === 'Normal') return false;
      if (filterCategory === 'All') return true;
      return f.category === filterCategory;
    }).map((f) => ({
      id: `filter-${f.name}`,
      label: f.name,
      subtitle: f.category,
      special: 'none',
      filterName: f.name,
      badgeColor: 'from-amber-400 to-rose-500',
    }));
    return filterCategory === 'All' ? [...SPECIAL_EFFECTS, ...filters] : [SPECIAL_EFFECTS[0], ...filters];
  }, [filterCategory]);

  const isSaved = savedEffects.includes(activeEffectId);
  const currentShade = SHADE_STYLES[shadeIdx];

  return (
    <div className="fixed inset-0 z-[75] bg-black text-white flex flex-col overflow-hidden">
      {flashBurst && <div className="pointer-events-none fixed inset-0 z-50 bg-white/95" />}
      {flashOn && !capturedUrl && (
        <div className="pointer-events-none fixed inset-0 z-20 border-[12px] border-amber-50/90 shadow-[inset_0_0_70px_rgba(255,244,224,0.75)]" />
      )}

      {/* Main Camera / Preview Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden">
        <div
          onClick={handleCanvasTap}
          className="relative w-full h-full max-w-md overflow-hidden bg-black flex items-center justify-center"
        >
          {/* Green Screen Backdrop Photo behind subject frame */}
          {greenScreenBg && !capturedUrl && (
            <img
              src={greenScreenBg}
              alt="Custom background"
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* LIVE / CAPTURED MEDIA */}
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured preview"
              className="w-full h-full object-cover protect-media"
              draggable={false}
            />
          ) : toolMode === 'create' ? (
            <div
              className="w-full h-full flex flex-col items-center justify-center px-7 gap-5"
              style={{ background: CREATE_GRADIENTS[gradientIdx] }}
            >
              <textarea
                value={createText}
                onChange={(e) => setCreateText(e.target.value)}
                rows={4}
                maxLength={140}
                placeholder="Kuch likhein..."
                className="w-full bg-transparent text-center font-display text-3xl font-extrabold text-white placeholder:text-white/60 focus:outline-none resize-none drop-shadow-lg"
                autoFocus
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGradientIdx((i) => (i + 1) % CREATE_GRADIENTS.length);
                }}
                className="px-4 py-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/25 text-xs font-semibold"
              >
                Color Badlein
              </button>
            </div>
          ) : specialEffect === 'grid-9' ? (
            /* Exact 3×3 Split Matrix Effect from video (0:19–0:20) */
            <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-0.5 bg-black">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden relative bg-slate-900">
                  {cameraReady && !cameraUnavailable ? (
                    idx === 4 ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        style={{ filter: liveCssFilter, transform: mirror ? 'scaleX(-1)' : undefined }}
                      />
                    ) : (
                      <img
                        src={fallbackUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        style={{ filter: liveCssFilter, transform: mirror ? 'scaleX(-1)' : undefined }}
                      />
                    )
                  ) : (
                    <img
                      src={fallbackUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      style={{ filter: liveCssFilter, transform: mirror ? 'scaleX(-1)' : undefined }}
                    />
                  )}
                </div>
              ))}
            </div>
          ) : toolMode === 'layout' ? (
            <div className="w-full h-full flex flex-col">
              <div className="flex-1 overflow-hidden border-b-2 border-black relative">
                {cameraReady && !cameraUnavailable ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{ filter: liveCssFilter, transform: mirror ? 'scaleX(-1)' : undefined }}
                  />
                ) : (
                  <img
                    src={fallbackUrl}
                    alt="Layout top"
                    className="w-full h-full object-cover"
                    style={{ filter: liveCssFilter, transform: mirror ? 'scaleX(-1)' : undefined }}
                  />
                )}
              </div>
              <div className="flex-1 overflow-hidden relative">
                <img
                  src={layoutSecondUrl}
                  alt="Layout bottom"
                  className="w-full h-full object-cover"
                  style={{ filter: liveCssFilter }}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    galleryRef.current?.click();
                  }}
                  className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-[11px] font-semibold"
                >
                  Change Photo
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`relative transition-all duration-200 overflow-hidden ${
                greenScreenBg
                  ? 'w-[78%] h-[68%] rounded-3xl shadow-2xl border-2 border-white/60'
                  : specialEffect === 'super-8'
                    ? 'w-[90%] h-[62%] rounded-3xl border-[6px] border-stone-900 shadow-2xl'
                    : 'w-full h-full'
              }`}
            >
              {cameraReady && !cameraUnavailable ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transition-[filter] duration-150"
                  style={{
                    filter: liveCssFilter,
                    transform: mirror ? 'scaleX(-1)' : undefined,
                  }}
                />
              ) : (
                <img
                  src={fallbackUrl}
                  alt="Camera filter preview"
                  className="w-full h-full object-cover transition-[filter] duration-150"
                  style={{
                    filter: liveCssFilter,
                    transform: mirror ? 'scaleX(-1)' : undefined,
                  }}
                />
              )}
            </div>
          )}

          {/* NICE COLORS wash overlay + tap hint */}
          {!capturedUrl && specialEffect === 'nice-colors' && (
            <>
              <div
                className="pointer-events-none absolute inset-0 transition-colors duration-200"
                style={{ backgroundColor: NICE_COLOR_WASHES[niceColorIdx].css }}
              />
              <div className="pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/45 text-xs font-bold text-white whitespace-nowrap">
                बदलने के लिए टैप करें · {NICE_COLOR_WASHES[niceColorIdx].name}
              </div>
            </>
          )}

          {/* Cool Shades AR-style sunglass overlay (0:15–0:16 of video) */}
          {!capturedUrl && specialEffect === 'cool-shades' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-14">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-24 h-12 rounded-b-3xl rounded-t-md border-[4px]"
                  style={{ borderColor: currentShade.frame, backgroundColor: currentShade.lens }}
                />
                <div
                  className="w-4 h-1.5 rounded-full"
                  style={{ backgroundColor: currentShade.frame }}
                />
                <div
                  className="w-24 h-12 rounded-b-3xl rounded-t-md border-[4px]"
                  style={{ borderColor: currentShade.frame, backgroundColor: currentShade.lens }}
                />
              </div>
              <div className="mt-4 pointer-events-auto flex items-center gap-2">
                {SHADE_STYLES.map((st, idx) => (
                  <button
                    key={st.name}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShadeIdx(idx);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                      idx === shadeIdx
                        ? 'bg-white text-slate-950 border-white'
                        : 'bg-black/50 text-white border-white/30'
                    }`}
                  >
                    {st.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Soft glow / vignette overlays */}
          {!capturedUrl && (beautyGlow > 0 || specialEffect === 'bright' || specialEffect === 'natural-fair') && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 42%, rgba(255,244,232,${
                  specialEffect === 'bright' ? '0.20' : specialEffect === 'natural-fair' ? '0.14' : ((beautyGlow / 100) * 0.14).toFixed(3)
                }) 0%, rgba(255,220,200,0) 68%)`,
              }}
            />
          )}
          {!capturedUrl && (specialEffect === 'studio-clean' || specialEffect === 'big-mood') && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow:
                  specialEffect === 'big-mood'
                    ? 'inset 0 0 120px rgba(0,0,0,0.72)'
                    : 'inset 0 0 90px rgba(255,255,255,0.28)',
              }}
            />
          )}

          {/* Top Bar: X | Flash | ♪ ऑडियो जोड़ें | Timer | ⚙ */}
          <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-3.5 pb-6 bg-gradient-to-b from-black/75 to-transparent gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (capturedUrl) setCapturedUrl(null);
                else onClose();
              }}
              aria-label={capturedUrl ? 'Retake' : 'Close camera'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform shrink-0"
            >
              {capturedUrl ? <RotateCcw className="w-5 h-5" /> : <X className="w-6 h-6" />}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowSongPicker(true);
              }}
              className="h-9 px-3 rounded-full bg-black/55 backdrop-blur-md border border-white/25 text-xs font-semibold inline-flex items-center gap-1.5 max-w-[175px] truncate"
            >
              <Music2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{selectedSong ? selectedSong.title : 'ऑडियो जोड़ें'}</span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {!capturedUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFlashOn((v) => !v);
                  }}
                  aria-label="Toggle flash"
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    flashOn ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {flashOn ? <Zap className="w-5 h-5 fill-current" /> : <ZapOff className="w-5 h-5" />}
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSettings((v) => !v);
                }}
                aria-label="Camera settings"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Right-edge vertical Intensity Slider (exact video feature 0:25–0:27) */}
          {!capturedUrl && (specialEffect === 'bright' || specialEffect === 'natural-fair' || specialEffect === 'deep-rich' || specialEffect === 'nice-colors' || showTouchUpPanel) && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 h-44 w-7 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex flex-col items-center justify-center py-3"
            >
              <SunMedium className="w-3.5 h-3.5 text-amber-300 mb-1 shrink-0" />
              <input
                type="range"
                min={0}
                max={100}
                value={effectIntensity}
                onChange={(e) => setEffectIntensity(Number(e.target.value))}
                aria-label="Effect intensity"
                className="w-28 accent-white cursor-pointer -rotate-90"
              />
            </div>
          )}

          {/* Inline quick settings */}
          {showSettings && !capturedUrl && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-3 top-14 z-40 w-56 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-white/15 p-3 space-y-2 shadow-2xl"
            >
              <div className="flex items-center justify-between text-xs">
                <span>Allow downloads</span>
                <button
                  type="button"
                  onClick={() => setAllowDownload((v) => !v)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    allowDownload ? 'bg-emerald-500 text-slate-950' : 'bg-white/15 text-white'
                  }`}
                >
                  {allowDownload ? 'On' : 'Locked'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMirror((v) => !v)}
                className="w-full py-1.5 text-left text-xs flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Mirror Selfie
                </span>
                <span className="font-semibold text-amber-300">{mirror ? 'On' : 'Off'}</span>
              </button>
            </div>
          )}

          {/* Left Vertical Tool Rail (matches Reels + Story video 0:08–0:11) */}
          {!capturedUrl && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex flex-col items-start gap-3"
            >
              {bottomMode === 'reel' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowSongPicker(true)}
                    className="flex items-center gap-2 text-xs font-semibold drop-shadow"
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <Music2 className="w-4 h-4" />
                    </span>
                    <span>ऑडियो</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterDrawer((v) => !v);
                      setShowTouchUpPanel(false);
                      setShowBgPicker(false);
                    }}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      showFilterDrawer ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <span>इफेक्ट्स</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBgPicker((v) => !v);
                      setShowTouchUpPanel(false);
                      setShowFilterDrawer(false);
                    }}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      showBgPicker || greenScreenBg ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <ImagePlus className="w-4 h-4" />
                    </span>
                    <span>ग्रीन स्क्रीन</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTouchUpPanel((v) => !v);
                      setShowBgPicker(false);
                      setShowFilterDrawer(false);
                    }}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      showTouchUpPanel || skinTone !== 'natural' ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <Wand2 className="w-4 h-4" />
                    </span>
                    <span>टच अप करें</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : t === 5 ? 15 : t === 15 ? 30 : 0))
                    }
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      timerSec > 0 ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <Timer className="w-4 h-4" />
                    </span>
                    <span>{timerSec > 0 ? `${timerSec}s` : 'अवधि'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setToolMode((m) => (m === 'create' ? 'camera' : 'create'))}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      toolMode === 'create' ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center font-display text-base font-bold">
                      Aa
                    </span>
                    <span>बनाएँ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode((m) => (m === 'boomerang' ? 'camera' : 'boomerang'))}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      toolMode === 'boomerang' ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <InfinityIcon className="w-5 h-5" />
                    </span>
                    <span>Boomerang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode((m) => (m === 'layout' ? 'camera' : 'layout'))}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      toolMode === 'layout' ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <LayoutGrid className="w-4 h-4" />
                    </span>
                    <span>लेआउट</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTouchUpPanel((v) => !v);
                      setShowBgPicker(false);
                      setShowFilterDrawer(false);
                    }}
                    className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                      showTouchUpPanel || skinTone !== 'natural' ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                      <Wand2 className="w-4 h-4" />
                    </span>
                    <span>टच अप</span>
                  </button>
                  {showMoreTools && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowBgPicker((v) => !v);
                          setShowTouchUpPanel(false);
                        }}
                        className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                          greenScreenBg ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                          <ImagePlus className="w-4 h-4" />
                        </span>
                        <span>बैकग्राउंड</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : 0))}
                        className={`flex items-center gap-2 text-xs font-semibold drop-shadow ${
                          timerSec > 0 ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
                          <Timer className="w-4 h-4" />
                        </span>
                        <span>{timerSec > 0 ? `${timerSec}s` : 'Timer'}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMoreTools((v) => !v)}
                    aria-label="More tools"
                    className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center text-white"
                  >
                    {showMoreTools ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Countdown overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/25">
              <span className="font-display text-8xl font-black text-white drop-shadow-2xl">
                {countdown}
              </span>
            </div>
          )}

          {/* BOTTOM CONTROLS */}
          {!capturedUrl ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 z-30 pt-4 pb-3 bg-gradient-to-t from-black/95 via-black/65 to-transparent space-y-2"
            >
              {/* Touch-Up (Gore-Kale Skin Tone + Glow) drawer */}
              {showTouchUpPanel && (
                <div className="mx-3 p-3 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-amber-300 inline-flex items-center gap-1">
                      <Wand2 className="w-3.5 h-3.5" /> टच अप (गोरा / गहरा टोन & ग्लो)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTouchUpPanel(false)}
                      className="text-white/60"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {SKIN_TONE_PRESETS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSkinTone(t.id)}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 border ${
                          skinTone === t.id
                            ? 'bg-white text-slate-950 border-white'
                            : 'bg-white/10 text-white border-white/15'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/20"
                          style={{ backgroundColor: t.swatch }}
                        />
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-semibold text-white/80 shrink-0">
                      Smooth Glow {beautyGlow}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={beautyGlow}
                      onChange={(e) => setBeautyGlow(Number(e.target.value))}
                      className="flex-1 accent-amber-400 h-1.5"
                    />
                  </div>
                </div>
              )}

              {/* Green Screen / Background Switcher Drawer */}
              {showBgPicker && (
                <div className="mx-3 p-3 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-amber-300 inline-flex items-center gap-1">
                      <ImagePlus className="w-3.5 h-3.5" /> अच्छा बैकग्राउंड चुनें
                    </span>
                    <button
                      type="button"
                      onClick={() => bgUploadRef.current?.click()}
                      className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10.5px]"
                    >
                      + Gallery BG
                    </button>
                    <input
                      ref={bgUploadRef}
                      type="file"
                      accept="image/*"
                      onChange={handleBgUpload}
                      className="hidden"
                    />
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {GREEN_SCREEN_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setGreenScreenBg(bg.url)}
                        className="flex flex-col items-center gap-1 shrink-0"
                      >
                        <span
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 flex items-center justify-center bg-slate-800 ${
                            greenScreenBg === bg.url ? 'border-amber-400' : 'border-white/25'
                          }`}
                        >
                          {bg.url ? (
                            <img src={bg.url} alt={bg.label} className="w-full h-full object-cover" />
                          ) : (
                            <X className="w-4 h-4 text-white/70" />
                          )}
                        </span>
                        <span className="text-[9.5px] text-white/80 whitespace-nowrap">{bg.label}</span>
                      </button>
                    ))}
                    {customBgUrl && (
                      <button
                        type="button"
                        onClick={() => setGreenScreenBg(customBgUrl)}
                        className="flex flex-col items-center gap-1 shrink-0"
                      >
                        <span
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 ${
                            greenScreenBg === customBgUrl ? 'border-amber-400' : 'border-white/25'
                          }`}
                        >
                          <img src={customBgUrl} alt="Custom" className="w-full h-full object-cover" />
                        </span>
                        <span className="text-[9.5px] text-white/80">My BG</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Filter Categories Drawer */}
              {showFilterDrawer && (
                <div className="mx-3 p-2.5 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {FILTER_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        filterCategory === cat ? 'bg-white text-slate-950' : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {/* Centered Shutter Ring flanked by ALL Special Effects + 19 Color Filters */}
              {toolMode === 'create' ? (
                <div className="flex justify-center py-1">
                  <button
                    type="button"
                    onClick={handleShutter}
                    aria-label="Create text story"
                    className="w-[74px] h-[74px] rounded-full border-[4px] border-white p-1 flex items-center justify-center active:scale-90 transition-transform shadow-xl"
                  >
                    <span className="w-full h-full rounded-full bg-white flex items-center justify-center">
                      <Send className="w-6 h-6 text-slate-950" />
                    </span>
                  </button>
                </div>
              ) : (
                <div className="relative h-[80px] flex items-center justify-center">
                  <div
                    ref={filterStripRef}
                    className="w-full flex items-center gap-3 overflow-x-auto no-scrollbar py-1"
                    style={{ paddingLeft: 'calc(50% - 26px)', paddingRight: 'calc(50% - 26px)' }}
                  >
                    {allCarouselItems.map((item) => {
                      const active = activeEffectId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            if (active) {
                              handleShutter();
                            } else {
                              setSpecialEffect(item.special || 'none');
                              if (item.filterName) setActiveFilter(item.filterName);
                              e.currentTarget.scrollIntoView({
                                behavior: 'smooth',
                                inline: 'center',
                                block: 'nearest',
                              });
                            }
                          }}
                          className="flex flex-col items-center gap-0.5 shrink-0 active:scale-95 transition-transform"
                        >
                          <span
                            className={`rounded-full overflow-hidden border-2 flex items-center justify-center bg-gradient-to-br ${item.badgeColor} ${
                              active
                                ? 'w-[58px] h-[58px] border-white shadow-[0_0_0_3px_rgba(255,255,255,0.28)]'
                                : 'w-[46px] h-[46px] border-white/60 opacity-90'
                            }`}
                          >
                            {item.special === 'grid-9' ? (
                              <Grid3X3 className="w-5 h-5 text-white" />
                            ) : (
                              <img
                                src={fallbackUrl}
                                alt={item.label}
                                className={`w-full h-full object-cover ${
                                  item.filterName ? getFilterClass(item.filterName) : ''
                                }`}
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Fixed center Shutter button */}
                  <button
                    type="button"
                    onClick={handleShutter}
                    aria-label={`Capture with ${activeEffectLabel}`}
                    className="pointer-events-auto absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[76px] h-[76px] rounded-full border-[4px] border-white flex items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.5)] active:scale-90 transition-transform bg-transparent"
                  >
                    <span className="w-[60px] h-[60px] rounded-full bg-white/95 flex items-center justify-center">
                      <Camera className="w-5 h-5 text-slate-950/35" />
                    </span>
                  </button>
                </div>
              )}

              {/* Bottom Effect Pill (exact video pill: Bookmark | Effect Name | X) */}
              {toolMode !== 'create' && (specialEffect !== 'none' || activeFilter !== 'Normal') && (
                <div className="flex justify-center">
                  <div className="px-3 py-1 rounded-full bg-white/18 backdrop-blur-md border border-white/25 inline-flex items-center gap-3 text-xs font-bold">
                    <button
                      type="button"
                      onClick={toggleSaveEffect}
                      aria-label="Save favorite filter"
                      className={isSaved ? 'text-amber-300' : 'text-white/90'}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFilterDrawer((v) => !v)}
                      className="max-w-[140px] truncate"
                    >
                      {activeEffectLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSpecialEffect('none');
                        setActiveFilter('Normal');
                      }}
                      aria-label="Clear filter"
                      className="text-white/80"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Mode Bar: Gallery | पोस्ट करें  स्टोरी  रील | Flip Camera */}
              <div className="flex items-center justify-between px-4 pt-1">
                <input
                  ref={galleryRef}
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryPick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  aria-label="Open gallery"
                  className="w-10 h-10 rounded-xl overflow-hidden border-2 border-white/80 bg-slate-800 flex items-center justify-center active:scale-95 transition-transform"
                >
                  {cameraUnavailable ? (
                    <ImageIcon className="w-5 h-5 text-white" />
                  ) : (
                    <img src={FALLBACK_PHOTOS[0]} alt="Gallery" className="w-full h-full object-cover" />
                  )}
                </button>

                <div className="flex items-center gap-4 text-[13.5px] font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      if (onSwitchToCreate) {
                        onClose();
                        onSwitchToCreate('photo');
                      } else {
                        setBottomMode('post');
                      }
                    }}
                    className={bottomMode === 'post' ? 'text-white font-bold' : 'text-white/55'}
                  >
                    पोस्ट करें
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottomMode('story')}
                    className={bottomMode === 'story' ? 'text-white font-bold' : 'text-white/55'}
                  >
                    स्टोरी
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottomMode('reel')}
                    className={bottomMode === 'reel' ? 'text-white font-bold' : 'text-white/55'}
                  >
                    रील
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (cameraUnavailable) {
                      const nextIdx =
                        (FALLBACK_PHOTOS.indexOf(fallbackUrl as (typeof FALLBACK_PHOTOS)[number]) + 1) %
                        FALLBACK_PHOTOS.length;
                      setFallbackUrl(FALLBACK_PHOTOS[nextIdx]);
                    } else {
                      setFacingMode((m) => {
                        const next = m === 'user' ? 'environment' : 'user';
                        setMirror(next === 'user');
                        return next;
                      });
                    }
                  }}
                  aria-label="Flip camera"
                  className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center active:scale-95 transition-transform"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 z-30 p-4 bg-gradient-to-t from-black/95 via-black/75 to-transparent space-y-2.5"
            >
              <input
                type="text"
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                maxLength={140}
                placeholder="Caption likhein (optional)..."
                className="w-full h-10 px-4 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onPublishStory({
                    imageUrl: capturedUrl,
                    caption: storyCaption.trim() || `Shared from MitraFeed ${bottomMode === 'reel' ? 'Reels' : 'Story'}`,
                    song: selectedSong,
                    allowDownload,
                    targetMode: bottomMode,
                  });
                  onClose();
                }}
                className={`w-full min-h-[46px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg ${accentButtonClass}`}
              >
                <Send className="w-4 h-4" />
                {bottomMode === 'reel' ? 'Reel mein Share karein' : 'अपनी स्टोरी में जोड़ें'}
              </button>
            </div>
          )}
        </div>
      </div>

      {showSongPicker && (
        <SongPickerModal
          title="Audio / Song Chunein"
          selectedSong={selectedSong}
          accentButtonClass={accentButtonClass}
          onSelect={(song) => setSelectedSong(song)}
          onClose={() => setShowSongPicker(false)}
        />
      )}
    </div>
  );
}
