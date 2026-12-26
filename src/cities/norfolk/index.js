/**
 * Norfolk, Virginia: the game's second city (?city=norfolk; cities/index.js).
 *
 * Day 0 is Scope Plaza and the downtown blocks round it, laid out from OpenStreetMap as a bare
 * canvas: the real streets and sidewalks, the plaza's paving, every building as a plain block on its
 * own footprint, and the two the plaza is for (Norfolk Scope's arena and Chrysler Hall) built so
 * they're known at a glance. Everything after this is built on that, a day at a time, and pictured
 * from the same three places each day (scripts/norfolk-timelapse.mjs: `shots`, below).
 *
 * This file is the part the start screen needs, and it's all the start screen is given: names,
 * places and numbers. The scene itself (world.js, and three.js with it) is fetched when you've said
 * you're going.
 *
 *   index.js      this: what the city is called, where a game begins in it, where it's pictured from
 *   frame.js      which way the scene's x and z run on the ground
 *   osm-scope.json  the map data, kept in the repo (scripts/fetch-norfolk-osm.mjs wrote it)
 *   plan.js       that data as the scene's own buildings, streets and ground
 *   world.js      what the game takes from here once it's going: Ground.js, the map's shapes, the stops
 *   Ground.js     the street-level world: what's drawn, and where you can walk
 *   landmarks/    the buildings made by hand: ScopeArena.js, ChryslerHall.js
 *   props/        what stands on the ground: Trees.js
 *   materials.js  Norfolk's surfaces, each a shared material from world/Materials.js
 *   tour.js       the places the map names, and the stream walks between
 *   chart.js      the city's shapes for the map in the corner
 */
import { STOPS, LINKS, ICONIC, HOME } from './tour.js';

/** Where a game can begin (as game/Places.js has San Francisco's). Scene coordinates: frame.js. */
const places = {
  // On the plaza's paving south of the arena, far enough back to see all of its dome, facing it, with Chrysler
  // Hall on your right. (`pitch`: the camera begins nearly level, to take the dome in: world/Explore.js, startOnStreet.)
  plaza: {
    name: 'Scope Plaza',
    where: 'Downtown Norfolk, Virginia',
    world: 'lobby',
    at: { x: 30, z: 78, yaw: -2.77, pitch: 0.06 },
    loading: 'Heading to Scope Plaza',
    go: 'Start on Scope Plaza',
    tip: 'the arena is ahead of you, Chrysler Hall on your right',
  },
};

/**
 * Where the city is pictured from, the same every day (scripts/norfolk-timelapse.mjs): `from` and
 * `to` are the camera and what it looks at ([x, y, z], scene coordinates), `fov` its lens (degrees,
 * top to bottom) and `span` how far round `to` shadows are drawn (m). `stand`: where the walker is
 * put for it. These don't move: a day's picture is only worth having beside the day before's.
 */
const shots = {
  // From over the corner of Monticello Avenue and Charlotte Street, with the evening sun behind: the arena's dome on its struts, and Chrysler Hall across the plaza from it.
  'scope-hero': { file: '01-scope-hero', from: [-128, 28, 112], to: [27, 8, -14], fov: 48, span: 280, stand: { x: 30, z: 78, yaw: -2.77 } },
  // On the paving, at eye height, with the walker in front of the arena.
  'plaza-walk': { file: '02-plaza-walk', from: [28.4, 1.6, 40.1], to: [20, 4.2, 22], fov: 55, span: 130, stand: { x: 26, z: 36, yaw: 0.53 } },
  // High over the west, looking down across the blocks with the light.
  'aerial-overview': { file: '03-aerial-overview', from: [-380, 340, 260], to: [-10, 0, 30], fov: 36, span: 560, stand: { x: 30, z: 78, yaw: -2.77 } },
};

export const norfolk = {
  id: 'norfolk',
  name: 'Norfolk',
  title: 'Norfolk, Virginia',
  places,
  /** Where you begin if you've never chosen, and where the stream's walk does. */
  start: 'plaza',
  streamStart: 'plaza',
  streamLoading: 'Setting out from Scope Plaza',
  /** The stream's walk: its places, which are next to which, the ones it's for, and where it begins (stream/Tour.js). */
  tour: { stops: STOPS, links: LINKS, iconic: ICONIC, home: HOME },
  /** There's no office over this street: no elevator, no roof, no table to be called back to. */
  office: false,
  /** Nor scooters to ride or courts to play on (they're San Francisco's: world/Scooter.js, game/Bocce.js). */
  rides: false,
  bocce: false,
  /** What there is to find on its street (cities/shared/missions/): fetched once you're walking, and never for the stream. */
  missions: () => import('../shared/missions/packs/norfolk.js'),
  shots,
  /** The scene, fetched when it's wanted. */
  world: () => import('./world.js'),
  /** The public rooms you can walk into off its street, fetched with it (cities/shared/interiors). */
  interiors: () => import('./interiors/index.js'),
};
