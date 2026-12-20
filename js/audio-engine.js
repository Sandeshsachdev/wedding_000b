/**
 * Audio Engine — Plays Kudmayi MP3 reliably on door open + Web Audio API chimes & fireworks SFX.
 */
export class WeddingAudioEngine {
  constructor({ audioEl, src, defaultVolume = 0.85, onStateChange }) {
    this.audioEl = audioEl;
    this.defaultVolume = defaultVolume;
    this.onStateChange = onStateChange;

    if (src && this.audioEl) {
      this.audioEl.src = src;
    }
    this.audioEl.volume = defaultVolume;
    this.audioEl.loop = true;

    this.ctx = null;
    this.isPlaying = false;
    this.unlocked = false;

    this.audioEl.addEventListener("play", () => {
      this.isPlaying = true;
      this.onStateChange?.(true);
    });

    this.audioEl.addEventListener("pause", () => {
      this.isPlaying = false;
      this.onStateChange?.(false);
    });
  }

  _ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Unlocks Web Audio & HTML5 media element during the first button tap ("Walk to Shahi Mahal").
   */
  unlockSilently() {
    this._ensureContext();
    if (this.unlocked || !this.audioEl) return;

    const prevVol = this.audioEl.volume;
    this.audioEl.muted = true;
    this.audioEl.volume = 0;
    const p = this.audioEl.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
        this.audioEl.muted = false;
        this.audioEl.volume = prevVol;
        this.unlocked = true;
      }).catch(() => {
        this.audioEl.muted = false;
        this.audioEl.volume = prevVol;
      });
    }
  }

  ensureSfxReady() {
    this._ensureContext();
  }

  /**
   * Soft brass temple-bell chime when tapping "Walk to the Shahi Mahal".
   */
  playTempleStepChime() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [528, 792, 1056];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, now + idx * 0.06);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.045 / (idx + 1), now + idx * 0.06 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 1.5);
    });
  }

  /**
   * Warm teakwood palace door resonance + golden chord swell on opening.
   */
  playPalaceDoorChord() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Deep warm wood thud
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.45);
    subGain.gain.setValueAtTime(0.18, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.55);

    // Shimmering D-major warm pad chime
    [293.66, 440, 587.33, 739.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + 0.1 + i * 0.07);
      g.gain.setValueAtTime(0.0001, now + 0.1 + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.035, now + 0.25 + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.1 + i * 0.07);
      osc.stop(now + 2.4);
    });
  }

  startOnMainDoorOpen() {
    this.playPalaceDoorChord();
    if (!this.audioEl) return;

    this.audioEl.muted = false;
    this.audioEl.volume = this.defaultVolume;
    if (this.audioEl.paused) {
      const p = this.audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }
  }

  toggleMusic() {
    this._ensureContext();
    if (!this.audioEl) return;

    if (this.audioEl.paused) {
      this.audioEl.muted = false;
      this.audioEl.volume = this.defaultVolume;
      this.audioEl.play().catch(() => {});
    } else {
      this.audioEl.pause();
    }
  }

  resetForReplay() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  playFireworkLaunch(pan = 0) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.34);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, pan)), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(gain);
      gain.connect(ctx.destination);
    }

    osc.start(now);
    osc.stop(now + 0.38);
  }

  playFireworkBurst(pan = 0, style = "chrysanthemum") {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const dur = style === "willow" ? 0.65 : 0.42;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(style === "peony" ? 680 : 940, now);
    filter.Q.setValueAtTime(0.9, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), now);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
    }

    noise.start(now);
  }
}
