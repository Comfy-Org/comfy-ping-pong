/**
 * Builds the maker bench in the lounge: a plywood table on a black steel frame, 1.20 wide and
 * 0.65 deep, with an enclosed 3D printer on it (a small orange boat on the bed, its filament fed
 * over the top from a spool on the side) and spare spools on the shelf below. 1.50 high to the
 * top of the filament tube. The printer's door is the front (+Z).
 *
 * Usage (from the repo root): node tools/assets/office/build_printer_bench.mjs [out.glb]
 */
import { THREE, box, column, cyl, disc, place, prop, rod, span, tube } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/printer_bench.glb';

const H = 1.5;
const TABLE = { x: 0.6, z: 0.325, top: 0.9, thick: 0.04, leg: 0.04, shelf: 0.258 };
/**
 * The printer, standing on the table left of the middle. It's modelled 0.40 square and 0.46 high
 * and then enlarged (`scale`) to the size of the one it replaces, 0.46 square and 0.53 high.
 */
const PRINTER = { at: [-0.1, TABLE.top, 0], scale: 1.15, half: 0.2, base: 0.075, lid: 0.43, top: 0.46 };

const STEEL = '#141416';
const PLY = '#e6d3ab';
const CASE = '#30343b';
const BRIGHT = '#b9bcc0';
const ORANGE = '#f2992b';

const p = prop('printer_bench', { glow: { emissive: '#3f9fe0' } });

// The table: four legs on levelling feet, a rail round the top and round the bottom, two boards.
{
  const { x, z, top, thick, leg, shelf } = TABLE;
  const [lx, lz] = [x - 0.02 - leg / 2, z - 0.02 - leg / 2]; // the middle of a leg
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.add('satin', STEEL, box(leg, top - thick - 0.012, leg, 0.003).translate(sx * lx, (top - thick + 0.012) / 2, sz * lz));
      p.add('satin', '#2a2a2d', cyl(0.016, 0.012, 8).translate(sx * lx, 0, sz * lz));
    }
    for (const y of [top - thick - leg / 2, shelf - 0.018 - leg / 2]) {
      p.add('satin', STEEL, box(leg - 0.006, leg, 2 * lz - leg).translate(sx * lx, y, 0));
      p.add('satin', STEEL, box(2 * lx - leg, leg, leg - 0.006).translate(0, y, sx * lz));
    }
  }
  p.add('satin', PLY, span([-x, top - thick, -z], [x, top, z], 0.004));
  p.add('satin', PLY, span([-lx + leg / 2, shelf - 0.018, -lz + 0.003], [lx - leg / 2, shelf, lz - 0.003], 0.002));
}

/** A spool of filament lying flat on y = 0: two black flanges, the wound filament, a label. */
function spool(colour, at) {
  p.add('satin', '#19191b', cyl(0.1, 0.004, 24), { at });
  p.add('satin', colour, new THREE.CylinderGeometry(0.088, 0.088, 0.06, 24, 1, true).translate(0, 0.034, 0), { at });
  p.add('satin', '#19191b', cyl(0.1, 0.004, 24).translate(0, 0.064, 0), { at });
  p.add('satin', '#3a3b3f', cyl(0.027, 0.003, 12).translate(0, 0.068, 0), { at });
  p.add('satin', '#e8e6df', new THREE.RingGeometry(0.045, 0.085, 6, 1, 0.3, 1.1).rotateX(-Math.PI / 2).translate(0, 0.0685, 0), { at });
}

// On the shelf: spare spools, one on another, and a parts bin.
{
  const y = TABLE.shelf;
  [['#d1262b', -0.42, -0.06, 0], ['#1f66c9', -0.2, -0.1, 70], ['#1f9f55', -0.3, 0.13, 200], [ORANGE, 0.02, 0.1, 130], [ORANGE, 0.08, -0.12, 300]].forEach(([colour, x, z, turn]) => spool(colour, place([x, y, z], turn)));
  spool('#f1f1ee', place([-0.195, y + 0.068, -0.095], 20));
  p.add('satin', '#3c4047', box(0.3, 0.2, 0.38, 0.01).translate(0.36, y + 0.1, 0));
  p.add('satin', '#e9b020', box(0.315, 0.024, 0.395, 0.006).translate(0.36, y + 0.21, 0));
  for (const x of [0.28, 0.44]) p.add('satin', '#e9b020', box(0.035, 0.05, 0.008, 0.002).translate(x, y + 0.175, 0.193));
}

// The printer.
{
  const { half: h, base, lid, top, scale } = PRINTER;
  const at = place(PRINTER.at).scale(new THREE.Vector3(scale, scale, scale));
  const post = 0.026;
  p.add('satin', CASE, span([-h, 0, -h], [h, base, h], 0.006), { at });
  p.add('satin', CASE, span([-h, lid, -h], [h, top, h], 0.006), { at });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('satin', CASE, box(post, lid - base, post).translate(sx * (h - post / 2), (lid + base) / 2, sz * (h - post / 2)), { at });
  p.add('satin', '#25282d', span([-h + post, base, -h + 0.002], [h - post, lid, -h + 0.012]), { at });
  p.add('satin', '#101114', span([-h + 0.03, top, -h + 0.03], [h - 0.03, top + 0.002, h - 0.03]), { at });
  // Clear panels either side, and the door, with its pull.
  for (const sx of [-1, 1]) p.add('glass', '#c4d6df', span([sx * (h - 0.01), base, -h + post], [sx * (h - 0.006), lid, h - post]), { at });
  p.add('glass', '#c4d6df', span([-h + post, base + 0.004, h - 0.01], [h - post, lid - 0.004, h - 0.006]), { at });
  p.add('satin', '#101114', box(0.012, 0.1, 0.012, 0.003).translate(h - 0.045, 0.26, h), { at });
  // The screen and its knob, on the front of the base.
  p.add('glow', '#0b1a26', span([0.06, 0.022, h], [0.14, 0.054, h + 0.0015]), { at });
  p.add('satin', '#3a3d43', rod([0.02, 0.039, h], [0.02, 0.039, h + 0.012], 0.012, 12), { at });

  // Inside: the bed on its two rods and screw, the rails, and the head on its bar.
  p.add('satin', '#41444b', span([-0.13, 0.118, -0.13], [0.13, 0.128, 0.13], 0.002), { at });
  p.add('satin', '#1b1c1f', span([-0.15, 0.1, -0.165], [0.15, 0.118, -0.11]), { at });
  for (const x of [-0.14, 0.14]) p.add('metal', BRIGHT, rod([x, base, -0.15], [x, lid, -0.15], 0.005, 8), { at });
  p.add('metal', '#7d8086', rod([0, base, -0.15], [0, lid, -0.15], 0.004, 6), { at });
  for (const sx of [-1, 1]) p.add('metal', '#55585e', span([sx * 0.155, 0.375, -0.17], [sx * 0.17, 0.39, 0.17]), { at });
  p.add('metal', BRIGHT, span([-0.17, 0.36, -0.012], [0.17, 0.376, 0.004]), { at });
  p.add('satin', '#2b2e34', box(0.052, 0.078, 0.05, 0.004).translate(-0.03, 0.335, 0.03), { at });
  p.add('satin', '#8a8d93', disc(0.016, 10).rotateX(Math.PI / 2).translate(-0.03, 0.34, 0.0555), { at }); // its fan
  p.add('metal', '#b98b3a', cyl(0.0012, 0.014, 6, 0.005).translate(-0.03, 0.282, 0.03), { at, crease: 70 });

  // The print: a little boat, bow to the right.
  const boat = at.clone().multiply(place([-0.03, 0.128, 0]));
  p.add('satin', ORANGE, column([[-0.04, -0.019], [0.012, -0.021], [0.046, 0], [0.012, 0.021], [-0.04, 0.019]], 0, 0.024, 0.003), { at: boat });
  p.add('satin', ORANGE, box(0.03, 0.026, 0.028).translate(-0.01, 0.037, 0), { at: boat });
  p.add('satin', ORANGE, box(0.038, 0.005, 0.034, 0.001).translate(-0.01, 0.0525, 0), { at: boat });
  p.add('satin', ORANGE, cyl(0.005, 0.014, 8).translate(-0.01, 0.055, 0), { at: boat, crease: 50 });

  // The spool in use, upright on an arm at the side, and the tube that carries its filament up
  // and over to the head. The top of the tube is the top of the whole thing.
  p.add('satin', CASE, rod([h, 0.27, 0], [h + 0.085, 0.27, 0], 0.012, 10), { at });
  // (The spool is a spool's size, not enlarged with the printer; `off` is its rim, in the printer's measure.)
  spool(ORANGE, place([PRINTER.at[0] + (h + 0.008) * scale, PRINTER.at[1] + 0.27 * scale, PRINTER.at[2]], 90, 90));
  const R = 0.003;
  const off = [h + 0.008 + 0.034 / scale, 0.27 + 0.1 / scale];
  const path = (apex) => [[off[0], off[1], 0.01], [off[0] + 0.01, off[1] + 0.09, 0], [0.13, apex, -0.035], [0.02, apex - 0.05, -0.085], [-0.03, top + 0.012, -0.12]];
  const highest = (apex) => Math.max(...new THREE.CatmullRomCurve3(path(apex).map((q) => new THREE.Vector3(...q))).getPoints(400).map((q) => q.y));
  let apex = 0.5;
  for (let i = 0; i < 4; i++) apex += (H - TABLE.top) / scale - R - highest(apex);
  p.add('satin', '#e9ebed', tube(path(apex), R, 6, 40), { at, crease: 70 });
  p.add('metal', BRIGHT, cyl(0.006, 0.012, 8).translate(-0.03, top, -0.12), { at, crease: 50 });
}

// On the table beside it: a scraper, two test cubes and a spare part.
{
  const y = TABLE.top;
  const scraper = place([0.33, y, 0.17], 35);
  p.add('metal', BRIGHT, box(0.05, 0.0012, 0.07).translate(0, 0.0006, 0.04), { at: scraper });
  p.add('satin', '#d1262b', box(0.03, 0.018, 0.09, 0.005).translate(0, 0.009, -0.04), { at: scraper });
  p.add('satin', '#1f66c9', box(0.02, 0.02, 0.02, 0.001), { at: place([0.46, y + 0.01, 0.12], 20) });
  p.add('satin', '#1f9f55', box(0.02, 0.02, 0.02, 0.001), { at: place([0.5, y + 0.01, 0.17], -25) });
  p.add('satin', '#f1f1ee', cyl(0.022, 0.03, 12).translate(0.42, y, -0.13), { crease: 40 });
  p.add('satin', '#f1f1ee', cyl(0.034, 0.006, 6).translate(0.42, y, -0.13));
}

await p.save(OUT, { size: [1.2, H, 0.65] });
