import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Layers,
  LayoutTemplate,
  Mic,
  Music2,
  Pause,
  PenTool,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Scissors,
  Sliders,
  Smile,
  Sparkles,
  Square,
  Subtitles,
  Trash2,
  Type,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { FILTER_CATEGORIES, FILTER_OPTIONS, FilterCategory, getFilterClass } from '../data/presets';
import { FilterName, SongInfo } from '../types';
import { fileToCompressedDataUrl, isVideoMediaUrl } from '../utils/localMedia';
import { getPresetSongById, musicPlayer, SONG_PRESETS } from '../utils/musicEngine';
import {
  BRUSH_COLORS,
  buildFilterCss,
  DrawStroke,
  EditorRatio,
  EditorState,
  EditorTool,
  FONT_META,
  REEL_TEMPLATES,
  SPEED_OPTIONS,
  STICKER_PALETTE,
  TEXT_COLORS,
  TextFontStyle,
} from './editor/editorTypes';
import { renderEditedPhotoToDataUrl } from './editor/exportCanvas';

interface MediaEditorModalProps {
  initialState: EditorState;
  captionHint: string;
  accentButtonClass: string;
  onSaveDraft: (state: EditorState) => void;
  onApply: (payload: {
    state: EditorState;
    exportedMediaUrl: string;
  }) => void;
  onClose: () => void;
}

const TOOL_ITEMS: { id: EditorTool; label: string; icon: typeof Sliders }[] = [
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'trim', label: 'Trim', icon: Scissors },
  { id: 'adjust', label: 'Adjust', icon: Sliders },
  { id: 'filters', label: 'Filters', icon: Sparkles },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'stickers', label: 'Stickers', icon: Smile },
  { id: 'draw', label: 'Draw', icon: PenTool },
  { id: 'audio', label: 'Audio', icon: Music2 },
  { id: 'slides', label: 'Carousel', icon: Layers },
];

const RATIO_CLASS: Record<EditorRatio, string> = {
  '1:1': 'aspect-square',
  '4:5': 'aspect-[4/5]',
  '9:16': 'aspect-[9/16]',
  '4:3': 'aspect-[4/3]',
};

function makeUid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function MediaEditorModal({
  initialState,
  captionHint,
  accentButtonClass,
  onSaveDraft,
  onApply,
  onClose,
}: MediaEditorModalProps) {
  // Undo / Redo history
  const [past, setPast] = useState<EditorState[]>([]);
  const [state, setState] = useState<EditorState>(initialState);
  const [future, setFuture] = useState<EditorState[]>([]);

  const [activeTool, setActiveTool] = useState<EditorTool>(
    initialState.mediaKind === 'video' ? 'trim' : 'adjust'
  );
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('All');
  const [isPlaying, setIsPlaying] = useState(true);
  const [videoDurationSec, setVideoDurationSec] = useState(12);
  const [currentPlayPct, setCurrentPlayPct] = useState(initialState.trimStartPct);
  const [beatFlash, setBeatFlash] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Text composer draft
  const [textDraft, setTextDraft] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [textFont, setTextFont] = useState<TextFontStyle>('bold-hindi');
  const [textPill, setTextPill] = useState(true);
  const [textSize, setTextSize] = useState(26);

  // Draw tool
  const [brushColor, setBrushColor] = useState('#fbbf24');
  const [brushWidth, setBrushWidth] = useState(6);
  const [drawingActive, setDrawingActive] = useState(false);
  const currentStrokeRef = useRef<DrawStroke | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Audio / Voiceover
  const [previewAudioKey, setPreviewAudioKey] = useState<string | null>(null);
  const [isRecordingVo, setIsRecordingVo] = useState(false);
  const [voSeconds, setVoSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voChunksRef = useRef<Blob[]>([]);
  const voTimerRef = useRef<number | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const slideFileRef = useRef<HTMLInputElement>(null);

  const activeMediaUrl = state.slides[state.activeSlideIndex] || state.slides[0] || '';
  const isCurrentVideo = state.mediaKind === 'video' && isVideoMediaUrl(activeMediaUrl);
  const activeSongPreset = useMemo(
    () => getPresetSongById(state.song?.presetId) || SONG_PRESETS[0],
    [state.song?.presetId]
  );

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 1800);
  };

  // Push a new undoable state snapshot
  const commit = (updater: (prev: EditorState) => EditorState) => {
    setState((prev) => {
      const next = updater(prev);
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((h) => h.slice(0, -1));
    setFuture((f) => [state, ...f.slice(0, 24)]);
    setState(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((h) => [...h.slice(-24), state]);
    setState(next);
  };

  // Subscribe to musicPlayer
  useEffect(() => {
    const unsub = musicPlayer.subscribe((key) => setPreviewAudioKey(key));
    return () => {
      unsub();
      if (musicPlayer.getActiveKey()?.startsWith('editor:')) {
        musicPlayer.stop();
      }
      if (voTimerRef.current) window.clearInterval(voTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  // Sync HTML5 video playback rate, mute, volume, and play/pause
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = state.speed;
    vid.muted = state.muted;
    vid.volume = Math.max(0, Math.min(1, state.volume / 100));
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [state.speed, state.muted, state.volume, isPlaying, activeMediaUrl]);

  // Beat Sync visual flash pulse tied to selected song tempo
  useEffect(() => {
    if (!state.beatSyncEnabled || !isPlaying) {
      setBeatFlash(false);
      return;
    }
    const id = window.setInterval(() => {
      setBeatFlash(true);
      window.setTimeout(() => setBeatFlash(false), 140);
    }, Math.max(300, activeSongPreset.tempoMs));
    return () => window.clearInterval(id);
  }, [state.beatSyncEnabled, isPlaying, activeSongPreset.tempoMs]);

  // Redraw freehand brush canvas whenever drawStrokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of state.drawStrokes) {
      if (stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * canvas.width, stroke.points[i].y * canvas.height);
      }
      ctx.stroke();
    }
  }, [state.drawStrokes, state.aspectRatio, activeTool]);

  // Beat markers computed cleanly along the timeline from selected song tempo
  const beatMarkers = useMemo(() => {
    const durMs = Math.max(3000, videoDurationSec * 1000);
    const stepMs = activeSongPreset.tempoMs * 2;
    const list: number[] = [];
    for (let t = stepMs; t < durMs; t += stepMs) {
      const pct = (t / durMs) * 100;
      if (pct >= 5 && pct <= 95) list.push(pct);
      if (list.length >= 16) break;
    }
    return list;
  }, [videoDurationSec, activeSongPreset.tempoMs]);

  // Live auto-caption line synced to timeline position
  const activeCaptionText = useMemo(() => {
    if (!state.autoCaptionsEnabled || state.autoCaptionLines.length === 0) return '';
    const span = Math.max(1, state.trimEndPct - state.trimStartPct);
    const rel = Math.max(0, Math.min(0.99, (currentPlayPct - state.trimStartPct) / span));
    const idx = Math.floor(rel * state.autoCaptionLines.length);
    return state.autoCaptionLines[idx] || state.autoCaptionLines[0];
  }, [state.autoCaptionsEnabled, state.autoCaptionLines, currentPlayPct, state.trimStartPct, state.trimEndPct]);

  // Pointer drawing handlers (works with touch & mouse)
  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleDrawStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'draw') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormPoint(e);
    currentStrokeRef.current = { color: brushColor, width: brushWidth, points: [pt] };
    setDrawingActive(true);
  };

  const handleDrawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingActive || !currentStrokeRef.current || !canvasRef.current) return;
    const pt = getNormPoint(e);
    const stroke = currentStrokeRef.current;
    const last = stroke.points[stroke.points.length - 1];
    stroke.points.push(pt);
    const ctx = canvasRef.current.getContext('2d');
    if (ctx && last) {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(last.x * canvasRef.current.width, last.y * canvasRef.current.height);
      ctx.lineTo(pt.x * canvasRef.current.width, pt.y * canvasRef.current.height);
      ctx.stroke();
    }
  };

  const handleDrawEnd = () => {
    if (!drawingActive || !currentStrokeRef.current) return;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setDrawingActive(false);
    if (finished.points.length >= 2) {
      commit((prev) => ({
        ...prev,
        drawStrokes: [...prev.drawStrokes, finished],
      }));
    }
  };

  // One-tap AI Auto-Edit & Beat/Music Sync
  const handleAutoEdit = () => {
    const suggestedSong =
      state.mediaKind === 'video' ? SONG_PRESETS[3] : SONG_PRESETS[0]; // Highway Sunset / Shaam E Jaipur
    const autoLines =
      captionHint.trim().length > 0
        ? captionHint
            .trim()
            .split(/[.!?\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4)
        : ['Dekhiye yeh khaas moment ✨', 'MitraFeed ke saath share kiya'];

    commit((prev) => {
      const snappedStart = prev.mediaKind === 'video' ? 8 : 0;
      const snappedEnd = prev.mediaKind === 'video' ? 92 : 100;
      const nextText =
        prev.textOverlays.length === 0
          ? [
              {
                id: makeUid('txt'),
                text: prev.mediaKind === 'video' ? 'Best Moment ✨' : 'MitraFeed Vibes',
                color: '#ffffff',
                font: 'bold-hindi' as TextFontStyle,
                size: 24,
                xPct: 50,
                yPct: 16,
                bgPill: true,
              },
            ]
          : prev.textOverlays;

      return {
        ...prev,
        brightness: 108,
        contrast: 112,
        saturation: 124,
        filterName: prev.mediaKind === 'video' ? 'Vivid' : 'Golden',
        speed: prev.mediaKind === 'video' ? 1.25 : 1,
        trimStartPct: snappedStart,
        trimEndPct: snappedEnd,
        beatSyncEnabled: true,
        song: prev.song || {
          presetId: suggestedSong.id,
          title: suggestedSong.title,
          artist: suggestedSong.artist,
        },
        autoCaptionsEnabled: prev.mediaKind === 'video',
        autoCaptionLines: autoLines,
        textOverlays: nextText,
      };
    });
    flashToast('AI Auto-Edit & Beat Sync applied!');
  };

  // Auto-Color Enhancement button
  const handleAutoColor = () => {
    commit((prev) => ({
      ...prev,
      brightness: 107,
      contrast: 112,
      saturation: 120,
      filterName: 'Golden',
    }));
    flashToast('Auto-color enhanced');
  };

  // Apply Reel Template
  const handleApplyTemplate = (tplId: string) => {
    const tpl = REEL_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const tplSong = getPresetSongById(tpl.presetSongId) || SONG_PRESETS[0];
    commit((prev) => ({
      ...prev,
      activeTemplateId: tpl.id,
      aspectRatio: tpl.aspectRatio,
      filterName: tpl.filterName,
      brightness: tpl.brightness,
      contrast: tpl.contrast,
      saturation: tpl.saturation,
      speed: tpl.speed,
      bgBlur: tpl.bgBlur,
      beatSyncEnabled: tpl.beatSyncEnabled,
      song: {
        presetId: tplSong.id,
        title: tplSong.title,
        artist: tplSong.artist,
      },
      textOverlays: [
        {
          id: makeUid('txt'),
          text: tpl.sampleText,
          color: '#ffffff',
          font: tpl.sampleFont,
          size: 26,
          xPct: 50,
          yPct: 18,
          bgPill: true,
        },
      ],
    }));
    flashToast(`Template "${tpl.name}" applied`);
  };

  // Generate Auto-Captions (Hindi/English)
  const handleGenerateCaptions = () => {
    const raw = captionHint.trim();
    const lines =
      raw.length > 0
        ? raw
            .split(/[,.\n!?]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 5)
        : [
            'Namaste MitraFeed 🙏',
            'Aaj ka yeh khaas pal ✨',
            'Like & Share zaroor karein ❤️',
          ];
    commit((prev) => ({
      ...prev,
      autoCaptionsEnabled: true,
      autoCaptionLines: lines,
    }));
    flashToast('Auto-captions generated!');
  };

  // Voiceover recording via MediaRecorder
  const toggleVoiceoverRecord = async () => {
    if (isRecordingVo) {
      mediaRecorderRef.current?.stop();
      setIsRecordingVo(false);
      if (voTimerRef.current) {
        window.clearInterval(voTimerRef.current);
        voTimerRef.current = null;
      }
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      flashToast('Mic unavailable in this browser');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(voChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            commit((prev) => ({
              ...prev,
              voiceoverUrl: reader.result as string,
              voiceoverDurationSec: Math.max(1, voSeconds),
            }));
            flashToast('Voiceover added!');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setVoSeconds(0);
      setIsRecordingVo(true);
      voTimerRef.current = window.setInterval(() => setVoSeconds((s) => s + 1), 1000);
    } catch {
      flashToast('Allow microphone permission to record voiceover');
    }
  };

  // Add extra photo slides for Carousel
  const handleAddCarouselPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (files.length === 0) return;
    try {
      const urls: string[] = [];
      for (const f of files) {
        if (f.type.startsWith('image/')) {
          urls.push(await fileToCompressedDataUrl(f, 1200, 0.82));
        }
      }
      if (urls.length > 0) {
        commit((prev) => ({
          ...prev,
          slides: [...prev.slides, ...urls].slice(0, 10),
          activeSlideIndex: prev.slides.length,
        }));
        flashToast(`${urls.length} photo added to carousel`);
      }
    } catch {
      flashToast('Could not add selected photos');
    }
    e.target.value = '';
  };

  // Add text overlay
  const handleAddText = () => {
    const trimmed = textDraft.trim();
    if (!trimmed) return;
    commit((prev) => ({
      ...prev,
      textOverlays: [
        ...prev.textOverlays,
        {
          id: makeUid('txt'),
          text: trimmed.slice(0, 60),
          color: textColor,
          font: textFont,
          size: textSize,
          xPct: 50,
          yPct: prev.textOverlays.length % 2 === 0 ? 22 : 76,
          bgPill: textPill,
        },
      ],
    }));
    setTextDraft('');
  };

  // Final Done / Export
  const handleDone = async () => {
    setExporting(true);
    try {
      let exported = activeMediaUrl;
      if (!isCurrentVideo) {
        exported = await renderEditedPhotoToDataUrl(activeMediaUrl, state);
      }
      onApply({ state, exportedMediaUrl: exported });
    } finally {
      setExporting(false);
    }
  };

  const filterCss = buildFilterCss(state);

  return (
    <div className="fixed inset-0 z-[60] bg-black text-white flex flex-col overflow-hidden">
      {/* Top Editor Header */}
      <header className="h-14 px-3 flex items-center justify-between gap-2 border-b border-white/10 bg-black/95 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="min-w-[34px] min-h-[34px] rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="min-w-[34px] min-h-[34px] rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleAutoEdit}
            className="min-h-[34px] px-2.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap active:scale-95 transition-transform"
          >
            <Wand2 className="w-3.5 h-3.5" />
            AI Auto-Edit
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveDraft(state);
              flashToast('Draft saved!');
            }}
            aria-label="Save draft"
            className="min-h-[34px] px-2.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Draft</span>
          </button>
          <button
            type="button"
            onClick={handleDone}
            disabled={exporting}
            className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap disabled:opacity-50 ${accentButtonClass}`}
          >
            {exporting ? 'Saving...' : 'Done'}
          </button>
        </div>
      </header>

      {/* Center Live Preview Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-3 overflow-hidden bg-neutral-950">
        {toast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-white text-slate-950 text-xs font-bold shadow-xl">
            {toast}
          </div>
        )}

        <div
          className={`relative max-h-full max-w-full ${RATIO_CLASS[state.aspectRatio]} h-full rounded-2xl overflow-hidden bg-black shadow-2xl transition-all duration-150 ${
            beatFlash ? 'ring-2 ring-amber-400 scale-[1.01]' : 'ring-1 ring-white/15'
          }`}
        >
          {/* Optional Blurred Background Layer */}
          {state.bgBlur > 0 && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <img
                src={activeMediaUrl}
                alt=""
                className="w-full h-full object-cover scale-125"
                style={{ filter: `blur(${state.bgBlur * 1.4}px) brightness(0.75)` }}
              />
            </div>
          )}

          {/* Main Photo or Video Preview */}
          <div
            className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
              state.bgBlur > 0 ? 'p-4' : ''
            }`}
          >
            <div
              className={`relative w-full h-full overflow-hidden ${
                state.bgBlur > 0 ? 'rounded-xl shadow-2xl' : ''
              }`}
            >
              {isCurrentVideo ? (
                <video
                  ref={videoRef}
                  src={activeMediaUrl}
                  playsInline
                  muted={state.muted}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (dur && Number.isFinite(dur)) setVideoDurationSec(dur);
                  }}
                  onTimeUpdate={(e) => {
                    const vid = e.currentTarget;
                    if (!vid.duration) return;
                    const pct = (vid.currentTime / vid.duration) * 100;
                    if (pct >= state.trimEndPct) {
                      vid.currentTime = (state.trimStartPct / 100) * vid.duration;
                    } else if (pct < state.trimStartPct) {
                      vid.currentTime = (state.trimStartPct / 100) * vid.duration;
                    }
                    setCurrentPlayPct(pct);
                  }}
                  onClick={() => setIsPlaying((p) => !p)}
                  style={{
                    filter: filterCss,
                    transform: `rotate(${state.rotation}deg) scale(${state.cropZoom})`,
                  }}
                  className="w-full h-full object-cover cursor-pointer transition-transform duration-150"
                />
              ) : (
                <img
                  src={activeMediaUrl}
                  alt="Editing preview"
                  draggable={false}
                  style={{
                    filter: filterCss,
                    transform: `rotate(${state.rotation}deg) scale(${state.cropZoom})`,
                  }}
                  className="w-full h-full object-cover transition-transform duration-150"
                />
              )}
            </div>
          </div>

          {/* Interactive Freehand Drawing Canvas Layer */}
          <canvas
            ref={canvasRef}
            width={400}
            height={500}
            onPointerDown={handleDrawStart}
            onPointerMove={handleDrawMove}
            onPointerUp={handleDrawEnd}
            onPointerCancel={handleDrawEnd}
            className={`absolute inset-0 w-full h-full z-10 touch-none ${
              activeTool === 'draw' ? 'cursor-crosshair' : 'pointer-events-none'
            }`}
          />

          {/* Stickers Layer */}
          {state.stickers.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() =>
                commit((prev) => ({
                  ...prev,
                  stickers: prev.stickers.filter((s) => s.id !== sticker.id),
                }))
              }
              title="Tap to remove sticker"
              style={{
                left: `${sticker.xPct}%`,
                top: `${sticker.yPct}%`,
                transform: `translate(-50%, -50%) scale(${sticker.scale})`,
              }}
              className="absolute z-20 text-4xl drop-shadow-lg hover:opacity-80"
            >
              {sticker.emoji}
            </button>
          ))}

          {/* Text Overlays Layer (Hindi + English) */}
          {state.textOverlays.map((ov) => {
            const meta = FONT_META[ov.font];
            return (
              <button
                key={ov.id}
                type="button"
                onClick={() =>
                  commit((prev) => ({
                    ...prev,
                    textOverlays: prev.textOverlays.filter((t) => t.id !== ov.id),
                  }))
                }
                title="Tap to remove text"
                style={{
                  left: `${ov.xPct}%`,
                  top: `${ov.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                  color: ov.color,
                  fontFamily: meta.cssFamily,
                  fontWeight: meta.weight,
                  fontSize: `${ov.size}px`,
                }}
                className={`absolute z-20 max-w-[88%] text-center leading-tight whitespace-pre-wrap break-words ${
                  ov.bgPill
                    ? ov.color === '#0f172a'
                      ? 'px-3 py-1 rounded-xl bg-white/90 shadow-lg'
                      : 'px-3 py-1 rounded-xl bg-black/60 backdrop-blur-sm shadow-lg'
                    : 'drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]'
                }`}
              >
                {ov.text}
              </button>
            );
          })}

          {/* Live Auto-Captions Pill */}
          {activeCaptionText && (
            <div className="pointer-events-none absolute inset-x-4 bottom-8 z-20 flex justify-center">
              <span className="px-3.5 py-1.5 rounded-xl bg-black/75 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-bold text-amber-300 text-center shadow-xl">
                {activeCaptionText}
              </span>
            </div>
          )}

          {/* Song badge on preview */}
          {state.song && (
            <div className="pointer-events-none absolute left-2.5 top-2.5 z-20 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10.5px] font-semibold text-white inline-flex items-center gap-1 max-w-[75%]">
              <Music2 className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">{state.song.title}</span>
              {state.beatSyncEnabled && (
                <span className="px-1 rounded bg-amber-400 text-slate-950 text-[9px] font-bold">
                  BEAT
                </span>
              )}
            </div>
          )}

          {/* Carousel Prev/Next Controls */}
          {state.slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    activeSlideIndex:
                      (prev.activeSlideIndex - 1 + prev.slides.length) % prev.slides.length,
                  }))
                }
                aria-label="Previous slide"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    activeSlideIndex: (prev.activeSlideIndex + 1) % prev.slides.length,
                  }))
                }
                aria-label="Next slide"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="absolute right-2.5 top-2.5 z-20 px-2 py-0.5 rounded-full bg-black/60 text-[10.5px] font-semibold">
                {state.activeSlideIndex + 1}/{state.slides.length}
              </span>
            </>
          )}

          {/* Play/Pause badge for Video */}
          {isCurrentVideo && !isPlaying && (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              aria-label="Play video"
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/25"
            >
              <span className="w-14 h-14 rounded-full bg-black/65 border border-white/25 flex items-center justify-center">
                <Play className="w-6 h-6 fill-white ml-0.5" />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Contextual Active Tool Controls Tray */}
      <div className="bg-neutral-900/98 border-t border-white/10 px-4 py-3 max-h-[215px] overflow-y-auto shrink-0">
        {activeTool === 'templates' && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-white/60 uppercase tracking-wider">
              Reels &amp; Photo Templates (1-Tap Apply)
            </p>
            <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {REEL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl.id)}
                  className={`w-[138px] shrink-0 p-3 rounded-2xl border text-left transition-all ${
                    state.activeTemplateId === tpl.id
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : 'bg-white/5 border-white/10 text-white/90 hover:bg-white/10'
                  }`}
                >
                  <p className="text-xs font-bold truncate">{tpl.name}</p>
                  <p className="text-[10.5px] text-white/60 truncate mt-0.5">{tpl.subtitle}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'trim' && (
          <div className="space-y-3">
            {/* Visual Beat-Synced Timeline */}
            <div className="relative h-9 rounded-xl bg-white/10 overflow-hidden">
              <div
                className="absolute inset-y-0 bg-amber-400/30 border-x-2 border-amber-400"
                style={{
                  left: `${state.trimStartPct}%`,
                  right: `${100 - state.trimEndPct}%`,
                }}
              />
              {state.beatSyncEnabled &&
                beatMarkers.map((pct, i) => (
                  <span
                    key={i}
                    style={{ left: `${pct}%` }}
                    className="absolute inset-y-1 w-[2px] rounded-full bg-rose-400/90"
                  />
                ))}
              <span
                style={{ left: `${currentPlayPct}%` }}
                className="absolute inset-y-0 w-[2px] bg-white shadow"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <label className="space-y-1">
                <span className="text-white/70">Start cut: {state.trimStartPct}%</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, state.trimEndPct - 10)}
                  value={state.trimStartPct}
                  onChange={(e) =>
                    commit((prev) => ({ ...prev, trimStartPct: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">End cut: {state.trimEndPct}%</span>
                <input
                  type="range"
                  min={Math.min(100, state.trimStartPct + 10)}
                  max={100}
                  value={state.trimEndPct}
                  onChange={(e) =>
                    commit((prev) => ({ ...prev, trimEndPct: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </label>
            </div>

            {/* Speed & Beat Sync row */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => commit((prev) => ({ ...prev, speed: sp }))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      state.speed === sp
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 text-white/80'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  commit((prev) => ({ ...prev, beatSyncEnabled: !prev.beatSyncEnabled }))
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                  state.beatSyncEnabled
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/10 text-white/80'
                }`}
              >
                <Music2 className="w-3 h-3" />
                Beat Sync {state.beatSyncEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

        {activeTool === 'adjust' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {(['1:1', '4:5', '9:16', '4:3'] as EditorRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => commit((prev) => ({ ...prev, aspectRatio: r }))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      state.aspectRatio === r
                        ? 'bg-white text-slate-950'
                        : 'bg-white/10 text-white/80'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    commit((prev) => ({
                      ...prev,
                      rotation: ((prev.rotation + 90) % 360) as 0 | 90 | 180 | 270,
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {state.rotation}°
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commit((prev) => ({
                      ...prev,
                      brightness: 100,
                      contrast: 100,
                      saturation: 100,
                      bgBlur: 0,
                      cropZoom: 1,
                      rotation: 0,
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white/70 text-[11px]"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
              <label>
                <span className="text-white/70">Brightness {state.brightness}%</span>
                <input
                  type="range"
                  min={50}
                  max={160}
                  value={state.brightness}
                  onChange={(e) =>
                    commit((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </label>
              <label>
                <span className="text-white/70">Contrast {state.contrast}%</span>
                <input
                  type="range"
                  min={50}
                  max={160}
                  value={state.contrast}
                  onChange={(e) =>
                    commit((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </label>
              <label>
                <span className="text-white/70">Saturation {state.saturation}%</span>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={state.saturation}
                  onChange={(e) =>
                    commit((prev) => ({ ...prev, saturation: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </label>
              <label>
                <span className="text-white/70">BG Blur {state.bgBlur}px · Zoom {state.cropZoom.toFixed(1)}x</span>
                <div className="flex gap-2">
                  <input
                    type="range"
                    min={0}
                    max={18}
                    value={state.bgBlur}
                    onChange={(e) =>
                      commit((prev) => ({ ...prev, bgBlur: Number(e.target.value) }))
                    }
                    className="w-1/2 accent-amber-400"
                  />
                  <input
                    type="range"
                    min={1}
                    max={2}
                    step={0.05}
                    value={state.cropZoom}
                    onChange={(e) =>
                      commit((prev) => ({ ...prev, cropZoom: Number(e.target.value) }))
                    }
                    className="w-1/2 accent-sky-400"
                  />
                </div>
              </label>
            </div>
          </div>
        )}

        {activeTool === 'filters' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-white/60 uppercase tracking-wider shrink-0">
                Filters ({FILTER_OPTIONS.length})
              </p>
              <button
                type="button"
                onClick={handleAutoColor}
                className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                Auto-Color Enhance
              </button>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    filterCategory === cat
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-white/75'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {FILTER_OPTIONS.filter(
                (f) => filterCategory === 'All' || f.category === filterCategory || f.name === 'Normal'
              ).map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() =>
                    commit((prev) => ({ ...prev, filterName: f.name as FilterName }))
                  }
                  className="flex flex-col items-center gap-1 shrink-0"
                >
                  <div
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 ${
                      state.filterName === f.name ? 'border-amber-400' : 'border-white/15'
                    }`}
                  >
                    <img
                      src={activeMediaUrl}
                      alt={f.name}
                      className={`w-full h-full object-cover ${getFilterClass(f.name)}`}
                    />
                  </div>
                  <span
                    className={`text-[10.5px] whitespace-nowrap ${
                      state.filterName === f.name
                        ? 'font-bold text-amber-300'
                        : 'font-medium text-white/85'
                    }`}
                  >
                    {f.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'text' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddText();
                  }
                }}
                placeholder="हिंदी या English text likhein..."
                className="flex-1 h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddText}
                className={`h-9 px-3 rounded-xl text-xs font-semibold ${accentButtonClass}`}
              >
                Add
              </button>
              <button
                type="button"
                onClick={handleGenerateCaptions}
                title="Auto-Captions"
                className="h-9 px-2.5 rounded-xl bg-white/12 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Subtitles className="w-3.5 h-3.5" />
                Auto
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(Object.keys(FONT_META) as TextFontStyle[]).map((fk) => (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setTextFont(fk)}
                  style={{ fontFamily: FONT_META[fk].cssFamily }}
                  className={`px-2.5 py-1 rounded-lg text-xs shrink-0 ${
                    textFont === fk ? 'bg-white text-slate-950 font-bold' : 'bg-white/10 text-white'
                  }`}
                >
                  {FONT_META[fk].label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTextPill((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] shrink-0 ${
                  textPill ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-white/10 text-white/70'
                }`}
              >
                BG Box
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTextColor(c)}
                    style={{ backgroundColor: c }}
                    aria-label={`Text color ${c}`}
                    className={`w-6 h-6 rounded-full border-2 ${
                      textColor === c ? 'border-amber-400 scale-110' : 'border-white/30'
                    }`}
                  />
                ))}
              </div>
              <input
                type="range"
                min={16}
                max={40}
                value={textSize}
                onChange={(e) => setTextSize(Number(e.target.value))}
                className="w-24 accent-amber-400"
              />
            </div>
          </div>
        )}

        {activeTool === 'stickers' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-white/60">Tap to add sticker (tap on preview to remove)</p>
              {state.stickers.length > 0 && (
                <button
                  type="button"
                  onClick={() => commit((prev) => ({ ...prev, stickers: [] }))}
                  className="text-[11px] text-rose-400 font-semibold"
                >
                  Clear ({state.stickers.length})
                </button>
              )}
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
              {STICKER_PALETTE.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() =>
                    commit((prev) => ({
                      ...prev,
                      stickers: [
                        ...prev.stickers,
                        {
                          id: makeUid('stk'),
                          emoji,
                          xPct: 24 + ((prev.stickers.length * 19) % 52),
                          yPct: 28 + ((prev.stickers.length * 17) % 44),
                          scale: 1,
                        },
                      ],
                    }))
                  }
                  className="h-10 rounded-xl bg-white/8 hover:bg-white/20 text-2xl flex items-center justify-center active:scale-90 transition-transform"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'draw' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {BRUSH_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBrushColor(c)}
                    style={{ backgroundColor: c }}
                    aria-label={`Brush color ${c}`}
                    className={`w-7 h-7 rounded-full border-2 ${
                      brushColor === c ? 'border-white scale-110' : 'border-white/25'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  commit((prev) => ({ ...prev, drawStrokes: [] }))
                }
                className="px-2.5 py-1 rounded-lg bg-white/10 text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <Eraser className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
            <label className="flex items-center gap-3 text-[11px] text-white/75">
              <span>Brush size: {brushWidth}px</span>
              <input
                type="range"
                min={2}
                max={20}
                value={brushWidth}
                onChange={(e) => setBrushWidth(Number(e.target.value))}
                className="flex-1 accent-amber-400"
              />
            </label>
          </div>
        )}

        {activeTool === 'audio' && (
          <div className="space-y-2.5">
            {/* Mute / Volume + Voiceover Recorder */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => commit((prev) => ({ ...prev, muted: !prev.muted }))}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                  state.muted ? 'bg-rose-500 text-white' : 'bg-white/12 text-white'
                }`}
              >
                {state.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {state.muted ? 'Muted' : `${state.volume}%`}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={state.muted ? 0 : state.volume}
                onChange={(e) =>
                  commit((prev) => ({
                    ...prev,
                    volume: Number(e.target.value),
                    muted: Number(e.target.value) === 0,
                  }))
                }
                className="w-24 accent-amber-400"
              />
              <button
                type="button"
                onClick={toggleVoiceoverRecord}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                  isRecordingVo
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                {isRecordingVo ? <Square className="w-3 h-3 fill-white" /> : <Mic className="w-3.5 h-3.5" />}
                {isRecordingVo ? `Stop (${voSeconds}s)` : 'Voiceover'}
              </button>
              {state.voiceoverUrl && (
                <button
                  type="button"
                  onClick={() => commit((prev) => ({ ...prev, voiceoverUrl: null, voiceoverDurationSec: 0 }))}
                  className="text-[11px] text-rose-400 font-semibold inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear VO ({state.voiceoverDurationSec}s)
                </button>
              )}
            </div>

            {/* Song presets quick list */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {SONG_PRESETS.map((preset) => {
                const key = `editor:${preset.id}`;
                const playing = previewAudioKey === key;
                const selected = state.song?.presetId === preset.id;
                const info: SongInfo = {
                  presetId: preset.id,
                  title: preset.title,
                  artist: preset.artist,
                };
                return (
                  <div
                    key={preset.id}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-2 ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => musicPlayer.toggle(key, info)}
                      className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"
                    >
                      {playing ? (
                        <Pause className="w-3 h-3 fill-white" />
                      ) : (
                        <Play className="w-3 h-3 fill-white ml-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        commit((prev) => ({ ...prev, song: info }));
                        flashToast(`Song: ${preset.title}`);
                      }}
                      className="text-left"
                    >
                      <p className="text-[11px] font-bold text-white leading-tight">{preset.title}</p>
                      <p className="text-[9.5px] text-white/55">{preset.mood}</p>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTool === 'slides' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-white/60 uppercase tracking-wider">
                Carousel Photos ({state.slides.length}/10)
              </p>
              <input
                ref={slideFileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleAddCarouselPhotos}
              />
              <button
                type="button"
                onClick={() => slideFileRef.current?.click()}
                className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Photos
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {state.slides.map((src, idx) => (
                <div key={`${idx}-${src.slice(0, 12)}`} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, activeSlideIndex: idx }))}
                    className={`w-14 h-16 rounded-xl overflow-hidden border-2 ${
                      idx === state.activeSlideIndex ? 'border-amber-400' : 'border-white/20'
                    }`}
                  >
                    <img src={src} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                  {state.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        commit((prev) => {
                          const nextSlides = prev.slides.filter((_, i) => i !== idx);
                          return {
                            ...prev,
                            slides: nextSlides,
                            activeSlideIndex: Math.min(prev.activeSlideIndex, nextSlides.length - 1),
                          };
                        })
                      }
                      aria-label="Remove slide"
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Instagram-style Tool Dock */}
      <nav className="bg-black border-t border-white/10 px-2 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
        {TOOL_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTool(item.id)}
              className={`min-w-[64px] py-1.5 px-2 rounded-xl flex flex-col items-center gap-1 shrink-0 transition-colors ${
                active ? 'bg-white/12 text-amber-400' : 'text-white/70 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
