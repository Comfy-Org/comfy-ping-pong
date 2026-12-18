/**
 * The map in the corner of the walk (stream/Stream.js): a round inset with north at the top, the
 * walker an arrow in the middle of it, and the city going by underneath, the way a driving game
 * shows you where you are.
 *
 * Nothing on it is drawn by hand. Underneath is the city as the game has it from OpenStreetMap
 * (stream/MapData.js: the same two files the street is laid out from): the bay, blue; the land; the
 * buildings on their real footprints; the streets round the block and the green in it. Over that is
 * the game's own ground, the palest thing on the map: the rectangles a walker's centre keeps to and
 * the boxes it's pushed out of (world/Explore.js: the lists stream/Nav.js finds the way from). So
 * what's pale is exactly what can be walked on (the lobby, the sidewalks of Spear and Howard, the
 * bocce courts, the Ferry Building's hall, every pier up to Pier 39), and it's right the day after
 * the street's been built on. The roadways of Spear and Howard are the ground that's a curb lower
 * (`road`). The yellow line is the way to where the walk is going as Nav found it, and the dots are
 * the walk's stops, by the plain names stream/Tour.js gives them. No name is taken from the map's files.
 *
 * The ground is drawn once for a stretch of street and kept (a canvas twice the map's width); each
 * frame that's laid down where the walker has got to, and the way, the stops and the arrow are
 * drawn over it. It's drawn afresh when the walker nears its edge: every hundred metres or so.
 * Without the map's files (they're the game's, but say they're gone) it's the ground alone, on the
 * dark.
 */

/** North, in San Francisco's frame: the frame is the real one turned this far (world/Lobby.js: BEARING). Another city says its own (`north`). */
const NORTH = (44 * Math.PI) / 180;
/** How much of the street the map shows, across (m). */
const SPAN = 210;
/** The map's width on the page, rim and all, in the overlay's units (stream.css: .so-map). What's drawn in it is sized from this. */
const UNITS = 16.4;
/** The ground's lists are sorted into squares this size (m), so a stretch of street is a handful of them. */
const CELL = 48;
/** A walker's own radius (world/Explore.js): the floor is that much wider than where its centre can go. */
const R = 0.26;
/** How big the names on it are, in the overlay's units: a quarter as big again as they were (25px of a 1080p frame). */
const TYPE = 1.3;
/** The roadway's found a few rows of this a frame (m). */
const ROAD = 1;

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

/** Every shape of a list ({ pts, box }) that's within `reach` of [x, z], as one path. */
function trace(g, shapes, x, z, reach, open = false) {
  g.beginPath();
  let n = 0;
  for (const s of shapes) {
    const b = s.box;
    if (b[2] < x - reach || b[0] > x + reach || b[3] < z - reach || b[1] > z + reach) continue;
    const p = s.pts;
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    if (!open) g.closePath();
    n++;
  }
  return n;
}

export class Minimap {
  /**
   * `overlay`: the stream's overlay (the map goes in it, under the cut to black, so it goes dark with the walk).
   * `explore`: the game's Explore, for the ground. `stops`: the tour.
   * `road`: `{ is(x, z), minX, maxX, minZ, maxZ }`, where the ground that can be walked on is roadway, and the box that's all in.
   * `north`: how far the street's frame is turned from the compass (rad): San Francisco's, unless it's said.
   */
  constructor(overlay, { explore, stops, road = null, north = NORTH }) {
    this.north = north;
    this.cos = Math.cos(north);
    this.sin = Math.sin(north);
    this.ex = explore;
    this.stops = stops;
    this.road = road;
    this.root = overlay.root;
    this.el = el('div', 'so-map');
    this.el.hidden = true;
    overlay.root.insertBefore(this.el, overlay.black);
    this.canvas = el('canvas', '', this.el);
    el('b', 'so-north', this.el).textContent = 'N';
    /** Whose map data it is: said beside the map, once there's any of it on the map. */
    this.credit = el('p', 'so-credit');
    this.credit.hidden = true;
    overlay.root.insertBefore(this.credit, overlay.black);
    this.g = this.canvas.getContext('2d');
    this.kept = document.createElement('canvas');
    this.k = this.kept.getContext('2d');
    /** The game's ground, drawn by itself before it's laid over the city. */
    this.floor = document.createElement('canvas');
    this.f = this.floor.getContext('2d');
    /** The city under the ground (stream/MapData.js: chart), when it's come. */
    this.data = null;
    /** The way to each stop from the one before it: { from, to, path, box }, by the stop's place in the tour. */
    this.legs = new Map();
    /** For the checks, and anyone looking from the console. `heading`: the arrow's, as a compass has it (0 north, 90 east). */
    this.state = { shown: false, x: 0, z: 0, heading: 0, labels: [], target: '', legs: 0, ahead: 0, span: SPAN, north: 'up', drawn: 0, kept: 0, city: null, credit: '', type: 0 };
    this._stamp = [];
    this._size = 0;
    this._keptAt = null;
    this._widths = new Map();
    this._roads = null;
    this._row = null;
    this._looked = 0;
  }

  /** The street's [x, z] on the map, in metres: x to the east, y to the south. */
  east(x, z) {
    return x * this.cos - z * this.sin;
  }

  south(x, z) {
    return x * this.sin + z * this.cos;
  }

  /** The city to draw under the ground: `{ land, blocks, parks, streets, credit }` (stream/MapData.js). */
  chart(data) {
    const any = !!data && (data.land.length > 0 || data.blocks.length > 0);
    this.data = any ? data : null;
    this._keptAt = null;
    this.credit.textContent = any ? data.credit : '';
    this.state.city = any ? { land: data.land.length, blocks: data.blocks.length, parks: data.parks.length, streets: data.streets.length } : null;
    this.state.credit = this.credit.textContent;
  }

  // ------------------------------------------------------------------ the way there

  /** Has the map the stretch called `i` (Stream.js names them: "pier-5>embarcadero"), between these two places? */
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
    if (this.floor.width !== n) this.floor.width = this.floor.height = n;
    const k = this.k;
    const f = this.f;
    const c = this.c;
    const d = this.data;
    const s = this._scale;
    const { cos: COS, sin: SIN } = this;
    const mx = this.east(x, z);
    const my = this.south(x, z);
    const reach = SPAN * Math.SQRT2;
    const place = (g) => g.setTransform(s * COS, s * SIN, -s * SIN, s * COS, n / 2 - s * mx, n / 2 - s * my);

    // The city: water everywhere, the land on it, then what's on the land.
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.globalCompositeOperation = 'source-over';
    k.clearRect(0, 0, n, n);
    if (d) {
      k.fillStyle = c.water;
      k.fillRect(0, 0, n, n);
      place(k);
      k.lineJoin = k.lineCap = 'round';
      if (trace(k, d.land, x, z, reach)) {
        k.fillStyle = c.land;
        k.fill('evenodd');
        // (A pale line along the shore, as a chart has.)
        k.strokeStyle = c.shore;
        k.lineWidth = 1.2 / s + 0.6;
        k.stroke();
      }
      if (trace(k, d.parks, x, z, reach)) {
        k.fillStyle = c.park;
        k.fill();
      }
      k.strokeStyle = c.road;
      for (const way of d.streets) {
        if (!trace(k, [way], x, z, reach, true)) continue;
        k.lineWidth = way.width;
        k.stroke();
      }
      if (trace(k, d.blocks, x, z, reach)) {
        k.fillStyle = c.block;
        k.fill();
        k.strokeStyle = c.edge;
        k.lineWidth = 1 / s + 0.35;
        k.stroke();
      }
    }

    // The game's ground, by itself first: the roadway and what stands on the ground are only drawn where there's ground.
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalCompositeOperation = 'source-over';
    f.clearRect(0, 0, n, n);
    place(f);
    fill(f, this._floor, x, z, reach, d ? c.ground : c.dim);
    // (Only where there's ground: a roadway nobody can walk on isn't the game's to draw.)
    f.globalCompositeOperation = 'source-atop';
    if (this._roads) fill(f, this._roads, x, z, reach, c.road);
    fill(f, this._solid, x, z, reach, d ? c.solid : c.deep);
    f.globalCompositeOperation = 'source-over';
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.drawImage(this.floor, 0, 0);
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
    this.c = {
      water: v('--map-water', '#3a8dd0'), land: v('--map-land', '#6b7c79'), shore: v('--map-shore', '#b7d6ea'), park: v('--map-park', '#79b174'), block: v('--map-block', '#c6bda8'), edge: v('--map-edge', '#9a917d'),
      ground: v('--map-ground', '#eef1eb'), road: v('--map-road', '#45545a'), solid: v('--map-solid', '#aab0a8'), way: v('--map-way', '#ffd21f'),
      // (With no city under it, the ground is drawn as it used to be: fog in the ink.)
      dim: v('--ground', '#5b7378'), deep: v('--solid', '#1f353c'),
      fog: v('--fog', '#f2f4ef'), mist: v('--mist', '#c3d0cb'), orange: v('--orange', '#c0362c'), ink: `rgb(${v('--ink', '14, 34, 41')})`, sign: v('--sign', 'sans-serif'),
    };
    return true;
  }

  /**
   * Draws it. `at`: where the walker is and which way it's facing ({ x, z, yaw }: yaw as Explore has
   * it, 0 along +z), the stop it's walking to (`index`), the stretch it's on and the ones after it to where
   * it's going (`leg`, `ahead`: their names), and where a stop is (`spot(i)`: [x, z]).
   * Without `at`, or with `shown` false, there's no map.
   */
  update(at, shown = true) {
    const on = !!at && shown;
    if (this.el.hidden === on) this.el.hidden = !on;
    const credited = on && !!this.data && !!this.credit.textContent;
    if (this.credit.hidden === credited) this.credit.hidden = !credited;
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
    const { cos: COS, sin: SIN } = this;
    const mx = this.east(at.x, at.z);
    const my = this.south(at.x, at.z);
    if (!this._keptAt || Math.max(Math.abs(mx - this._keptAt[0]), Math.abs(my - this._keptAt[1])) > SPAN * 0.45) this._keep(at.x, at.z);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, n, n);
    g.drawImage(this.kept, half - n + (this._keptAt[0] - mx) * s, half - n + (this._keptAt[1] - my) * s);

    // The way there, as a driving game marks the way to go: a yellow line with a dark edge. The rest of the way to where the walk is going is the same line, thinner and fainter.
    g.setTransform(s * COS, s * SIN, -s * SIN, s * COS, half - s * mx, half - s * my);
    g.lineJoin = g.lineCap = 'round';
    const reach = SPAN * 0.75;
    const along = (path) => {
      g.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) g.lineTo(path[i][0], path[i][1]);
    };
    const line = (wide, edge, alpha) => {
      g.globalAlpha = alpha;
      g.strokeStyle = this.c.ink;
      g.lineWidth = ((wide + edge) * u) / s;
      g.stroke();
      g.strokeStyle = this.c.way;
      g.lineWidth = (wide * u) / s;
      g.stroke();
    };
    g.beginPath();
    let ahead = 0;
    for (const key of at.ahead ?? []) {
      const leg = this.legs.get(key);
      if (!leg) continue;
      ahead++;
      const [x0, x1, z0, z1] = leg.box;
      if (key !== at.leg && at.x > x0 - reach && at.x < x1 + reach && at.z > z0 - reach && at.z < z1 + reach) along(leg.path);
    }
    this.state.ahead = ahead;
    line(0.22, 0.2, 0.78);
    const now = this.legs.get(at.leg);
    if (now) {
      g.beginPath();
      along(now.path);
      line(0.44, 0.26, 1);
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);

    this._stops(at, mx, my);

    // The walker: a white arrowhead with a dark edge, pointing the way it's facing. Big enough to be found at a glance, on pale ground or dark.
    const turn = Math.PI - at.yaw + this.north;
    g.translate(half, half);
    g.rotate(turn);
    g.beginPath();
    g.moveTo(0, -1.02 * u);
    g.lineTo(0.72 * u, 0.74 * u);
    g.lineTo(0, 0.36 * u);
    g.lineTo(-0.72 * u, 0.74 * u);
    g.closePath();
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(3, 10, 13, 0.8)';
    g.shadowBlur = 0.7 * u;
    g.lineWidth = 0.44 * u;
    g.strokeStyle = this.c.ink;
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = '#ffffff';
    g.fill();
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
      let px = half + (this.east(x, z) - mx) * s;
      let py = half + (this.south(x, z) - my) * s;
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
      g.arc(m.px, m.py, (m.target ? 0.5 : 0.28) * u, 0, Math.PI * 2);
      if (m.target) {
        // (A dark ring outside the white one: the dot's as plain on pale ground as on the water.)
        g.lineWidth = 0.42 * u;
        g.strokeStyle = this.c.ink;
        g.stroke();
      }
      g.fillStyle = m.target ? this.c.orange : '#ffffff';
      g.fill();
      g.lineWidth = (m.target ? 0.16 : 0.13) * u;
      g.strokeStyle = m.target ? '#ffffff' : this.c.ink;
      g.stroke();
    }

    // Names: beside its dot if there's room in the circle and nothing's there already, else the other side, above, below
    // (and further below or above, when the arrow is where the name would go).
    const size = TYPE * u;
    this.state.type = TYPE;
    g.font = `600 ${size.toFixed(2)}px ${this.c.sign}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.lineJoin = 'round';
    const placed = [[half - 1.15 * u, half - 1.15 * u, half + 1.15 * u, half + 1.15 * u]]; // (the arrow's own room)
    const said = new Set();
    const labels = [];
    const within = (b) => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([x, y]) => Math.hypot(x - half, y - half) < half - 0.3 * u);
    const clear = (b) => placed.every((p) => b[2] < p[0] || b[0] > p[2] || b[3] < p[1] || b[1] > p[3]);
    for (const m of marks) {
      if (!m.name || said.has(m.name)) continue;
      let w = this._widths.get(m.name);
      if (w === undefined) this._widths.set(m.name, (w = g.measureText(m.name).width));
      const gap = (m.target ? 0.86 : 0.6) * u;
      const tall = size * 0.62;
      const spots = [
        [m.px + gap, m.py],
        [m.px - gap - w, m.py],
        [m.px - w / 2, m.py - gap - tall],
        [m.px - w / 2, m.py + gap + tall],
        // (Stood on the stop, the arrow's over its dot: the name goes under the arrow, or over it.)
        [m.px - w / 2, m.py + 1.6 * u + tall],
        [m.px - w / 2, m.py - 1.6 * u - tall],
      ];
      // (A stop at the rim is named toward the middle.)
      if (m.px > half) [spots[0], spots[1]] = [spots[1], spots[0]];
      for (const [x, y] of spots) {
        const box = [x - 0.15 * u, y - tall, x + w + 0.15 * u, y + tall];
        if (!within(box) || !clear(box)) continue;
        g.lineWidth = 0.46 * u;
        g.strokeStyle = this.c.ink;
        g.strokeText(m.name, x, y);
        g.fillStyle = '#ffffff';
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
