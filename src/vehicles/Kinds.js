/**
 * The fleet: what each kind of vehicle measures, and which kinds and paints turn up by default.
 * No three.js here, so a city can read the list without fetching a model.
 */

/**
 * Everyday proportions, in metres. L/W/H overall, wb wheelbase, fo front overhang, r tyre radius,
 * tw tyre width, clr sill height, nose/belt/deck heights, and the greenhouse's z stations (cowl,
 * roof front/rear, deck) as offsets from the front (+) and back (−) of the car.
 *
 * No kind is any maker's model: none carries a badge, a logo or a name, and every plate is blank.
 *
 *   lights  which family of lamps and trim it wears (sedan, slim, suv, pillar, truck, van, bus, box)
 *   face    the headlamps' shape, when it isn't the family's usual one (see lampStyle)
 *   tail    the tail lamps' shape, likewise
 *   rims    the wheel it rolls on (geometry/Wheels.js: twin, seven, ten, star, multi, aero, cap, steel, truck)
 *   grille  bars, crate or none, when it isn't the family's usual one (geometry/Fascia.js)
 *   doors   2 for one long door a side
 *   hatch, rails, slider   a tailgate with a lip over it; bars on the roof; a rear door that slides
 *   box     a cab (cabW, cabH, cabL) with a square cargo box behind it, its floor at `floor`
 *   rows    3 for a third row of seats (two, or one in a van's cab, otherwise)
 *   cabin   'light' for pale upholstery (geometry/Cabin.js); charcoal otherwise
 *   caliper the colour of its brake calipers, where the wheels show them
 *   glassRoof   a pane let into the roof
 */
export const KINDS = {
  // Mid-size sedan.
  sedan: {
    L: 4.88, W: 1.84, H: 1.44, wb: 2.82, fo: 0.98, r: 0.34, tw: 0.23, clr: 0.2,
    nose: 0.74, belt: 0.98, deck: 1.0,
    cowl: 1.62, roofF: 2.44, roofR: 3.56, deckZ: 4.22, bpillar: 0.48,
    lights: 'sedan', rims: 'twin',
  },
  // Compact sedan.
  compact: {
    L: 4.55, W: 1.8, H: 1.41, wb: 2.73, fo: 0.92, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.7, belt: 0.95, deck: 0.97,
    cowl: 1.52, roofF: 2.3, roofR: 3.4, deckZ: 4.02, bpillar: 0.47,
    lights: 'sedan', rims: 'seven', cabin: 'light',
  },
  // Electric fastback: short nose, long sloping roof.
  fastback: {
    L: 4.72, W: 1.85, H: 1.44, wb: 2.88, fo: 0.86, r: 0.35, tw: 0.24, clr: 0.18,
    nose: 0.66, belt: 0.94, deck: 0.98,
    cowl: 1.38, roofF: 2.2, roofR: 3.3, deckZ: 4.36, bpillar: 0.5,
    lights: 'slim', rims: 'aero', glassRoof: true,
  },
  // Hatchback: chopped tail.
  hatch: {
    L: 4.28, W: 1.79, H: 1.46, wb: 2.63, fo: 0.88, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.74, belt: 0.96, deck: 0.92,
    cowl: 1.5, roofF: 2.26, roofR: 3.86, deckZ: 4.18, bpillar: 0.52,
    lights: 'sedan', hatch: true, rims: 'star',
  },
  // Compact SUV.
  suv: {
    L: 4.6, W: 1.86, H: 1.69, wb: 2.69, fo: 0.92, r: 0.37, tw: 0.24, clr: 0.3,
    nose: 0.98, belt: 1.12, deck: 1.06,
    cowl: 1.5, roofF: 2.2, roofR: 4.22, deckZ: 4.5, bpillar: 0.56,
    lights: 'suv', hatch: true, rims: 'twin',
  },
  // Short, upright car behind the bicycle stand in IMG_0212.
  // Wheelbase, overhangs and roof height estimated against the bicycle wheels.
  curbWagon: {
    L:4.18,W:1.80,H:1.60,wb:2.55,fo:.82,r:.328,tw:.212,clr:.205,
    nose:.855,belt:1.005,deck:1.014,cowl:1.20,roofF:1.83,roofR:3.86,
    deckZ:4.07,bpillar:.53,lights:'pillar',hatch:true,rims:'steel',
  },
  // Mid-size SUV.
  suvL: {
    L: 5.05, W: 1.99, H: 1.78, wb: 3.02, fo: 0.92, r: 0.39, tw: 0.26, clr: 0.32,
    nose: 1.05, belt: 1.18, deck: 1.12,
    cowl: 1.56, roofF: 2.3, roofR: 4.66, deckZ: 4.94, bpillar: 0.6,
    lights: 'suv', hatch: true, rims: 'ten', rows: 3, glassRoof: true,
  },
  // Crew-cab pickup across the street in IMG_0212. Dimensions are estimated.
  pickup: {
    L:5.62,W:2.02,H:1.88,wb:3.46,fo:.98,r:.39,tw:.265,clr:.35,
    nose:1.20,belt:1.29,deck:1.25,cowl:1.53,roofF:2.13,roofR:3.83,
    deckZ:3.99,bpillar:.52,lights:'truck',pickup:true,rims:'ten',rimColor:'graphite',
  },
  // A driverless car: short overhangs, a cab-forward roof and a rack of sensors over it.
  sensorCar: {
    L: 4.68, W: 1.90, H: 1.56, wb: 2.99, fo: 0.83, r: 0.36, tw: 0.24, clr: 0.21,
    nose: 0.83, belt: 1.04, deck: 1.17, cowl: 1.25, roofF: 2.13, roofR: 3.63,
    deckZ: 4.38, bpillar: 0.49, lights: 'slim', hatch: true, autonomous: true, rims: 'ten', rimColor: 'graphite',
  },
  // High-roof delivery van.
  van: {
    L: 5.93, W: 2.02, H: 2.72, wb: 3.66, fo: 1.0, r: 0.37, tw: 0.24, clr: 0.34,
    nose: 1.12, belt: 1.32, deck: 2.72,
    cowl: 0.86, roofF: 1.62, roofR: 1.62, deckZ: 2.05, bpillar: 0,
    lights: 'van', van: true, rims: 'cap',
  },
  // A 40-foot low-floor city bus.
  bus: {
    L: 12.2, W: 2.59, H: 3.2, wb: 7.06, fo: 2.25, r: 0.5, tw: 0.3, clr: 0.3, belt: 1.2,
    lights: 'bus', bus: true, rims: 'truck',
  },
};

// The other white pickup in IMG_0212/0213 has a single row of seats and
// carries a pale load on a rack over its cab. It is a parked variant only.
KINDS.workPickup={...KINDS.pickup,roofR:3.01,deckZ:3.18,workRack:true};

// More shapes for the street. None is in SEQ, so a city gets one only by asking for it by name.
Object.assign(KINDS, {
  // Estate: the sedan's nose under a long roof, with an upright tailgate.
  wagon: {
    L: 4.86, W: 1.84, H: 1.48, wb: 2.84, fo: 0.97, r: 0.34, tw: 0.23, clr: 0.19,
    nose: 0.74, belt: 0.98, deck: 0.95,
    cowl: 1.62, roofF: 2.42, roofR: 4.4, deckZ: 4.68, bpillar: 0.5,
    lights: 'sedan', hatch: true, face: 'twin', rims: 'multi', rails: true, cabin: 'light',
  },
  // Two-door coupe: long doors, a low roof and a short deck.
  coupe: {
    L: 4.5, W: 1.87, H: 1.33, wb: 2.66, fo: 0.9, r: 0.35, tw: 0.25, clr: 0.16,
    nose: 0.67, belt: 0.92, deck: 0.95,
    cowl: 1.72, roofF: 2.52, roofR: 3.22, deckZ: 4.0, bpillar: 0.5,
    lights: 'sedan', face: 'blade', tail: 'bar', doors: 2, rims: 'star', rimColor: 'graphite', caliper: '#8f1d1a',
  },
  // People carrier: one box, a short sloping hood and a sliding door behind the front one.
  minivan: {
    L: 5.1, W: 1.98, H: 1.75, wb: 3.06, fo: 0.98, r: 0.36, tw: 0.24, clr: 0.2,
    nose: 0.9, belt: 1.08, deck: 1.04,
    cowl: 1.28, roofF: 2.12, roofR: 4.74, deckZ: 5.0, bpillar: 0.6,
    lights: 'sedan', hatch: true, face: 'twin', tail: 'upright', slider: true, rims: 'seven', rows: 3, cabin: 'light',
  },
  // City car: two doors, a wheel at each corner and round lamps.
  cityCar: {
    L: 3.62, W: 1.66, H: 1.52, wb: 2.36, fo: 0.68, r: 0.3, tw: 0.19, clr: 0.17,
    nose: 0.8, belt: 0.98, deck: 0.96,
    cowl: 1.02, roofF: 1.66, roofR: 3.3, deckZ: 3.54, bpillar: 0.5,
    lights: 'sedan', hatch: true, face: 'round', tail: 'round', doors: 2, rims: 'cap',
  },
  // Low-cab-forward delivery truck: a flat-nosed cab over the front axle and a plain box behind it.
  boxTruck: {
    L: 7.3, W: 2.44, H: 3.25, wb: 4.2, fo: 1.15, r: 0.4, tw: 0.24, clr: 0.42, belt: 1.42,
    cabW: 2.12, cabH: 2.32, cabL: 1.95, floor: 1.06,
    lights: 'box', box: true, rims: 'truck',
  },
});

/** The shape of a kind's head and tail lamps: its own, or its family's usual one. */
export function lampStyle(k) {
  const family = { slim: ['blade', 'bar'], suv: ['tall', 'wedge'], truck: ['stack', 'wedge'], van: ['stack', 'wedge'], pillar: ['tall', 'wedge'] }[k.lights]
    ?? [k.hatch ? 'tall' : 'twin', 'wedge'];
  return { face: k.face ?? family[0], tail: k.tail ?? family[1] };
}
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

/**
 * A wheel arch's lining stands this far off its tyre, metres (geometry/Arches.js makes it so):
 * the room a body has to move in on its springs (Ride.js keeps inside it).
 */
export const ARCH_ROOM = 0.065;

/** The front and rear axle z positions. */
export function axles(k) {
  const zf = k.L / 2 - k.fo;
  return [zf, zf - k.wb];
}

/**
 * Where a kind's doors are cut, as stations (z): `front` is the leading edge of the front door,
 * `pillar` the post between the two doors (or behind the only one), `rear` the foot of the rear
 * door's trailing edge, which leans back by `sweep` on its way up to the window sill. `quarter` is
 * a second post, for a body whose roof runs on behind the rear door: the door's glass ends there
 * and a fixed light takes up the rest. The paint's shut lines (Finishes.js) and the glass, posts
 * and handles (geometry/Car.js) are all laid out from this.
 */
export function doorLines(k) {
  if (k.bus || k.box) return null; // (theirs are part of their own models)
  const half = k.L / 2;
  const front = half - k.cowl - 0.08;
  if (k === KINDS.curbWagon) return { front, pillar: wagonDoors.pillar, rear: axles(k)[1] + k.r + 0.12, sweep: 0.115, quarter: null };
  if (k.van) return { front, pillar: half - k.deckZ, rear: half - k.deckZ - 1.3, sweep: 0, quarter: null };
  if (k.workRack) return { front, pillar: half - k.deckZ + 0.04, rear: half - k.deckZ + 0.04, sweep: 0, quarter: null };
  const between = (k.L - k.roofF - k.roofR) / 2 + 0.1; // midway along the roof, as a saloon's is
  // A long roof would put that post far behind the front seats: there, the front door is a door's length.
  const long = k.hatch && !k.autonomous && k.doors !== 2;
  const pillar = long ? Math.max(between, front - 1.2) : between;
  if (k.pickup) return { front, pillar, rear: half - k.deckZ + 0.04, sweep: 0.28, quarter: null };
  if (k.doors === 2) return { front, pillar, rear: pillar, sweep: 0, quarter: null };
  const rear = axles(k)[1] + k.r + 0.12, sweep = 0.28;
  const quarter = long && rear - sweep - (half - k.deckZ) > 0.45 ? rear - sweep + 0.02 : null;
  return { front, pillar, rear, sweep, quarter };
}

/**
 * The filler flap: [z, y] of its middle on the vehicle's side, or null where there is none to
 * show. (A bus's and a box truck's fillers are on their frames; the curb wagon's round one was
 * placed from its photograph.) An electric car's charging flap is the same square of bodywork.
 */
export function fuelDoor(k) {
  if (k.bus || k.box || k === KINDS.curbWagon) return null;
  const [, zr] = axles(k);
  const arch = k.r + 0.05, tail = -k.L / 2;
  if (k.van) return [zr - arch - 0.26, k.clr + 0.56];
  if (k.pickup) return [zr - arch - 0.3, k.belt - 0.28];
  // Behind the rear wheel where the tail is long enough to take it; over the front of the arch where it isn't.
  if (zr - arch - tail > 0.36) return [zr - arch - 0.16, k.belt - 0.21];
  const { rear, sweep, pillar } = doorLines(k);
  return [Math.min(zr + arch + 0.02, (Math.min(rear - sweep, pillar) + zr) / 2 + 0.1), k.belt - 0.16];
}

/** How high the middle of the rear plate stands: in a van's doors or a pickup's tailgate, under the lamps of anything else. */
export const tailPlate = (k) => (k.van ? 0.75 : k.pickup ? k.deck - 0.42 : k.deck - 0.37);

/**
 * How every body but a bus's is rounded off (geometry/Shell.js, `deform`): over the last `reach`
 * metres at each end its sides draw in, by `tuck` of its width at the very end, and its nose and
 * tail sweep back towards the corners, by `sweep` metres at its full width. The paint undoes this
 * to find where on the body it is (Finishes.js).
 */
export const ROUNDING = { reach: 0.8, tuck: 0.12, sweep: 0.23 };

/**
 * Where a kind's bonnet and its boot lid are cut, or null for a kind whose own model has its
 * panels (a bus, a truck, a van, the curb wagon). Like the doors', these are places on the body
 * before it is rounded off (ROUNDING), where every edge is straight; the paint draws them as shut
 * lines (Finishes.js).
 *
 *   bonnet  its two sides run forward from the foot of the screen (z = `cowl`), `half` out from
 *           the middle, and turn in to meet across the nose at z = `lead`; nothing below `floor`
 *   tail    a saloon's boot lid, or null: a hatch's tailgate and a pickup's are parts of their
 *           models (geometry/Car.js). Its two sides are `half` out from the middle; they run
 *           back along the deck from the rear screen (z = `reach`), over the edge of the tail
 *           and down it to the lower edge at `low`, under the plate. Nothing above `high`.
 */
export function lidLines(k) {
  if (k.bus || k.box || k.van || k === KINDS.curbWagon) return null;
  const half = k.L / 2;
  return {
    bonnet: { half: k.W / 2 * 0.8, lead: half - 0.14, cowl: half - k.cowl, floor: k.nose - 0.2 },
    // (The plate's pocket is 0.105 either way of its middle, and has a lip round it.)
    tail: k.hatch || k.pickup ? null
      : { half: k.W / 2 * 0.78, low: tailPlate(k) - 0.145, high: k.deck + 0.03, reach: half - k.deckZ + 0.02 },
  };
}

/** The top of the load carried over the work pickup's cab. */
export const WORK_RACK_TOP=2.17;
