/**
 * The map in the corner of the walk (stream/Stream.js): a round inset with north at the top, the
 * walker an arrow in the middle of it, and the street going by underneath, the way a driving game
 * shows you where you are.
 *
 * Nothing on it is drawn by hand. The ground is the game's own: the rectangles a walker's centre
 * keeps to and the boxes it's pushed out of (world/Explore.js: the lists stream/Nav.js finds the
 * way from). So what's light on the map is exactly what can be walked on: the lobby, the sidewalks
 * of Spear and Howard, the bocce courts, the Ferry Building's hall, every pier up to Pier 39. And
 * it's right the day after the street's been built on. The roadways of Spear and Howard are the
 * ground that's a curb lower (`road`). The line is the way round the tour as Nav found it, and the
 * dots are the tour's stops, by the plain names stream/Tour.js gives them.
 *
 * The ground is drawn once for a stretch of street and kept (a canvas twice the map's width); each
 * frame that's laid down where the walker has got to, and the way, the stops and the arrow are
 * drawn over it. It's drawn afresh when the walker nears its edge: every hundred metres or so.
 */

/** North, in the street's frame: the frame is the real one turned this far (world/Lobby.js: BEARING). */
const NORTH = (44 * Math.PI) / 180;
const COS = Math.cos(NORTH);
const SIN = Math.sin(NORTH);
/** How much of the street the map shows, across (m). */
const SPAN = 150;
/** The map's width on the page, rim and all, in the overlay's units (stream.css: .so-map). What's drawn in it is sized from this. */
const UNITS = 15.6;
/** The ground's lists are sorted into squares this size (m), so a stretch of street is a handful of them. */
const CELL = 48;
/** A walker's own radius (world/Explore.js): the floor is that much wider than where its centre can go. */
const R = 0.26;
/** The roadway's found a few rows of this a frame (m). */
const ROAD = 1;

/** The street's [x, z] on the map, in metres: x to the east, y to the south. */
const east = (x, z) => x * COS - z * SIN;
const south = (x, z) => x * SIN + z * COS;

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent?.appendChild(e);
  return e;
};
const same = (a, b) => !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;

/** A list of boxes ({ minX, maxX, minZ, maxZ }), each `pad` wider all round, sorted by where it is: { cells, big }. */
function sorted(list, pad) {
  const cells = new Map();
  const big = [];
  for (const r of list) {
    const box = [r.minX - pad, r.minZ - pad, r.maxX - r.minX + 2 * pad, r.maxZ - r.minZ + 2 * pad];
    if (!(box[2] > 0 && box[3] > 0)) continue;
    if (box[2] > CELL || box[3] > CELL) {
      big.push(box);
      continue;
    }
    const key = `${Math.floor((box[0] + box[2] / 2) / CELL)},${Math.floor((box[1] + box[3] / 2) / CELL)}`;
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = []));
    cell.push(box);
  }
  return { cells, big };
}

/** Every box of a sorted list within `reach` of [x, z], as one shape (so two that meet leave no seam between them). */
function fill(g, { cells, big }, x, z, reach, colour) {
  g.beginPath();
  for (const b of big) g.rect(b[0], b[1], b[2], b[3]);
  for (let i = Math.floor((x - reach) / CELL) - 1; i <= Math.floor((x + reach) / CELL) + 1; i++)
    for (let j = Math.floor((z - reach) / CELL) - 1; j <= Math.floor((z + reach) / CELL) + 1; j++) {
      const cell = cells.get(`${i},${j}`);
      if (cell) for (const b of cell) g.rect(b[0], b[1], b[2], b[3]);
    }
  g.fillStyle = colour;
  g.fill();
}

export class Minimap {
  /**
   * `overlay`: the stream's overlay (the map goes in it, under the cut to black, so it goes dark with the walk).
   * `explore`: the game's Explore, for the ground. `stops`: the tour.
   * `road`: `{ is(x, z), minX, maxX, minZ, maxZ }`, where the ground that can be walked on is roadway, and the box that's all in.
   */
  constructor(overlay, { explore, stops, road = null }) {
    this.ex = explore;
    this.stops = stops;
    this.road = road;
    this.root = overlay.root;
    this.el = el('div', 'so-map');
    this.el.hidden = true;
    overlay.root.insertBefore(this.el, overlay.black);
    this.canvas = el('canvas', '', this.el);
    el('b', 'so-north', this.el).textContent = 'N';
    this.g = this.canvas.getContext('2d');
    this.kept = document.createElement('canvas');
    this.k = this.kept.getContext('2d');
    /** The way to each stop from the one before it: { from, to, path, box }, by the stop's place in the tour. */
    this.legs = new Map();
    /** For the checks, and anyone looking from the console. `heading`: the arrow's, as a compass has it (0 north, 90 east). */
    this.state = { shown: false, x: 0, z: 0, heading: 0, labels: [], target: '', legs: 0, span: SPAN, north: 'up', drawn: 0, kept: 0 };
    this._stamp = [];
    this._size = 0;
    this._keptAt = null;
    this._widths = new Map();
    this._roads = null;
    this._row = null;
    this._looked = 0;
  }

  // ------------------------------------------------------------------ the way round

  /** Has the map the way to stop `i`, between these two places? */
  has(i, from, to) {
    const leg = this.legs.get(i);
    return !!leg && same(leg.from, from) && same(leg.to, to);
  }

  /** The way to stop `i`: the points to walk through, from `from` to `to` ([x, z] each). */
  way(i, from, to, path) {
    const xs = path.map((p) => p[0]);
    const zs = path.map((p) => p[1]);
    this.legs.set(i, { from, to, path, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] });
    this.state.legs = this.legs.size;
  }

  // ------------------------------------------------------------------ the ground

  /** Explore's lists as they are now (they grow as the street's built): sorted again if they've changed. */
  _fresh() {
    const { rects, colliders } = this.ex;
    const s = this._stamp;
    if (s[0] === rects && s[1] === rects.length && s[2] === colliders && s[3] === colliders.length) return;
    this._stamp = [rects, rects.length, colliders, colliders.length];
    this._floor = sorted(rects, R);
    // (Not the blocks that stand in for whole buildings across the street, or a door that opens as you come up to it.)
    this._solid = sorted(colliders.filter((c) => c.name !== 'building' && c.name !== 'door' && c.maxX - c.minX < 60 && c.maxZ - c.minZ < 60), 0);
    this._keptAt = null;
    this._roads = null;
    this._row = this.road ? { z: this.road.minZ, open: new Map(), out: [] } : null;
  }

  /** The roadway, found a few rows a frame: rows of the ground a curb down, joined into boxes. Done, `_roads` is the list. */
  _survey(rows = 12) {
    const w = this._row;
    if (!w) return;
    const { is, minX, maxX, maxZ } = this.road;
    for (let n = 0; n < rows && w.z < maxZ; n++, w.z += ROAD) {
      const runs = new Map();
      let from = null;
      for (let x = minX; x <= maxX; x += ROAD) {
        const on = x < maxX && is(x + ROAD / 2, w.z + ROAD / 2);
        if (on && from === null) from = x;
        if (!on && from !== null) {
          runs.set(`${from},${x - from}`, [from, w.z, x - from, ROAD]);
          from = null;
        }
      }
      // (A run that's the same as the row before's is one taller box, not another.)
      for (const [key, box] of w.open) {
        if (runs.has(key)) {
          box[3] += ROAD;
          runs.set(key, box);
        } else w.out.push(box);
      }
      w.open = runs;
    }
    if (w.z < maxZ) return;
    this._roads = { cells: new Map(), big: [...w.out, ...w.open.values()] };
    this._row = null;
    this._keptAt = null;
  }

  /** The ground round [x, z], drawn and kept: what can be walked on, the roadway in it, and what stands on it. */
  _keep(x, z) {
    const n = this._size * 2;
    if (this.kept.width !== n) this.kept.width = this.kept.height = n;
    const k = this.k;
    const s = this._scale;
    const mx = east(x, z);
    const my = south(x, z);
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.clearRect(0, 0, n, n);
    k.setTransform(s * COS, s * SIN, -s * SIN, s * COS, n / 2 - s * mx, n / 2 - s * my);
    const reach = SPAN * Math.SQRT2;
    k.globalCompositeOperation = 'source-over';
    fill(k, this._floor, x, z, reach, this.c.ground);
    // (Only where there's ground: a roadway nobody can walk on isn't on the map at all.)
    k.globalCompositeOperation = 'source-atop';
    if (this._roads) fill(k, this._roads, x, z, reach, this.c.road);
    fill(k, this._solid, x, z, reach, this.c.solid);
    k.globalCompositeOperation = 'source-over';
    this._keptAt = [mx, my];
    this.state.kept++;
  }

  // ------------------------------------------------------------------ per frame

  /** The map's size on the page, and so everything's in it. (Looked at now and then: a window can be resized.) */
  _measure() {
    const wide = this.el.offsetWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.round(this.canvas.clientWidth * dpr);
    if (!wide || !size) return false;
    if (size === this._size) return true;
    this._size = size;
    this.canvas.width = this.canvas.height = size;
    this._u = (wide / UNITS) * dpr;
    this._scale = size / SPAN;
    this._keptAt = null;
    this._widths.clear();
    const css = getComputedStyle(this.root);
    const v = (name, or) => css.getPropertyValue(name).trim() || or;
    this.c = { ground: v('--ground', '#5b7378'), road: v('--road', '#354c52'), solid: v('--solid', '#1f353c'), fog: v('--fog', '#f2f4ef'), mist: v('--mist', '#c3d0cb'), orange: v('--orange', '#c0362c'), ink: `rgb(${v('--ink', '14, 34, 41')})`, sign: v('--sign', 'sans-serif') };
    return true;
  }

  /**
   * Draws it. `at`: where the walker is and which way it's facing ({ x, z, yaw }: yaw as Explore has
   * it, 0 along +z), the stop it's walking to (`index`), and where a stop is (`spot(i)`: [x, z]).
   * Without `at`, or with `shown` false, there's no map.
   */
  update(at, shown = true) {
    const on = !!at && shown;
    if (this.el.hidden === on) this.el.hidden = !on;
    this.state.shown = on;
    if (!on) return;
    if ((this._looked -= 1) <= 0 || !this._size) {
      this._looked = 30;
      if (!this._measure()) return;
    }
    this._fresh();
    this._survey();
    const g = this.g;
    const n = this._size;
    const s = this._scale;
    const u = this._u;
    const half = n / 2;
    const mx = east(at.x, at.z);
    const my = south(at.x, at.z);
    if (!this._keptAt || Math.max(Math.abs(mx - this._keptAt[0]), Math.abs(my - this._keptAt[1])) > SPAN * 0.45) this._keep(at.x, at.z);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, n, n);
    g.drawImage(this.kept, half - n + (this._keptAt[0] - mx) * s, half - n + (this._keptAt[1] - my) * s);

    // The way round: all of it faintly, and the stretch being walked a little less so.
    g.setTransform(s * COS, s * SIN, -s * SIN, s * COS, half - s * mx, half - s * my);
    g.lineJoin = g.lineCap = 'round';
    const reach = SPAN * 0.75;
    const trace = (path) => {
      g.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) g.lineTo(path[i][0], path[i][1]);
    };
    g.beginPath();
    for (const [i, leg] of this.legs) {
      const [x0, x1, z0, z1] = leg.box;
      if (i !== at.index && at.x > x0 - reach && at.x < x1 + reach && at.z > z0 - reach && at.z < z1 + reach) trace(leg.path);
    }
    g.globalAlpha = 0.4;
    g.strokeStyle = this.c.fog;
    g.lineWidth = (0.17 * u) / s;
    g.stroke();
    const now = this.legs.get(at.index);
    if (now) {
      g.beginPath();
      trace(now.path);
      g.globalAlpha = 0.85;
      g.lineWidth = (0.2 * u) / s;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);

    this._stops(at, mx, my);

    // The walker: an arrow, pointing the way it's facing.
    const turn = Math.PI - at.yaw + NORTH;
    g.translate(half, half);
    g.rotate(turn);
    g.beginPath();
    g.moveTo(0, -0.66 * u);
    g.lineTo(0.46 * u, 0.5 * u);
    g.lineTo(0, 0.23 * u);
    g.lineTo(-0.46 * u, 0.5 * u);
    g.closePath();
    g.shadowColor = 'rgba(3, 10, 13, 0.75)';
    g.shadowBlur = 0.5 * u;
    g.fillStyle = this.c.fog;
    g.fill();
    g.shadowBlur = 0;
    g.lineWidth = 0.13 * u;
    g.strokeStyle = this.c.ink;
    g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);

    const st = this.state;
    st.x = at.x;
    st.z = at.z;
    st.heading = (((turn * 180) / Math.PI) % 360 + 360) % 360;
    st.drawn++;
  }

  /** The tour's stops that are on the map, as dots with their names; the one being walked to in orange, at the rim if it's further off than the map shows. */
  _stops(at, mx, my) {
    const g = this.g;
    const s = this._scale;
    const u = this._u;
    const half = this._size / 2;
    const rim = half - 0.95 * u;
    const marks = [];
    for (let i = 0; i < this.stops.length; i++) {
      const stop = this.stops[i];
      const target = i === at.index;
      if (!stop.name && !target) continue;
      const [x, z] = at.spot(i);
      let px = half + (east(x, z) - mx) * s;
      let py = half + (south(x, z) - my) * s;
      const d = Math.hypot(px - half, py - half);
      if (d > rim) {
        if (!target) continue;
        px = half + ((px - half) * rim) / d;
        py = half + ((py - half) * rim) / d;
      }
      marks.push({ name: stop.name ?? '', px, py, d, target });
    }
    // (The one being walked to first: it gets its name before any other stop gets room for its own.)
    marks.sort((a, b) => b.target - a.target || a.d - b.d);

    for (const m of marks) {
      g.beginPath();
      g.arc(m.px, m.py, (m.target ? 0.36 : 0.2) * u, 0, Math.PI * 2);
      g.fillStyle = m.target ? this.c.orange : this.c.fog;
      g.fill();
      g.lineWidth = (m.target ? 0.13 : 0.09) * u;
      g.strokeStyle = m.target ? this.c.fog : this.c.ink;
      g.stroke();
    }

    // Names: beside its dot if there's room in the circle and nothing's there already, else the other side, above, below
    // (and further below or above, when the arrow is where the name would go).
    const size = 0.98 * u;
    g.font = `600 ${size.toFixed(2)}px ${this.c.sign}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.lineJoin = 'round';
    const placed = [[half - 0.8 * u, half - 0.8 * u, half + 0.8 * u, half + 0.8 * u]]; // (the arrow's own room)
    const said = new Set();
    const labels = [];
    const within = (b) => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([x, y]) => Math.hypot(x - half, y - half) < half - 0.3 * u);
    const clear = (b) => placed.every((p) => b[2] < p[0] || b[0] > p[2] || b[3] < p[1] || b[1] > p[3]);
    for (const m of marks) {
      if (!m.name || said.has(m.name)) continue;
      let w = this._widths.get(m.name);
      if (w === undefined) this._widths.set(m.name, (w = g.measureText(m.name).width));
      const gap = (m.target ? 0.62 : 0.45) * u;
      const tall = size * 0.62;
      const spots = [
        [m.px + gap, m.py],
        [m.px - gap - w, m.py],
        [m.px - w / 2, m.py - gap - tall],
        [m.px - w / 2, m.py + gap + tall],
        // (Stood on the stop, the arrow's over its dot: the name goes under the arrow, or over it.)
        [m.px - w / 2, m.py + 1.25 * u + tall],
        [m.px - w / 2, m.py - 1.25 * u - tall],
      ];
      // (A stop at the rim is named toward the middle.)
      if (m.px > half) [spots[0], spots[1]] = [spots[1], spots[0]];
      for (const [x, y] of spots) {
        const box = [x - 0.15 * u, y - tall, x + w + 0.15 * u, y + tall];
        if (!within(box) || !clear(box)) continue;
        g.lineWidth = 0.34 * u;
        g.strokeStyle = this.c.ink;
        g.strokeText(m.name, x, y);
        g.fillStyle = m.target ? this.c.fog : this.c.mist;
        g.fillText(m.name, x, y);
        placed.push(box);
        said.add(m.name);
        labels.push(m.name);
        break;
      }
    }
    this.state.labels = labels;
    this.state.target = this.stops[at.index]?.name ?? '';
  }
}
