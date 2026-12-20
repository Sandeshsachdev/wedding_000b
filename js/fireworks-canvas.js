/**
 * Royal Golden & Amber Fireworks Canvas — Sprite-Cached Optimized Renderer.
 */
export class RoyalFireworksCanvas {
  constructor(canvas, { onRocketLaunch, onRocketBurst } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.onRocketLaunch = onRocketLaunch;
    this.onRocketBurst = onRocketBurst;

    this.rockets = [];
    this.sparks = [];
    this.sprites = [];
    this.rafId = null;
    this.showTimers = [];
    this.width = 0;
    this.height = 0;
    this._lastTime = 0;

    this._buildSprites();

    this._resize = this._resize.bind(this);
    this._loop = this._loop.bind(this);
    window.addEventListener("resize", this._resize, { passive: true });
    this._resize();
  }

  _buildSprites() {
    const colors = [
      [255, 244, 220],
      [247, 217, 150],
      [224, 169, 84],
      [212, 132, 62],
    ];
    const size = 16;
    const half = size / 2;

    this.sprites = colors.map(([r, g, b]) => {
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const octx = off.getContext("2d");
      const grad = octx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, `rgba(255,252,240,1)`);
      grad.addColorStop(0.35, `rgba(${r},${g},${b},0.85)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
      return off;
    });
  }

  _resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _launchOne() {
    if (!this.width || !this.height) this._resize();
    const styles = ["chrysanthemum", "willow", "peony"];
    const startX = this.width * (0.18 + Math.random() * 0.64);
    const targetY = this.height * (0.14 + Math.random() * 0.28);
    const style = styles[Math.floor(Math.random() * styles.length)];
    const pan = (startX / this.width) * 2 - 1;

    this.rockets.push({
      x: startX,
      y: this.height + 10,
      vx: (Math.random() - 0.5) * 70,
      vy: -(440 + Math.random() * 140),
      targetY,
      style,
      pan,
      trail: [],
    });

    this.onRocketLaunch?.(pan);
    this._ensureRunning();
  }

  _burst(rocket) {
    const count = rocket.style === "willow" ? 40 : 48;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed =
        rocket.style === "peony"
          ? 110 + Math.random() * 185
          : 90 + Math.random() * 235;
      this.sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        spriteIdx: i % this.sprites.length,
        alpha: 1,
        decay: rocket.style === "willow" ? 0.68 + Math.random() * 0.42 : 0.92 + Math.random() * 0.55,
        gravity: rocket.style === "willow" ? 210 : 145,
        size: 6 + Math.random() * 6,
      });
    }
    this.onRocketBurst?.(rocket.pan, rocket.style);
  }

  launchShow(durationMs = 7000) {
    this.stopTimersOnly();
    const steps = [150, 820, 1650, 2700, 3900, 5200];
    steps.forEach((delay) => {
      if (delay < durationMs) {
        this.showTimers.push(setTimeout(() => this._launchOne(), delay));
      }
    });
  }

  triggerCelebrationBurst() {
    [0, 220, 480, 900].forEach((d) => {
      this.showTimers.push(setTimeout(() => this._launchOne(), d));
    });
  }

  stopTimersOnly() {
    this.showTimers.forEach((t) => clearTimeout(t));
    this.showTimers = [];
  }

  stopAll() {
    this.stopTimersOnly();
    this.rockets = [];
    this.sparks = [];
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _ensureRunning() {
    if (!this.rafId) {
      this._lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  _loop(now) {
    const dt = Math.min((now - this._lastTime) / 1000, 0.05);
    this._lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 5) r.trail.shift();

      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 290 * dt;

      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        const ratio = (t + 1) / r.trail.length;
        ctx.globalAlpha = ratio * 0.55;
        ctx.drawImage(this.sprites[1], pt.x - 4, pt.y - 4, 8, 8);
      }

      ctx.globalAlpha = 1;
      ctx.drawImage(this.sprites[0], r.x - 6, r.y - 6, 12, 12);

      if (r.y <= r.targetY || r.vy >= -35) {
        this._burst(r);
        this.rockets.splice(i, 1);
      }
    }

    const drag = Math.pow(0.28, dt);
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vx *= drag;
      s.vy = s.vy * drag + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.alpha -= s.decay * dt;

      if (s.alpha <= 0.03) {
        this.sparks.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = s.alpha;
      const half = s.size * 0.5;
      ctx.drawImage(this.sprites[s.spriteIdx], s.x - half, s.y - half, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    if (this.rockets.length > 0 || this.sparks.length > 0) {
      this.rafId = requestAnimationFrame(this._loop);
    } else {
      this.rafId = null;
    }
  }
}
