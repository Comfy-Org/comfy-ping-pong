/**
 * The fleet: what each kind of vehicle measures, and which kinds and paints turn up by default.
 * No three.js here, so a city can read the list without fetching a model.
 */

/**
 * Real-car proportions. L/W/H overall, wb wheelbase, fo front overhang, r tyre radius, tw tyre width,
 * clr sill height, nose/belt/deck heights, and the greenhouse's z stations (cowl, roof front/rear,
 * deck) as offsets from the front (+) and back (−) of the car.
 */
export const KINDS = {
  // Toyota Camry-ish mid-size sedan.
  sedan: {
    L: 4.88, W: 1.84, H: 1.44, wb: 2.82, fo: 0.98, r: 0.34, tw: 0.23, clr: 0.2,
    nose: 0.74, belt: 0.98, deck: 1.0,
    cowl: 1.62, roofF: 2.44, roofR: 3.56, deckZ: 4.22, bpillar: 0.48,
    lights: 'sedan',
  },
  // Honda Civic-ish compact.
  compact: {
    L: 4.55, W: 1.8, H: 1.41, wb: 2.73, fo: 0.92, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.7, belt: 0.95, deck: 0.97,
    cowl: 1.52, roofF: 2.3, roofR: 3.4, deckZ: 4.02, bpillar: 0.47,
    lights: 'sedan',
  },
  // Tesla Model 3-ish electric fastback: short nose, long sloping roof.
  fastback: {
    L: 4.72, W: 1.85, H: 1.44, wb: 2.88, fo: 0.86, r: 0.35, tw: 0.24, clr: 0.18,
    nose: 0.66, belt: 0.94, deck: 0.98,
    cowl: 1.38, roofF: 2.2, roofR: 3.3, deckZ: 4.36, bpillar: 0.5,
    lights: 'slim',
  },
  // VW Golf-ish hatchback: chopped tail.
  hatch: {
    L: 4.28, W: 1.79, H: 1.46, wb: 2.63, fo: 0.88, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.74, belt: 0.96, deck: 0.92,
    cowl: 1.5, roofF: 2.26, roofR: 3.86, deckZ: 4.18, bpillar: 0.52,
    lights: 'sedan', hatch: true,
  },
  // Toyota RAV4-ish compact SUV.
  suv: {
    L: 4.6, W: 1.86, H: 1.69, wb: 2.69, fo: 0.92, r: 0.37, tw: 0.24, clr: 0.3,
    nose: 0.98, belt: 1.12, deck: 1.06,
    cowl: 1.5, roofF: 2.2, roofR: 4.22, deckZ: 4.5, bpillar: 0.56,
    lights: 'suv', hatch: true,
  },
  // Short, upright car behind the bicycle stand in IMG_0212.
  // Wheelbase, overhangs and roof height estimated against the bicycle wheels.
  curbWagon: {
    L:4.18,W:1.80,H:1.60,wb:2.55,fo:.82,r:.328,tw:.212,clr:.205,
    nose:.855,belt:1.005,deck:1.014,cowl:1.20,roofF:1.83,roofR:3.86,
    deckZ:4.07,bpillar:.53,lights:'pillar',hatch:true,
  },
  // Ford Explorer-ish mid-size SUV.
  suvL: {
    L: 5.05, W: 1.99, H: 1.78, wb: 3.02, fo: 0.92, r: 0.39, tw: 0.26, clr: 0.32,
    nose: 1.05, belt: 1.18, deck: 1.12,
    cowl: 1.56, roofF: 2.3, roofR: 4.66, deckZ: 4.94, bpillar: 0.6,
    lights: 'suv', hatch: true,
  },
  // Crew-cab pickup across the street in IMG_0212. Dimensions are estimated.
  pickup: {
    L:5.62,W:2.02,H:1.88,wb:3.46,fo:.98,r:.39,tw:.265,clr:.35,
    nose:1.20,belt:1.29,deck:1.25,cowl:1.53,roofF:2.13,roofR:3.83,
    deckZ:3.99,bpillar:.52,lights:'truck',pickup:true,
  },
  // The short overhangs and cab-forward roof of the Jaguar I-PACE.
  sensorCar: {
    L: 4.68, W: 1.90, H: 1.56, wb: 2.99, fo: 0.83, r: 0.36, tw: 0.24, clr: 0.21,
    nose: 0.83, belt: 1.04, deck: 1.17, cowl: 1.25, roofF: 2.13, roofR: 3.63,
    deckZ: 4.38, bpillar: 0.49, lights: 'slim', hatch: true, autonomous: true,
  },
  // Mercedes Sprinter / Ford Transit-ish high-roof delivery van.
  van: {
    L: 5.93, W: 2.02, H: 2.72, wb: 3.66, fo: 1.0, r: 0.37, tw: 0.24, clr: 0.34,
    nose: 1.12, belt: 1.32, deck: 2.72,
    cowl: 0.86, roofF: 1.62, roofR: 1.62, deckZ: 2.05, bpillar: 0,
    lights: 'van', van: true,
  },
  // A 40-foot low-floor city bus.
  bus: {
    L: 12.2, W: 2.59, H: 3.2, wb: 7.06, fo: 2.25, r: 0.5, tw: 0.3, clr: 0.3, belt: 1.2,
    lights: 'bus', bus: true,
  },
};

// The other white pickup in IMG_0212/0213 has a single row of seats and
// carries a pale load on a rack over its cab. It is a parked variant only.
KINDS.workPickup={...KINDS.pickup,roofR:3.01,deckZ:3.18,workRack:true};
/** Which kind each car index gets: mostly sedans and SUVs, with a van and a bus every so often. */
export const SEQ = ['sedan', 'suv', 'compact', 'fastback', 'hatch', 'suvL', 'sedan', 'van', 'suv', 'compact', 'fastback', 'sedan', 'hatch', 'bus', 'suv', 'suvL'];

/** Street paint: mostly white, silver, grey and black, with some colour. */
export const PAINT = ['#eeeeea', '#b9bdc1', '#1b1d20', '#5e6368', '#1f3350', '#8e1c21', '#f4f4f0', '#2e4a3c', '#9aa3ab', '#33475f', '#6b1f2a', '#d8d2c4', '#2a2c30', '#3f6ea3'];

export const BUS_SILVER = '#c9ccce';
export const BUS_TRIM = '#495860';
export const VAN_WHITE = '#f1f1ee';

// The two handles sit just ahead of their own door edges. The fuel door
// in IMG_0212 is a useful independent landmark on the rear quarter panel.
export const wagonDoors = {handles:[.27,-.74], handleHeight:.915, pillar:.09, rake:.30, rearDivider:-.96};

/** The front and rear axle z positions. */
export function axles(k) {
  const zf = k.L / 2 - k.fo;
  return [zf, zf - k.wb];
}

/** The top of the load carried over the work pickup's cab. */
export const WORK_RACK_TOP=2.17;
