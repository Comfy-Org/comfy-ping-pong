import { enterStreet as enter } from '../shared/StreetSession.js';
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

export function enterStreet(street, haze, span) {
  return enter(street, haze, span, {
    map: makeMap, capture: captureReflections, createEnvironment,
    finishes: () => trafficFinishes(street._streetProbe.texture),
    aircraft() {
      const limit = { low: 16, medium: 32, high: 60 }[quality.name];
      return aircraftLayer(street.group, street.game.camera, airspace, aircraftFinishes(), limit);
    },
    arrive() {
      street.riverReady ??= import('./RiverScene.js').then(({ river }) => {
        street.river = river(street);
      }).catch(() => { street.riverReady = null; });
      street.tide ??= street.chunks.get?.('monticello-platform')?.makeTide?.(street);
      return street.tide?.enter();
    },
    transit: () => street.tide?.update(),
    animate(street, dt) {
      street.river?.update(street.environment.state);
      if (street._photo) return;
      const camera = street.game.camera;
      street._time = (street._time ?? 0) + dt;
      street.parkSpray?.(street._time, camera.position);
      if (street.gardens && camera.position.distanceToSquared(street.gardens.surface.position) < 250 ** 2) street.gardens.update(street._time);
    },
  });
}
