import * as THREE from 'three';

/**
 * What has to be here before you're let loose in the office: its furniture, the players, and
 * (so nothing stops dead the first time you turn to look at it) their shaders and pictures.
 *
 * The menu's Enter button waits for this, with a count, rather than starting you off in a room
 * that's still arriving. At home that's a second or two. Over a plane's Wi-Fi it's the difference
 * between waiting once and stuttering for minutes while forty models land around you.
 */
const EXPECTED = 48; // about how many files that is, for a count that makes sense before the list is in

export class Loading {
  constructor(game) {
    this.done = false;
    this._arrived = false;
    this._loaded = 0;
    this._total = 0;
    this._best = 0;
    this._movedAt = performance.now();
    // (three's own loaders all report to this one manager.)
    const manager = THREE.DefaultLoadingManager;
    const before = manager.onProgress;
    manager.onProgress = (url, loaded, total) => {
      before?.(url, loaded, total);
      this._loaded = loaded;
      this._total = total;
      this._movedAt = performance.now();
    };
    this.ready = Promise.allSettled([game.officeReady, ...game.players.map((p) => p.ready)])
      .then(() => {
        this._arrived = true;
        this._movedAt = performance.now();
        return game.warmup.settled(8000);
      })
      .then(() => {
        this.done = true;
      });
  }

  /** 0…1, never backwards: the files are most of it, getting them ready to draw is the rest. */
  get fraction() {
    const now = this.done ? 1 : this._arrived ? 0.92 : 0.9 * Math.min(1, this._loaded / Math.max(this._total, EXPECTED));
    return (this._best = Math.max(this._best, now));
  }

  /** How long since anything last came in (ms). A long time means the connection has stalled. */
  get quietFor() {
    return performance.now() - this._movedAt;
  }
}
