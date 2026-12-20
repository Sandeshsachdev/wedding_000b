import { WEDDING_CONFIG } from "./wedding-data.js";
import { WeddingAudioEngine } from "./audio-engine.js";
import { RoyalFireworksCanvas } from "./fireworks-canvas.js";
import { DiyaEmbersCanvas } from "./embers-canvas.js";
import { FoilReveal } from "./foil-reveal.js";
import { ShahiMahalGateController } from "./door-journey.js";
import { DanceVideoRevealController } from "./video-reveal.js";

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function downloadCalendarEvent(ev) {
  const uid = `${ev.id}-${Date.now()}@kesarmocha.invites`;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const description = `${ev.dateTime} | Attire: ${ev.dressCode} | Google Maps: ${ev.mapUrl}`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kesar & Mocha Atelier//Aaradhya Weds Devansh//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=Asia/Kolkata:${ev.calendarStart}`,
    `DTEND;TZID=Asia/Kolkata:${ev.calendarEnd}`,
    `SUMMARY:${WEDDING_CONFIG.couple.brideFirst} & ${WEDDING_CONFIG.couple.groomFirst} — ${ev.title}`,
    `LOCATION:${ev.venueName}, ${ev.venueAddress}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Aaradhya-Devansh-${ev.id}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

class ShahiMahalWeddingApp {
  constructor() {
    this.stage = document.getElementById("palace-stage");
    this.deck = document.getElementById("card-deck");
    this.deckTrack = document.getElementById("card-deck-track");
    this.dock = document.getElementById("floating-dock");
    this.progressRail = document.getElementById("progress-rail");
    this.desktopQuickLinks = document.getElementById("desktop-quick-links");

    this.cardCounter = document.getElementById("card-counter");
    this.prevBtn = document.getElementById("prev-card-btn");
    this.nextBtn = document.getElementById("next-card-btn");
    this.dockNextLabel = document.getElementById("dock-next-label");

    this.musicToggleBtn = document.getElementById("music-toggle");
    this.musicStatusLabel = document.getElementById("music-status-label");
    this.musicTrackName = document.getElementById("music-track-name");

    this.audio = new WeddingAudioEngine({
      audioEl: document.getElementById("bg-music"),
      src: WEDDING_CONFIG.audio.src,
      defaultVolume: WEDDING_CONFIG.audio.defaultVolume,
      onStateChange: (playing) => this._syncMusicUI(playing),
    });

    this.fireworks = new RoyalFireworksCanvas(document.getElementById("fireworks-canvas"), {
      onRocketLaunch: (pan) => this.audio.playFireworkLaunch(pan),
      onRocketBurst: (pan, style) => this.audio.playFireworkBurst(pan, style),
    });

    this.embers = new DiyaEmbersCanvas(document.getElementById("embers-canvas"));
    this.foilReveal = new FoilReveal();
    this.danceReveal = new DanceVideoRevealController();

    this.cards = [];
    this.activeIndex = 0;
    this.isEnteredPalace = false;
    this._revealedCards = new Set();
    this._lastNavAt = 0;
    this._wheelTailTimer = null;
    this._navCooldownMs = 540;

    this._populateStaticContent();
    this._mountEventCards();
    this._collectCardsAndNav();
    this.foilReveal.prepareContainer(this.deck);

    this.gate = new ShahiMahalGateController({
      onUnlockAudioSilently: () => this.audio.unlockSilently(),
      onWalkStart: () => this.audio.playTempleStepChime(),
      onMainDoorOpen: () => this._handleMainGateOpened(),
    });

    this._initObservers();
    this._bindControls();
  }

  _populateStaticContent() {
    const { brand, gateJourney, hero, invitation, couple, audio, families, finale } =
      WEDDING_CONFIG;

    document.getElementById("studio-brand-name").textContent = brand.studioName;
    document.getElementById("studio-edition-label").textContent = brand.edition;

    document.getElementById("road-eyebrow").textContent = gateJourney.roadEyebrow;
    document.getElementById("road-title").textContent = gateJourney.roadTitle;
    document.getElementById("walk-road-label").textContent = gateJourney.walkButtonLabel;
    document.getElementById("main-door-eyebrow").textContent = gateJourney.doorEyebrow;
    document.getElementById("main-door-title").textContent = gateJourney.doorTitle;
    document.getElementById("open-main-door-label").textContent = gateJourney.openButtonLabel;

    document.getElementById("hero-mantra").textContent = hero.mantraSanskrit;
    document.getElementById("hero-bride-first").textContent = couple.brideFirst;
    document.getElementById("hero-groom-first").textContent = couple.groomFirst;
    document.getElementById("hero-date-city").textContent = `${couple.weddingDateDisplay} · ${couple.city}`;
    document.getElementById("hero-next-prompt").textContent = hero.nextPrompt;

    document.getElementById("invite-heading").textContent = invitation.heading;
    document.getElementById("invite-verse").textContent = invitation.sanskritVerse;
    document.getElementById("invite-verse-tr").textContent = invitation.verseTranslation;
    document.getElementById("invite-couple-line").textContent = `${couple.brideFirst} & ${couple.groomFirst}`;

    const famGrid = document.getElementById("families-grid");
    famGrid.innerHTML = [families.brideSide, families.groomSide]
      .map(
        (side, idx) => `
          <article class="family-minimal-item" data-foil data-seq="${5 + idx}">
            <span class="family-side-label">${escapeHtml(side.label)}</span>
            <h3>${escapeHtml(side.hosts)}</h3>
          </article>
        `
      )
      .join("");

    document.getElementById("finale-heading").textContent = finale.heading;
    document.getElementById("finale-hindi-blessing").textContent = finale.hindiBlessing;
    document.getElementById("finale-signature").textContent = finale.signature;
    document.getElementById("finale-fw-label").textContent = finale.fireworksButtonLabel;

    this.musicTrackName.textContent = audio.trackTitle;
  }

  _mountEventCards() {
    const mount = document.getElementById("events-mount");
    const totalEvents = WEDDING_CONFIG.events.length;

    mount.innerHTML = WEDDING_CONFIG.events
      .map((ev, idx) => {
        const cardIndex = 2 + idx;

        return `
          <section
            class="invite-card card-event"
            id="card-${cardIndex}"
            data-card-index="${cardIndex}"
            data-label="${escapeHtml(ev.title)}"
          >
            <div class="mahal-arch-card event-arch">
              <div class="mahal-filigree-border"></div>
              <div class="card-scroll-inner event-inner event-minimal-inner">
                <div class="event-art-frame">
                  <img
                    src="${escapeHtml(ev.image)}"
                    alt="${escapeHtml(ev.title)} royal celebration venue"
                    class="event-art-img"
                    decoding="async"
                  />
                  <div class="event-art-vignette"></div>
                  <span class="event-order-pill" data-foil data-seq="1">${escapeHtml(ev.orderLabel)}</span>
                </div>

                <div class="event-details-body">
                  <h2 class="event-script-title" data-foil data-seq="2">${escapeHtml(ev.title)}</h2>

                  <div class="event-meta-list">
                    <div class="meta-row" data-foil data-seq="3">
                      <span class="meta-icon" aria-hidden="true">✦</span>
                      <div class="meta-copy">
                        <strong>${escapeHtml(ev.dateTime)}</strong>
                      </div>
                    </div>

                    <a
                      href="${escapeHtml(ev.mapUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="meta-row meta-row-clickable"
                      data-foil
                      data-seq="4"
                      title="Open ${escapeHtml(ev.venueName)} in Google Maps"
                    >
                      <span class="meta-icon" aria-hidden="true">📍</span>
                      <div class="meta-copy">
                        <strong>${escapeHtml(ev.venueName)}</strong>
                        <span>${escapeHtml(ev.venueAddress)} · Maps ↗</span>
                      </div>
                    </a>
                  </div>

                  <p class="event-attire-note" data-foil data-seq="5">Attire · ${escapeHtml(ev.dressCode)}</p>

                  <div class="event-actions" data-foil data-seq="6">
                    <a
                      href="${escapeHtml(ev.mapUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn-coffee-gold compact-btn"
                    >
                      <span>Maps ↗</span>
                    </a>
                    <button type="button" class="btn-mocha-outline save-cal-btn" data-event-id="${escapeHtml(ev.id)}">
                      <span>+ Save Date</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        `;
      })
      .join("");

    const sections = Array.from(mount.children);
    sections.forEach((sec) => mount.parentNode.insertBefore(sec, mount));
    mount.remove();
  }

  _collectCardsAndNav() {
    this.cards = Array.from(this.deck.querySelectorAll(".invite-card"));

    this.progressRail.innerHTML = this.cards
      .map(
        (c, i) => `
          <button
            type="button"
            class="rail-dot ${i === 0 ? "active" : ""}"
            data-jump-card="${i}"
            aria-label="Go to ${escapeHtml(c.dataset.label || `Card ${i + 1}`)}"
            title="${escapeHtml(c.dataset.label || `Card ${i + 1}`)}"
          ></button>
        `
      )
      .join("");

    if (this.desktopQuickLinks) {
      this.desktopQuickLinks.innerHTML = this.cards
        .map(
          (c, i) => `
            <button
              type="button"
              class="desktop-nav-pill ${i === 0 ? "active" : ""}"
              data-jump-card="${i}"
            >
              <span class="pill-num">0${i + 1}</span>
              <span class="pill-label">${escapeHtml(c.dataset.label || `Section ${i + 1}`)}</span>
            </button>
          `
        )
        .join("");
    }
  }

  _handleMainGateOpened() {
    this.audio.startOnMainDoorOpen();
    this.embers.start(18);
    this.fireworks.launchShow(6200);

    this._revealedCards.clear();
    this.foilReveal.revealCard(this.cards[0], true);
    this._revealedCards.add(0);
    this._setTrackIndex(0, true);
    this._setActiveCard(0);

    // Start the real coffee-gold wedding film & progressive name/date writing immediately as doors swing open
    this.danceReveal.startSequence();

    setTimeout(() => {
      this.isEnteredPalace = true;
      this.stage.classList.add("is-inside-palace");
      this.dock.classList.remove("is-hidden");
      this.progressRail.classList.remove("is-hidden");
      this.deck.focus({ preventScroll: true });
    }, 850);
  }

  _setTrackIndex(idx, instant = false) {
    if (!this.deckTrack) return;
    if (instant) {
      this.deckTrack.classList.add("is-instant");
      this.deckTrack.style.transform = `translate3d(0, ${-idx * 100}%, 0)`;
      void this.deckTrack.offsetWidth;
      this.deckTrack.classList.remove("is-instant");
      return;
    }
    this.deckTrack.style.transform = `translate3d(0, ${-idx * 100}%, 0)`;
  }

  _initObservers() {
    // Pause background rendering cleanly when browser tab is inactive
    document.addEventListener("visibilitychange", () => {
      this.embers.setPaused(document.hidden);
      this.danceReveal.handleVisibilityChange();
    });

    // Discrete full-page wheel navigation (one flick = one complete next/prev page, up or down)
    let wheelBurstLocked = false;
    this.deck.addEventListener(
      "wheel",
      (e) => {
        if (!this.isEnteredPalace) return;
        e.preventDefault();
        if (Math.abs(e.deltaY) < 12) return;

        clearTimeout(this._wheelTailTimer);
        this._wheelTailTimer = setTimeout(() => {
          wheelBurstLocked = false;
        }, 160);

        const now = performance.now();
        if (wheelBurstLocked || now - this._lastNavAt < this._navCooldownMs) return;

        wheelBurstLocked = true;
        const dir = e.deltaY > 0 ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(this.cards.length - 1, this.activeIndex + dir));
        if (nextIdx !== this.activeIndex) {
          this.jumpToCard(nextIdx);
        }
      },
      { passive: false }
    );

    // Discrete full-page touch swipe with subtle live rubber feedback
    let touchStartY = 0;
    let touchStartX = 0;
    let dragging = false;
    let hasMovedVertically = false;

    this.deck.addEventListener(
      "touchstart",
      (e) => {
        if (!this.isEnteredPalace || e.touches.length !== 1) return;
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
        dragging = true;
        hasMovedVertically = false;
      },
      { passive: true }
    );

    this.deck.addEventListener(
      "touchmove",
      (e) => {
        if (!dragging || !this.isEnteredPalace || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - touchStartY;
        const dx = e.touches[0].clientX - touchStartX;
        if (!hasMovedVertically && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          hasMovedVertically = true;
          e.preventDefault();
          const damped = Math.max(-90, Math.min(90, dy * 0.28));
          this.deckTrack.classList.add("is-instant");
          this.deckTrack.style.transform = `translate3d(0, calc(${-this.activeIndex * 100}% + ${damped}px), 0)`;
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      if (!dragging) return;
      dragging = false;
      this.deckTrack.classList.remove("is-instant");
      if (!hasMovedVertically) return;
      const endY = e.changedTouches?.[0]?.clientY ?? touchStartY;
      const dy = endY - touchStartY;
      const now = performance.now();

      if (Math.abs(dy) >= 36 && now - this._lastNavAt >= 260) {
        const dir = dy < 0 ? 1 : -1;
        const targetIdx = Math.max(0, Math.min(this.cards.length - 1, this.activeIndex + dir));
        this.jumpToCard(targetIdx);
      } else {
        this._setTrackIndex(this.activeIndex);
      }
    };

    this.deck.addEventListener("touchend", endTouch, { passive: true });
    this.deck.addEventListener("touchcancel", endTouch, { passive: true });
  }

  _setActiveCard(idx) {
    if (this.activeIndex === idx && this._hasInitializedActive) return;
    this._hasInitializedActive = true;
    this.activeIndex = idx;
    this.danceReveal?.setBackdropVeil(idx);
    const total = this.cards.length;
    this.cardCounter.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    this.prevBtn.disabled = idx === 0;

    if (idx >= total - 1) {
      this.dockNextLabel.textContent = "Top";
      this.nextBtn.dataset.mode = "top";
    } else {
      const nextLabel = this.cards[idx + 1].dataset.label || "Next";
      this.dockNextLabel.textContent = nextLabel.split(" ")[0];
      this.nextBtn.dataset.mode = "next";
    }

    this.cards.forEach((card, i) => {
      card.inert = i !== idx;
    });

    this.progressRail.querySelectorAll(".rail-dot").forEach((dot, i) => {
      dot.classList.toggle("active", i === idx);
    });

    if (this.desktopQuickLinks) {
      this.desktopQuickLinks.querySelectorAll(".desktop-nav-pill").forEach((pill, i) => {
        pill.classList.toggle("active", i === idx);
      });
    }
  }

  jumpToCard(idx) {
    const clamped = Math.max(0, Math.min(this.cards.length - 1, idx));
    const target = this.cards[clamped];
    if (!target) return;
    this._lastNavAt = performance.now();
    this._setTrackIndex(clamped);
    this._setActiveCard(clamped);
    if (!this._revealedCards.has(clamped)) {
      this.foilReveal.revealCard(target);
      this._revealedCards.add(clamped);
    }
  }

  _bindControls() {
    document.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-jump-card]");
      if (jumpBtn) {
        this.jumpToCard(Number(jumpBtn.dataset.jumpCard));
        return;
      }

      const calBtn = e.target.closest(".save-cal-btn");
      if (calBtn) {
        const ev = WEDDING_CONFIG.events.find((x) => x.id === calBtn.dataset.eventId);
        if (ev) {
          downloadCalendarEvent(ev);
          const orig = calBtn.innerHTML;
          calBtn.innerHTML = "<span>✓ Date Saved</span>";
          setTimeout(() => {
            calBtn.innerHTML = orig;
          }, 1800);
        }
      }
    });

    this.prevBtn.addEventListener("click", () => {
      if (this.activeIndex > 0) {
        this.jumpToCard(this.activeIndex - 1);
      }
    });

    this.nextBtn.addEventListener("click", () => {
      if (this.nextBtn.dataset.mode === "top") {
        this.jumpToCard(0);
      } else {
        this.jumpToCard(this.activeIndex + 1);
      }
    });

    this.musicToggleBtn.addEventListener("click", () => {
      this.audio.toggleMusic();
    });

    window.addEventListener("keydown", (e) => {
      if (!this.isEnteredPalace) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        this.jumpToCard(Math.min(this.cards.length - 1, this.activeIndex + 1));
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        this.jumpToCard(Math.max(0, this.activeIndex - 1));
      }
    });

    document.getElementById("launch-fireworks-btn").addEventListener("click", () => {
      this.audio.ensureSfxReady();
      this.fireworks.triggerCelebrationBurst();
      this._showFinaleToast("✨ Warm golden skies glowing for Aaradhya & Devansh!");
    });

    document.getElementById("share-invite-btn").addEventListener("click", async () => {
      const shareData = {
        title: `${WEDDING_CONFIG.couple.brideFirst} Weds ${WEDDING_CONFIG.couple.groomFirst}`,
        text: "Step inside the Shahi Mahal to celebrate the wedding of Aaradhya & Devansh!",
        url: window.location.href,
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
          this._showFinaleToast("Invitation link copied to clipboard!");
        }
      } catch {
        this._showFinaleToast("Share this Shahi Mahal invite with your loved ones!");
      }
    });

    document.getElementById("replay-journey-btn").addEventListener("click", () => {
      this._replayGate();
    });
  }

  _replayGate() {
    this.isEnteredPalace = false;
    this.fireworks.stopAll();
    this.embers.stop();
    this.danceReveal.reset();
    this.audio.resetForReplay();
    this.stage.classList.remove("is-inside-palace");
    this.dock.classList.add("is-hidden");
    this.progressRail.classList.add("is-hidden");
    this._revealedCards.clear();
    this._setTrackIndex(0, true);
    this._setActiveCard(0);
    this.foilReveal.resetAll(this.deck);
    this.gate.resetToRoad();
  }

  _showFinaleToast(msg) {
    const toast = document.getElementById("finale-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("visible");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove("visible"), 3400);
  }

  _syncMusicUI(playing) {
    this.musicToggleBtn.classList.toggle("is-playing", playing);
    this.musicToggleBtn.setAttribute("aria-pressed", String(playing));
    this.musicStatusLabel.textContent = playing ? "Music On" : "Music Off";
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new ShahiMahalWeddingApp();
});
