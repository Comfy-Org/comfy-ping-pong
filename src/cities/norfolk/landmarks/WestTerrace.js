import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import { casting } from './parts.js';

// Project the joints through the bevel and across the narrow flags at
// the foot of the wall. Centre a whole stone under each rail socket.
export function gardenSill({ cap, stone, trim, flags, rails }, point, start, pitch, turn, count) {
  const mid = start + pitch / 2;
  const [x, z] = point(mid);
  trim.box(pitch, 0.096, 0.31, x, 0.38, z, turn);
  for (let j = 0; j < count; j++) {
    const width = pitch / count, t = start + (j + 0.5) * width;
    const [u, v] = point(t);
    const section = (y, inset, depth) => [y, width - inset, depth, 0, 0];
    cap.add(casting([section(0.384, 0.046, 0.322), section(0.404, 0.016, 0.38),
      section(0.494, 0.016, 0.38), section(0.51, 0.048, 0.348)], 0.008), u, 0, v, turn);
    // The exposed aggregate face sits back from the drip edge.
    stone.add(casting([section(0.045, 0.044, 0.277), section(0.068, 0.02, 0.312),
      section(0.323, 0.02, 0.312), section(0.345, 0.044, 0.277)], 0.009), u, 0, v, turn);
  }
  trim.box(0.168, 0.022, 0.15, x, 0.51, z, turn);
  rails.box(0.125, 0.036, 0.113, x, 0.532, z, turn);
  // A single course of the grand stair's sawn flags, flush with
  // the brick. Stop just shy of the next run at changes of bearing.
  const [fx, fz] = point(mid, -0.371);
  const bed = new PlaneGeometry(pitch - 0.014, 0.486).rotateX(-Math.PI / 2);
  const { uv } = bed.attributes;
  for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * count / 2, uv.getY(j) / 2);
  flags.add(bed, fx, 0.005, fz, turn);
}

// The rim turns eight corners. Cut the long runs on the sill grid
// and mitre the short stones around the splays. Local -Z is the lawn.
export function gardenRim(cap, x, z, turn, pitch, depth, rim, count) {
  const loop = inset => {
    const end = pitch / 2 - 0.009 - inset;
    const back = 0.17 + inset, front = depth + 0.025 - inset;
    const cut = 0.44 - inset * (2 - Math.SQRT2);
    const run = [cut - end];
    for (let i = 1; i < count; i++) run.push((i / count - 0.5) * pitch);
    run.push(end - cut);
    return [...run.map(u => [u, back]), [end, back + cut], [end, front - cut],
      ...run.map(u => [-u, front]), [-end, front - cut], [-end, back + cut]]
      .map(([u, v]) => new Vector2(u, v));
  };
  const outer = loop(0), inner = loop(0.197);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    // Leave an open joint above the granite backing, including the
    // extra width of the bevel on both sides of the mitre.
    const ends = ring => {
      const a = ring[i], b = ring[j], t = 0.018 / a.distanceTo(b);
      return [a.clone().lerp(b, t), b.clone().lerp(a, t)];
    };
    const slab = new ExtrudeGeometry(new Shape([...ends(outer), ...ends(inner).reverse()]), {
      depth: 0.109, bevelThickness: 0.013, bevelSize: 0.009, bevelSegments: 1,
    });
    cap.add(slab.rotateX(-Math.PI / 2), x, rim - 0.097, z, turn);
  }
}
