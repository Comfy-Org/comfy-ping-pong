/**
 * The moment of dark as you go through a door: a plain sheet over the picture, 0 (clear) to 1.
 *
 * It's set a frame at a time by whoever's fading (Interiors.js), not timed by the page, so it's
 * as long in a slow frame as in a fast one and stops where it's told. Where there's no page (a
 * check run from the command line) it only keeps the number.
 */
export class Fade {
  constructor(host = typeof document === 'undefined' ? null : document.body) {
    this.host = host;
    this.level = 0;
    this.el = null;
  }

  set(level) {
    this.level = Math.min(1, Math.max(0, level));
    if (!this.host) return;
    if (!this.el) {
      if (!this.level) return;
      const el = (this.el = document.createElement('div'));
      el.className = 'interior-fade';
      // Over the picture and under everything that's written on it (the map's 5, the touch buttons' 40).
      Object.assign(el.style, { position: 'fixed', inset: '0', zIndex: '4', pointerEvents: 'none', background: '#0d0b0a', opacity: '0' });
      this.host.appendChild(el);
    }
    this.el.style.opacity = this.level.toFixed(3);
    this.el.style.display = this.level > 0.001 ? 'block' : 'none';
  }

  dispose() {
    this.el?.remove();
    this.el = null;
    this.level = 0;
  }
}
