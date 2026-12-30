import type { SfxName, SitcomTrackId } from '@/types/sitcom';

const THEME_VOLUME = 0.52;
const FADE_MS = 360;

const THEME_FILES: Record<SitcomTrackId, string> = {
  office: '/audio/themes/office.mp3',
  friends: '/audio/themes/friends.m4a',
  newgirl: '/audio/themes/newgirl.m4a',
  b99: '/audio/themes/b99.mp3',
  tbbt: '/audio/themes/tbbt.mp3',
  himym: '/audio/themes/himym.m4a',
  psych: '/audio/themes/psych.mp3',
};

export class StudioAudio {
  private ctx: AudioContext | null = null;
  private currentTheme: SitcomTrackId | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private fadingOutAudios = new Set<HTMLAudioElement>();
  private audioCache = new Map<SitcomTrackId, HTMLAudioElement>();
  private fadeRafs = new Map<HTMLAudioElement, number>();
  private muted = false;
  private lastStepTime = 0;
  private pendingUnlockTrack: SitcomTrackId | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    // Retry audio element playback if browser autoplay policy deferred it earlier
    if (this.pendingUnlockTrack && !this.muted) {
      const track = this.pendingUnlockTrack;
      this.pendingUnlockTrack = null;
      if (this.currentTheme === track && this.activeAudio && this.activeAudio.paused) {
        void this.startElement(this.activeAudio, track);
      }
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.activeAudio) {
      this.cancelFade(this.activeAudio);
      if (m) {
        this.activeAudio.volume = 0;
      } else {
        this.fadeTo(this.activeAudio, THEME_VOLUME, 220);
        if (this.activeAudio.paused && this.currentTheme) {
          void this.startElement(this.activeAudio, this.currentTheme);
        }
      }
    }
    for (const el of this.fadingOutAudios) {
      el.volume = 0;
      el.pause();
      this.fadingOutAudios.delete(el);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getCurrentTheme(): SitcomTrackId | null {
    return this.currentTheme;
  }

  private getOrCreateElement(id: SitcomTrackId): HTMLAudioElement {
    let el = this.audioCache.get(id);
    if (!el) {
      el = new Audio(THEME_FILES[id]);
      el.loop = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      el.volume = 0;
      this.audioCache.set(id, el);
    }
    return el;
  }

  private cancelFade(el: HTMLAudioElement): void {
    const raf = this.fadeRafs.get(el);
    if (raf !== undefined) {
      window.cancelAnimationFrame(raf);
      this.fadeRafs.delete(el);
    }
  }

  private fadeTo(el: HTMLAudioElement, targetVol: number, durationMs: number, onDone?: () => void): void {
    this.cancelFade(el);
    const startVol = el.volume;
    const startTime = performance.now();
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    if (durationMs <= 16) {
      el.volume = clampedTarget;
      onDone?.();
      return;
    }
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));
      if (t < 1) {
        this.fadeRafs.set(el, window.requestAnimationFrame(tick));
      } else {
        this.fadeRafs.delete(el);
        onDone?.();
      }
    };
    this.fadeRafs.set(el, window.requestAnimationFrame(tick));
  }

  private async startElement(el: HTMLAudioElement, id: SitcomTrackId): Promise<void> {
    try {
      el.volume = this.muted ? 0 : Math.min(el.volume, 0.02);
      await el.play();
      if (this.currentTheme !== id || this.activeAudio !== el) {
        el.pause();
        return;
      }
      this.pendingUnlockTrack = null;
      this.fadeTo(el, this.muted ? 0 : THEME_VOLUME, FADE_MS);
    } catch {
      // Browser blocked autoplay before user gesture; unlock() will retry seamlessly
      if (this.currentTheme === id) {
        this.pendingUnlockTrack = id;
      }
    }
  }

  public playTheme(id: SitcomTrackId): void {
    if (this.currentTheme === id && this.activeAudio && !this.activeAudio.paused) return;
    const prev = this.activeAudio;
    const next = this.getOrCreateElement(id);
    if (prev && prev !== next) {
      this.fadingOutAudios.add(prev);
      this.fadeTo(prev, 0, FADE_MS, () => {
        if (this.activeAudio !== prev) {
          prev.pause();
          prev.currentTime = 0;
        }
        this.fadingOutAudios.delete(prev);
      });
    }
    this.fadingOutAudios.delete(next);
    this.currentTheme = id;
    this.activeAudio = next;
    next.currentTime = 0;
    this.pendingUnlockTrack = null;
    if (!this.muted) {
      void this.startElement(next, id);
    } else {
      next.volume = 0;
    }
  }

  public stopTheme(): void {
    this.currentTheme = null;
    this.pendingUnlockTrack = null;
    const prev = this.activeAudio;
    this.activeAudio = null;
    if (prev) {
      this.fadingOutAudios.add(prev);
      this.fadeTo(prev, 0, 260, () => {
        if (this.activeAudio !== prev) {
          prev.pause();
          prev.currentTime = 0;
        }
        this.fadingOutAudios.delete(prev);
      });
    }
    for (const el of this.fadingOutAudios) {
      if (el !== prev) {
        this.cancelFade(el);
        el.pause();
        el.currentTime = 0;
        this.fadingOutAudios.delete(el);
      }
    }
  }

  public playSfx(name: SfxName): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    if (name === 'step') {
      if (now - this.lastStepTime < 0.34) return;
      this.lastStepTime = now;
      this.tone(110 + Math.random() * 25, 58, 0.06, 'triangle', 0.045);
      return;
    }

    switch (name) {
      case 'door':
        this.tone(190, 92, 0.19, 'sine', 0.14);
        this.noiseBurst(0.08, 420, 0.05);
        break;
      case 'metal_door':
        this.tone(360, 140, 0.28, 'sawtooth', 0.11);
        this.tone(720, 480, 0.18, 'square', 0.05);
        this.noiseBurst(0.14, 1600, 0.08);
        break;
      case 'click':
        this.tone(860, 420, 0.045, 'triangle', 0.08);
        break;
      case 'chime':
        this.tone(523.25, 523.25, 0.22, 'sine', 0.12, 0);
        this.tone(659.25, 659.25, 0.26, 'sine', 0.12, 0.09);
        this.tone(783.99, 783.99, 0.38, 'sine', 0.12, 0.18);
        break;
      case 'knock':
        for (const t of [0, 0.15, 0.3]) {
          this.tone(240, 110, 0.075, 'triangle', 0.18, t);
        }
        break;
      case 'pour':
        this.noiseBurst(0.55, 1100, 0.09);
        break;
      case 'dart':
        this.tone(310, 82, 0.09, 'sawtooth', 0.11);
        this.tone(660, 880, 0.06, 'sine', 0.08, 0.08);
        break;
      case 'swish':
        this.noiseBurst(0.22, 2200, 0.11);
        this.tone(520, 740, 0.14, 'sine', 0.08, 0.12);
        break;
      case 'coin':
        this.tone(987, 987, 0.09, 'sine', 0.12, 0);
        this.tone(1318, 1318, 0.28, 'sine', 0.12, 0.08);
        break;
      case 'spark':
        this.noiseBurst(0.26, 3600, 0.14);
        this.tone(160, 58, 0.28, 'sawtooth', 0.11);
        break;
      case 'clink':
        this.tone(1820, 1420, 0.22, 'sine', 0.11);
        this.tone(2640, 2120, 0.18, 'triangle', 0.07, 0.04);
        break;
      case 'vinyl':
        this.tone(440, 440, 0.28, 'sine', 0.08, 0);
        this.tone(554.37, 554.37, 0.28, 'sine', 0.08, 0.24);
        this.tone(659.25, 659.25, 0.34, 'sine', 0.08, 0.48);
        break;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noiseBurst(dur: number, cutoff: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const size = Math.max(128, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public dispose(): void {
    this.stopTheme();
    for (const [, raf] of this.fadeRafs) {
      window.cancelAnimationFrame(raf);
    }
    this.fadeRafs.clear();
    for (const [, el] of this.audioCache) {
      el.pause();
      el.src = '';
    }
    this.audioCache.clear();
    this.fadingOutAudios.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
