import * as THREE from 'three';
import { quality } from '../../render/Quality.js';
import { aircraftLayer } from '../shared/AircraftLayer.js';
import { airspace } from './Aircraft.js';
import { createEnvironment } from './Environment.js';
import { CityMap } from '../CityMap.js';
import { chart } from './chart.js';
import { BEARING, WALK } from './frame.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { aircraftFinishes, pool, shopGlass, towerGlass, trafficFinishes } from './materials.js';
import { STOPS } from './tour.js';

// Load the player's map and styles with the street, leaving the stream
// free to request just the chart.
function makeMap(street) {
  return new CityMap({
    explore: street.explore, stops: STOPS, north: BEARING, chart: chart(),
    road: { ...WALK, is: (x, z) => street.roadAt(x, z) },
  });
}

// Capture the surroundings once at each centre. A view from the pool
// includes the arena itself, which would appear in its own north glass.
function captureReflections(street) {
  if (!street.gardens || street._probe) return;
  const capture = (position, omit) => {
    const probe = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const camera = new THREE.CubeCamera(0.1, 3000, probe);
    camera.position.copy(position);
    const visible = omit.visible;
    omit.visible = false;
    try {
      camera.update(street.game.renderer, street.group);
    } finally {
      omit.visible = visible;
    }
    return probe;
  };
  if (street.arena) {
    const { x, z } = street.arena.centre;
    street._arenaProbe = capture(new THREE.Vector3(x, 5, z), street.arena.group);
    street.arena.reflect(street._arenaProbe.texture);
  }
  // Capture once at street height between the two rows of shop windows.
  street._streetProbe = capture(new THREE.Vector3(-168.6, STREET + 1.65, 188), street._shopGlass);
  street._shopGlass.material = shopGlass(street._streetProbe.texture);
  street._probe = capture(street.gardens.surface.position, street.gardens.group);
  street.gardens.surface.material = pool(street._probe.texture);
  // The pool sees the whole hall, including the very glass that
  // would reflect it. Capture the street and dome from the gallery
  // instead, with the near colonnade handled by the glazing shader.
  if (street.hall) {
    street._hallProbe = capture(street.hall.galleryView, street.hall.group);
    street.hall.reflect(street._hallProbe.texture);
  }
  if (street._towerGlass) street._towerGlass.material = towerGlass(street._probe.texture);
}

// StreetLevel waits for ready() before entering. Keep the scene swap
// with the street download and hold its previous state only until exit.
export function enterStreet(street, haze, span) {
  const g = street.game;
  const ex = street.explore;
  const me = g.players[g.localSide];
  const keep = new Set([street.group, me.root, me.paddle.group, me.arm]);
  const hidden = g.scene.children.filter((c) => c.visible && !keep.has(c));
  for (const c of hidden) c.visible = false;
  street.group.visible = true;
  captureReflections(street);
  const stopWatching = street.chunks.watch(g.scene, g.camera, street.sun);
  // Keep moving cars out of the static reflection probes. Reuse the fleet on re-entry.
  if (!street.traffic) {
    const finishes = trafficFinishes(street._streetProbe.texture);
    street.traffic = street._makeTraffic(street.group, street.trafficRoutes, {
      enabled: ex.trafficEnabled ?? (new URLSearchParams(location.search).get('traffic') !== '0'),
      finishes, camera: g.camera,
    });
  }
  // The rail model and timetable arrive with the Monticello fittings.
  street.tide ??= street.chunks.get?.('monticello-platform')?.makeTide?.(street);
  const leaveTide = street.tide?.enter();
  street.pedestrians ??= street._makePedestrians?.(street) ?? null;
  const far = g.camera.far;
  g.camera.far = Math.max(far, 5200);
  g.camera.updateProjectionMatrix();
  const fog = g.scene.fog;
  const bg = g.scene.background;
  g.scene.fog = new THREE.Fog(haze, 230, 1650);
  g.scene.background = new THREE.Color(haze);
  if (street.daylight) street.environment ??= createEnvironment(street);
  street.environment?.update(0);
  if (street.daylight) {
    const limit = { low: 16, medium: 32, high: 60 }[quality.name];
    street.aircraft = aircraftLayer(street.group, g.camera, airspace, aircraftFinishes(), limit);
    street.aircraft.update(street.environment.state.night);
  }
  const was = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
  Object.assign(ex, { colliders: street.colliders, rects: street.rects, camRects: street.camRects, camBlocks: street.camBlocks, spots: [...street.spots], seats: null });
  ex.world = 'lobby';
  ex.zoneAt = (x, z) => street.zoneAt(x, z);
  ex.surfaceAt = (x, z) => street.surfaceAt(x, z);
  const groundFns = new Map();
  for (const p of g.players) {
    const sample = (x, z) => street.groundAt(x, z);
    groundFns.set(p, sample);
    p.groundAt = sample;
  }
  ex.zone = ''; // (so the place you begin in is said, as you arrive)
  street.active = true;
  street._city = g.sfx.city?.();
  street._cityK = 0;
  // The map in the corner, when it's you that's walking. (The stream has its own, in its overlay: stream/Stream.js.)
  if (!g.stream && !street.map) street.map = makeMap(street);
  street.map?.show(true);

  function update(dt) {
    const w = g.players[g.localSide].walk;
    street._skyMesh.position.copy(g.camera.position);
    street.environment?.update(dt);
    street.aircraft?.update(street.environment.state.night);
    if (street.traffic.enabled) {
      street.trafficTime += Math.min(dt, .25);
      street.trafficSignals = street.junctionPhase(street.trafficTime);
      street.showSignals(street.trafficSignals);
      // Explore takes over this tick in builds with the shared traffic controls.
      if (!ex._updateTraffic) {
        street.traffic.update(dt, { signals: street.trafficSignals, pedestrians: g.players.map((p) => p.walk?.pos) });
      }
    }
    street.tide?.update();
    street.pedestrians?.frame(dt);
    if (!street._photo) {
      street._time = (street._time ?? 0) + dt;
      street.parkSpray?.(street._time, g.camera.position);
      if (street.gardens && g.camera.position.distanceToSquared(street.gardens.surface.position) < 250 ** 2) street.gardens.update(street._time);
    }
    if (w) street._nearby(w.pos.x, w.pos.z);
    // Shadows where you are; or where a picture's being taken of.
    const f = street._focus;
    if (f) street._aim(f.x, f.z, f.span);
    else if (w) street._aim(w.pos.x, w.pos.z, span);
    if (street._city) {
      street._cityK += (0.8 - street._cityK) * Math.min(1, dt * 2);
      street._city.set(street._cityK);
    }
    if (w) street.map?.update(w.pos.x, w.pos.z, w.yaw);
  }

  function leave() {
    for (const c of hidden) c.visible = true;
    leaveTide?.();
    street.aircraft?.dispose();
    street.aircraft = null;
    stopWatching();
    street.group.visible = false;
    g.camera.far = far;
    g.camera.updateProjectionMatrix();
    g.scene.fog = fog;
    g.scene.background = bg;
    Object.assign(ex, was);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    for (const [p, sample] of groundFns) if (p.groundAt === sample) p.groundAt = () => 0;
    street.active = false;
    street._city?.stop();
    street._city = null;
    street.map?.show(false);
  }
  return { update, leave };
}
