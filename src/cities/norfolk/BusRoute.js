import { routeMatcher } from '../shared/transit/BusRoute.js';
import { BEARING, CORE, edgeFrame } from './frame.js';
import { building, plan } from './plan.js';
import { waterfrontFloor } from './WaterfrontFloor.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { transitIslandId } from './TransitLayout.js';
import { busPoint } from './BusClock.js';

// Leave room for the entire body and mirrors, including on a turn.
const floor = waterfrontFloor();
export function busInside(x, z) {
  if (Math.abs(x) <= CORE.maxX - 8 && Math.abs(z) <= CORE.maxZ - 8) return true;
  for (const u of [x - 8, x, x + 8]) for (const v of [z - 8, z, z + 8]) {
    if (!floor.some(r => u >= r.minX && u <= r.maxX && v >= r.minZ && v <= r.maxZ)) return false;
  }
  return true;
}

// HRT publishes one point for the whole transit center. Approach via
// Transit Center Drive, pull into a free sawtooth and leave via Posey.
// Keep bays 3 and 21 for the two standing coaches in TransitPlatform.
function terminal(route, station, arrival, departure) {
  const island = building(transitIslandId).ring;
  const index = [25, 27, 29][Number(route) % 3 || 0];
  const { point, length } = edgeFrame(island[index], island[index + 1]);
  const dock = t => point(length / 2 + t, index === 29 ? 4.25 : 3.52);
  const bay = dock(0);
  const loop = plan.roads.find(r => r.id === 624554688).pts;
  // The mapped loop passes through the standing coaches. Follow
  // the passing lane along both long faces, outside their mirrors.
  const inlet = [[421, 99], ...loop.slice(1, 4), [398, 115], [384, 120], [370, 124],
    ...[[356, 129], [340, 134], [323, 140]].filter(([x]) => x > bay[0] + 14),
    dock(-6), dock(-4), dock(-2), bay];
  const outlet = [bay, dock(2), dock(4), dock(6),
    ...loop.slice(4, 8).filter(([x]) => x < bay[0] - 14), ...loop.slice(8, 15),
    [303, 112.75], [310, 110.65], [324, 107.75], [337, 105], ...loop.slice(17),
    [417, 88], [421, 96]];
  const stations = (line, start, end) => {
    let d = 0;
    const distances = line.map(([x, z], i) => i ? d += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]) : 0);
    return line.map(([x, z], i) => [x, z, start + (end - start) * distances[i] / d]);
  };
  return [...(arrival ? stations(inlet, station - 105, station) : [[...bay, station]]),
    ...(departure ? stations(outlet, station, station + 295).slice(1) : [])];
}

function signalLines(lane) {
  const signals = [];
  for (const [x, z, signal] of [[95.5, -133.8, 'saintPauls'], [69.1, -170, 'saintPauls'],
    [59, -142, 'brambleton'], [100, -168, 'brambleton']]) {
    const s = lane.project({ x, z }, 7);
    if (s == null) continue;
    const before = lane.at(s - 3, {}), after = lane.at(s + 3, {});
    if ((Math.abs(after.z - before.z) > Math.abs(after.x - before.x)) === (signal === 'saintPauls'))
      signals.push({ s, signal });
  }
  return signals;
}

function terminalFix(parts, fix, x, z) {
  // A stopped fix can refer to the common GTFS pin at the far
  // end of the island, beyond the normal street matching radius.
  if (fix.status === 1 && x > 280 && x < 428 && z > 75 && z < 162) {
    for (const part of parts) {
      const hub = part.calls.find(c => c.id === '0454' && (fix.stop === c.id || fix.sequence === c.seq));
      if (hub) return { part, s: hub.s };
    }
  }
}

export const { busRoute, projectBus } = routeMatcher({
  roads: plan.roads.filter(road => road.name), busInside, busPoint, bearing: BEARING, height: STREET,
  signalLines, terminal, terminalFix, hubStop: '0454',
});
