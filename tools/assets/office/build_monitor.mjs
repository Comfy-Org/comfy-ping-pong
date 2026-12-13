/**
 * Builds the desk monitors: a 27-inch screen (0.62 wide, 0.40 high) on a neck and a flat foot,
 * 0.50 to the top. Two of them, the same shape: `monitor_black.glb`, black all over, and
 * `monitor_white.glb`, white behind a black glass front. The screen faces +Z and is off.
 *
 * It's one finish, so one mesh: there are four dozen of these on the floor.
 *
 * Usage (from the repo root): node tools/assets/office/build_monitor.mjs [black|white out.glb]
 * With no arguments it writes both into public/assets/office/.
 */
import { box, column, prop, roundRect } from './kit.mjs';

const SIZE = [0.62, 0.5, 0.2];
const PANEL = { w: 0.62, h: 0.4, thick: 0.03, front: 0.064, bottom: 0.1 };
const GLASS = '#050608';

const LOOKS = {
  black: { shell: '#17181b', back: '#17181b', stand: '#1b1c1f', mark: '#3a3c40', rim: 0.008, chin: 0.02 },
  white: { shell: '#e6e7e4', back: '#dfe0dd', stand: '#e9eae7', mark: '#e6e7e4', rim: 0.004, chin: 0.004 },
};

async function build(look, out) {
  const { shell, back, stand, mark, rim, chin } = LOOKS[look];
  const { w, h, thick, front, bottom } = PANEL;
  const mid = bottom + h / 2;
  const p = prop(`monitor_${look}`, { satin: { roughness: 0.4 } });

  // The foot and the neck, which stands behind the screen.
  p.add('satin', stand, column(roundRect(-0.135, -0.1, 0.135, 0.1, 0.02, 2), 0, 0.012, 0.003));
  p.add('satin', stand, box(0.075, 0.25, 0.045, 0.006).translate(0, 0.012 + 0.125, -0.03));

  // The screen: its case, the thicker part of the back that the neck holds, and the glass.
  p.add('satin', shell, box(w, h, thick, 0.004).translate(0, mid, front - thick / 2));
  p.add('satin', back, box(0.42, 0.26, 0.024, 0.008).translate(0, mid, front - thick - 0.011));
  p.add('satin', GLASS, box(w - 2 * rim, h - rim - chin, 0.002).translate(0, mid + (chin - rim) / 2, front));
  // The maker's mark on the chin (the black one's chin is wide enough to have one).
  if (chin > 0.012) p.add('satin', mark, box(0.03, 0.005, 0.001).translate(0, bottom + chin / 2, front));

  await p.save(out, { size: SIZE });
}

const [look, out] = process.argv.slice(2);
if (look) {
  if (!LOOKS[look] || !out) throw new Error('usage: build_monitor.mjs [black|white out.glb]');
  await build(look, out);
} else {
  for (const each of Object.keys(LOOKS)) await build(each, `public/assets/office/monitor_${each}.glb`);
}
