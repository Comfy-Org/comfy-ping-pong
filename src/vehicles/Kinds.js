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
 * The hollow pressed into a door behind its pull, for the fingers: half as long and half as high
 * as it is, round-ended; how far its middle is below the pull's, so that more of it shows under
 * the pull than over it; how deep it is, and how deep behind a pull that lies flush in its door.
 */
export const HANDLE_CUP = { half: [0.115, 0.05], drop: 0.008, depth: 0.014, flush: 0.006 };

/**
 * The pulls of a kind's doors, on a side, or null for a kind whose own model has them (a bus, a
 * truck, the curb wagon): the stations (z) of their middles, how high those are, and the hollow
 * behind each (`cup`: how high its middle is, half its length and height, its depth). The model
 * puts a pull at each (geometry/Car.js) and the paint shades the hollows (Finishes.js). Each is
 * on its own door with room for its hollow, by the edge the door opens at (a van's cab door has
 * its where it was, half way along). A door that slides opens at its leading edge, so its pull
 * is there, across the post from the front door's: a car's rear door that slides, and a van's
 * load door.
 */
export function doorHandles(k) {
  const doors = doorLines(k);
  if (!doors || k === KINDS.curbWagon) return null;
  const half = k.L / 2, { pillar } = doors, y = k.belt - 0.09;
  const cup = { y: y - HANDLE_CUP.drop, half: HANDLE_CUP.half, depth: k.autonomous ? HANDLE_CUP.flush : HANDLE_CUP.depth };
  if (k.workRack) return { at: [half - k.deckZ + 0.22], y, cup };
  if (k.van) return { at: [half - k.cowl - 0.55, pillar - 0.22], y, cup };
  if (k.doors === 2) return { at: [pillar + 0.22], y, cup };
  if (k.slider) return { at: [pillar + 0.22, pillar - 0.22], y, cup };
  // The rear door's: under the end of its glass where that ends at a post of its own. Else its
  // trailing edge leans back on its way up, and the pull is ahead of where that edge is at the
  // pull's own height (as the paint draws it), though no further back than a long door's would be.
  return { at: [pillar + 0.22, doors.quarter == null ? Math.max(pillar - 0.75, doorTrail(k, doors, y) + 0.2) : doors.quarter + 0.2], y, cup };
}

/** Where the trailing edge of a kind's rear door is at a height: it leans back on its way up, as the paint draws it. */
function doorTrail(k, doors, y) {
  const foot = doorFoot(k), rise = Math.min(1, Math.max(0, (y - foot) / (k.belt - foot)));
  return doors.rear - doors.sweep * rise * rise * (3 - 2 * rise);
}

/**
 * The track of a rear door that slides (`slider`, and a van's load door), or null for a kind
 * whose doors are hung: the slot in the bodywork behind the door that its arm runs back along.
 * `from` its front end, just behind the door's trailing edge, back `to` its rear end, both as
 * places on the side as it is built; how high its middle is; and half its own height. A car's
 * is in the flat of the side under the roll of the shoulder, in line with the pulls; it is as
 * long as a door of that width slides to clear its opening, and stops short of where the tail
 * begins to turn the corner. A van's is half way up its load door, which is as high as the van,
 * and that door slides back nearly its own width along the load. The paint draws it
 * (Finishes.js): it is a slot, and nothing stands on the body.
 */
export function slideTrack(k) {
  if (!k.slider && !k.van) return null;
  const doors = doorLines(k), y = k.van ? (doorFoot(k) + doorTop(k)) / 2 : k.belt - 0.11;
  const trailing = doorTrail(k, doors, y);
  const from = trailing - 0.025;
  return { from, to: Math.max(from - (k.van ? 0.85 : 0.62) * (doors.pillar - trailing), -k.L / 2 + 0.45), y, half: k.van ? 0.016 : 0.011 };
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

/** Half the filler flap's width and half its height: a van's and a pickup's are the larger. */
export const flapHalf = (k) => (k.van || k.pickup ? [0.085, 0.075] : [0.075, 0.062]);

/** How high the middle of the rear plate stands: on one of a van's back doors or in a pickup's tailgate, under the lamps of anything else. */
export const tailPlate = (k) => (k.van ? 0.75 : k.pickup ? k.deck - 0.42 : k.deck - 0.37);

/**
 * How high the foot of a van's back doors is: the line between the two of them comes down to
 * here (backDoors), and the rear bumper's upper edge is here (seamLines).
 */
export const backDoorFoot = (k) => k.clr + 0.25;

/**
 * A van's back doors, or null for any other kind: a pair, each hung at its outer edge, that shut
 * on each other down the middle of the tail and down on to the rear bumper. `half` is how far
 * out each is hung, as the tail is laid out (before its corners are rounded off: ROUNDING),
 * inboard of the lamps; above the window sills that edge leans in with the sides (tumblehome).
 * `foot` and `top` are their lower and upper edges. The paint draws their shut lines
 * (Finishes.js). `hinges` is how high each of a door's hinges is, clear of the lamps; one door
 * carries the plate (`plate`: how far out its middle is), so that the line between the two does
 * not cross it, and the other the handle that opens them (`handle`: how far out, how high).
 */
export function backDoors(k) {
  if (!k.van) return null;
  return { half: k.W / 2 * 0.75, foot: backDoorFoot(k), top: k.H - 0.17, hinges: [0.76, 1.62, 2.34], plate: -k.W / 2 * 0.38, handle: [0.1, 1.12] };
}

/**
 * How every body but a bus's is rounded off (geometry/Shell.js, `deform`): over the last `reach`
 * metres at each end its sides draw in, by `tuck` of its width at the very end, and its nose and
 * tail sweep back towards the corners, by `sweep` metres at its full width. The paint undoes this
 * to find where on the body it is (Finishes.js).
 */
export const ROUNDING = { reach: 0.8, tuck: 0.12, sweep: 0.23 };

/**
 * Where a kind's bonnet and its boot lid are cut, or null for a kind whose own model has its
 * panels (a bus, a truck, the curb wagon). Like the doors', these are places on the body
 * before it is rounded off (ROUNDING), where every edge is straight; the paint draws them as shut
 * lines (Finishes.js).
 *
 *   bonnet  its two sides run forward from the foot of the screen (z = `cowl`), `half` out from
 *           the middle, and turn in to meet across the nose at z = `lead`; nothing below `floor`.
 *           (A van's nose is short and falls away steeply: its bonnet stops a little further
 *           back, on the slope, short of the brow over the grille.)
 *   tail    a saloon's boot lid, or null: a hatch's tailgate, a pickup's and a van's back doors
 *           are parts of their models (geometry/Car.js). Its two sides are `half` out from the
 *           middle; they run back along the deck from the rear screen (z = `reach`), over the
 *           edge of the tail and down it to the lower edge at `low`, under the plate. Nothing
 *           above `high`.
 */
export function lidLines(k) {
  if (k.bus || k.box || k === KINDS.curbWagon) return null;
  const half = k.L / 2;
  return {
    bonnet: { half: k.W / 2 * 0.8, lead: half - (k.van ? 0.17 : 0.14), cowl: half - k.cowl, floor: k.nose - 0.2 },
    // (The plate's pocket is 0.105 either way of its middle, and has a lip round it.)
    tail: k.hatch || k.pickup || k.van ? null
      : { half: k.W / 2 * 0.78, low: tailPlate(k) - 0.145, high: k.deck + 0.03, reach: half - k.deckZ + 0.02 },
  };
}

/** How high the foot of a door is: the top of the sill it shuts on. */
export const doorFoot = (k) => k.clr + 0.14;

/**
 * How high a kind's rear door stands. A car's ends at its window sill, where its glass begins.
 * A van's load door is one panel from the sill it shuts on to under the roof: the paint closes
 * it over its top (Finishes.js), and nothing stands on its edges.
 */
export const doorTop = (k) => (k.van ? k.H - 0.2 : k.belt);

/** How far out from an axle the edge of a lofted body's wheel opening is, fore or aft, at height y. */
function archEdge(k, y) {
  const R = k.r + 0.05;
  return y <= k.r ? R : Math.sqrt(Math.max(0, R * R - (y - k.r) ** 2));
}

/**
 * The small lamps on a car's flanks, as [z, y] of their middles: an amber repeater on each front
 * wing and a red marker on each rear quarter, a hand's breadth over the sill. Each stands where
 * it always did unless that is on the wheel opening or all but (a city car's wheels are that
 * near its ends): then it moves along to stand clear of the opening.
 */
export function sideMarkers(k) {
  const half = k.L / 2, [zf, zr] = axles(k), y = k.clr + 0.3;
  // (From an end of the car to the edge of the opening, at the lamp's height.)
  const ahead = half - zf - archEdge(k, y), behind = zr + half - archEdge(k, y);
  const place = (usual, room) => (usual <= room - 0.055 ? usual : room - 0.07);
  return { front: [half - place(0.35, ahead), y], rear: [-half + place(0.36, behind), y] };
}

/**
 * Where along the body a place on its flank was before its ends were rounded off: the ends of a
 * flank are swept back (deform, in geometry/Shell.js), the more the nearer the end.
 */
function unswept(k, z) {
  let z0 = Math.abs(z);
  for (let i = 0; i < 16; i++) z0 = Math.abs(z) + ROUNDING.sweep * nearEnd(k, z0) ** 2;
  return Math.sign(z) * z0;
}
/** How near an end of the body a place along it is: nought where the rounding begins, one at the very end. */
const nearEnd = (k, z) => Math.min(1, Math.max(0, (Math.abs(z) - (k.L / 2 - ROUNDING.reach)) / ROUNDING.reach));

/**
 * The seams along a kind's flanks, or null for a kind whose flanks are its own model's (a bus, a
 * truck, the curb wagon, the driverless car with its sensors): where each bumper ends and the
 * wing over it begins, and the top of the sill. Like lidLines', these are places on the body
 * before it is rounded off, [z, y] on its side, and the paint draws them (Finishes.js).
 *
 *   nose  [z, y, z, y]: the front bumper's upper edge, from the wheel opening forward to the
 *         corner of the nose, and on round it into the headlamp
 *   tail  the rear bumper's likewise, back to the tail lamp; or, where the filler flap is beside
 *         the lamp and in the way of that, under both and on round the corner to the edge of
 *         the boot lid. Null on a pickup, whose bed has no bumper to it. A van's is under its
 *         back doors: level at their foot (backDoorFoot), under its columns of lamps and its
 *         flap, round the corner and right across the tail
 *   ends  [x, x]: how far out from the middle of the car the nose's and the tail's stop, once
 *         round their corners: under the lamp, or at the lid (nought: it runs right across)
 *   sill  [z, z, y]: from one wheel opening to the other at the foot of the doors; null where a
 *         moulding lies over it (an SUV's cladding, a pickup's step). A van's cladding stops
 *         short of the foot of its doors, flat against a side that has no roll to it: its
 *         sill's seam is the line along the top of that
 *
 * `lamps` is where its lamps are (lampSpans, in geometry/Lamps.js). A bumper's edge is as near
 * level as it can be and still meet its lamp, and it leaves the wheel opening no higher than
 * lets it pass clear of the filler flap and of the little lamp on that flank.
 */
export function seamLines(k, lamps) {
  if (k.bus || k.box || k.autonomous || k === KINDS.curbWagon) return null;
  const half = k.L / 2, wide = k.W / 2, [zf, zr] = axles(k), R = k.r + 0.05;
  const flap = fuelDoor(k), [flapLong, flapHigh] = flapHalf(k), markers = sideMarkers(k);
  // What a seam keeps off, as [z, z, y, y]: the flap (the paint draws it on the body as it is,
  // rounded off) and the two lamps (which are rounded off with the body; a van has none on its
  // rear quarters).
  const keepOff = [
    flap && [unswept(k, flap[0] - flapLong), unswept(k, flap[0] + flapLong), flap[1] - flapHigh, flap[1] + flapHigh],
    [markers.front[0] - 0.035, markers.front[0] + 0.035, markers.front[1] - 0.0175, markers.front[1] + 0.0175],
    !k.van && [markers.rear[0] - 0.045, markers.rear[0] + 0.045, markers.rear[1] - 0.0175, markers.rear[1] + 0.0175],
  ].filter(Boolean);
  const bumper = (axle, towards, lamp, lid) => {
    const corner = towards * half;
    // To a height at the corner, from as high on the wheel opening as passes clear of all that.
    const to = (end) => {
      for (let degrees = 60; degrees >= 10; degrees -= 2) {
        const a = degrees * Math.PI / 180, z = axle + towards * R * Math.cos(a), y = k.r + R * Math.sin(a);
        if (y > end + 0.02) continue; // (never downhill to the corner by more than that)
        const at = (station) => y + (end - y) * (station - z) / (corner - z);
        const clear = keepOff.every(([from, till, low, high]) => {
          const a0 = Math.max(from - 0.03, Math.min(z, corner)), a1 = Math.min(till + 0.03, Math.max(z, corner));
          return a0 >= a1 || Math.max(at(a0), at(a1)) < low - 0.035 || Math.min(at(a0), at(a1)) > high + 0.035;
        });
        if (clear) return [z, y, corner, end];
      }
      return null;
    };
    // Into the lamp: level with the shoulder of the wheel opening if the lamp is there, the nearest of the
    // lamp if not, and lower in it if the flap is in the way of that. It stops under the lamp's edge.
    const shoulder = k.r + R * Math.sin(38 * Math.PI / 180), inset = 0.2 * (lamp[1] - lamp[0]);
    for (let end = Math.min(Math.max(shoulder, lamp[0] + inset), lamp[1] - inset); end > lamp[0] + 0.01; end -= 0.01) {
      const line = to(end);
      if (line) return { line, stop: Math.min(0.86 * wide, wide - lamp[2] - 0.02) };
    }
    // Or under the lamp and the flap both, and on to the edge of the lid: the nearest to level that there is,
    // and of those the highest.
    let best = null;
    if (lid) for (let end = lamp[0] - 0.045; end > lid.low + 0.1; end -= 0.01) {
      const line = to(end);
      if (line && (!best || Math.abs(line[3] - line[1]) < Math.abs(best[3] - best[1]) - 1e-9)) best = line;
    }
    return best && { line: best, stop: lid.half };
  };
  const foot = doorFoot(k);
  const nose = bumper(zf, 1, lamps.head);
  // (A van's rear bumper is what its back doors shut down on to: level, and the width of the tail.)
  const under = backDoorFoot(k);
  const tail = k.pickup ? null
    : k.van ? { line: [zr - archEdge(k, under), under, -half, under], stop: 0 }
      : bumper(zr, -1, lamps.tail, lidLines(k)?.tail);
  return {
    nose: nose?.line ?? null,
    tail: tail?.line ?? null,
    ends: [nose?.stop ?? 0, tail?.stop ?? 0],
    sill: k.lights === 'suv' || k.pickup ? null : [zr + archEdge(k, foot), zf - archEdge(k, foot), foot],
  };
}

/**
 * The greenhouse of a car (geometry/Car.js builds it over the body; a van's and a bus's are
 * their own): how wide it is at the window sills, as a part of the body's width; how far across
 * it the two screens reach, the pillars and the edges of the roof being outside that; where the
 * plane of each screen ends at the roof, as [how far along from that end of the roof, how far
 * below its height]; and how far along a screen's plane its glass begins and ends, there being
 * metal at its foot and at its head.
 */
export const GREENHOUSE = { width: 0.9, pane: 0.89, front: [0.16, 0.12], rear: [0.15, 0.13], glass: [0.06, 0.93] };

/** By how much of its width a body is narrower at its roof than at its window sills. */
export const tumblehome = (k) => (k.bus ? 0.025 : k.van || k.lights === 'pillar' ? 0.08 : 0.14);

/** Whether a kind has bars along its roof. */
export const railed = (k) => k.lights === 'suv' || Boolean(k.rails);

/**
 * The joints of a kind's roof with its sides, or null where there are none to draw: a kind with
 * a model of its own (a bus, a truck, a van, the curb wagon), and one with bars on its roof,
 * which lie along them. Each is a channel along an edge of the roof, in line with the sides of
 * the two screens: from the top of the windscreen back to the top of the rear screen, or as far
 * as the lip over a tailgate. The paint draws them (Finishes.js).
 *
 *   out    how far out from the middle of the car, on the greenhouse before it leans in
 *          (tumblehome) and before the ends of the body are rounded off
 *   from, to   where along the car it runs, back to front, on the body as it is
 *   floor  lower than any of that roof: nothing under this height is drawn on
 */
export function roofLines(k) {
  if (k.bus || k.box || k.van || k === KINDS.curbWagon || railed(k)) return null;
  const half = k.L / 2, across = GREENHOUSE.pane * GREENHOUSE.width;
  const cowl = half - k.cowl, deck = half - k.deckZ, front = half - k.roofF, rear = half - k.roofR;
  const [foot, head] = GREENHOUSE.glass;
  // The top of the windscreen's glass; and the top of the rear screen's, or just ahead of the lip.
  const to = cowl + (front + GREENHOUSE.front[0] - cowl) * head;
  const top = rear - GREENHOUSE.rear[0];
  const from = k.hatch ? rear + 0.1 : top + (deck - top) * foot;
  // (A roof that runs on to the tail is swept round with it.)
  const swept = (z) => z - Math.sign(z) * ROUNDING.sweep * nearEnd(k, z) ** 2 * across * across;
  return { out: across * k.W / 2, from: swept(from), to: swept(to), floor: k.H - 0.2 };
}

/** The top of the load carried over the work pickup's cab. */
export const WORK_RACK_TOP=2.17;
