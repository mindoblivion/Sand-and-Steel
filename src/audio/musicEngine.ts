import { MUSIC_TRACKS } from '../data/musicTracks';

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private musicGainNode: GainNode | null = null;
  private currentAudioElement: HTMLAudioElement | null = null;
  /**
   * The element whose play() promise has not settled yet. Android can background
   * the WebView during that await, before currentAudioElement is assigned.
   */
  private pendingAudioElement: HTMLAudioElement | null = null;
  private currentSource: MediaElementAudioSourceNode | null = null;
  private currentTrackId: string | null = null;
  private chiptuneTimer: ReturnType<typeof setInterval> | null = null;
  private chiptuneStep = 0;
  /** Preserve the requested track while Android interrupts an in-flight start. */
  private isPaused: boolean = false;
  /** Invalidates a track start if Android backgrounds the app during a fade-out. */
  private pauseGeneration: number = 0;
  /** Invalidates an older fade-out callback when a newer stop request takes ownership. */
  private stopRequestGeneration: number = 0;
  private isMuted: boolean = false;
  /**
   * C-8.70B §SET-1 — the designed default level: 0.8, the settings record's own
   * `musicVolume` default.  It is what plays when no settings record exists yet.
   */
  private volume: number = 0.8;

  public init(audioContext: AudioContext) {
    this.ctx = audioContext;
    this.musicGainNode = this.ctx.createGain();
    this.musicGainNode.gain.value = this.isMuted ? 0 : this.volume * 0.18;
    this.musicGainNode.connect(this.ctx.destination);
  }

  public async play(trackId: string, options: { fadeMs?: number } = { fadeMs: 2000 }) {
    if (!this.ctx || !this.musicGainNode) return;
    if (this.currentTrackId === trackId) return;

    const track = MUSIC_TRACKS[trackId];
    if (!track) {
      console.warn(`MusicEngine: Track ${trackId} not found`);
      return;
    }

    // Stop current track with fade. A visibility change can happen while this
    // await is pending; never let the completed fade restart audio in background.
    const startGeneration = this.pauseGeneration;
    await this.stop(options.fadeMs);
    if (this.isPaused || this.pauseGeneration !== startGeneration) {
      this.currentTrackId = trackId;
      if (!this.isPaused) {
        // The app returned before the previous fade timer finished. The old
        // element has now been retired, so start the requested replacement.
        this.currentTrackId = null;
        await this.play(trackId, { fadeMs: 0 });
      }
      return;
    }

    this.currentTrackId = trackId;

    // Looping exploration/combat tracks use original pulse-wave 16-bit
    // arrangements. One-shot victory/defeat stingers retain their authored cues.
    if (track.loop) {
      this.startChiptune(trackId);
      this.fadeIn(options.fadeMs || 1200);
      return;
    }

    // Load track
    const audio = new Audio(track.src);
    audio.loop = track.loop;
    // Register before awaiting play(): visibilitychange may fire while the
    // browser is still resolving the promise, and pause() must be able to reach it.
    this.pendingAudioElement = audio;

    try {
        await audio.play();
        if (this.pendingAudioElement !== audio) {
          // A newer playback attempt superseded this one while it was pending.
          audio.pause();
          return;
        }
        this.pendingAudioElement = null;
        if (this.isPaused) {
          // The start resolved after Android backgrounded the app. Keep the
          // requested track ID so the next foreground gesture can create a fresh
          // media element rather than trying to reuse this interrupted request.
          audio.pause();
          return;
        }
        this.currentAudioElement = audio;
        this.currentSource = this.ctx.createMediaElementSource(audio);
        this.currentSource.connect(this.musicGainNode);

        this.fadeIn(options.fadeMs || 2000);
    } catch (e) {
        const stillOwnsAttempt = this.pendingAudioElement === audio;
        if (stillOwnsAttempt) this.pendingAudioElement = null;
        // Browsers commonly reject autoplay before the first user gesture. Keep that
        // expected state distinct from a missing or unsupported audio asset.
        const errorName = e instanceof DOMException ? e.name : '';
        if (errorName === 'NotAllowedError') {
          console.info(`MusicEngine: Waiting for user gesture before playing ${trackId}`);
        } else {
          console.warn(`MusicEngine: Skipping track ${trackId} (file not found or unsupported)`);
        }
        // A background interruption is recoverable: retain the desired track.
        // An obsolete attempt must not clear a newer attempt for the same track.
        if (stillOwnsAttempt && !this.isPaused && this.currentTrackId === trackId) {
          this.currentTrackId = null;
        }
    }
  }

  private startChiptune(trackId: string) {
    if (!this.ctx || !this.musicGainNode) return;
    if (this.chiptuneTimer !== null) globalThis.clearInterval(this.chiptuneTimer);
    this.chiptuneStep = 0;
    const title = trackId === 'title_main';
    const notes = title
      ? [392, 493.88, 587.33, 783.99, 698.46, 587.33, 493.88, 392, 329.63, 392, 493.88, 587.33, 523.25, 493.88, 392, 329.63]
      : trackId === 'boss_final'
        ? [110, 146.83, 164.81, 220, 196, 164.81, 146.83, 130.81, 110, 130.81, 164.81, 196, 164.81, 146.83, 130.81, 110]
        : trackId === 'arena_combat'
          ? [146.83, 196, 220, 293.66, 261.63, 220, 196, 164.81, 146.83, 174.61, 220, 261.63, 220, 196, 174.61, 146.83]
          : [261.63, 329.63, 392, 440, 392, 329.63, 293.66, 261.63, 220, 261.63, 329.63, 392, 349.23, 329.63, 293.66, 261.63];
    this.chiptuneTimer = globalThis.setInterval(() => {
      if (!this.ctx || !this.musicGainNode || this.isMuted || this.isPaused || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.chiptuneStep++ % notes.length;
      const freq = notes[step];
      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'square';
      lead.frequency.setValueAtTime(freq, now);
      leadGain.gain.setValueAtTime(0.0001, now);
      leadGain.gain.linearRampToValueAtTime(0.045, now + 0.012);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      lead.connect(leadGain);
      leadGain.connect(this.musicGainNode);
      lead.start(now);
      lead.stop(now + 0.26);
      if (step % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(freq / 2, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.03, now + 0.012);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
        bass.connect(bassGain);
        bassGain.connect(this.musicGainNode);
        bass.start(now);
        bass.stop(now + 0.31);
      }
    }, 280);
  }

  public pause() {
    this.isPaused = true;
    this.pauseGeneration += 1;
    if (this.chiptuneTimer !== null) { globalThis.clearInterval(this.chiptuneTimer); this.chiptuneTimer = null; }
    if (this.currentAudioElement) this.currentAudioElement.pause();
    // Also stop an in-flight play() attempt: currentAudioElement is assigned only
    // after that promise resolves, which is too late for Android backgrounding.
    if (this.pendingAudioElement) this.pendingAudioElement.pause();
  }

  public resume() {
    this.isPaused = false;
    if (this.currentAudioElement) {
      // A WebView may still reject playback after an interruption; the next
      // foreground/gesture cycle can retry without an unhandled rejection.
      void this.currentAudioElement.play().catch(() => {});
      return;
    }

    // If Android interrupted the initial play() promise, the old element may
    // reject or resolve late. Invalidate it before creating a fresh element from
    // the retained track ID; its eventual settlement cannot replace the new one.
    if (this.currentTrackId) {
      const trackId = this.currentTrackId;
      if (this.pendingAudioElement) {
        this.pendingAudioElement.pause();
        this.pendingAudioElement.src = '';
        this.pendingAudioElement = null;
      }
      this.currentTrackId = null;
      void this.play(trackId, { fadeMs: 0 });
    }
  }

  public async stop(fadeOutMs: number = 1000) {
    const stopRequest = ++this.stopRequestGeneration;
    // A new track can be requested while the previous element's play() promise
    // is pending. Invalidate that attempt before handling the current track.
    if (this.pendingAudioElement) {
      this.pendingAudioElement.pause();
      this.pendingAudioElement.src = '';
      this.pendingAudioElement = null;
      this.currentTrackId = null;
    }
    if (this.chiptuneTimer !== null) {
      globalThis.clearInterval(this.chiptuneTimer);
      this.chiptuneTimer = null;
      this.currentTrackId = null;
    }
    if (!this.ctx || !this.musicGainNode || !this.currentAudioElement) return;

    // Fade out
    this.fadeOut(fadeOutMs);

    return new Promise<void>((resolve) => {
        setTimeout(() => {
            if (stopRequest !== this.stopRequestGeneration) {
                resolve();
                return;
            }
            if (this.currentAudioElement) {
                this.currentAudioElement.pause();
                this.currentAudioElement.src = ''; // Clean up
                this.currentAudioElement = null;
            }
            if (this.currentSource) {
                this.currentSource.disconnect();
                this.currentSource = null;
            }
            this.currentTrackId = null;
            resolve();
        }, fadeOutMs);
    });
  }

  private fadeIn(ms: number) {
      if (!this.musicGainNode || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.musicGainNode.gain.cancelScheduledValues(now);
      this.musicGainNode.gain.setValueAtTime(0, now);
      this.musicGainNode.gain.linearRampToValueAtTime(this.isMuted ? 0 : this.volume * 0.18, now + ms / 1000);
  }

  private fadeOut(ms: number) {
      if (!this.musicGainNode || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.musicGainNode.gain.cancelScheduledValues(now);
      this.musicGainNode.gain.setValueAtTime(this.musicGainNode.gain.value, now);
      this.musicGainNode.gain.linearRampToValueAtTime(0, now + ms / 1000);
  }

  public setVolume(volume: number) {
    // Ignore malformed runtime values instead of allowing NaN to poison the Web Audio gain parameter.
    if (!Number.isFinite(volume)) return;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.musicGainNode && !this.isMuted) {
      this.musicGainNode.gain.value = this.volume * 0.18;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.musicGainNode) {
      this.musicGainNode.gain.value = muted ? 0 : this.volume * 0.18;
    }
  }

  public getVolume(): number { return this.volume; }
  public isMusicMuted(): boolean { return this.isMuted; }
  public getCurrentTrack(): string | null { return this.currentTrackId; }
}

export const music = new MusicEngine();
