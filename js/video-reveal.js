/**
 * Wedding Film Background + Timed Progressive Calligraphy Reveal Controller.
 * Single shared <video> decoder across the entire invitation:
 * - Plays crisp & full-screen on Card 0 when the Shahi Mahal door opens.
 * - Softly veiled behind Cards 1–5 (opacity-only compositor fade, no resize/scale jitter).
 * - Automatically paused while occluded on Card 6 (Finale) or when the tab is hidden,
 *   and smoothly resumed as soon as the user scrolls back up to Cards 0–5.
 */
export class DanceVideoRevealController {
  constructor() {
    this.videoEl = document.getElementById("couple-hero-video");
    this.videoLayer = document.getElementById("palace-video-layer");
    this.stageEl = document.getElementById("card-0");
    this.replayBtn = document.getElementById("replay-dance-btn");
    this.timelineBadge = document.getElementById("dance-status-pill");
    this.writeNodes = Array.from(document.querySelectorAll("[data-write-ms]"));

    this._timers = [];
    this._started = false;
    this._currentCard = 0;

    if (this.replayBtn) {
      this.replayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.startSequence();
      });
    }
  }

  _syncPlayback() {
    if (!this.videoEl || !this._started) return;
    const shouldPlay = this._currentCard < 6 && !document.hidden;
    if (shouldPlay) {
      if (this.videoEl.paused) {
        this.videoEl.muted = true;
        this.videoEl.play().catch(() => {});
      }
    } else if (!this.videoEl.paused) {
      this.videoEl.pause();
    }
  }

  setBackdropVeil(cardIndex) {
    this._currentCard = cardIndex;
    if (this.videoLayer) {
      this.videoLayer.classList.toggle("is-veiled", cardIndex >= 1 && cardIndex < 6);
      this.videoLayer.classList.toggle("is-finale", cardIndex >= 6);
    }
    this._syncPlayback();
  }

  handleVisibilityChange() {
    this._syncPlayback();
  }

  startSequence() {
    this.clearTimers();
    this._started = true;
    this.stageEl?.classList.remove("dance-settled");
    this.stageEl?.classList.add("dance-playing");
    this.setBackdropVeil(0);

    if (this.timelineBadge) {
      this.timelineBadge.textContent = "Shubh Vivah · Welcome Inside";
    }

    this.writeNodes.forEach((node) => {
      node.classList.remove("is-written");
    });

    if (this.videoEl) {
      this.videoEl.muted = true;
      this.videoEl.playsInline = true;
      this.videoEl.loop = true;
      try {
        this.videoEl.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is ready
      }
      const p = this.videoEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }

    this.writeNodes.forEach((node) => {
      const delayMs = Number(node.dataset.writeMs || 0);
      this._timers.push(
        setTimeout(() => {
          node.classList.add("is-written");
        }, delayMs)
      );
    });

    this._timers.push(
      setTimeout(() => {
        this.stageEl?.classList.add("dance-settled");
        if (this.timelineBadge) {
          this.timelineBadge.textContent = "Hand in Hand · Forever Together";
        }
      }, 6900)
    );
  }

  clearTimers() {
    this._timers.forEach((t) => clearTimeout(t));
    this._timers = [];
  }

  reset() {
    this.clearTimers();
    this._started = false;
    this._currentCard = 0;
    this.stageEl?.classList.remove("dance-playing", "dance-settled");
    if (this.videoLayer) {
      this.videoLayer.classList.remove("is-veiled", "is-finale");
    }
    this.writeNodes.forEach((node) => node.classList.remove("is-written"));
    if (this.videoEl) {
      this.videoEl.pause();
      try {
        this.videoEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }
}
