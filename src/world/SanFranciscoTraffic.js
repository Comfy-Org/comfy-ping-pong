// All distances are in metres. Original straight through lanes also supply
// the stop bars painted by Lobby. Recycle at the existing scenery limits.
export const LANES = [
  { axis: 'x', c: 19.2, dir: 1, stop: -40.2, phase: 'S' },
  { axis: 'x', c: 22.8, dir: -1, stop: -12.2, phase: 'S' },
  { axis: 'z', c: -20.8, dir: -1, stop: 34.9, phase: 'H' },
  { axis: 'z', c: -24.65, dir: 1, stop: 10.1, phase: 'H' },
  { axis: 'z', c: -27.95, dir: 1, stop: 10.1, phase: 'H' },
];

const through = [
  [[-90, 'sedan'], [30, 'suv']], [[-20, 'sedan'], [160, 'van']],
  [[60, 'suv'], [-70, 'sedan']], [[-40, 'van']], [[80, 'bus']],
];

// Local pier stations (u, v) in the road meshes' frame. Estimated lane
// centres between the cycle stripes, palm islands and boarding platforms.
// The return arcs use gaps in the medians, not new road or walking space.
function circuit(project, bay, inland, north, south, fleet) {
  const points = [], stops = [];
  function leg(line, next, dir, stop) {
    points.push(...line);
    const [u, v] = line.at(-1), [, end] = next[0];
    const r = (end - v) / 2;
    if (stop) stops.push({ index: points.length - 1, ...stop });
    for (let i = 1; i < 32; i++) {
      const angle = i * Math.PI / 32;
      points.push([u + dir * Math.abs(r) * Math.sin(angle), v + r * (1 - Math.cos(angle))]);
    }
  }
  leg(bay, inland, -1, north);
  leg(inland, bay, 1, south);
  return { points: points.map(project), y: -.09, stops, fleet };
}

export function sanFranciscoRoutes(project, finishes, roadY, join = -78) {
  // Match the 1.25 m grade transition at the HowardFrontage joint.
  const howardGrade = (x, z) => roadY + .075 * Math.max(0, Math.min(1, (join - z) / 1.25));
  const routes = LANES.map(({ axis, c, dir, stop, phase }, i) => {
    const x = axis === 'x', edge = x ? 170 : 160;
    return {
      points: [-dir * edge, stop, dir * edge].map(s => x ? [s, c] : [c, s]),
      closed: false, y: x ? roadY : howardGrade, stops: [{ index: 1, signal: phase }],
      fleet: through[i].map(([s, kind], j) => ({
        kind, at: edge + dir * s, max: kind === 'bus' ? 7 : 8 + (i + j) % 3 * 1.5,
        finishes: x ? finishes.spearTraffic : finishes.traffic,
      })),
    };
  });
  // Broadway to Green Street. Pass on the road side of both staggered
  // platforms and move inwards with the Green Street cycle lane.
  routes.push(circuit(project,
    [[-355,-13.3],[-388,-13.1],[-411,-12.9],[-438,-11.9],[-466,-11.3],
      [-518,-10.65],[-535,-9.1],[-566,-8.6]],
    [[-566,-29.6],[-526,-29.5],[-466,-30.4],[-403,-32.3],[-355,-32.1]],
    // Hold on the painted bar before the Green Street crosswalk.
    { signal: 'green', setback: 6.4 }, null, [
      { at: 12, kind: 'sedan', color: '#a94e43' }, { at: 92, kind: 'bus', max: 7 },
      { at: 151, kind: 'suv' }, { at: 203, kind: 'van' },
      { at: 313, kind: 'sedan' }, { at: 401, kind: 'suv' },
    ]));
  // Greenwich to the cruise terminal turning pocket. Keep the longer
  // bus on the broader southern circuit.
  routes.push(circuit(project,
    [[-827,-.65],[-856,-.34],[-892,-.04],[-919,-1.24],[-950,-1.02],[-978,-.86]],
    [[-978,-22.04],[-910,-22.68],[-867,-23.48],[-827,-24.1]],
    { signal: 'terminal' }, { signal: 'greenwich' }, [
      { at: 21, kind: 'van' }, { at: 117, kind: 'sedan', color: '#57788b' },
      { at: 201, kind: 'suv' }, { at: 291, kind: 'sedan' },
    ]));
  return routes;
}

// The streetcar runs towards increasing u. Hold before entering a turn
// until the tail has cleared, with lead time for a standing start.
export function trafficSignals(lights, tramU) {
  const yieldAt = u => tramU > u - 90 && tramU < u + 15 ? 'r' : 'g';
  return { ...lights, green: yieldAt(-576.5), terminal: yieldAt(-988.6), greenwich: yieldAt(-815.3) };
}
