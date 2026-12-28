import { edgeFrame } from '../landmarks/Frontage.js';
import { curbReturn } from './EastCorners.js';

// Lincoln crosses Olney obliquely. Cut the ends of each ladder
// parallel to the gutters, with the skew taken up by the bars.
export function olneyCorners(avenues, mass, plates) {
  const { eastPaint, bars, crossingBed, brick } = avenues;
  const fitted = [], ids = new Set();
  // The inside edge runs into a curved return on each bank.
  function crossing(id, [dx, dz], near, far, inside, { shift = 0, splay = 0 } = {}) {
    ids.add(id);
    const spans = eastPaint.filter(p => p.id === id);
    const { width } = spans[0], half = width / 2;
    const cut = (lip, side, length, offset) => {
      const { point } = edgeFrame(lip, [lip[0] + side * dx, lip[1] + side * dz]);
      // The eastern walk stands back from Lincoln. Let both aprons
      // lean towards it, keeping the sill square to the gutter.
      const at = (t, d) => point(t - length, d + offset + side * splay * (t - length));
      fitted.push({ crossing: id, at, length, width });
      plates.push([...at(length - 1.12, 0), Math.atan2(side * dx, side * dz)]);
      return d => at(length, d);
    };
    const a = cut(spans[0].run[0], 1, near, 0);
    const b = cut(spans.at(-1).run[1], -1, far, shift);
    const { length } = edgeFrame(a(0), b(0));
    const across = (t, d) => {
      const [x, z] = a(d), [u, v] = b(-d);
      return [x + (u - x) * t / length, z + (v - z) * t / length];
    };
    // The old angled ends project past the paint on alternate sides.
    // Trim back to the sill line all the way to the return stones.
    const trim = half + 1.18;
    crossingBed.shape([a(trim), b(-trim), b(trim), a(-trim)]);
    const n = Math.round(length / 1.15), pitch = length / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * pitch;
      bars.shape([across(t - 0.27, half), across(t + 0.27, half),
        across(t + 0.27, -half), across(t - 0.27, -half)]);
    }
    return [a(inside * half), b(-inside * half)];
  }

  // The short diagonal at the works used to finish inside the
  // neighbouring ramp. Slide each seat along its own kerb there.
  const [nw, sw] = crossing(1304480170, [0.05, -1], 2.22, 4.93, -1);
  const [ws, es] = crossing(1304480171, [1, -0.184], 3.89, 2.65, -1, { shift: -0.52 });
  const [ne, se] = crossing(1304480172, [0.25, -1], 4.63, 2.16, 1, { shift: 0.48, splay: 0.36 });
  const [wn, en] = crossing(1304480173, [1, -0.18], 2.6, 3.1, 1);

  // Replace only the generic cuts for these four crossings.
  avenues.landings = avenues.landings.filter(r => !ids.has(r.crossing)).concat(fitted);
  avenues.eastRamps = avenues.eastRamps.filter(r => !ids.has(r.id));
  avenues.eastPaint = eastPaint.filter(r => !ids.has(r.id));

  const turn = (a, tip, b) => curbReturn(avenues, mass, a, tip, b);
  turn(nw, [422.29, -420.74], wn);
  turn(ws, [420.91, -428.24], sw);
  turn(se, [428.94, -426.53], es);
  turn(en, [430.25, -418.38], ne);
  brick.shape([[411, -421.2], [422.41, -420.68], [424, -412.46],
    [420.1, -411.84], [417.52, -416.7], [411, -418.68]]);
  brick.shape([[409, -428.85], [420.86, -428.22], [419.25, -437.54],
    [414.1, -437.5], [408.34, -432.67]]);
  brick.shape([[427.42, -434.72], [428.96, -426.56], [438.18, -424.14],
    [438.44, -427.52], [432.14, -429.83], [431.23, -435.5]]);
  brick.shape([[430.25, -418.33], [432.33, -407.7], [435.87, -408.85],
    [437.17, -411.19], [441.4, -412.17], [442, -414.69]]);
}
