/**
 * Staggered Gold-Foil Calligraphy & Card Element Reveal Controller.
 */
export class FoilReveal {
  prepareContainer(container) {
    if (!container) return;
    container.querySelectorAll("[data-foil]").forEach((el) => {
      el.classList.add("foil-ready");
      const seq = Number(el.dataset.seq || 1);
      el.style.transitionDelay = `${Math.min(seq * 45, 360)}ms`;
    });
  }

  revealCard(card, immediate = false) {
    if (!card) return;
    if (immediate) {
      card.querySelectorAll("[data-foil]").forEach((el) => {
        el.classList.add("is-revealed");
      });
      return;
    }
    requestAnimationFrame(() => {
      card.querySelectorAll("[data-foil]").forEach((el) => {
        el.classList.add("is-revealed");
      });
    });
  }

  resetAll(container) {
    if (!container) return;
    container.querySelectorAll("[data-foil]").forEach((el) => {
      el.classList.remove("is-revealed");
    });
  }
}
