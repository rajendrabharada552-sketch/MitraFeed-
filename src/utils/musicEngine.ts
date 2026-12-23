import { SongInfo } from '../types';

export interface PresetSong extends SongInfo {
  id: string;
  mood: string;
  tempoMs: number;
  notes: number[];
  bass: number[];
  wave: OscillatorType;
}

export const SONG_PRESETS: PresetSong[] = [
  {
    id: 'jaipur-evening',
    title: 'Shaam E Jaipur',
    artist: 'Mitra Audio',
    mood: 'Acoustic',
    tempoMs: 420,
    notes: [261.63, 293.66, 329.63, 392.0, 329.63, 440.0, 392.0, 329.63],
    bass: [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 130.81, 130.81],
    wave: 'triangle',
  },
  {
    id: 'monsoon-flute',
    title: 'Monsoon Breeze',
    artist: 'Mitra Audio',
    mood: 'Calm',
    tempoMs: 520,
    notes: [392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0, 329.63],
    bass: [196.0, 196.0, 164.81, 164.81, 146.83, 146.83, 196.0, 196.0],
    wave: 'sine',
  },
  {
    id: 'coffee-lofi',
    title: 'Coffee Morning',
    artist: 'Mitra Audio',
    mood: 'Lo-Fi',
    tempoMs: 460,
    notes: [220.0, 261.63, 329.63, 293.66, 261.63, 246.94, 220.0, 196.0],
    bass: [110.0, 110.0, 130.81, 130.81, 146.83, 146.83, 98.0, 98.0],
    wave: 'sine',
  },
  {
    id: 'highway-sunset',
    title: 'Highway Sunset',
    artist: 'Mitra Audio',
    mood: 'Roadtrip',
    tempoMs: 360,
    notes: [293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 369.99, 329.63],
    bass: [146.83, 146.83, 185.0, 185.0, 196.0, 196.0, 146.83, 146.83],
    wave: 'triangle',
  },
  {
    id: 'golden-vibe',
    title: 'Golden Glow',
    artist: 'Mitra Audio',
    mood: 'Warm',
    tempoMs: 480,
    notes: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 349.23, 329.63],
    bass: [164.81, 164.81, 130.81, 130.81, 174.61, 174.61, 164.81, 164.81],
    wave: 'sine',
  },
  {
    id: 'night-beats',
    title: 'City Lights',
    artist: 'Mitra Audio',
    mood: 'Chill',
    tempoMs: 380,
    notes: [246.94, 293.66, 369.99, 440.0, 369.99, 329.63, 293.66, 246.94],
    bass: [123.47, 123.47, 146.83, 146.83, 110.0, 110.0, 123.47, 123.47],
    wave: 'triangle',
  },
];

export function getPresetSongById(id?: string): PresetSong | undefined {
  if (!id) return undefined;
  return SONG_PRESETS.find((s) => s.id === id);
}

export function getDefaultSongForPostId(postId: string): SongInfo {
  let hash = 0;
  for (let i = 0; i < postId.length; i++) {
    hash = (hash * 31 + postId.charCodeAt(i)) >>> 0;
  }
  const preset = SONG_PRESETS[hash % SONG_PRESETS.length];
  return {
    presetId: preset.id,
    title: preset.title,
    artist: preset.artist,
  };
}

export function fileToAudioDataUrl(file: File, maxBytes = 15 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('audio/')) {
      reject(new Error('Please pick a valid audio file (MP3, M4A, WAV, OGG).'));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error('Song file must be 15MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Invalid audio file data.'));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type Listener = (activeKey: string | null) => void;

class MitraMusicPlayer {
  private activeKey: string | null = null;
  private listeners = new Set<Listener>();
  private audioCtx: AudioContext | null = null;
  private synthTimer: number | null = null;
  private step = 0;
  private audioEl: HTMLAudioElement | null = null;

  getActiveKey(): string | null {
    return this.activeKey;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.activeKey);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.activeKey));
  }

  stop() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    this.activeKey = null;
    this.emit();
  }

  toggle(key: string, song: SongInfo, resolvedCustomUrl?: string | null) {
    if (this.activeKey === key) {
      this.stop();
      return;
    }
    this.play(key, song, resolvedCustomUrl);
  }

  play(key: string, song: SongInfo, resolvedCustomUrl?: string | null) {
    this.stop();
    this.activeKey = key;
    this.emit();

    const candidateUrl =
      resolvedCustomUrl ||
      (song.customAudioUrl && (song.customAudioUrl.startsWith('data:audio/') || song.customAudioUrl.startsWith('https://'))
        ? song.customAudioUrl
        : null) ||
      (song.previewUrl && song.previewUrl.startsWith('https://') ? song.previewUrl : null);

    if (candidateUrl) {
      try {
        const el = new Audio(candidateUrl);
        el.loop = true;
        el.volume = 0.78;
        el.play().catch(() => {
          // keep UI calm if browser blocks autoplay
        });
        this.audioEl = el;
        return;
      } catch {
        // fall through to synth preset
      }
    }

    const preset = getPresetSongById(song.presetId) || SONG_PRESETS[0];
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtor();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      this.step = 0;

      const triggerNote = () => {
        if (!this.audioCtx || this.activeKey !== key) return;
        const now = this.audioCtx.currentTime;
        const noteFreq = preset.notes[this.step % preset.notes.length];
        const bassFreq = preset.bass[this.step % preset.bass.length];

        // Warm lead pluck
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = preset.wave;
        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.tempoMs / 1000 * 0.92);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now);
        osc.stop(now + preset.tempoMs / 1000);

        // Soft bass pad every 2 beats
        if (this.step % 2 === 0) {
          const bassOsc = this.audioCtx.createOscillator();
          const bassGain = this.audioCtx.createGain();
          bassOsc.type = 'sine';
          bassOsc.frequency.setValueAtTime(bassFreq, now);
          bassGain.gain.setValueAtTime(0.0001, now);
          bassGain.gain.exponentialRampToValueAtTime(0.055, now + 0.06);
          bassGain.gain.exponentialRampToValueAtTime(0.0001, now + (preset.tempoMs * 2) / 1000 * 0.9);
          bassOsc.connect(bassGain);
          bassGain.connect(this.audioCtx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + (preset.tempoMs * 2) / 1000);
        }

        this.step += 1;
      };

      triggerNote();
      this.synthTimer = window.setInterval(triggerNote, preset.tempoMs);
    } catch {
      // ignore AudioContext limitations gracefully
    }
  }
}

export const musicPlayer = new MitraMusicPlayer();
