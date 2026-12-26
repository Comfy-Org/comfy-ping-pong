/**
 * Chance that's the same every time: a crowd made from the same seed is the same crowd, which is
 * what lets a check walk it for ten minutes and say what it should have done.
 */

/** A source of numbers from 0 up to 1, the same run of them for the same seed (mulberry32). */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from 0 up to 1 that's always the same for the same whole number. */
export const chance = (n) => (Math.imul(n ^ (n >>> 15), 2654435761) >>> 0) / 4294967296;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** An angle brought into −π…π. */
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
