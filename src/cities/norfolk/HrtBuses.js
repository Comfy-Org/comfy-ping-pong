import { makeCar } from '../../vehicles/Cars.js';
import { makeStreetTraffic as makeFleet } from '../shared/StreetTraffic.js';
import { busService } from './BusService.js';
import { busInside } from './BusRoute.js';

const half = 6.1;
async function read(name) {
  const url = (import.meta.env?.DEV ? '/dist/' : '/') + name;
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('Missing local feed');
  return response.json();
}

function obstacles(car, points) {
  const { position, rotation } = car.obj;
  const dx = Math.sin(rotation.y), dz = Math.cos(rotation.y);
  for (const offset of [0, (car.len - car.width) / 2, -(car.len - car.width) / 2]) {
    points.push({ x: position.x + dx * offset, z: position.z + dz * offset, y: position.y, vehicle: car });
  }
}

// Yield at a projected crossing, including round bends. Never wrap a
// pedestrian behind a terminating service back onto the head of its lane.
function clearance(car, points, signals) {
  const lane = car.part.lane, pos = car.obj.position;
  let room = Infinity;
  for (const p of points) {
    if (!p || p.vehicle === car || Math.abs(p.y - pos.y) > 2 ||
        Math.abs(p.x - pos.x) > 48 || Math.abs(p.z - pos.z) > 48) continue;
    const s = lane.project(p, p.vehicle ? 1.24 + p.vehicle.width / 2 : 2);
    if (s == null || s <= car.s) continue;
    room = Math.min(room, s - car.s - half - (p.vehicle ? 3.3 : 1.5));
  }
  if (signals) for (const line of car.part.signals) {
    const light = signals[line.signal], gap = line.s - car.s - half;
    if (gap >= 0 && (light === 'r' || light === 'y' && gap > car.speed ** 2 / 8)) room = Math.min(room, gap - 0.3);
  }
  return Math.max(0, room);
}

// One persistent driver per trip, irrespective of the source of its
// target. A new fix or timetable correction cannot teleport it backwards.
export function drive(car, target, dt, now, room) {
  const { calls, lane } = car.part;
  const next = calls.find(c => !target.skipped.has(c.seq) && c.s >= car.s - 0.01 && c.s > car.served);
  let stop = next ? Math.max(0, next.s - car.s) : Infinity;
  if (stop < 0.04) {
    car.until ??= now + 8;
    if (now >= car.until && target.s > car.s + 0.1) {
      car.served = next.s;
      car.until = undefined;
    }
    stop = 0;
  }
  const ahead = Math.max(0, target.s - car.s);
  const available = Math.min(room, stop, ahead);
  const p = lane.at(car.s, {}), a = lane.at(car.s + 5, {}), b = lane.at(car.s + 10, {});
  const bend = Math.hypot(p.x + b.x - a.x * 2, p.z + b.z - a.z * 2);
  const limit = lane.length - car.s < 10 ? 5 : Math.sqrt(60 / Math.max(0.01, bend));
  const speed = Math.min(14, limit, Math.sqrt(5 * Math.min(room, stop)), ahead * 1.8);
  const previous = car.speed;
  car.travel = Math.min(available, dt * Math.max(previous - 5 * dt, Math.min(previous + 2 * dt, speed)));
  car.s += car.travel;
  car.speed = car.travel / dt;
  car.setBraking(car.speed < 0.4 || car.speed < previous - dt * 0.4);
}

export function makeStreetTraffic(parent, routes, { camera, buses, ...options } = {}) {
  const traffic = makeFleet(parent, routes, options);
  if (!camera) return traffic;
  const service = buses ?? busService(), fleet = new Map(), pool = [];
  const update = traffic.update.bind(traffic), enable = traffic.setEnabled.bind(traffic);
  let nextPoll = 0;
  async function poll() {
    try {
      const live = await read('__buses.json');
      const replacement = service.version === live.version ? null : await read('__bus-schedule.json');
      service.receive(live, replacement);
    } catch { /* Keep the last fixes until stale, then use the bundled service calendar. */ }
  }
  traffic.buses = fleet;
  traffic.setEnabled = on => {
    enable(on);
    if (!on) for (const car of fleet.values()) car.obj.visible = false;
  };
  const dispose = traffic.dispose.bind(traffic);
  traffic.dispose = () => {
    for (const car of [...fleet.values(), ...pool]) car.obj.removeFromParent();
    fleet.clear();
    pool.length = 0;
    dispose();
  };
  traffic.update = (dt, inputs = {}) => {
    if (!traffic.enabled || !(dt > 0)) return;
    const now = Date.now() / 1000;
    if (now >= nextPoll) { nextPoll = now + 20; poll(); }
    const targets = new Map(service.sample(now).map(t => [t.id, t]));
    const points = [...(inputs.pedestrians ?? [])];
    if (!targets.size && !fleet.size) return update(dt, inputs);
    for (const car of traffic.vehicles) obstacles(car, points);
    for (const [id, car] of fleet) {
      const target = targets.get(id);
      if (target?.part !== car.part || now - car.last > 75) {
        car.obj.visible = false;
        pool.push(car);
        fleet.delete(id);
      } else obstacles(car, points);
    }
    for (const [id, target] of targets) {
      const { part, s } = target;
      let car = fleet.get(id);
      if (!car) {
        const pos = part.lane.at(s, {});
        if (!busInside(pos.x, pos.z) || points.some(p => p && Math.hypot(pos.x - p.x, pos.z - p.z) < 7.6)) continue;
        car = pool.pop() ?? makeCar(fleet.size, { kind: 'bus', kerb: 'right', finishes: options.finishes });
        Object.assign(car, { part, s, signal: 0, flash: 0, served: -Infinity, speed: 0, until: undefined });
        if (!car.obj.parent) parent.add(car.obj);
        traffic.pose(part.lane, car, 0);
        obstacles(car, points);
        fleet.set(id, car);
      }
      car.last = now;
      car.source = target.source;
      const tick = Math.min(0.25, dt);
      drive(car, target, tick, now, clearance(car, points, inputs.signals));
      traffic.pose(part.lane, car, car.travel);
      traffic.signal(part.lane, car, tick);
      const p = car.obj.position;
      car.obj.visible = busInside(p.x, p.z) && camera.position.distanceToSquared(p) < 520 ** 2;
    }
    // Feed the same footprint back to the shared driver. Ambient cars
    // must also queue behind boarding buses. No static walk colliders.
    const pedestrians = [...(inputs.pedestrians ?? [])];
    for (const car of fleet.values()) obstacles(car, pedestrians);
    update(dt, { ...inputs, pedestrians });
  };
  return traffic;
}
