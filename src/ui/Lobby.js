import { NetSession } from '../net/NetSession.js';
import { ROSTER, PICKS, lineupFor } from '../characters/roster.js';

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

const startKey = 'start';
/** Where you begin: up in the office on the 17th floor, or down on the street outside. */
const STARTS = { office: { name: 'The office', where: '17th floor', go: 'Enter the office' }, street: { name: 'Street level', where: 'Spear St', go: 'Start on the street' } };
export const loadStart = () => {
  try {
    const v = localStorage.getItem(startKey);
    return v in STARTS ? v : 'office';
  } catch {
    return 'office';
  }
};

/**
 * Start menu: pick your character and where you start, then walk into the office (the computer
 * is around for ping pong and chess), host an online room, or join one by code/link.
 */
export class Lobby {
  constructor(root, game) {
    this.game = game;
    this.pick = loadPick(); // a character id (see PICKS)
    this.start = loadStart(); // 'office' or 'street'
    this.el = document.createElement('div');
    this.el.className = 'lobby';
    root.appendChild(this.el);
  }

  showMenu(error = '') {
    this._show();
    this.el.innerHTML = `
      <div class="card menu">
        <h1>Matt <span>vs</span> Deep</h1>
        ${error ? `<p class="err">${error}</p>` : ''}
        <p class="label">Choose your character</p>
        <div class="chars">${PICKS.map((id) => ROSTER[id])
          .map(
            (d) => `<button type="button" class="char${d.id === this.pick ? ' on' : ''}" data-id="${d.id}" style="--c:#${d.color.toString(16).padStart(6, '0')}">
              <i><img src="/portraits/${d.id}.webp" alt="" width="84" height="84" draggable="false" /></i><b>${d.name}</b><small>${d.handedness}-handed</small></button>`
          )
          .join('')}</div>
        <p class="label">Start at</p>
        <div class="starts">${Object.entries(STARTS)
          .map(([id, s]) => `<button type="button" class="start${id === this.start ? ' on' : ''}" data-id="${id}" aria-pressed="${id === this.start}"><b>${s.name}</b><small>${s.where}</small></button>`)
          .join('')}</div>
        <button data-a="ai" class="primary">${STARTS[this.start].go}</button>
        <div style="display:flex;gap:16px;flex-wrap:wrap">
          <label class="toggle"><input type="checkbox" data-a="narr" ${this.game.narrator?.on ? 'checked' : ''}/> Narrator <kbd>C</kbd></label>
          <label class="toggle"><input type="checkbox" data-a="traffic" ${this.game.explore.trafficEnabled ? 'checked' : ''}/> Street traffic</label>
        </div>
        <button data-a="host">Host an online game</button>
        <form class="join"><input name="code" placeholder="Room code" maxlength="8" autocomplete="off" /><button>Join</button></form>
      </div>`;
    this.el.querySelectorAll('.char').forEach((b) => {
      b.onclick = () => {
        this.pick = b.dataset.id;
        try {
          localStorage.setItem(pickKey, this.pick);
        } catch {}
        this.el.querySelectorAll('.char').forEach((x) => x.classList.toggle('on', x === b));
      };
    });
    this.el.querySelectorAll('.start').forEach((b) => {
      b.onclick = () => {
        this.start = b.dataset.id;
        try {
          localStorage.setItem(startKey, this.start);
        } catch {}
        this.el.querySelectorAll('.start').forEach((x) => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', x === b);
        });
        this.el.querySelector('[data-a=ai]').textContent = STARTS[this.start].go;
      };
    });
    const traffic = this.el.querySelector('[data-a=traffic]');
    traffic.onchange = () => this.game.explore.setTrafficEnabled(traffic.checked);
    const narr = this.el.querySelector('[data-a=narr]');
    narr.onchange = () => this.game.narrator?.setOn(narr.checked, { quiet: true });
    this.el.querySelector('[data-a=ai]').onclick = () => this.playAI();
    this.el.querySelector('[data-a=host]').onclick = () => this.connect(newCode());
    this.el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const code = e.target.code.value.trim().toUpperCase();
      if (code) this.connect(code);
    };
  }

  hide() {
    this.el.hidden = true;
    this.game.warmup.hurry = false;
  }

  /** A card is over the game: a good time for it to get things ready (render/Warmup.js). */
  _show() {
    this.el.hidden = false;
    this.game.warmup.hurry = true;
  }

  /**
   * Waits for the office and its people to be here and ready to draw (game/Loading.js), with a
   * count, so you aren't walking about while they land. Straight through if they already are.
   * Resolves false if you went back to the menu instead.
   */
  _whenLoaded() {
    const loading = this.game.loading;
    if (!loading || loading.done) return Promise.resolve(true);
    this._show();
    this.el.innerHTML = `
      <div class="card loading">
        <p class="wait">Setting up the office… <b></b></p>
        <div class="bar"><i></i></div>
        <button data-a="go" class="ghost" hidden>Start anyway</button>
        <button data-a="back" class="ghost">Back</button>
      </div>`;
    const pct = this.el.querySelector('.wait b');
    const bar = this.el.querySelector('.bar i');
    const go = this.el.querySelector('[data-a=go]');
    return new Promise((resolve) => {
      const since = performance.now();
      const end = (ok) => {
        clearInterval(timer);
        resolve(ok);
      };
      const tick = () => {
        if (loading.done) return end(true);
        const f = loading.fraction;
        pct.textContent = `${Math.round(f * 100)}%`;
        bar.style.width = `${f * 100}%`;
        // A slow connection: you can go in now, and have things turn up round you as they used to.
        if (performance.now() - since > 8000) go.hidden = false;
      };
      const timer = setInterval(tick, 120);
      tick();
      go.onclick = () => end(true);
      this.el.querySelector('[data-a=back]').onclick = () => {
        end(false);
        this.showMenu();
      };
    });
  }

  /** True if the table already has your pick's two players; otherwise reloads with them. */
  _ensureLineup() {
    const want = lineupFor(this.pick);
    if (want.characters.map((c) => c.id).join(',') === this.game.lineup) return want.side;
    try {
      sessionStorage.setItem('autoEnter', '1');
    } catch {}
    location.reload();
    return null;
  }

  async playAI() {
    const side = this._ensureLineup();
    if (side === null) return;
    if (!(await this._whenLoaded())) return;
    this.hide();
    history.replaceState(null, '', location.pathname);
    const g = this.game;
    g.setDemo(false);
    g.setLocalSide(side);
    g.resetMatch();
    this._intoOffice();
  }

  /**
   * Everyone starts out walking around: in the office, where the ping-pong table is one of the
   * spots, or (your choice on the menu) down on the street, with the elevator to come up by.
   */
  _intoOffice() {
    const g = this.game;
    const you = `You're ${g.players[g.localSide].def.name}`;
    // (On a touch screen there's a stick under your left thumb: ui/TouchControls.js.)
    const touch = document.body.classList.contains('touch');
    const walk = touch ? 'Left thumb walks · right thumb looks' : 'Walk with WASD';
    const office = () => g.hud.message(you, touch ? walk : `${walk} · F at a table to play`, 3);
    if (this.start !== 'street') {
      g.explore.enter({ start: true });
      return office();
    }
    g.explore.enter({ start: 'street' });
    // The street takes a moment to put up: this stays over the office until it's there.
    this._show();
    this.el.innerHTML = '<div class="card"><p class="wait">Heading down to Spear St…</p></div>';
    g.explore
      .startOnStreet()
      // (…and until what's down there is ready to draw: the first look round isn't the time to find out.)
      .then((there) => (there ? g.warmup.settled(6000).then(() => there) : there))
      .then((there) => {
        this.hide();
        if (!there) return office();
        // (Once the street's said its name.)
        setTimeout(() => g.explore.world === 'lobby' && g.hud.message(you, `${walk} · the office is up the elevator, on 17`, 4), 1700);
      });
  }

  connect(code, tries = 0) {
    history.replaceState(null, '', `?room=${code}`);
    this._panel(`<p>Connecting to room <b>${code}</b>…</p>`);
    // Online play is Matt vs Deep for now (both ends need the same two characters).
    const net = new NetSession(code, this.pick === 'deep' ? 1 : 0);
    let started = false;
    const start = (side, sendStart) => {
      if (started) return;
      started = this._started = true;
      this.hide();
      this.game.setDemo(false);
      this.game.goOnline(net, side);
      if (sendStart) {
        net.send({ t: 'start' });
        this.game.resetMatch();
      }
      this._intoOffice();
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
    const link = `${base}${location.pathname}?room=${code}`;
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
      this.game.goOffline();
      location.search ? (location.href = location.pathname) : this.showMenu();
    };
  }
}
