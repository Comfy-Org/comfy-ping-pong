import * as THREE from 'three';
import { lampStyle } from '../Kinds.js';
import { cbox, facePanel, inset, rim, soften, tint } from './Parts.js';
import { LAYERS, headlampReach } from './Lamps.js';

/**
 * The openings in a car's nose and tail: the grille between the headlamps, the intake low in the
 * bumper, the valance under the boot. Each is a dark panel at the bottom of a raised surround, as
 * the lamps are, so it is seen to go into the body and not to be painted on it.
 *
 * And the plates, front and rear: plain pressed blanks, with nothing on them.
 */

const BACK = '#0f1011', BAR = '#2c2e31', CHROME = '#b8bcc0', SHADOW = '#08090a', PLATE = '#ecebe4';

/**
 * A dark opening in the panel at z = Z, which faces `facing` (+1 the nose, −1 the tail). Its
 * surround is the car's own paint, or `frame` if that's a colour.
 */
export function opening(outline, Z, facing, { body, trim, bulk }, level, frame = null, backing = BACK) {
  const at0 = LAYERS[level];
  const z = (lift) => Z + facing * lift;
  if (at0.lip) {
    const outer = inset(outline, -0.013);
    const surround = [facePanel(outer, z(at0.lip), facing, [outline]), rim(outer, z(-0.03), z(at0.lip))];
    if (frame) trim.push(...surround.map((g) => tint(g, frame)));
    else body.push(...surround);
    trim.push(tint(rim(outline, z(at0.housing), z(at0.lip), false), SHADOW));
  }
  (level === 2 ? bulk : trim).push(tint(facePanel(outline, z(at0.housing), facing), backing));
}

/** A blank plate standing a little off the panel at z = Z, in a thin dark frame. */
export function blankPlate(y, Z, facing, { trim, fine, bulk }, level) {
  const z = Z + facing * (LAYERS[level].lip + 0.008);
  (level === 2 ? bulk : trim).push(cbox(0.305, 0.152, 0.012, 0, y, z, PLATE));
  fine.push(cbox(0.325, 0.172, 0.01, 0, y, z - facing * 0.004, '#1b1d20'));
}

/**
 * The nose of a car between and below its headlamps, whose middle is at height `hy`.
 * Returns the height of the front plate.
 */
export function noseOpenings(k, F, hy, parts, level) {
  const { trim, fine } = parts;
  const at0 = LAYERS[level];
  const style = k.grille ?? { slim: 'none', suv: 'crate', truck: 'crate' }[k.lights] ?? 'bars';
  const lamp = headlampReach(lampStyle(k).face);
  const half = k.W / 2 - lamp.inner - 0.045; // as far as the grille can reach before the lamps
  const bars = F + at0.housing + 0.007;

  // The intake, low in the bumper, and the plate over it.
  const low = k.clr + 0.045, slot = style === 'crate' ? 0.085 : 0.07;
  const wide = k.W * (style === 'none' ? 0.34 : 0.3);
  opening(soften([[-wide, low + slot], [wide, low + slot], [wide * 0.93, low], [-wide * 0.93, low]], 0.022), F, 1, parts, level);
  if (level === 0) fine.push(cbox(wide * 1.86, 0.01, 0.012, 0, low + slot / 2, bars, BAR));
  const plateY = low + slot + 0.02 + 0.076;
  blankPlate(plateY, F, 1, parts, level);
  if (style === 'none') return plateY;

  // The grille. A saloon's is a low trapezoid of bars; an SUV's or a truck's stands upright, in a crate.
  const upright = style === 'crate';
  const top = hy + (upright ? lamp.hi - 0.004 : 0.032);
  const bottom = Math.max(plateY + 0.1, hy - (upright ? 0.22 : 0.14));
  if (top - bottom < 0.06) return plateY;
  const foot = half * (upright ? 0.9 : 0.78);
  const outline = soften([[-half, top], [half, top], [foot, bottom], [-foot, bottom]], upright ? 0.03 : 0.02);
  opening(outline, F, 1, parts, level, k.pickup ? '#1c1e20' : CHROME);
  if (level > 0) return plateY;
  const width = (y) => 2 * THREE.MathUtils.lerp(foot, half, (y - bottom) / (top - bottom)) - 0.03;
  const rows = Math.max(2, Math.round((top - bottom) / (upright ? 0.05 : 0.036)) - 1);
  for (let i = 1; i <= rows; i++) {
    const y = bottom + (top - bottom) * i / (rows + 1);
    fine.push(cbox(width(y), 0.011, 0.012, 0, y, bars, BAR));
  }
  if (upright) {
    for (let x = -foot + 0.09; x < foot - 0.02; x += 0.09) fine.push(cbox(0.011, top - bottom - 0.02, 0.01, x, (top + bottom) / 2, bars - 0.002, BAR));
  }
  return plateY;
}

/**
 * The tail below the lamps: a dark valance low in the bumper with a reflector at each end, and the
 * plate in its pocket (in the middle, or `plate` out from it: a van's is on one of its doors).
 */
export function tailOpenings(k, B, plateY, parts, level, { pipe = true, plate = 0 } = {}) {
  const { trim, fine } = parts;
  const at0 = LAYERS[level];
  const low = k.clr + 0.04, wide = k.W * 0.33;
  opening(soften([[-wide, low + 0.075], [wide, low + 0.075], [wide * 0.94, low], [-wide * 0.94, low]], 0.02), B, -1, parts, level, null, '#141516');
  if (level === 0) {
    for (const s of [-1, 1]) fine.push(cbox(0.14, 0.022, 0.008, s * (k.W / 2 - 0.26), low + 0.14, B - 0.004, '#8f1820')); // reflectors
    if (pipe) {
      const tip = new THREE.CylinderGeometry(0.034, 0.034, 0.07, 12, 1, true).rotateX(Math.PI / 2).translate(-wide * 0.66, low + 0.036, B - at0.lip + 0.02);
      fine.push(tint(tip, '#9a9ea3'));
    }
  }
  // The plate sits in a shallow pocket.
  const w = 0.2, h = 0.105;
  opening(soften([[plate - w, plateY + h], [plate + w, plateY + h], [plate + w, plateY - h], [plate - w, plateY - h]], 0.02), B, -1, parts, level, null, '#1d1f22');
  const z = B - at0.housing - 0.007;
  (level === 2 ? parts.bulk : trim).push(cbox(0.305, 0.152, 0.01, plate, plateY, level ? B - at0.light : z, PLATE));
}
