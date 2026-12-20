/**
 * Ambient Floating Diya Embers Canvas — Sprite-Cached GPU-Friendly Renderer.
 * Pre-renders glow sprites once to offscreen canvases (zero per-frame path/string allocation).
 */
export class DiyaEmbersCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.particles = [];
    this.sprites = [];
    this.rafId = null;
    this.running = false;
    this.paused = false;
    this.width = 0;
    this.height = 0;
    this._lastTime = 0;

    this._buildSprites();

    this._resize = this._resize.bind(this);
    this._tick = this._tick.bind(this);
    window.addEventListener("resize", this._resize, { passive: true });
    this._resize();
  }

  _buildSprites() {
    const colors = [
      [246, 211, 138],
      [216, 155, 72],
      [255, 232, 185],
      [199, 136, 82],
    ];
    const size = 24;
    const half = size / 2;

    this.sprites = colors.map(([r, g, b]) => {
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const octx = off.getContext("2d");
      const grad = octx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
      grad.addColorStop(0.28, `rgba(${r},${g},${b},0.65)`);
      grad.addColorStop(0.6, `rgba(${r},${g},${b},0.16)`);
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

  _spawnParticle(randomY = false) {
    const r = 1.1 + Math.random() * 1.9;
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 12,
      size: r * 5.2,
      vy: -(16 + Math.random() * 24),
      vx: (Math.random() - 0.5) * 14,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.9 + Math.random() * 1.2,
      alpha: 0.28 + Math.random() * 0.48,
      spriteIdx: Math.floor(Math.random() * this.sprites.length),
    };
  }

  start(count = 18) {
    this._resize();
    if (this.particles.length === 0) {
      for (let i = 0; i < count; i++) {
        this.particles.push(this._spawnParticle(true));
      }
    }
    this.paused = false;
    if (!this.running) {
      this.running = true;
      this._lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
    if (!this.paused && this.running && !this.rafId) {
      this._lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  stop() {
    this.running = false;
    this.paused = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _tick(now) {
    if (!this.running || this.paused) {
      this.rafId = null;
      return;
    }

    const dt = Math.min((now - this._lastTime) / 1000, 0.05);
    this._lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.swayPhase += p.swaySpeed * dt;
      p.x += (p.vx + Math.sin(p.swayPhase) * 10) * dt;
      p.y += p.vy * dt;

      if (p.y < -18 || p.x < -22 || p.x > this.width + 22) {
        this.particles[i] = this._spawnParticle(false);
        continue;
      }

      const flicker = 0.72 + 0.28 * Math.sin(p.swayPhase * 1.9);
      ctx.globalAlpha = p.alpha * flicker;
      const half = p.size * 0.5;
      ctx.drawImage(this.sprites[p.spriteIdx], p.x - half, p.y - half, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    this.rafId = requestAnimationFrame(this._tick);
  }
}
