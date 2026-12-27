import * as THREE from 'three';
import { bar, block, pad, prism, tint } from './Parts.js';

// ------------------------------------------------------------------ what is seen through the glass

/**
 * How far below the window sills a passenger body's floor is sunk (geometry/Shell.js cuts the well).
 * From the pavement you look down through the side glass onto seats that stand on it, a console
 * between them and the far door's lining, where there used to be a painted deck at sill height.
 */
export const WELL = 0.4;

/** Cloth and plastics. A kind says `cabin: 'light'` for the paler of the two. */
const TONES = {
  dark: { seat: '#303335', base: '#25282a', lining: '#17191b', dash: '#101213', wheel: '#131516' },
  light: { seat: '#7d786e', base: '#615d55', lining: '#2b2b28', dash: '#151615', wheel: '#17191a' },
};
export const cabinTones = (k) => TONES[k.cabin] ?? TONES.dark;

const LEAN = 0.15; // how far a seat's back is laid back, radians

/**
 * Where the driver sits and what they hold: the middle of the seat (x), the middle of the
 * steering wheel's rim and its lean. (A street that drives on the right has the whole vehicle
 * mirrored, and this with it.)
 */
export const helm = (gw, belt, cowl) => ({ x: -gw * 0.24, wheel: [-gw * 0.24, belt + 0.09, cowl - 0.51], rake: 0.42 });

/**
 * How far above the window sills a seat's back reaches. In a car the sills are at the shoulder;
 * a van's screen starts lower than that, and its seats and whoever sits in them stand well above it.
 */
export const seatRise = (k) => (k.van ? 0.42 : Math.min(0.19, (k.H - k.belt) * 0.4));

/**
 * Where each row of seats has its back, front to rear (z). The second row sits a legroom behind
 * the first whatever the tail does behind it, so a long-roofed car has a load space and a fastback
 * doesn't put its passengers' heads through the back glass.
 */
export function seatRows(k, cowl, deck) {
  const front = cowl - (k.van ? 0.9 : 0.93); // (a van's cab is short: its seats are against the partition)
  if (k.van || k.workRack) return [front];
  const second = Math.max(deck + 0.61, front - 0.95);
  return k.rows === 3 ? [front, second, second - 0.85] : [front, second];
}

/**
 * Fits out a cabin. `plan` says where things are:
 *
 *   cowl, deck   the feet of the windshield and of the back glass (z)
 *   gw           the greenhouse's width
 *   belt         the window sills' height, and `floor` the height the seats stand on (the well's
 *                floor, or the sills themselves where the body has no well)
 *   rows         where each row's back is (seatRows)
 *   ceiling(z)   the height of the roof or glass over a station
 *   mirror       where the rear-view mirror hangs: a point just inside the top of the windshield
 *
 * Seats, console, wheel and mirror are `fine`: close-up only. `rough` gets what stands in for
 * them across the street, a few boxes whose outline shows against the far windows. The dashboard
 * is in `trim`, at both distances.
 */
export function furnish(k, { cowl, gw, belt, floor, rows, ceiling, mirror }, { trim, fine, rough }) {
  const tone = cabinTones(k);
  const sunk = belt - floor > 0.2;
  const { x: driver, wheel: at, rake } = helm(gw, belt, cowl);
  const span = k.H - belt;
  const shoulder = belt + seatRise(k);

  for (const [row, z] of rows.entries()) {
    const bench = row > 0;
    const width = bench ? gw * 0.8 : 0.46;
    const places = bench ? [0] : [driver, -driver];
    const heads = bench ? (width > 1.3 ? [-0.31, 0, 0.31] : [-0.26, 0.26]).map((f) => f * width) : [0];
    // A seat's cushion is as high off the floor as its back is thick with stuffing: about 0.2.
    const base = sunk ? floor + 0.2 : belt - 0.02;
    // Under a falling roof the back is shorter, and there may be no room for a head restraint at all.
    const top = Math.min(shoulder - (bench ? 0.03 : 0), ceiling(z - 0.1) - 0.05);
    const head = Math.min(top + Math.min(0.15, span * 0.34), ceiling(z - 0.13) - 0.045);
    for (const x of places) {
      if (sunk) fine.push(tint(pad(width, 0.2, 0.5, { round: 0.12, soft: 0.5 }).translate(x, floor, z + 0.23), tone.base));
      const height = top - base + 0.03;
      const back = pad(width, height, 0.12, { taper: bench ? 0.97 : 0.88, round: bench ? 0.12 : 0.28 });
      fine.push(tint(back.rotateX(-LEAN).translate(x, base - 0.03, z), tone.seat));
      const zTop = z - Math.sin(LEAN) * height;
      if (head - top >= 0.09) for (const hx of heads) {
        fine.push(tint(pad(0.25, head - top + 0.015, 0.09, { round: 0.36 }).translate(x + hx, top - 0.015, zTop + 0.005), tone.base));
      }
      // Across the street: the back's outline, and the head restraints over it.
      rough.push(block(width * 0.92, top - belt + 0.3, 0.12, x, (top + belt - 0.3) / 2, z - 0.03, tone.seat, -LEAN));
      if (head - top >= 0.09) for (const hx of heads) rough.push(block(0.22, head - top, 0.1, x + hx, (head + top) / 2, zTop, tone.base));
    }
  }

  // The dashboard: a wedge under the screen whose top rises towards the driver, clear of the glass.
  const brow = belt + 0.07;
  const face = sunk ? [[cowl - 0.4, belt - 0.15], [cowl - 0.03, belt - 0.15]] : [[cowl - 0.4, belt - 0.02]];
  trim.push(tint(prism([[cowl - 0.03, belt - 0.02], [cowl - 0.34, brow], [cowl - 0.4, brow - 0.05], ...face], gw * 0.93), tone.dash));
  fine.push(block(0.36, 0.05, 0.15, driver, brow + 0.012, cowl - 0.335, tone.dash)); // the hood over the instruments
  if (sunk) {
    // The console runs back from the dashboard between the front seats, with an armrest on it.
    const from = cowl - 0.4, to = rows[0] - 0.08;
    fine.push(block(0.2, 0.24, from - to, 0, floor + 0.12, (from + to) / 2, tone.lining));
    fine.push(tint(pad(0.17, 0.07, 0.3, { round: 0.3, soft: 0.5 }).translate(0, floor + 0.23, rows[0] + 0.12), tone.base));
  }

  // The wheel on its column: a rim, a hub and a spoke across it.
  const set = (geo) => geo.rotateX(rake).translate(...at);
  fine.push(tint(set(new THREE.TorusGeometry(0.15, 0.017, 4, 12)), tone.wheel));
  fine.push(tint(set(new THREE.BoxGeometry(0.27, 0.04, 0.018)), tone.wheel));
  fine.push(tint(set(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 6).rotateX(Math.PI / 2)), tone.wheel));
  const axis = [0, -Math.sin(rake), Math.cos(rake)];
  fine.push(bar(at, at.map((v, i) => v + axis[i] * 0.3), 0.055, 0.055, tone.dash, [0, 1, 0]));

  // The rear-view mirror, on a stalk from the head of the screen, and a sun visor folded up each side of it.
  if (mirror) {
    const [mx, my, mz] = mirror;
    fine.push(block(0.21, 0.062, 0.022, mx, my, mz, '#17191b'), block(0.024, 0.07, 0.024, mx, my + 0.05, mz + 0.012, '#17191b'));
    for (const side of [-1, 1]) fine.push(block(gw * 0.3, 0.014, 0.13, side * gw * 0.25, my + 0.062, mz - 0.1, tone.base, 0.2));
  }
}
