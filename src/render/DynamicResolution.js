/**
 * Lowers the render resolution when the GPU can't keep up and raises it again when it can.
 * The canvas stays the same size on the page; only its pixel density changes.
 */
/** The current pixel ratio, as a uniform to share with shaders that size things in pixels (gl_PointSize). */
export const pixelRatio = { value: 1 };

const SCALES = [1, 0.85, 0.7, 0.6, 0.5]; // of the screen's own density (capped: at 2, or lower on a phone)
const SLOW_MS = 1000 / 52; // under ~52 fps: step down
const WINDOW_MS = 700; // judge this much time at once
const RETRY_MS = [6000, 60000]; // wait before trying a sharper step; doubles each time it's too slow
const GIVE_UP_MS = 30000;

export class DynamicResolution {
  /**
   * @param pixelRatio the most device pixels per point it will ever draw
   * @param floor      the fewest, when frames run slow (null: 1 on a dense screen, 0.75 on a plain one)
   */
  constructor(renderer, { pixelRatio = 2, floor = null } = {}) {
    this.renderer = renderer;
    this.cap = pixelRatio;
    this.floor = floor;
    this.level = 0;
    this._last = 0;
    this._frames = [];
    this._elapsed = 0;
    this._good = 0;
    this._retry = RETRY_MS[0];
    this._hold = 0;
    this._startMs = 0; // frame time when we began stepping down
    this._raised = false;
    this._gaveUp = 0;
    this._full = 0; // the screen density the ratios were built for
    this.refresh();
  }

  /** A new most and fewest (the quality setting changed): starts again from the sharpest. */
  configure({ pixelRatio = 2, floor = null } = {}) {
    this.cap = pixelRatio;
    this.floor = floor;
    this._full = 0; // so refresh() starts afresh even when the density comes out the same
    this.refresh();
  }

  /** Call on resize too: the window may have moved to a screen with a different density. */
  refresh() {
    const full = Math.min(window.devicePixelRatio, this.cap);
    if (full !== this._full) {
      // A new screen: judge it afresh from full density, with nothing left over from the old one
      // (no hold, samples, starting speed or retry backoff).
      this._full = full;
      this.level = 0;
      this._restart();
      this._good = 0;
      this._retry = RETRY_MS[0];
      this._hold = 0;
      this._startMs = 0;
      this._raised = false;
      this._gaveUp = 0;
    }
    // Unless given a floor: never below 1 on dense screens, nor below 0.75 otherwise.
    // Full density itself always survives.
    const floor = Math.min(full, this.floor ?? (full > 1 ? 1 : 0.75));
    this.ratios = SCALES.map((s) => full * s).filter((r) => r >= floor - 1e-6);
    this._set(Math.max(0, Math.min(this.level, this.ratios.length - 1)));
  }

  get ratio() {
    return this.ratios[this.level];
  }

  /** Per frame, before rendering (resizing clears the canvas). */
  update(now = performance.now()) {
    const ms = now - this._last;
    this._last = now;
    if (ms > 500) return this._restart(); // hidden tab, or still loading
    this._frames.push(ms);
    this._elapsed += ms;
    this._hold = Math.max(0, this._hold - ms);
    if (this._elapsed < WINDOW_MS) return;
    // The median ignores one-off hitches (shader compiles, garbage collection).
    const median = this._frames.sort((a, b) => a - b)[this._frames.length >> 1];
    const span = this._elapsed;
    this._restart();
    if (this._hold > 0) return;

    const last = this.ratios.length - 1;
    if (median > SLOW_MS) {
      this._good = 0;
      if (this._raised) this._retry = Math.min(this._retry * 2, RETRY_MS[1]);
      this._raised = false;
      if (this.level === 0) this._startMs = median;
      if (this.level < last) this._set(Math.min(last, this.level + (median > 2 * SLOW_MS ? 2 : 1)));
      else if (this._startMs && median > this._startMs * 0.9) {
        // Pixels aren't the problem (a 30 Hz screen, a busy CPU): don't stay blurry for nothing.
        this._set(0);
        // (A phone that's saving its battery draws 30 frames a second whatever it's given: each
        // time that turns out to be so again, it's longer before the next look.)
        this._hold = GIVE_UP_MS * (this.floor === null ? 1 : 2 ** Math.min(this._gaveUp++, 4));
      }
      return;
    }
    this._good += span;
    if (this.level > 0 && this._good >= this._retry) {
      this._good = 0;
      this._raised = true;
      this._set(this.level - 1);
    }
  }

  _restart() {
    this._frames.length = 0;
    this._elapsed = 0;
  }

  _set(level) {
    this.level = level;
    pixelRatio.value = this.ratio;
    if (this.renderer.getPixelRatio() !== this.ratio) this.renderer.setPixelRatio(this.ratio);
  }
}
