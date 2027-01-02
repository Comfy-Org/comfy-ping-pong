import { Vector3 } from 'three';
import { currentTile, sampleLane, trafficSegments } from './LiveTrafficData.js';
import { crossingClear } from './transit/BusRoute.js';
import { inside } from './Clip.js';

const view = new Vector3();
function distance(lane, a, b) {
  return Math.min(lane.wrap(a-b),lane.wrap(b-a));
}

function entrances(lane, profile, { boundary, crossings }) {
  const sites = [];
  for (const stretch of profile.closures) {
    // Move a board upstream onto the carriageway if the boundary
    // of the observation happens to fall inside a painted crossing.
    for (let d = 0; d <= 16; d++) {
      const s = stretch.start < 3 ? 3 + d : stretch.start - d;
      if (s < 1 || s >= stretch.end || sites.some(site => Math.abs(site.s-s) < 4)) continue;
      const p = lane.at(s,{}), q = lane.at(s+.5,{});
      const angle = Math.atan2(q.x-p.x,q.z-p.z), dx = Math.sin(angle), dz = Math.cos(angle);
      if (!crossingClear(p, dx, dz, { crossings, length:1, width:2.8 })) continue;
      if ([-1.5,1.5].some(w => !inside(boundary,[p.x+w*dz,p.z-w*dx]))) continue;
      sites.push({ ...p, angle, s });
      stretch.gate = s;
      break;
    }
  }
  return sites;
}

class LaneFlow {
  constructor(route, build, options) {
    this.route = route;
    this.base = route.queue.length;
    for (const car of route.queue) car.pace = 1;
    this.cap = Math.max(this.base, Math.min(options.cap, Math.round(this.base*2.2)));
    this.pool = [];
    this.build = build;
    this.options = options;
    this.sample([]);
  }

  sample(rows) {
    this.profile = sampleLane(this.route.lane,rows,this.options.radius);
    const sites = entrances(this.route.lane,this.profile,this.options);
    this.cooldown = 0;
    this.target = Math.min(this.cap,Math.max(this.profile.density > 0 ? 1 : 0,Math.round(this.base*this.profile.density)));
    return sites;
  }

  clearance(car) {
    let gap = Infinity;
    for (const { start, gate = start } of this.profile.closures) {
      const ahead = this.route.lane.wrap(gate - car.s);
      gap = Math.min(gap, ahead - car.len/2 - 1);
    }
    return gap;
  }

  // Keep inactive cars out of the pedestrian and transit queues too.
  retire(car, vehicles) {
    const { queue } = this.route;
    queue.splice(queue.indexOf(car),1);
    vehicles.splice(vehicles.indexOf(car),1);
    car.obj.visible = false;
    this.pool.push(car);
  }

  // Prefer an offscreen gap in the slowest part of the street. Never
  // place a new vehicle on a walker, coach, closure or another car.
  add(vehicles, pedestrians) {
    const { lane,queue } = this.route;
    let best = -Infinity, at;
    for (let s = 6; s < lane.length - 5; s += 6) {
      const cell = this.profile.at(s);
      if (cell.closed || this.clearance({ s,len:6 }) < 12) continue;
      const gap = queue.reduce((n,car) => Math.min(n,distance(lane,s,car.s)),lane.length);
      if (gap < 13) continue;
      const p = lane.at(s,{});
      if (pedestrians.some(q => q && Math.hypot(q.x-p.x,q.z-p.z) < 10)) continue;
      // Build a short queue behind a slow driver. A uniform distribution
      // across a long street makes even a stopped queue look empty.
      const ahead = queue.reduce((n,car) => Math.min(n,lane.wrap(car.s-s)),lane.length);
      const spacing = cell.density > 1.4 ? Math.max(0,70-Math.abs(ahead-18)) : Math.min(70,gap);
      const score = this.options.hidden(p)*500 + 100*cell.density + spacing - s/lane.length;
      if (score > best) { best = score; at = s; }
    }
    if (at == null) return;
    const car = this.pool.pop() ?? this.build(queue.length);
    const pace = this.profile.at(at).speed;
    Object.assign(car,{ s:at, speed:Math.min(4,car.max*pace), pace, wait:0, clearing:null, passing:false, honkDelay:0 });
    car.obj.visible = true;
    queue.push(car);
    vehicles.push(car);
  }

  step(dt, traffic, pedestrians) {
    const { lane,queue } = this.route;
    this.cooldown -= dt;
    const shrinking = queue.length > this.target && this.cooldown <= 0;
    let remove, best = -Infinity;
    for (const car of queue) {
      const cell = this.profile.at(car.s);
      // Cars caught inside an incoming closure clear it at normal pace.
      const pace = cell.closed ? 1 : cell.speed;
      car.pace = pace + ((car.pace ?? 1)-pace)*Math.exp(-dt/3);
      const gap = this.clearance(car);
      const hidden = (gap < 30 || shrinking) && this.options.hidden(car.obj.position);
      car.wait = gap < .5 ? (car.wait ?? 0) + dt : 0;
      if ((gap < 30 && hidden) || car.wait > 2) {
        this.retire(car,traffic.vehicles);
        this.cooldown = 1;
        return;
      }
      if (!shrinking || (cell.closed && !hidden)) continue;
      const score = hidden*1000 + car.s/lane.length - cell.density;
      if (score > best) { best = score; remove = car; }
    }
    if (this.cooldown > 0) return;
    if (queue.length > this.target && remove) this.retire(remove,traffic.vehicles);
    else if (queue.length < this.target) this.add(traffic.vehicles,pedestrians);
    this.cooldown = 1.6;
  }
}

export function liveTraffic({ file, city, camera, barriers, crossings = [], boundary, cap = 12, radius, clock = Date.now }) {
  const lanes = [];
  let next = 0, expires = Infinity, pending, closed = false, enabled = true, mesh, snapshot, signature;
  const hidden = p => {
    view.set(p.x,p.y,p.z).project(camera);
    return view.z > 1 || view.z < -1 || Math.abs(view.x) > 1.15 || Math.abs(view.y) > 1.15;
  };
  function clear() {
    mesh?.removeFromParent();
    mesh?.geometry.dispose();
    mesh = null;
  }
  function refresh(now) {
    const tiles = snapshot?.tiles.filter(tile => currentTile(tile,now)) ?? [];
    if (snapshot) snapshot.tiles = tiles;
    const id = tiles.map(tile => tile.fetchedAt).join(',');
    expires = Math.min(Infinity,...tiles.map(tile => tile.expiresAt));
    if (signature === id) return;
    signature = id;
    const rows = trafficSegments(tiles, now);
    const sites = [];
    for (const lane of lanes) for (const site of lane.sample(rows)) {
      if (!sites.some(p => Math.hypot(site.x-p.x,site.z-p.z) < 2)) sites.push(site);
    }
    clear();
    if (sites.length) {
      mesh = barriers(sites);
      mesh.visible = enabled;
    }
  }
  async function read() {
    const result = await fetch((import.meta.env?.DEV ? '/dist/' : '/') + file,
      { cache:'no-store', signal:AbortSignal.timeout(5000) });
    if (!result.ok || !result.headers.get('content-type')?.includes('json')) return;
    const data = await result.json();
    if (closed) return;
    snapshot = data?.version === 1 && data.city === city && ['partial','live'].includes(data.status)
      && Array.isArray(data.tiles) ? data : null;
    refresh(clock());
  }
  return {
    register(route,build) {
      route.flow = new LaneFlow(route,build,{ hidden, boundary, crossings, cap, radius });
      lanes.push(route.flow);
    },
    enable(on) { enabled = on; if (mesh) mesh.visible = on; },
    update(dt,traffic,pedestrians) {
      const now = clock();
      if (now >= expires) refresh(now);
      if (now >= next && !pending) {
        next = now + 20000;
        pending = read().catch(() => {}).finally(() => { pending = null; });
      }
      for (const lane of lanes) lane.step(dt,traffic,pedestrians);
    },
    dispose() {
      closed = true;
      clear();
      for (const lane of lanes) for (const car of lane.pool) car.obj.removeFromParent();
      lanes.length = 0;
    },
  };
}
