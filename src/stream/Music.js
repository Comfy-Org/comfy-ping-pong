/**
 * Music under the walk (stream/Stream.js): the tracks in public/stream/music, one after another in a
 * shuffled order that never plays the same one twice running, each fading into the next. It's quiet,
 * to sit under the street's own sound, and quieter still ("ducked") while the host has the walker or
 * the host's microphone is live.
 *
 *   off         ?music=0 in the address; M on the keyboard (again to bring it back); or
 *               `"music": false` in /stream/control.json, which the page reads every few seconds, so
 *               it can be turned off and on from somewhere else with no reload
 *               (scripts/stream-music.mjs writes that file)
 *   ducked      host mode; ?mic=1; T on the keyboard; or `"mic": true` in the control file
 *   how loud    `"volume": 0.3` in the control file (0 to 1; 0.3 if it doesn't say)
 *
 * A browser won't play sound in a page nobody's touched, unless it's been told it may: the browser
 * source in OBS has, and there this starts by itself. Anywhere else it starts at the first key or
 * click (`poke`).
 *
 * Only the tracks' file names are read from tracks.json. Their titles aren't, and nothing about a
 * track is put on the screen: the one thing shown is a small "♪ AI-generated music" by the map,
 * while there's music to hear.
 */

/** How loud, of full: under the street's own sound. */
export const VOLUME = 0.3;
/** Ducked, it's this much of that. */
export const DUCK = 0.3;
/** One track fades into the next over this long (s). */
export const FADE = 4;
/** Ducking and muting take this long (s). */
const EASE = 0.6;
/** The control file is read this often (s). */
const POLL = 4;
const FOLDER = '/stream/music/';
const CONTROL = '/stream/control.json';
export const CREDIT = '♪ AI-generated music';

/**
 * The order to play `n` tracks in: all of them in a shuffled order, then all of them again in
 * another, and never the same one twice running (a new round doesn't begin with the track the last
 * one ended on).
 */
export class Shuffle {
  constructor(n, random = Math.random) {
    this.n = Math.max(0, Math.floor(n) || 0);
    this.random = random;
    this.bag = [];
    this.last = -1;
  }

  next() {
    const n = this.n;
    if (n <= 0) return -1;
    if (n === 1) return (this.last = 0);
    if (!this.bag.length) {
      const bag = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // (It's taken from the end: if that's the one just played, it goes to the front.)
      if (bag[n - 1] === this.last) [bag[0], bag[n - 1]] = [bag[n - 1], bag[0]];
      this.bag = bag;
    }
    return (this.last = this.bag.pop());
  }
}

/** The files to play, from tracks.json as it was read: plain .mp3 names only, so nothing but this folder's own files can be asked for. */
export function files(json) {
  const list = Array.isArray(json?.tracks) ? json.tracks : [];
  return [...new Set(list.map((t) => t?.file).filter((f) => typeof f === 'string' && /^[\w][\w.-]{0,80}\.mp3$/.test(f)))];
}

/** What the control file says, with anything that isn't what it should be left out: `{ music?, mic?, volume? }`. */
export function control(json) {
  const out = {};
  if (!json || typeof json !== 'object' || Array.isArray(json)) return out;
  if (typeof json.music === 'boolean') out.music = json.music;
  if (typeof json.mic === 'boolean') out.mic = json.mic;
  if (typeof json.volume === 'number' && json.volume >= 0 && json.volume <= 1) out.volume = json.volume;
  return out;
}

const clamp = (v) => Math.max(0, Math.min(1, v));

export class Music {
  /**
   * `overlay`: the stream's overlay (the credit goes in it). `on`: false if the address said ?music=0.
   * `mic`: true if it said ?mic=1.
   */
  constructor(overlay, { on = true, mic = false, random = Math.random } = {}) {
    this.random = random;
    this.muted = !on;
    this.mic = !!mic;
    this.host = false;
    this.loud = VOLUME;
    this.tracks = [];
    this.order = null;
    /** Two players: the one that's playing, and the one the next track comes in on. */
    this.players = [0, 1].map((i) => {
      const a = document.createElement('audio');
      a.className = 'so-music';
      a.preload = 'auto';
      a.hidden = true;
      a.addEventListener('ended', () => this._ended(i));
      a.addEventListener('error', () => this._broken(i));
      overlay.root.appendChild(a);
      return a;
    });
    this.credit = document.createElement('p');
    this.credit.className = 'so-credit so-tune';
    this.credit.textContent = CREDIT;
    this.credit.hidden = true;
    overlay.root.insertBefore(this.credit, overlay.black);
    this.cur = 0;
    this.part = [0, 0]; // how much of each player is let through: 1 the one playing, and between while one fades into the other
    this.level = 0; // how loud it all is just now: eased toward what it should be
    this.index = [-1, -1];
    this._fading = 0;
    this._new = [false, false];
    this._loading = null;
    this._ctl = null;
    this._poll = 0;
    this._errors = 0;
    /** For the checks. `time`: how far into the track that's playing (s). `volume`: what the player's is set to. */
    this.state = { tracks: 0, muted: this.muted, mic: this.mic, host: false, ducked: false, blocked: false, playing: false, fading: false, track: -1, file: '', time: 0, volume: 0, level: 0, loud: this.loud, plays: 0, played: [], errors: 0, credit: false, control: 0 };
    if (!this.muted) this._start();
  }

  get now() {
    return this.players[this.cur];
  }

  // ------------------------------------------------------------------ the switches

  /** Off (true), on (false), or the other. */
  mute(off = !this.muted) {
    if (this.muted === !!off) return;
    this.muted = !!off;
    if (this.muted) return;
    this._start();
    // (Turned off part way from one track into the next: both carry on.)
    if (this._fading) this._play(1 - this.cur);
  }

  /** The host's microphone is live (true), isn't (false), or the other. */
  talk(live = !this.mic) {
    this.mic = !!live;
  }

  /** A key's been pressed or the page clicked: if the browser was keeping it silent till then, it needn't now. */
  poke() {
    if (this.state.blocked && !this.muted) this._play(this.cur);
  }

  // ------------------------------------------------------------------ playing

  /** Sets it going: the list first, if it hasn't been read, then a track. */
  _start() {
    if (this.tracks.length) {
      if (this.index[this.cur] < 0) this._put(this.cur);
      return void this._play(this.cur);
    }
    this._loading ??= fetch(`${FOLDER}tracks.json`)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((json) => {
        this.tracks = files(json);
        this.order = new Shuffle(this.tracks.length, this.random);
        this.state.tracks = this.tracks.length;
        this._loading = null;
        if (this.tracks.length && !this.muted) this._start();
      });
  }

  /** The next track, on player `i` (not playing yet). */
  _put(i) {
    const n = this.order.next();
    if (n < 0) return false;
    this.index[i] = n;
    this._new[i] = true;
    const a = this.players[i];
    a.src = FOLDER + this.tracks[n];
    a.volume = 0;
    return true;
  }

  _play(i) {
    const a = this.players[i];
    if (!a.src) return;
    const done = a.play();
    done?.then(
      () => {
        this.state.blocked = false;
        this._errors = 0;
        if (i === this.cur && !this._fading) this.part[i] = 1;
        if (!this._new[i]) return;
        this._new[i] = false;
        this.state.plays++;
        this.state.played = [...this.state.played, this.index[i]].slice(-16);
      },
      (e) => {
        // (Not allowed till the page has been touched: `poke` tries again. Anything else is the file's own trouble, and its 'error' says so.)
        if (e?.name === 'NotAllowedError') this.state.blocked = true;
      },
    );
  }

  /** The next track begins under the one that's ending, and they cross. */
  _cross() {
    const next = 1 - this.cur;
    if (!this._put(next)) return;
    this.part[next] = 0;
    this._fading = FADE;
    this._play(next);
  }

  /** A track's run out. (It's usually been faded out of by then: this is for when nothing was watching, the page hidden behind another.) */
  _ended(i) {
    if (i !== this.cur || this._fading) return;
    if (!this._put(i) || this.muted) return;
    this.players[i].volume = clamp(this.level);
    this._play(i);
  }

  /** A track that can't be played is passed over. If none can, it stops trying. */
  _broken(i) {
    this.state.errors++;
    if (++this._errors > Math.max(2, this.tracks.length)) return;
    if (i === this.cur && !this._fading) {
      if (this._put(i) && !this.muted) this._play(i);
    } else if (i !== this.cur && this._fading) {
      // (The one coming in is the broken one: the one playing stays, and another is tried when it's next time.)
      this._fading = 0;
      this.part[this.cur] = 1;
      this.part[i] = 0;
    }
  }

  // ------------------------------------------------------------------ the control file

  _read() {
    fetch(CONTROL, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((json) => {
        const c = control(json);
        const was = this._ctl;
        this._ctl = c;
        this.state.control++;
        // (The first time, it can only turn the music off or the microphone on: what the address said isn't undone by a file that says nothing new.)
        if (c.music !== undefined && c.music !== was?.music && (was || c.music === false)) this.mute(!c.music);
        if (c.mic !== undefined && c.mic !== was?.mic && (was || c.mic === true)) this.talk(c.mic);
        this.loud = c.volume ?? VOLUME;
      });
  }

  // ------------------------------------------------------------------ per frame

  /** `host`: the host has the walker. */
  update(dt, host = false) {
    if ((this._poll -= dt) <= 0) {
      this._poll = POLL;
      this._read();
    }
    this.host = !!host;
    const ducked = this.host || this.mic;
    const want = this.muted ? 0 : this.loud * (ducked ? DUCK : 1);
    const step = (Math.max(this.loud, 0.05) / EASE) * dt;
    this.level += Math.max(-step, Math.min(step, want - this.level));

    const a = this.now;
    const b = this.players[1 - this.cur];
    const playing = !a.paused && !a.ended && a.readyState >= 2;
    // One into the next: a little before the end, the next comes in under it.
    const stopped = this.muted && this.level <= 0.0005;
    if (this._fading > 0 && !stopped) {
      this._fading = Math.max(0, this._fading - dt);
      const k = 1 - this._fading / FADE;
      this.part[this.cur] = Math.cos((k * Math.PI) / 2);
      this.part[1 - this.cur] = Math.sin((k * Math.PI) / 2);
      if (this._fading === 0) {
        a.pause();
        this.part[this.cur] = 0;
        this.cur = 1 - this.cur;
        this.part[this.cur] = 1;
      }
    } else if (!this._fading && playing && !this.muted && this.tracks.length > 1 && Number.isFinite(a.duration) && a.duration > FADE * 3 && a.currentTime >= a.duration - FADE) this._cross();

    // Off: once it's faded right down, it's stopped where it is. On again: it carries on from there.
    if (stopped) {
      if (!a.paused) a.pause();
      if (!b.paused) b.pause();
    }
    for (let i = 0; i < 2; i++) {
      const v = clamp(this.level * this.part[i]);
      if (Math.abs(this.players[i].volume - v) > 0.0005) this.players[i].volume = v;
    }

    const now = this.now;
    const heard = !now.paused && !now.ended && now.readyState >= 2 && this.level > 0.004;
    if (this.credit.hidden === heard) this.credit.hidden = !heard;
    const s = this.state;
    s.muted = this.muted;
    s.mic = this.mic;
    s.host = this.host;
    s.ducked = ducked;
    s.playing = !now.paused && !now.ended && now.readyState >= 2;
    s.fading = this._fading > 0;
    s.track = this.index[this.cur];
    s.file = this.tracks[this.index[this.cur]] ?? '';
    s.time = now.currentTime || 0;
    s.volume = now.volume;
    s.level = this.level;
    s.loud = this.loud;
    s.credit = heard;
  }
}
