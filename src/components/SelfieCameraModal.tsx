import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FlipHorizontal2,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { FilterName } from '../types';
import {
  ASSETS,
  FILTER_CATEGORIES,
  FILTER_OPTIONS,
  FilterCategory,
  getFilterClass,
  getFilterCssValue,
} from '../data/presets';
import { fileToCompressedDataUrl } from '../utils/localMedia';

interface SelfieCameraModalProps {
  initialFilter?: FilterName;
  onCapture: (payload: {
    dataUrl: string;
    filterName: FilterName;
    openEditor?: boolean;
  }) => void;
  onClose: () => void;
}

const FALLBACK_PORTRAITS = [
  { label: 'Portrait', url: ASSETS.creatorDusk },
  { label: 'Jaipur', url: ASSETS.heritageArch },
  { label: 'Café', url: ASSETS.morningEspresso },
  { label: 'Lights', url: ASSETS.monsoonBokeh },
  { label: 'Hills', url: ASSETS.mountainPass },
];

const TIMER_OPTIONS: (0 | 3 | 5)[] = [0, 3, 5];

function combineBeautyFilter(filterName: FilterName, beautyGlow: number): string {
  const base = getFilterCssValue(filterName);
  const b = 1 + (beautyGlow / 100) * 0.14;
  const c = 1 - (beautyGlow / 100) * 0.05;
  const s = 1 + (beautyGlow / 100) * 0.08;
  const beautyPrefix = beautyGlow > 0 ? `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)})` : '';
  const combined = `${beautyPrefix} ${base === 'none' ? '' : base}`.trim();
  return combined || 'none';
}

export function SelfieCameraModal({
  initialFilter = 'Selfie Glow',
  onCapture,
  onClose,
}: SelfieCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirror, setMirror] = useState(true);
  const [ringFlash, setRingFlash] = useState(false);
  const [timerSec, setTimerSec] = useState<0 | 3 | 5>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashBurst, setFlashBurst] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string>(ASSETS.creatorDusk);

  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [activeFilter, setActiveFilter] = useState<FilterName>(initialFilter);
  const [beautyGlow, setBeautyGlow] = useState<number>(35);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async (mode: 'user' | 'environment') => {
    stopStream();
    setCameraUnavailable(false);
    setErrorMsg('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraUnavailable(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1080 },
          height: { ideal: 1440 },
        },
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
  }, [stopStream]);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stopStream();
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
      }
    };
  }, [facingMode, startCamera, stopStream]);

  const filteredOptions = useMemo(() => {
    if (activeCategory === 'All') return FILTER_OPTIONS;
    return FILTER_OPTIONS.filter((f) => f.category === activeCategory || f.name === 'Normal');
  }, [activeCategory]);

  const liveCssFilter = useMemo(
    () => combineBeautyFilter(activeFilter, beautyGlow),
    [activeFilter, beautyGlow]
  );

  const captureFrameNow = useCallback(async () => {
    setFlashBurst(true);
    window.setTimeout(() => setFlashBurst(false), 210);

    const outW = 1080;
    const outH = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const filterCss = combineBeautyFilter(activeFilter, beautyGlow);

    const drawSource = (
      source: HTMLVideoElement | HTMLImageElement,
      sw: number,
      sh: number
    ) => {
      if (!sw || !sh) return;
      ctx.save();
      ctx.filter = filterCss;
      if (mirror) {
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
      }
      const scale = Math.max(outW / sw, outH / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(source, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      ctx.restore();

      // Subtle warm soft-glow veil matching preview Beauty slider
      if (beautyGlow > 0) {
        ctx.save();
        const grad = ctx.createRadialGradient(
          outW / 2,
          outH * 0.42,
          outW * 0.08,
          outW / 2,
          outH * 0.45,
          outH * 0.65
        );
        const alpha = (beautyGlow / 100) * 0.16;
        grad.addColorStop(0, `rgba(255, 240, 225, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 210, 190, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
        ctx.restore();
      }
    };

    if (cameraReady && videoRef.current && videoRef.current.videoWidth > 0) {
      drawSource(videoRef.current, videoRef.current.videoWidth, videoRef.current.videoHeight);
      setCapturedUrl(canvas.toDataURL('image/jpeg', 0.9));
      return;
    }

    // Fallback photo capture with live filter + beauty baked in
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = fallbackUrl;
      });
      drawSource(img, img.width, img.height);
      setCapturedUrl(canvas.toDataURL('image/jpeg', 0.9));
    } catch {
      setErrorMsg('Photo capture karne mein problem aayi. Dusri photo try karein.');
    }
  }, [activeFilter, beautyGlow, cameraReady, fallbackUrl, mirror]);

  const handleShutterPress = () => {
    if (countdown !== null) return;
    if (timerSec === 0) {
      void captureFrameNow();
      return;
    }
    let remaining = timerSec;
    setCountdown(remaining);
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(null);
        void captureFrameNow();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1400, 0.88);
      setFallbackUrl(dataUrl);
      setCameraUnavailable(true);
      stopStream();
      setCapturedUrl(null);
    } catch {
      setErrorMsg('Could not open that photo. Please pick a JPG or PNG image.');
    }
  };

  const handleCycleTimer = () => {
    const idx = TIMER_OPTIONS.indexOf(timerSec);
    setTimerSec(TIMER_OPTIONS[(idx + 1) % TIMER_OPTIONS.length]);
  };

  const handleRandomFilter = () => {
    const pool = FILTER_OPTIONS.filter((f) => f.name !== activeFilter && f.name !== 'Normal');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      setActiveFilter(pick.name);
      setActiveCategory('All');
    }
  };

  const handleSwitchCamera = () => {
    setFacingMode((prev) => {
      const next = prev === 'user' ? 'environment' : 'user';
      setMirror(next === 'user');
      return next;
    });
  };

  const previewThumbUrl = fallbackUrl;

  return (
    <div className="fixed inset-0 z-[60] bg-black text-white flex flex-col overflow-hidden">
      {/* Subtle ring-light glow frame around whole screen when enabled */}
      {ringFlash && !capturedUrl && (
        <div className="pointer-events-none fixed inset-0 z-20 border-[14px] border-amber-50/90 shadow-[inset_0_0_80px_rgba(255,244,224,0.85)]" />
      )}

      {/* White shutter flash burst */}
      {flashBurst && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-white/95 transition-opacity" />
      )}

      {/* Top Controls Bar */}
      <header className="relative z-30 flex items-center justify-between px-3.5 py-2.5 bg-gradient-to-b from-black/80 to-transparent shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close selfie camera"
          className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center active:scale-95 transition-transform"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span className="text-xs font-semibold tracking-tight">{activeFilter}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!capturedUrl && (
            <>
              <button
                type="button"
                onClick={() => setRingFlash((v) => !v)}
                aria-label="Toggle ring light flash"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  ringFlash ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white'
                }`}
              >
                {ringFlash ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleCycleTimer}
                aria-label="Cycle selfie timer"
                className={`h-9 px-2.5 rounded-full flex items-center gap-1 text-[11px] font-bold transition-colors ${
                  timerSec > 0 ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                {timerSec > 0 ? `${timerSec}s` : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => setMirror((v) => !v)}
                aria-label="Mirror flip"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  mirror ? 'bg-white/25 text-white' : 'bg-white/10 text-white/75'
                }`}
              >
                <FlipHorizontal2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Live Camera / Photo Preview Area */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-slate-950 px-0 sm:px-4">
        <div className="relative w-full h-full max-w-md sm:rounded-3xl overflow-hidden bg-slate-900">
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured selfie preview"
              className="w-full h-full object-cover protect-media"
              draggable={false}
            />
          ) : cameraReady && !cameraUnavailable ? (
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
              alt="Selfie filter preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-[filter] duration-150 protect-media"
              style={{
                filter: liveCssFilter,
                transform: mirror ? 'scaleX(-1)' : undefined,
              }}
              draggable={false}
            />
          )}

          {/* Soft beauty/glow light overlay on live preview */}
          {!capturedUrl && beautyGlow > 0 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 42%, rgba(255,240,225,${((beautyGlow / 100) * 0.18).toFixed(3)}) 0%, rgba(255,210,190,0) 68%)`,
              }}
            />
          )}

          {/* Fallback Photo Mode hint + quick backdrop switcher */}
          {!capturedUrl && cameraUnavailable && (
            <div className="absolute top-3 left-3 right-3 flex flex-col gap-2">
              <div className="self-center px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-medium text-white/90 inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-300" />
                Photo Filter Mode — apni selfie gallery se select karein
              </div>
              <div className="flex items-center justify-center gap-1.5">
                {FALLBACK_PORTRAITS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setFallbackUrl(p.url)}
                    className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-transform ${
                      fallbackUrl === p.url ? 'border-amber-400 scale-105' : 'border-white/40 opacity-80'
                    }`}
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Timer Countdown Number */}
          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
              <span className="font-display text-8xl font-black text-white drop-shadow-2xl animate-pulse">
                {countdown}
              </span>
            </div>
          )}

          {/* Captured badge */}
          {capturedUrl && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-500/90 text-slate-950 text-[11px] font-bold shadow">
              {activeFilter} Applied ✓
            </span>
          )}

          {errorMsg && (
            <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-rose-500/90 text-white text-xs font-medium text-center">
              {errorMsg}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Dock */}
      {capturedUrl ? (
        <footer className="relative z-30 px-4 py-5 bg-black/95 border-t border-white/10 shrink-0">
          <div className="max-w-md mx-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCapturedUrl(null)}
              className="flex-1 min-h-[48px] rounded-2xl bg-white/10 border border-white/15 text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <RotateCcw className="w-4 h-4" />
              Retake
            </button>
            <button
              type="button"
              onClick={() => onCapture({ dataUrl: capturedUrl, filterName: 'Normal', openEditor: true })}
              className="flex-1 min-h-[48px] rounded-2xl bg-white/15 border border-white/25 text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <Wand2 className="w-4 h-4 text-amber-300" />
              Edit More
            </button>
            <button
              type="button"
              onClick={() => onCapture({ dataUrl: capturedUrl, filterName: 'Normal', openEditor: false })}
              className="flex-[1.2] min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-transform"
            >
              <Check className="w-4 h-4" />
              Use Photo
            </button>
          </div>
        </footer>
      ) : (
        <footer className="relative z-30 bg-gradient-to-t from-black via-black/95 to-black/75 pt-2.5 pb-4 px-3 space-y-2.5 shrink-0">
          <div className="max-w-md mx-auto space-y-2.5">
            {/* Beauty / Soft Glow slider + Filter Category Tabs */}
            <div className="flex items-center gap-3 px-1">
              <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                Glow {beautyGlow}%
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={beautyGlow}
                onChange={(e) => setBeautyGlow(Number(e.target.value))}
                className="flex-1 accent-amber-400 h-1.5 cursor-pointer"
                aria-label="Beauty soft glow intensity"
              />
              <button
                type="button"
                onClick={handleRandomFilter}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold text-white shrink-0"
              >
                Surprise ✨
              </button>
            </div>

            {/* Category mood pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
                    activeCategory === cat
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Horizontal live Filter Preview Carousel (all 19 filters!) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {filteredOptions.map((f) => {
                const selected = activeFilter === f.name;
                return (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => setActiveFilter(f.name)}
                    className="flex flex-col items-center gap-1 shrink-0 active:scale-95 transition-transform"
                  >
                    <div
                      className={`w-13 h-13 rounded-full overflow-hidden border-2 transition-all ${
                        selected
                          ? 'border-amber-400 scale-105 shadow-[0_0_0_3px_rgba(251,191,36,0.28)]'
                          : 'border-white/30 opacity-85'
                      }`}
                    >
                      <img
                        src={previewThumbUrl}
                        alt={f.name}
                        className={`w-full h-full object-cover ${getFilterClass(f.name)}`}
                      />
                    </div>
                    <span
                      className={`text-[10px] whitespace-nowrap ${
                        selected ? 'font-bold text-amber-300' : 'font-medium text-white/80'
                      }`}
                    >
                      {f.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Shutter Row */}
            <div className="flex items-center justify-around pt-1">
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleGalleryUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex flex-col items-center gap-1 text-white/90 active:scale-95 transition-transform"
              >
                <span className="w-11 h-11 rounded-xl bg-white/12 border border-white/25 flex items-center justify-center">
                  <ImageIcon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-medium">Gallery</span>
              </button>

              <button
                type="button"
                onClick={handleShutterPress}
                disabled={countdown !== null}
                aria-label="Capture selfie"
                className="relative w-18 h-18 rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-90 transition-transform disabled:opacity-60"
              >
                <span className="w-full h-full rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-amber-300 flex items-center justify-center shadow-lg">
                  <Camera className="w-7 h-7 text-slate-950" />
                </span>
              </button>

              <button
                type="button"
                onClick={handleSwitchCamera}
                className="flex flex-col items-center gap-1 text-white/90 active:scale-95 transition-transform"
              >
                <span className="w-11 h-11 rounded-xl bg-white/12 border border-white/25 flex items-center justify-center">
                  <RefreshCw className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-medium">Flip Cam</span>
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
