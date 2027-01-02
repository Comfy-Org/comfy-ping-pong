import { DynamicDrawUsage, Group, InstancedMesh, Matrix4 } from 'three';
import { StagedCityChunks } from '../shared/CityChunks.js';
import { levelAt } from '../shared/DistanceLOD.js';
import { Shadows } from './Shadows.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { tideCar } from './landmarks/TideCar.js';
import { lampGlass, trainShade, walkMetal } from './materials.js';
import { axes } from './TideRoute.js';
import { tideService } from './TideService.js';

const lod = { midAt: 72, farAt: 180, hysteresis: 6, returnHysteresis: 3 };
const section = 100;

// Static visibility cells encompass both tracks and a complete car at
// either boundary. Move only the train root as it crosses a cell seam.
function corridor(parent) {
  const count = Math.ceil(Math.max(...axes.map(a => a.length)) / section);
  const cells = Array.from({ length: count }, (_, i) => {
    const points = axes.flatMap(a => Array.from({ length: 21 }, (_, j) => a.at(i * section + j * 5)));
    const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
    return {
      id: 'rail-' + i, visibleWithin: 540, cullInstances: 'moving',
      bounds: { minX: Math.min(...xs) - 18, maxX: Math.max(...xs) + 18,
        minZ: Math.min(...zs) - 18, maxZ: Math.max(...zs) + 18, minY: STREET - 0.1, maxY: STREET + 6 },
      load: () => null, build: () => ({ group: new Group() }),
    };
  });
  const chunks = new StagedCityChunks(parent, cells);
  chunks.preload();
  return chunks;
}

function pad(z, length) {
  const shade = new Shadows();
  shade.pad(0, 0, z, 1.9, length, 0, 0.6, 0.64);
  return shade.geometry();
}

function train(models) {
  const group = new Group(), matrix = new Matrix4();
  group.name = 'Tide';
  group.position.y = STREET;
  let tier, ends, centre, lights, contact, lastDir, lastDistance;
  function batch(geometry, material, count) {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  // Both cabs share one draw. Reuse the live matrices so the gradients
  // follow the pivots through a bend without extra per-frame uploads.
  function patch(geometry, body) {
    const mesh = new InstancedMesh(geometry, trainShade(), body.count);
    mesh.instanceMatrix = body.instanceMatrix;
    mesh.name = 'Contact shade';
    mesh.renderOrder = -1;
    return mesh;
  }
  function pose({ dir, distance }, eye) {
    const axis = axes[dir], [x, z] = axis.at(distance);
    const next = levelAt(Math.hypot(eye.x - x, eye.z - z, eye.y - STREET), tier, lod);
    if (next !== tier) {
      tier = next;
      const model = models[tier] ??= tideCar(2 - tier);
      if (!ends) {
        ends = batch(model.cab, walkMetal(), 2);
        centre = batch(model.centre, walkMetal(), 1);
        lights = batch(model.lamps, lampGlass(), 1);
        // The leading cab is always instance zero, in either direction.
        // Draw only that matrix from the same buffer as the two cabs.
        lights.instanceMatrix = ends.instanceMatrix;
        lights.castShadow = false;
      } else {
        ends.geometry = model.cab;
        centre.geometry = model.centre;
      }
      // The rail cell controls each moving mesh's visibility. Gate the
      // parent instead, and allocate the pads only on first close approach.
      if (!tier && !contact) {
        model.middlePad ??= pad(0, 5.7);
        model.cabPad ??= pad(5.18, 10.2);
        contact = new Group().add(patch(model.middlePad, centre), patch(model.cabPad, ends));
        group.add(contact);
      }
      if (contact) contact.visible = tier === 0;
    }
    // During a dwell the camera can change the casting or reveal the
    // contact patches, but all tiers use the same pivot transforms.
    if (dir === lastDir && distance === lastDistance) return;
    lastDir = dir;
    lastDistance = distance;
    // Align the short truck to the chord between pivots. Each outer
    // section turns independently from its pivot toward the driven axle.
    const sign = dir ? -1 : 1;
    const front = axis.at(distance + sign * 3.1), rear = axis.at(distance - sign * 3.1);
    matrix.makeRotationY(Math.atan2(front[0] - rear[0], front[1] - rear[1])).setPosition(x, 0, z);
    centre.setMatrixAt(0, matrix);
    for (let i = 0; i < 2; i++) {
      const [u, v] = i ? rear : front;
      const [a, b] = axis.at(distance + sign * (i ? -11.38 : 11.38));
      matrix.makeRotationY(Math.atan2(a - u, b - v)).setPosition(u, 0, v);
      ends.setMatrixAt(i, matrix);
    }
    ends.instanceMatrix.needsUpdate = centre.instanceMatrix.needsUpdate = true;
  }
  return { group, pose };
}

export function makeTide(street) {
  const chunks = corridor(street.group), service = tideService(), fleet = [], models = [];
  let nextPoll = 0;
  async function poll() {
    try {
      const url = import.meta.env?.DEV ? '/dist/__tide.json' : '/__tide.json';
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (response.ok && response.headers.get('content-type')?.includes('json')) service.receive(await response.json());
    } catch { /* A missing local watcher leaves the offline timetable in charge. */ }
  }
  function enter() {
    return chunks.watch(street.game.scene, street.game.camera, street.sun);
  }
  function update() {
    const now = Date.now() / 1000;
    const enabled = !street._photo && street.traffic.enabled;
    if (enabled && now >= nextPoll) {
      nextPoll = now + 20;
      poll();
    }
    const cars = enabled ? service.sample(now) : [];
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const cell = chunks.get('rail-' + Math.floor(car.distance / section));
      if (!cell) continue;
      const vehicle = fleet[i] ??= train(models);
      if (vehicle.group.parent !== cell.group) cell.group.add(vehicle.group);
      vehicle.group.visible = true;
      vehicle.pose(car, street.game.camera.position);
    }
    for (let i = cars.length; i < fleet.length; i++) fleet[i].group.visible = false;
  }
  return { enter, update };
}
