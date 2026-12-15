import './touch.css';
import { quality } from '../render/Quality.js';

/**
 * Thumbs instead of keys, on a phone or a tablet. Laid out first for the iPhone Duo, open and
 * shut, either way up (about 626 × 890 and 466 × 678 points, going by its pixels at 3×); an
 * ordinary phone gets the same a size smaller.
 *
 *   left thumb   → a stick that appears under it: walk, and push it to the rim to jog
 *   RUN          → at the rim you sprint instead, until you tap it again (on a scooter it says BOOST, and does)
 *   right thumb  → drag anywhere else to look around · two fingers pinch to zoom (the wheel)
 *   the pills    → what the keys would do here (sit, play, stand up, put a drink down, pick a
 *                  floor…): one for each <kbd> the HUD is showing, the F one biggest
 *   ⋯            → the rest of the keyboard: narrator, sound, the TV, difficulty, restart
 *
 * At bocce (game/Bocce.js) the picture is the control: hold a finger on it, slide to aim, let go to throw.
 *
 * Nothing here knows what F does in front of a fridge. Every button presses its key (a keydown
 * on the page, as a keyboard would send it), so whatever listens for that key is what happens,
 * and a prompt added tomorrow has its button already. Walking and looking are the exceptions:
 * they go to Explore as numbers (explore.stick, explore.look()), since a thumb can point
 * anywhere and a key can't.
 *
 * It's only there once a finger is: from the start where the main pointer is one, otherwise
 * from the first touch, and it steps aside again for a mouse.
 */

/** Inside this much of the stick's reach nothing moves; past JOG_AT of it you jog (back under JOG_OFF, walk). */
const DEAD = 0.14;
const JOG_AT = 0.78;
const JOG_OFF = 0.62;
/** A finger's drag turns the camera this much more than the mouse's does: it has less room to move. */
const LOOK = 1.4;
/** What you're doing when the stick is there: on foot, in a chair (it gets you up), or on a scooter. */
const STICK = ['walk', 'seat', 'ride'];
/** Wheel "pixels" per pixel two fingers move apart or together. */
const PINCH = 4;
/** Keys the pills leave out: hints are off on touch, and the narrator is in the options sheet. */
const NOT_PILLS = ['H', 'C'];
/** What a pill's key is called in an event, where its name isn't a letter or a digit. */
const KEYS = { Esc: ['Escape', 'Escape'], Space: ['Space', ' '], Shift: ['ShiftLeft', 'Shift'], Enter: ['Enter', 'Enter'] };
/** Keys that are a direction show as one. */
const ARROWS = { W: '▲', S: '▼', A: '◀', D: '▶' };
/** Lines that talk about a mouse or a key, in a finger's words: the panels' hints (touch.css: [data-touch]) and the HUD's messages. */
const BY_FINGER = {
  'Move the mouse to aim': 'Hold and drag to aim',
  'Hold the button, release in the green': 'Let go in the green',
  'Click a piece, then a square': 'Tap a piece, then a square',
  'Walk back to the table and press F to play': 'Walk back to the table to play',
  'V to change view · scroll to zoom': 'Pinch to zoom',
  'Click to play again': 'Tap to play again',
  'C to bring him back': 'He’s under ⋯ if you want him back',
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class TouchControls {
  constructor(game, lobby) {
    this.game = game;
    this.lobby = lobby;
    this.on = false;
    this.mode = 'menu';
    /** The thumb on the stick: its pointer, and where the ring's centre is. */
    this.thumb = null;
    /** Fingers anywhere else on the picture: pointer id → where it last was. One looks, two pinch. */
    this.fingers = new Map();
    this.run = false;
    this._far = false;
    this._pills = new Map();
    this._shown = null;
    this._build();
    this._bind();
    game.hud.say = (text) => (this.on && BY_FINGER[text]) || text;

    const finger = matchMedia('(pointer: coarse)');
    if (finger.matches) this.enable();
    // Whichever you used last, where there's both (a laptop with a touch screen).
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') this.enable();
        else if (e.pointerType === 'mouse' && !finger.matches) this.disable();
      },
      true
    );
    const frame = () => {
      if (this.on) this.update();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  enable() {
    if (this.on) return;
    this.on = true;
    document.body.classList.add('touch');
    this.el.hidden = false;
    this._layout();
  }

  disable() {
    if (!this.on) return;
    this.on = false;
    this._letGo();
    this.fingers.clear();
    this._closeSheet();
    document.body.classList.remove('touch');
    this.el.hidden = true;
  }

  // ------------------------------------------------------------------ build

  _build() {
    const el = (this.el = document.createElement('div'));
    el.className = 'touch-ui';
    el.hidden = true;
    el.dataset.mode = this.mode;
    el.innerHTML = `
      <div class="tc-stick"><i class="tc-knob"></i></div>
      <div class="tc-coach move">Walk</div>
      <div class="tc-coach look">Drag to look</div>
      <div class="tc-actions"></div>
      <button type="button" class="tc-run" aria-pressed="false" aria-label="Run">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 13l6-6 6 6M6 19l6-6 6 6"/></svg><span>RUN</span>
      </button>
      <button type="button" class="tc-super">SUPER</button>
      <button type="button" class="tc-more" aria-label="Options" aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
      </button>
      <div class="tc-sheet" hidden>
        <div class="tc-card" role="dialog" aria-label="Options">
          <button type="button" data-key="C" data-is="narrator">Narrator <b></b></button>
          <button type="button" data-key="M" data-is="sound">Sound effects <b></b></button>
          <button type="button" data-key="T" data-is="tv">TV sound <b></b></button>
          <button type="button" data-key="Y" data-is="clip">Next TV clip</button>
          <div class="seg" data-is="level">
            <button type="button" data-key="1" data-level="easy">Easy</button>
            <button type="button" data-key="2" data-level="medium">Medium</button>
            <button type="button" data-key="3" data-level="hard">Hard</button>
          </div>
          <button type="button" data-key="G" data-is="assist">Aim assist <b></b></button>
          <button type="button" data-key="P" data-is="demo">The computer plays for me <b></b></button>
          <button type="button" data-key="R" data-is="restart">Restart the match</button>
          <button type="button" data-is="full">Full screen <b></b></button>
          <button type="button" data-is="hints">Edge hints <b></b></button>
          <div class="seg" data-is="quality" role="group" aria-label="Picture quality">
            <span>Picture</span>
            <button type="button" data-quality="low">Low</button>
            <button type="button" data-quality="auto">Auto</button>
            <button type="button" data-quality="high">High</button>
          </div>
          <p class="tc-status"></p>
          <button type="button" class="close">Close</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    this.$ = (s) => el.querySelector(s);
    this.stickEl = this.$('.tc-stick');
    this.knobEl = this.$('.tc-knob');
    this.actionsEl = this.$('.tc-actions');
    this.sheetEl = this.$('.tc-sheet');
  }

  _bind() {
    const dom = this.game.renderer.domElement;
    // The picture itself takes the thumbs (the buttons are their own elements, on top of it).
    dom.addEventListener('pointerdown', (e) => this._down(e));
    window.addEventListener('pointermove', (e) => this._move(e));
    window.addEventListener('pointerup', (e) => this._up(e));
    window.addEventListener('pointercancel', (e) => this._up(e));
    window.addEventListener('blur', () => this._letGo());
    document.addEventListener('visibilitychange', () => document.hidden && this._letGo());

    onTap(this.$('.tc-run'), () => this._setRun(!this.run));
    onTap(this.$('.tc-super'), () => this.press('E'));
    onTap(this.$('.tc-more'), () => this._openSheet());
    // (Outside the sheet's card shuts it, and the game behind it doesn't feel the finger.)
    this.sheetEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target === this.sheetEl) this._closeSheet();
    });
    onTap(this.$('.tc-sheet .close'), () => this._closeSheet());
    for (const b of this.sheetEl.querySelectorAll('[data-key]'))
      onTap(b, () => {
        this.press(b.dataset.key);
        this._readSheet();
      });
    // How rich a picture to draw (render/Quality.js): Auto is the lighter one a phone gets.
    for (const b of this.sheetEl.querySelectorAll('[data-quality]'))
      onTap(b, () => {
        this.game.setQuality(b.dataset.quality);
        this._readSheet();
      });
    // The pegs along an edge you can't walk past (world/EdgeHints.js).
    onTap(this.$('[data-is=hints]'), () => {
      this.game.edgeHints.set(!this.game.edgeHints.on);
      this._readSheet();
    });
    onTap(this.$('[data-is=full]'), () => {
      const d = document;
      const root = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d);
      else (root.requestFullscreen ?? root.webkitRequestFullscreen)?.call(root)?.catch?.(() => {});
      this._closeSheet();
    });

    // The page stays put: Safari's own pinch, and a second finger's scroll, are ours.
    for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => e.touches.length > 1 && e.cancelable && e.preventDefault(), { passive: false });

    // A phone turned round can say so before its new size is in: lay out again once it is.
    const again = () => {
      this.game._resize();
      this._layout();
    };
    window.addEventListener('resize', () => this._layout());
    window.addEventListener('orientationchange', () => setTimeout(again, 250));
    window.visualViewport?.addEventListener('resize', again);

    // Safari only lets sound start from a finger lifting. The narrator's voice is an <audio>
    // element, which needs that once for itself: wake it on the first one, before he speaks.
    const wake = () => {
      const narrator = this.game.narrator;
      if (!narrator?.audio || narrator.speaking) return; // (mid-line: the next lift will do)
      window.removeEventListener('touchend', wake, true);
      narrator.audio.load();
    };
    window.addEventListener('touchend', wake, true);
  }

  /** The stick's reach for this screen, and where it waits when no thumb's on it. */
  _layout() {
    if (!this.on) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.reach = clamp(Math.min(w, h) * 0.13, 48, 74);
    this.el.style.setProperty('--r', `${this.reach}px`);
    // (The layer's own box is the screen less its notch and rounded corners.)
    const box = this.el.getBoundingClientRect();
    const pad = clamp(Math.min(w, h) * 0.034, 12, 26) + 10;
    this.rest = { x: box.left + pad + this.reach, y: box.bottom - pad - this.reach };
    // (Under a thumb it stays where it is, and goes to the new corner when that lifts.)
    if (!this.thumb) this._draw(this.rest.x, this.rest.y, 0, 0);
  }

  // ----------------------------------------------------------------- thumbs

  /** The stick's side of the screen: the left half, below the top quarter. */
  _stickSide(x, y) {
    return x < window.innerWidth * 0.5 && y > window.innerHeight * 0.25;
  }

  _down(e) {
    if (!this.on || e.pointerType !== 'touch') return;
    const walking = STICK.includes(this.mode);
    if (walking && !this.thumb && this._stickSide(e.clientX, e.clientY)) {
      this.thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.el.classList.add('steering');
      this._steer(e.clientX, e.clientY);
      this._coached('move');
    } else this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  _move(e) {
    if (this.thumb?.id === e.pointerId) return this._steer(e.clientX, e.clientY);
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    if (this.fingers.size === 1) {
      const dx = e.clientX - f.x;
      const dy = e.clientY - f.y;
      this.game.explore.look(dx * LOOK, dy * LOOK);
      if (this.mode === 'walk' && Math.abs(dx) + Math.abs(dy) > 2) this._coached('look');
    } else if (this.fingers.size === 2) {
      // Apart zooms in, together zooms out: sent as the wheel, so the chess board zooms too.
      const other = [...this.fingers.values()].find((o) => o !== f);
      const before = Math.hypot(f.x - other.x, f.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      this.game.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: (before - after) * PINCH, bubbles: true, cancelable: true }));
    }
    f.x = e.clientX;
    f.y = e.clientY;
  }

  _up(e) {
    if (this.thumb?.id === e.pointerId) this._letGo();
    this.fingers.delete(e.pointerId);
  }

  /** The thumb's at (x, y): the knob goes with it, the ring trails behind past its reach, and Explore gets where that points. */
  _steer(x, y) {
    const t = this.thumb;
    const R = this.reach;
    let dx = x - t.x;
    let dy = y - t.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      t.x += dx * (1 - R / d);
      t.y += dy * (1 - R / d);
      dx = x - t.x;
      dy = y - t.y;
    }
    const push = Math.min(1, d / R);
    const live = push > DEAD ? (push - DEAD) / (1 - DEAD) : 0;
    const stick = this.game.explore.stick;
    stick.x = d > 0 ? (dx / d) * live : 0;
    stick.y = d > 0 ? (-dy / d) * live : 0;
    this._far = push > (this._far ? JOG_OFF : JOG_AT);
    stick.run = this._pace();
    this._draw(t.x, t.y, dx, dy);
  }

  /** What the stick asks for: 0 a walk, 1 a jog (pushed to the rim), 2 a sprint (the rim, with RUN lit). On a scooter BOOST alone is 2. */
  _pace() {
    return this.run && (this._far || this.mode === 'ride') ? 2 : this._far ? 1 : 0;
  }

  /** No thumb on the stick (or it's been taken away: you sat in the elevator): stop, and back to the corner. */
  _letGo() {
    this.thumb = null;
    this._far = false;
    Object.assign(this.game.explore.stick, { x: 0, y: 0, run: 0 });
    this.el.classList.remove('steering');
    if (this.rest) this._draw(this.rest.x, this.rest.y, 0, 0);
  }

  _draw(x, y, dx, dy) {
    this.stickEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.knobEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    this.el.classList.toggle('jog', this._far && !this.run);
    this.el.classList.toggle('sprint', this._far && this.run);
  }

  _setRun(on) {
    this.run = on;
    this.$('.tc-run').setAttribute('aria-pressed', on);
    if (this.thumb) this.game.explore.stick.run = this._pace();
    this.el.classList.toggle('jog', this._far && !on);
    this.el.classList.toggle('sprint', this._far && on);
  }

  _coached(which) {
    this.$(`.tc-coach.${which}`).classList.add('done');
  }

  // ------------------------------------------------------------------- keys

  /** Press a key by the name the HUD gives it ('F', 'Esc', '2'): down and up, as a keyboard would. */
  press(name) {
    const [code, key] = KEYS[name] ?? (/^\d$/.test(name) ? [`Digit${name}`, name] : [`Key${name.toUpperCase()}`, name.toLowerCase()]);
    for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  }

  // ----------------------------------------------------------------- update

  /** What you're doing, which decides what's on screen (touch.css: [data-mode]). */
  _mode() {
    const ex = this.game.explore;
    if (!this.lobby.el.hidden) return 'menu';
    if (ex.seats?.terminal.open) return 'terminal';
    if (!ex.active) return 'match';
    if (ex.chess?.seated) return 'chess';
    if (ex.hoops?.playing) return 'hoops';
    if (ex.cinematic) return ex.cinematic.ride ? 'ride' : ex.cinematic.bocce ? 'bocce' : 'cinematic'; // (on a scooter you keep the stick: world/Scooter.js)
    if (ex.seats?.current) return 'seat';
    return 'walk';
  }

  update() {
    const g = this.game;
    const mode = this._mode();
    if (mode !== this.mode) {
      this.mode = this.el.dataset.mode = mode;
      // The stick goes with the walking: a thumb still on it doesn't carry over.
      if (!STICK.includes(mode)) this._letGo();
      // On a scooter the run button is what makes it go faster.
      const run = this.$('.tc-run');
      run.querySelector('span').textContent = mode === 'ride' ? 'BOOST' : 'RUN';
      run.setAttribute('aria-label', mode === 'ride' ? 'Boost' : 'Run');
      if (mode === 'menu' || mode === 'terminal') this._closeSheet();
    }
    const side = g.localSide;
    this.el.classList.toggle('super', mode === 'match' && !!g.controllers[side].isHuman && g.meters[side] >= 1 && !g.armed[side]);
    this._pillsFor(mode);
    // An open sheet keeps up with what changes under it (the TV takes a moment to come on).
    if (!this.sheetEl.hidden && performance.now() > this._sheetAt + 400) this._readSheet();
  }

  /** The pills: one for each key the HUD is offering right now. */
  _pillsFor(mode) {
    const g = this.game;
    const prompt = g.hud.$('.prompt');
    const walkAway = mode === 'match' && g.canWalkAway();
    // (Only the prompt changes from frame to frame: the panels' hint lines come and go with the mode.)
    const shown = `${mode}|${walkAway}|${prompt.innerHTML}`;
    if (shown === this._shown) return;
    this._shown = shown;

    const hints = [];
    if (mode !== 'menu') {
      hints.push(...phrases(prompt));
      for (const span of g.hud.el.querySelectorAll('.chesspanel:not([hidden]) .ck span')) {
        const found = phrases(span);
        span.classList.toggle('tc-key', found.length > 0);
        const ours = BY_FINGER[span.textContent.trim()];
        if (ours) span.dataset.touch = ours;
        hints.push(...found);
      }
      const desk = document.querySelector('.terminal:not([hidden]) .help');
      if (desk) hints.push(...phrases(desk));
      if (walkAway) hints.push({ keys: ['F'], label: 'Walk away' });
    }
    // One pill a key, F first (it's the lowest, under the thumb).
    const want = new Map();
    for (const h of hints) {
      const keys = h.keys.filter((k) => !NOT_PILLS.includes(k));
      if (keys.length && !want.has(keys.join(''))) want.set(keys.join(''), { keys, label: h.label });
    }
    const order = [...want.keys()].sort((a, b) => (b === 'F') - (a === 'F'));
    for (const [id, pill] of this._pills) {
      if (want.has(id)) continue;
      pill.remove();
      this._pills.delete(id);
    }
    const first = order.includes('F') ? 'F' : order[0];
    let moved = false;
    order.forEach((id, i) => {
      const { keys, label } = want.get(id);
      let pill = this._pills.get(id);
      if (!pill) {
        pill = this._pill(keys);
        this._pills.set(id, pill);
        moved = true;
      }
      const name = pill.querySelector('span') ?? pill;
      if (pill._label !== label) name.innerHTML = pill._label = label;
      pill.classList.toggle('primary', id === first);
      moved ||= this.actionsEl.children[i] !== pill;
    });
    // (Only when the order's changed: moving a pill takes it out from under a finger.)
    if (moved) for (const id of order) this.actionsEl.appendChild(this._pills.get(id));
  }

  /** A pill for one key, or (the elevator's W and S) a label with a small button for each. */
  _pill(keys) {
    if (keys.length === 1) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tc-chip';
      onTap(b, () => this.press(keys[0]));
      return b;
    }
    const group = document.createElement('div');
    group.className = 'tc-chip group';
    group.appendChild(document.createElement('span'));
    for (const k of keys) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = ARROWS[k] ?? k;
      b.setAttribute('aria-label', k);
      onTap(b, () => this.press(k));
      group.appendChild(b);
    }
    return group;
  }

  // ------------------------------------------------------------------ sheet

  _openSheet() {
    this._letGo();
    this.fingers.clear();
    this._readSheet();
    this.sheetEl.hidden = false;
  }

  _closeSheet() {
    this.sheetEl.hidden = true;
  }

  /** What each option is set to, and which of them mean anything here. */
  _readSheet() {
    this._sheetAt = performance.now();
    const g = this.game;
    const ex = g.explore;
    const row = (is) => this.sheetEl.querySelector(`[data-is=${is}]`);
    const set = (is, on, yes = 'On', no = 'Off') => {
      const b = row(is).querySelector('b');
      b.textContent = on ? yes : no;
      b.classList.toggle('on', !!on);
    };
    const atTable = !ex.active;
    // The TV's on the office floor: on the roof and the street its keys belong to whatever's there.
    // (A phone leaves it off until it's asked for: the first press of either switches it on.)
    const asleep = !!g.tv?.asleep;
    const tv = (asleep || g.tv?.waking || !!g.tv?.items.length) && (atTable || ex.world === 'office');
    // The computer's settings are for a game against it, at the table (how good it is counts at bocce too: game/Bocce.js).
    const ai = atTable && !g.net;
    const bocce = !!ex.cinematic?.bocce && !g.net;
    set('narrator', g.narrator?.on);
    set('sound', !g.sfx.muted);
    set('tv', g.tv?.soundOn);
    row('tv').firstChild.textContent = asleep ? 'TV ' : 'TV sound ';
    set('assist', g.assist);
    set('demo', g.demo);
    set('full', document.fullscreenElement || document.webkitFullscreenElement);
    set('hints', g.edgeHints?.on);
    row('tv').hidden = !tv;
    row('clip').hidden = !tv || !g.tv.items.length;
    row('level').hidden = !(ai || bocce);
    row('demo').hidden = !ai;
    row('assist').hidden = row('restart').hidden = !atTable;
    // (The pegs are for walking about: at the table there's nothing of them to switch, and no room for the row
    // on a phone turned on its side.)
    row('hints').hidden = atTable;
    row('full').hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    for (const b of row('level').children) b.classList.toggle('on', b.dataset.level === g.difficulty);
    for (const b of row('quality').querySelectorAll('button')) b.classList.toggle('on', b.dataset.quality === quality.setting);
    // The HUD's status line (who you are online, the lag) has no corner of its own on a phone.
    this.$('.tc-status').textContent = g.hud.$('.status').textContent;
  }
}

/**
 * The keys a line of the HUD offers, and what each is for: '<kbd>F</kbd> Sit · <kbd>Q</kbd> Put
 * the can down' → F "Sit", Q "Put the can down". Phrases are split by the dots; one with no key
 * in it ("drag to look around") isn't a button.
 */
function phrases(el) {
  const out = [];
  let keys = [];
  let label = '';
  const end = () => {
    label = label.trim();
    if (keys.length) out.push({ keys, label: label.charAt(0).toUpperCase() + label.slice(1) });
    keys = [];
    label = '';
  };
  for (const node of el.childNodes) {
    if (node.nodeName === 'KBD') keys.push(node.textContent.trim());
    else if (node.nodeName === 'EM') label += `<em>${esc(node.textContent)}</em>`;
    else
      node.textContent.split('·').forEach((part, i) => {
        if (i) end();
        label += esc(part);
      });
  }
  end();
  return out;
}

/**
 * A button for a finger: it acts as the finger lifts, if it's still on the button. Not on
 * `click`, which a second finger never gets while the first is down on the stick; and not as it
 * comes down, which isn't a gesture the browser will start sound from (the TV, the narrator).
 */
function onTap(el, act) {
  let id = null;
  const done = () => {
    id = null;
    el.classList.remove('down');
  };
  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); // (the game underneath doesn't hear a button pressed)
    if (e.button > 0) return;
    id = e.pointerId;
    el.setPointerCapture?.(id);
    el.classList.add('down');
  });
  el.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    if (e.pointerId !== id) return;
    done();
    const r = el.getBoundingClientRect();
    const slop = 14;
    if (e.clientX > r.left - slop && e.clientX < r.right + slop && e.clientY > r.top - slop && e.clientY < r.bottom + slop) act(e);
  });
  el.addEventListener('pointercancel', done);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  // A switch, a keyboard or a screen reader presses it with a click that no pointer made.
  el.addEventListener('click', (e) => e.detail === 0 && e.target === el && act(e));
}
