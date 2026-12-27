import { Fitout, FLOOR_FINISH, CARPET_PILE } from '../../shared/interiors/kit.js';
import * as finish from '../../shared/interiors/materials.js';
import { storeys } from '../../shared/interiors/storeys.js';
import { hallLobbyPlan, FLOOR, GALLERY, SOFFIT, VESTIBULE, STAIR, RAIL, LANDING } from './hallLobbyPlan.js';

/**
 * Chrysler Hall's foyer, fitted out to be walked through.
 *
 * The room is there already: the hall's own files (landmarks/ChryslerHall.js, Facade.js) build its
 * glass, its two flights of stairs, the dress circle, the chandeliers and the walnut wall of the
 * auditorium, because all of it shows through the glass from the plaza. None of that is touched or
 * drawn again. This is what a foyer has that a view through a window doesn't need: a finished
 * floor and its carpets, a lit ceiling under the dress circle, somewhere to sit, planting, the
 * doors of the auditorium (shut), and a wall where the public part of the building ends.
 *
 * The two flights are climbed, to their landings: a balcony each over the tall hall, against the
 * glass. The hall draws the treads, a rail down the glass side of each flight, and the guard along
 * the dress circle's lip, which closes the landings off from the dress circle itself. The foyer
 * adds the rail down the other side of each flight and along the two edges of each landing that
 * are open to the hall, and a bench up there by the glass. It's a room on two storeys
 * (shared/interiors/storeys.js): the ground floor, and the flights with their landings.
 *
 * It stands where the building does, so what's through the glass from in here is the plaza itself.
 * Fetched when you come up to a door, and let go when you've walked away (shared/interiors).
 *
 * No lettering anywhere in it, no numbers, no posters, no desk with a name on: surfaces and
 * furniture. Every surface is a name from the interiors' palette (shared/interiors/materials.js),
 * which is Norfolk's own numbers wherever Norfolk already has the surface.
 *
 * @param footprint the hall's box on the ground: { minX, maxX, minZ, maxZ }
 */
export function buildHallLobby(footprint) {
  const plan = hallLobbyPlan(footprint);
  const fit = new Fitout(FLOOR);
  const carpets = [];
  floors(fit, plan, carpets);
  ceilings(fit, plan);
  tallHall(fit, plan);
  underTheCircle(fit, plan);
  for (const side of [-1, 1]) sideLobby(fit, plan, side);
  // What stands on the landings stops you up there, and not on the floor underneath them.
  const aloft = fit.on(GALLERY, () => plan.flights.forEach((f) => landing(fit, plan, f)));

  const group = fit.build('Chrysler Hall foyer');
  const floor = FLOOR + FLOOR_FINISH;
  const onCarpet = (x, z) => carpets.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ);
  const level = (x, z) => (onCarpet(x, z) ? floor + CARPET_PILE : floor);
  const up = storeys({
    start: 'ground',
    levels: {
      ground: {
        rects: plan.rects,
        colliders: [...plan.colliders, ...fit.colliders],
        camRects: plan.camRects,
        camBlocks: plan.camBlocks,
        // (The first treads of each flight are the ground floor's too: they're the way onto it.)
        groundAt: (x, z) => Math.max(level(x, z), plan.stairGround(x, z, true) ?? 0),
        surfaceAt: (x, z) => (onCarpet(x, z) ? 'carpet' : 'concrete'),
        // (Stepped off a flight with the camera tilted low, it's behind you over the treads.)
        camFloor: (x, z) => Math.max(floor, plan.camFloor(x, z, true) ?? 0),
      },
      landings: {
        ...plan.upper,
        colliders: [...plan.upper.colliders, ...aloft],
        groundAt: (x, z) => Math.max(floor, plan.stairGround(x, z) ?? 0),
        // (And coming down one, over the treads above you, or the landing.)
        camFloor: (x, z) => Math.max(floor, plan.camFloor(x, z) ?? 0),
      },
    },
    stairs: plan.stairs,
  });
  return {
    group,
    floor,
    // The lists (the ground floor's, until you're a step or two up a flight), and what keeps them.
    ...up.room(),
    /** For the checks. */
    plan,
    carpets,
  };
}

/** [a, b] with the gaps taken out of it. */
function between(a, b, gaps) {
  const out = [];
  let at = a;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 > at) out.push([at, Math.min(g0, b)]);
    at = Math.max(at, g1);
  }
  if (at < b) out.push([at, b]);
  return out.filter(([p, q]) => q - p > 0.02);
}

/**
 * Terrazzo from glass to glass, stopping at each door: the pocket a door stands back in is outdoors,
 * and keeps the arcade's paving. Then the carpets: one the length of the hall under the dress
 * circle, and a runner down each side lobby.
 */
function floors(fit, plan, carpets) {
  const { west, north, south, east, core, pockets, glassN, glassS, glassW, lip } = plan;
  const lay = (minX, maxX, minZ, maxZ) => fit.floor(finish.terrazzo, { minX, maxX, minZ, maxZ });
  const inX = west + VESTIBULE;
  const inN = north + VESTIBULE;
  const inS = south - VESTIBULE;
  // The hall, and the two side lobbies as far as their end walls. (A hand's width under the walls, so there's no gap at their foot.)
  lay(inX, core.minX + 0.12, inN, inS);
  lay(core.minX + 0.12, east + 0.1, inN, core.minZ + 0.1);
  lay(core.minX + 0.12, east + 0.1, core.maxZ - 0.1, inS);
  // Along the glass, between the doors.
  for (const [a, b] of between(north, south, pockets.west)) lay(west, inX, a, b);
  for (const [a, b] of between(inX, east + 0.1, pockets.north)) lay(a, b, north, inN);
  for (const [a, b] of between(inX, east + 0.1, pockets.south)) lay(a, b, inS, south);
  // The stone corners stand a little further out than the glass.
  const out = 0.38;
  const order = (a, b) => [Math.min(a, b), Math.max(a, b)];
  for (const [side, glass, end] of [[-1, north, glassN - 0.34], [1, south, glassS + 0.34]]) {
    lay(west - out, west, ...order(glass + side * out, end));
    lay(west, glassW - 0.34, ...order(glass, glass + side * out));
  }

  const rug = (minX, maxX, minZ, maxZ) => {
    const rect = { minX, maxX, minZ, maxZ };
    fit.carpet(rect);
    carpets.push(rect);
  };
  const wide = 2;
  const clear = VESTIBULE + 0.45; // of the doors along the sides
  rug(lip + 0.35, lip + 0.35 + wide - 0.1, north + clear, south - clear);
  for (const z of [north + clear, south - clear - wide]) rug(lip + wide + 0.95, east - 1.3, z, z + wide);
}

/** A plastered ceiling under the dress circle and both landings, with downlights let into it. */
function ceilings(fit, plan) {
  const { west, north, south, east, core, lip, flights, sideBay } = plan;
  const drop = 0.05;
  const y = SOFFIT - drop;
  const panel = (minX, maxX, minZ, maxZ) => fit.ceiling(finish.plaster, { minX, maxX, minZ, maxZ }, y, drop);
  // (The dress circle stops 1.4 m short of the side glass: the tall windows run on up past it.)
  const edgeN = north + 1.5;
  const edgeS = south - 1.5;
  panel(lip + 0.2, core.minX, edgeN, edgeS);
  panel(core.minX, east, edgeN, core.minZ);
  panel(core.minX, east, core.maxZ, edgeS);
  for (const f of flights) {
    const l = f.landing;
    panel(l.minX + 0.16, l.maxX - 0.1, l.minZ + 0.1, l.maxZ - 0.1);
    for (const x of [l.minX + 1.6, l.maxX - 1.5]) for (const z of [l.minZ + 1.1, l.maxZ - 1.1]) fit.downlight(x, y, z);
  }
  // A row the length of the hall, and one down each side lobby, two to a bay.
  const n = Math.round((edgeS - edgeN - 2) / 3.1);
  for (let i = 0; i <= n; i++) fit.downlight(lip + 1.3, y, edgeN + 1 + ((edgeS - edgeN - 2) * i) / n);
  for (const z of [(edgeN + core.minZ) / 2, (edgeS + core.maxZ) / 2]) {
    for (let x = core.minX + sideBay / 4; x < east - 0.6; x += sideBay / 2) fit.downlight(x, y, z);
  }
}

/**
 * The tall hall behind the pool front: a banquette along the back of the box office, a rail down
 * the open side of each flight, planting under the flights where there isn't the height to walk,
 * and a bench and a planter in each of the two stone corners.
 */
function tallHall(fit, plan) {
  const { west, north, south, cz, bay, flights, run, glassW } = plan;
  // The box office's back wall is flush with the glass, between the two inner doors.
  fit.banquette(west + 0.38, cz, Math.PI / 2, bay - 2.4);
  for (const side of [-1, 1]) fit.planter(west + 0.42, cz + side * (bay / 2 - 0.62), 0.66, 0.66, 0.62);

  const mid = west + (STAIR.from + STAIR.to) / 2;
  for (const f of flights) {
    // The hall's own rail is down the glass side: a post every third tread. The same down the other, to the top tread.
    const side = (west + RAIL.east - f.stair.x) * (f.dir > 0 ? 1 : -1);
    const posts = [];
    for (const i of [...Array.from({ length: STAIR.steps / 3 }, (_, n) => n * 3), STAIR.steps - 1]) {
      const t = f.stair.tread(i, side);
      posts.push([t.x, t.y, t.z]);
    }
    fit.railing(posts, { surface: finish.ironwork, post: 0.085, rail: 0.12 });
    // From where there's a hand's clearance over the planting, to where you can walk under.
    const first = 12;
    const from = f.foot + f.dir * first * run;
    const deep = Math.abs(f.clear - from) - 0.1;
    fit.planter(mid, (from + f.clear) / 2, STAIR.to - STAIR.from - 0.5, deep, 0.4);
  }

  // The corners beyond the landings, where the hall is its full height to the roof.
  for (const [side, glass] of [[-1, north], [1, south]]) {
    const x = (west + glassW) / 2 - 0.36;
    fit.planter(x, glass + side * 0.02, 3.4, 0.66, 0.55);
    fit.bench(x, glass - side * 2.7, 0, 2.4);
  }
}

/**
 * A landing at the head of a flight: a guard along the two edges that are open to the hall (the
 * far one, and the near one beside the head of the stair, as far as the hall's own rail), and a
 * bench by the glass. (Stood on the landing: `fit.on(GALLERY, …)`.)
 */
function landing(fit, plan, f) {
  const { west, lip } = plan;
  const guard = (x0, x1, z) => {
    const n = Math.max(1, Math.round((x1 - x0) / 1.15));
    // (As high as the hall's own guard along the lip, which it meets.)
    fit.railing(Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, GALLERY, z]), { surface: finish.ironwork, height: 1.07, rail: 0.1 });
  };
  guard(west + 0.12, lip - 0.2, f.far - f.dir * 0.08);
  guard(west + 0.12, west + RAIL.west - 0.09, f.head + f.dir * 0.08);
  fit.bench(west + 0.72, f.head + f.dir * (LANDING.deep / 2 + 0.2), Math.PI / 2, 2.2);
}

/**
 * Under the dress circle, in front of the auditorium: its doors, in pairs along the bowed wall,
 * every one shut, with a bench between each pair and the next.
 */
function underTheCircle(fit, plan) {
  const { bow } = plan;
  for (const t of [-0.74, -0.3, 0.3, 0.74]) {
    const { x, z, turn } = bow(t);
    fit.doors(x, z, turn, 2.1, 2.45);
  }
  for (const t of [-0.53, 0.53]) {
    const { x, z, turn } = bow(t);
    fit.bench(x + Math.sin(turn) * 0.42, z + Math.cos(turn) * 0.42, turn, 2.2);
  }
}

/**
 * A side lobby, along the north glass (side −1) or the south: seats and planting against the
 * auditorium's flank, and the wall that ends the public part of the building.
 */
function sideLobby(fit, plan, side) {
  const { north, south, east, core, sideBays } = plan;
  const glass = side < 0 ? north : south;
  const flank = side < 0 ? core.minZ : core.maxZ;
  // Its own +z looks back at the windows.
  const turn = side < 0 ? Math.PI : 0;
  const against = flank + side * 0.33;
  for (const b of sideBays) {
    if (b.x < core.minX + 2 || b.x > east - 2) continue;
    if (b.door) fit.planter(b.x, flank + side * 0.36, 2.2, 0.66, 0.55);
    else fit.banquette(b.x, against, turn, 3);
  }

  // The end wall: plaster to the underside of the dress circle, and on up to its floor where the
  // dress circle stops short of the glass. Walnut to dado height, a brass rail, planting in front.
  const edge = glass - side * 1.4;
  const thick = 0.3;
  const span = (a, b) => [Math.abs(b - a), (a + b) / 2];
  const [low, lowAt] = span(edge, flank - side * 0.05);
  const [tall, tallAt] = span(glass + side * 0.1, edge);
  const plaster = fit.of(finish.plaster);
  plaster.box(thick, SOFFIT - FLOOR, low, east + thick / 2, FLOOR, lowAt);
  plaster.box(thick, GALLERY - FLOOR, tall, east + thick / 2, FLOOR, tallAt);
  const [width, at] = span(glass + side * 0.1, flank - side * 0.05);
  fit.of(finish.walnut).box(0.04, 1.05, width, east - 0.02, FLOOR, at);
  fit.of(finish.brass).box(0.06, 0.035, width, east - 0.03, FLOOR + 1.05, at);
  fit.planter(east - 0.5, (glass - side * 1.6 + flank) / 2, 0.66, 2.4, 0.55);
}
