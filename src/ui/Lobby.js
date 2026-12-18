import './lobby.css';
import { NetSession } from '../net/NetSession.js';
import { ROSTER, PICKS } from '../characters/roster.js';
import { PLACES, loadStart, saveStart } from '../game/Places.js';
import { city, home, query } from '../cities/index.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const pickKey = 'character';
/** The character id you picked last time (older saves stored a side: '0' Matt, '1' Deep). */
export const loadPick = () => {
  try {
    const v = localStorage.getItem(pickKey);
    if (v === '1') return 'deep';
    return PICKS.includes(v) ? v : 'matt';
  } catch {
    return 'matt';
  }
};
export { loadStart };

/** The narrator's switch, as audio/Narrator.js keeps it (he isn't fetched until the game is). */
const narrator = {
  get on() {
    try {
      return localStorage.getItem('narrator') === '1';
    } catch {
      return false;
    }
  },
  set on(v) {
    try {
      localStorage.setItem('narrator', v ? '1' : '0');
    } catch {}
  },
};

/** How much of the count is the game's code arriving (the rest is the place: game/Loading.js). */
const CODE = 0.06;

/**
 * The start screen. It's the first thing there is, and all there is until you've chosen: your
 * character, and where you begin (game/Places.js). No 3D and no world are behind it; the game's
 * own code isn't even on the page. Pressing the button fetches the code (boot.js) and then that
 * one place, behind a card with a count, and you're let in when it's ready to walk about in.
 * It's also where an online room is hosted or joined (by code or link): the same, then a wait for
 * the other player.
 */
export class Lobby {
  constructor(root) {
    /** Made once you've said where to begin (boot.js). */
    this.game = null;
    this.pick = loadPick(); // a character id (see PICKS)
    this.start = loadStart(); // a place (see PLACES)
    this.el = document.createElement('div');
    this.el.className = 'lobby';
    root.appendChild(this.el);
    /** What you last pressed with here, a finger or a mouse. (The touch controls aren't fetched yet to see it: boot.js tells them.) */
    this.pointer = null;
    window.addEventListener('pointerdown', (e) => (this.pointer = e.pointerType), true);
  }

  showMenu(error = '') {
    // (With a game already made for a room that then couldn't be joined: the menu is a fresh page, with nothing behind it.)
    if (this.game) {
      try {
        sessionStorage.setItem('notice', error);
      } catch {}
      location.href = home();
      return;
    }
    this._show();
    this.el.innerHTML = `
      <div class="card menu">
        <h1>Matt <span>vs</span> Deep</h1>
        ${city.id === 'sf' ? '' : `<p class="label city">${city.title}</p>`}
        ${error ? `<p class="err">${error}</p>` : ''}
        <div class="part who">
          <p class="label">Choose your character</p>
          <div class="chars">${PICKS.map((id) => ROSTER[id])
            .map(
              (d) => `<button type="button" class="char${d.id === this.pick ? ' on' : ''}" data-id="${d.id}" aria-pressed="${d.id === this.pick}" style="--c:#${d.color.toString(16).padStart(6, '0')}">
                <i><img src="/portraits/${d.id}.webp" alt="" width="84" height="84" draggable="false" /></i><b>${d.name}</b><small>${d.handedness}-handed</small></button>`
            )
            .join('')}</div>
        </div>
        <div class="part where">
          <p class="label">Start at</p>
          <div class="starts">${Object.entries(PLACES)
            .map(([id, s]) => `<button type="button" class="start${id === this.start ? ' on' : ''}" data-id="${id}" aria-pressed="${id === this.start}"><b>${s.name}</b><small>${s.where}</small></button>`)
            .join('')}</div>
          <button data-a="ai" class="primary">${PLACES[this.start].go}</button>
        </div>
        ${
          // (The narrator calls the match, and a room is for playing one: both want the office's table.)
          city.office
            ? `<div class="part more">
          <label class="toggle"><input type="checkbox" data-a="narr" ${narrator.on ? 'checked' : ''}/> Narrator <kbd>C</kbd></label>
          <button data-a="host">Host an online game</button>
          <form class="join"><input name="code" placeholder="Room code" maxlength="8" autocomplete="off" /><button>Join</button></form>
        </div>`
            : ''
        }
      </div>`;
    this.el.querySelectorAll('.char').forEach((b) => {
      b.onclick = () => {
        this.pick = b.dataset.id;
        try {
          localStorage.setItem(pickKey, this.pick);
        } catch {}
        this.el.querySelectorAll('.char').forEach((x) => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', x === b);
        });
      };
    });
    this.el.querySelectorAll('.start').forEach((b) => {
      b.onclick = () => {
        this.start = b.dataset.id;
        saveStart(this.start);
        this.el.querySelectorAll('.start').forEach((x) => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', x === b);
        });
        this.el.querySelector('[data-a=ai]').textContent = PLACES[this.start].go;
      };
    });
    this.el.querySelector('[data-a=ai]').onclick = () => this.playAI();
    if (city.office) {
      const narr = this.el.querySelector('[data-a=narr]');
      narr.onchange = () => (narrator.on = narr.checked);
      this.el.querySelector('[data-a=host]').onclick = () => this.connect(newCode());
      this.el.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        const code = e.target.code.value.trim().toUpperCase();
        if (code) this.connect(code);
      };
    }
    this._fetchCode();
  }

  hide() {
    this.el.hidden = true;
    if (this.game) this.game.warmup.hurry = false;
  }

  /** A card is up: where there's a game under it, a good time for it to get things ready (render/Warmup.js). */
  _show() {
    this.el.hidden = false;
    if (this.game) this.game.warmup.hurry = true;
  }

  // ------------------------------------------------------------------ loading

  /**
   * The game's code, fetched once. Asked for a moment after the menu's first drawn, while you're
   * reading it: only the code, which every place needs. It makes nothing (no picture, no world)
   * until boot() is called with where you've chosen.
   */
  _fetchCode() {
    if (this._code || this._asked) return;
    this._asked = true;
    const go = () => this._codeNow().catch(() => {});
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 });
    else setTimeout(go, 400);
  }

  _codeNow() {
    // (A city that brings its own scene has it fetched alongside, and handed to boot(): cities/index.js. San Francisco's is the game's own.)
    this._code ??= city.world ? Promise.all([import('../boot.js'), city.world()]).then(([code, world]) => ({ boot: (how) => code.boot({ ...how, world }) })) : import('../boot.js');
    // (A dropped connection: asked for again the next time, not remembered as failed.)
    this._code.catch(() => (this._code = null));
    return this._code;
  }

  /**
   * The card with the count. It stays up through all of it (the code, the place's files, building it,
   * getting it ready to draw); `this._count.stop()` takes its timer away.
   */
  _counting() {
    if (this._count) return;
    this._show();
    const place = PLACES[this.start];
    const what = this.streaming ? (this.resuming ? 'Picking the walk back up' : (city.streamLoading ?? 'Setting out from the lobby')) : place.loading;
    this.el.innerHTML = `
      <div class="card loading" role="status" aria-live="polite">
        <p class="wait"><span class="what">${what}…</span> <b>0%</b></p>
        <div class="bar" role="progressbar" aria-label="${what}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        <p class="hint"></p>
        <button data-a="back" class="ghost"${this.streaming ? ' hidden' : ''}>Back</button>
      </div>`;
    const pct = this.el.querySelector('.wait b');
    const bar = this.el.querySelector('.bar');
    const hint = this.el.querySelector('.hint');
    const since = performance.now();
    let shown = 0;
    const tick = () => {
      const loading = this.game?.loading;
      // (Until the code's here there's nothing to ask: it creeps, to show it's alive.)
      const f = loading ? CODE + (1 - CODE) * loading.fraction : CODE * Math.min(0.9, (performance.now() - since) / 3000);
      shown = Math.max(shown, f);
      const n = Math.min(100, Math.round(shown * 100));
      pct.textContent = `${n}%`;
      bar.setAttribute('aria-valuenow', n);
      bar.firstElementChild.style.width = `${shown * 100}%`;
      // Nothing's arrived for a while: say so, rather than sit there looking stuck.
      const quiet = loading ? loading.quietFor : performance.now() - since;
      hint.textContent = quiet > 8000 && (!loading || loading.fetching) ? 'Still fetching it: the connection is slow.' : '';
    };
    const timer = setInterval(tick, 100);
    tick();
    this._count = { stop: () => (clearInterval(timer), (this._count = null)), tick };
    // Back is a fresh start screen: whatever was half-built goes with the page.
    this.el.querySelector('[data-a=back]').onclick = () => {
      this._count?.stop();
      this._gone = true;
      location.href = home();
    };
  }

  /**
   * Fetches the game's code and makes the game for where you've chosen, then waits for that place to be
   * there and built (game/Loading.js: prepare). The count is on screen throughout. Resolves with the game.
   */
  async _prepare({ online = false } = {}) {
    this._counting();
    try {
      if (!this.game) {
        const { boot } = await this._codeNow();
        if (this._gone) return null;
        this.game = boot({ lobby: this, pick: this.pick, start: this.start, online, stream: !!this.streaming });
      }
      await this.game.loading.prepare();
    } catch (e) {
      console.error('[start]', e);
      this._count?.stop();
      this.game ? this._failed() : this.showMenu('Couldn’t fetch the game. Check the connection and try again.');
      return null;
    }
    return this._gone ? null : this.game;
  }

  /** The game was made but its place couldn't be: nothing to go on with, so the page starts again. */
  _failed() {
    this._show();
    this.el.innerHTML = '<div class="card"><p class="err">Something went wrong setting that up.</p><button data-a="back" class="primary">Start again</button></div>';
    this.el.querySelector('[data-a=back]').onclick = () => (location.href = home());
  }

  /**
   * Puts you in the place (game/Loading.js: arrive), and when it's ready to be looked at takes the
   * card away and hands you the controls. Not before: until then nothing you press moves anything.
   */
  async _begin() {
    const g = this.game;
    this._counting();
    try {
      await g.loading.arrive();
    } catch (e) {
      console.error('[start]', e);
      this._count?.stop();
      return this._failed();
    }
    this._count?.tick();
    this._count?.stop();
    this.hide();
    g.begin();
    if (!this.streaming) this._welcome();
  }

  /** You're in: who you are and how to walk, once the place has said its name. */
  _welcome() {
    const g = this.game;
    const you = `You're ${g.players[g.localSide].def.name}`;
    // (On a touch screen there's a stick under your left thumb: ui/TouchControls.js.)
    const touch = document.body.classList.contains('touch');
    const walk = touch ? 'Left thumb walks · right thumb looks' : 'Walk with WASD';
    const place = g.explore.world === 'lobby' ? g.place : (PLACES.office ?? g.place); // (the office, if the street couldn't be put up)
    if (place.world === 'office') return g.hud.message(you, touch ? walk : `${walk} · F at a table to play`, 3);
    const tip = place.tip ? `${walk} · ${place.tip}` : walk;
    setTimeout(() => g.explore.world === 'lobby' && g.hud.message(you, tip, 4), 1700);
  }

  async playAI() {
    if (this._busy) return;
    this._busy = true;
    const g = await this._prepare();
    if (!g) return void (this._busy = false);
    history.replaceState(null, '', home());
    await this._begin();
  }

  // ------------------------------------------------------------------ stream

  /**
   * Stream mode (?stream=1): there's no start screen. The game's fetched and begun on Spear St, as
   * if that had been chosen (the street and nothing else, with the office left for the elevator),
   * and the stream's own code walks the character from there on (stream/Stream.js). Nothing's
   * remembered from it: what you picked for yourself the last time you played is as you left it.
   * `as`: whose walk it is (a character id). If it can't be set going, the page tries again shortly.
   * `brb`: what the address says of the update screen ('1', '0' or nothing: stream/Brb.js).
   */
  async stream({ as = '', brisk = false, from = '', host = false, brb = null } = {}) {
    if (this._busy) return;
    this._busy = true;
    this.streaming = true;
    // (Loaded again part way round, it carries on from where it was: stream/Stream.js keeps the stop.)
    this.resuming = !from && (() => {
      try {
        return Date.now() - JSON.parse(localStorage.getItem(city.id === 'sf' ? 'stream-walk' : `stream-walk:${city.id}`)).time < 30 * 60e3;
      } catch {
        return false;
      }
    })();
    this.start = city.streamStart;
    this.pick = PICKS.includes(as) ? as : 'matt';
    const again = (e) => {
      console.error('[stream]', e);
      this._count?.stop();
      this._show();
      this.el.innerHTML = '<div class="card"><p class="wait">Back in a moment…</p></div>';
      setTimeout(() => location.reload(), 20000);
    };
    try {
      const code = import('../stream/Stream.js');
      code.catch(() => {}); // (waited for below)
      // The update screen, before anything else is put on the page: if it's on, it's up at once, and the loading card comes behind it.
      await this._updating(brb, brisk);
      // (The stream doesn't show a building's number: the street's signs are painted without one. Before any of it is built.)
      (await import('../stream/Discreet.js')).hush();
      const g = await this._prepare();
      if (!g) return again(new Error('the game could not be set up'));
      const { Stream } = await code;
      const stream = (g.stream = window.stream = new Stream(g, { brisk, from, host }));
      await this._begin();
      stream.begin();
    } catch (e) {
      again(e);
    }
  }

  /**
   * The stream's update screen ("Updating San Francisco. Be right back": stream/Brb.js), set going and
   * its first reading waited for. It's off unless a file or the address says otherwise. If it can't
   * be had, the stream goes on without it.
   */
  async _updating(asked, brisk) {
    try {
      const { Brb, forcedBy } = await import('../stream/Brb.js');
      this.brb = window.brb = new Brb({ force: forcedBy(asked), brisk });
      await this.brb.ready;
    } catch (e) {
      console.error('[stream] no update screen:', e);
    }
  }

  // ------------------------------------------------------------------ online

  /**
   * Host or join the room `code`. The game is fetched and its place put up first, so that by the time
   * the two of you are introduced both are ready to go: from there it's as it always was.
   */
  async connect(code, tries = 0) {
    // (A room is for a match, and a match wants the office's table: a city with no office has its start screen, and that's all.)
    if (!city.office) return this.showMenu();
    history.replaceState(null, '', query(`room=${code}`));
    if (!this.game?.loading.prepared) {
      if (this._busy) return;
      this._busy = true;
      const g = await this._prepare({ online: true });
      this._busy = false;
      if (!g) return;
      this._count?.stop();
    }
    this._panel(`<p>Connecting to room <b>${code}</b>…</p>`);
    // Online play is Matt vs Deep for now (both ends need the same two characters).
    const net = new NetSession(code, this.pick === 'deep' ? 1 : 0);
    let started = false;
    const start = (side, sendStart) => {
      if (started) return;
      started = this._started = true;
      this.game.goOnline(net, side);
      if (sendStart) {
        net.send({ t: 'start' });
        this.game.resetMatch();
      }
      this._begin();
    };
    net.on('welcome', (m) => {
      if (m.peer) start(m.side, false); // opponent is already waiting; they'll send 'start'
      else this._waiting(code, m.side);
    });
    net.on('peer-joined', () => !started && start(net.side, true));
    // Right after a reload the old connection can still hold our seat for a moment: retry.
    net.on('full', () => (tries < 4 ? setTimeout(() => this.connect(code, tries + 1), 800) : this.showMenu(`Room ${code} already has two players.`)));
    net.on('close', () => !started && !net.full && this.showMenu(`Couldn't connect to room ${code}.`));
    net.on('full', () => (net.full = true));
  }

  async _waiting(code, side) {
    const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
    // On localhost, prefer the tailnet address (if `npm run tailnet` is on) so the link works remotely.
    let base = location.origin;
    let shared = !local;
    if (local) {
      try {
        const { origin } = await (await fetch('/__share-origin')).json();
        if (origin) [base, shared] = [origin, true];
      } catch {}
    }
    if (this._started) return; // they joined while we looked up the link
    const link = `${base}${location.pathname}${query(`room=${code}`)}`;
    const you = this.game.players[side].def.name;
    this._panel(`
      <p>Room <b class="code">${code}</b> · you'll play as ${you}</p>
      <div class="link"><input readonly value="${link}" /><button data-a="copy">Copy</button></div>
      <p class="hint">${
        shared
          ? base.endsWith('.ts.net') || base.includes('.ts.net:') ? 'Tailnet link: your opponent needs to be on your Tailscale network.' : ''
          : 'This link only works on this computer. Run <code>npm run tailnet</code> to get a link that works on your Tailscale network.'
      }</p>
      <p class="wait">Waiting for your opponent…</p>`);
    this.el.querySelector('[data-a=copy]').onclick = (e) => {
      navigator.clipboard?.writeText(link);
      e.target.textContent = 'Copied';
    };
  }

  _panel(html) {
    this._show();
    this.el.innerHTML = `<div class="card">${html}<button data-a="back" class="ghost">Back</button></div>`;
    this.el.querySelector('[data-a=back]').onclick = () => {
      this.game?.goOffline();
      // (A game's been made for the room: the menu is a fresh page, with nothing behind it.)
      location.search || this.game ? (location.href = home()) : this.showMenu();
    };
  }
}
