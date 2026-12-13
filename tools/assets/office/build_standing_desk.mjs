/**
 * Builds the sit-stand desk: a birch top, 1.50 wide and 0.75 deep, on two black telescopic legs
 * with long feet and a bar between them. 0.74 to the top, which is its sitting height: the layout
 * stretches it upwards for a standing one (`scaleY`), and the legs are what grows.
 *
 * It's one finish, so one mesh: there are forty of these on the floor.
 *
 * Usage (from the repo root): node tools/assets/office/build_standing_desk.mjs [out.glb]
 */
import { box, prop } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/standing_desk.glb';

const TOP = { w: 1.5, d: 0.75, y: 0.74, thick: 0.036 };
const LEG = { x: 0.647, foot: 0.03, joint: 0.39 }; // where a leg stands; how high its foot is, and where the inner tube starts
const BIRCH = '#cda878';
const STEEL = '#18191b';

const p = prop('standing_desk', { matte: { roughness: 0.7 } });
const under = TOP.y - TOP.thick; // the underside of the top

p.add('matte', BIRCH, box(TOP.w, TOP.thick, TOP.d, 0.005).translate(0, under + TOP.thick / 2, 0));

// The frame under the top: a rail along the front and one along the back, a plate over each leg.
for (const z of [-0.2, 0.2]) p.add('matte', STEEL, box(2 * LEG.x - 0.06, 0.03, 0.04).translate(0, under - 0.015, z));
for (const side of [-1, 1]) {
  const x = side * LEG.x;
  p.add('matte', STEEL, box(0.09, 0.03, 0.56).translate(x, under - 0.015, 0));
  // The leg: a foot along the floor, the outer tube, and the inner one that slides up out of it.
  p.add('matte', STEEL, box(0.075, LEG.foot, 0.7, 0.006).translate(x, LEG.foot / 2, 0));
  p.add('matte', STEEL, box(0.075, LEG.joint - LEG.foot, 0.09, 0.004).translate(x, (LEG.joint + LEG.foot) / 2, 0));
  p.add('matte', STEEL, box(0.058, under - 0.03 - LEG.joint, 0.072).translate(x, (under - 0.03 + LEG.joint) / 2, 0));
}
// The bar that keeps the legs square, and the up-and-down buttons under the front edge.
p.add('matte', STEEL, box(2 * LEG.x - 0.058, 0.07, 0.025).translate(0, 0.53, -0.02));
p.add('matte', '#2b2c30', box(0.1, 0.018, 0.035, 0.003).translate(0.5, under - 0.009, TOP.d / 2 - 0.03));
p.add('matte', '#8f9296', box(0.05, 0.004, 0.012).translate(0.5, under - 0.012, TOP.d / 2 - 0.0125));

await p.save(OUT, { size: [TOP.w, TOP.y, TOP.d] });
