import { BoxGeometry, InstancedMesh, LatheGeometry, Matrix4, Vector2 } from 'three';
import { FRONTAGE, lampGlass, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { casting } from './Casting.js';

const { tires, paint, shop, precast, slate } = FRONTAGE;
const arm = 0.61;
const turn = (points, sides = 16) => new LatheGeometry(points.map(p => new Vector2(...p)), sides);

// The station's twin lights face along the track. Seat each shaft
// on a guard post, with the lower bell wrapping the black cap rail.
// The single lights on the brick walk have a full flared pedestal.
function standard(pair) {
  const iron = [], head = pair ? 3.71 : 3.18;
  if (pair) {
    iron.push([turn([[.055, .91], [.075, .94], [.075, 1.05], [.062, 1.09]]), tires]);
    iron.push([new BoxGeometry(.122, .126, arm * 2 + .12).translate(0, head, 0), tires]);
    iron.push([new BoxGeometry(.13, .022, arm * 2 + .13).translate(0, head + .064, 0), paint[6]]);
  } else {
    iron.push([turn([[.32, 0], [.32, .009], [.29, .018], [0, .018]], 8), precast]);
    iron.push([turn([[.2, .016], [.2, .062], [.165, .078], [.148, .124],
      [.142, .21], [.116, .262], [.105, .69], [.127, .73], [.127, .78],
      [.105, .793], [.095, .86], [.068, .94], [.068, 1.09]]), tires]);
  }
  // Alternate the radius around the barrel so the flutes taper
  // with the shaft, leaving the polished neck rings continuous.
  const shaft = turn([[.064, 1.08], [.051, head - .11]], 24);
  const p = shaft.attributes.position;
  for (let i = 1; i < p.count; i += 2) p.setXYZ(i, p.getX(i) * .87, p.getY(i), p.getZ(i) * .87);
  const flutes = shaft.toNonIndexed();
  flutes.computeVertexNormals();
  iron.push([flutes, paint[6]]);
  iron.push([turn([[.06, 1.056], [.077, 1.07], [.077, 1.104], [.055, 1.114]]), slate]);
  iron.push([turn([[.048, -.15], [.086, -.104], [.086, -.069], [.065, -.058],
    [.065, .082], [0, .082]]).translate(0, head, 0), tires]);
  for (const z of pair ? [-arm, arm] : [0]) {
    iron.push([turn([[.058, .066], [.065, .092], [.064, .18], [.114, .268],
      [.145, .285], [.145, .318], [.106, .33]]).translate(0, head, z), tires]);
    iron.push([turn([[.084, .788], [.099, .804], [.099, .822], [.044, .849],
      [.027, .883], [.035, .91], [0, .946]], 12).translate(0, head, z), shop]);
  }
  return { geometry: casting(iron), head };
}

export function stationLamps(platform, shadows, guards, verge) {
  const opal = turn([[.108, .314], [.142, .375], [.206, .475], [.223, .56],
    [.219, .625], [.198, .69], [.153, .75], [.089, .79], [.078, .81]], 24);
  const globes = new InstancedMesh(opal, lampGlass(), 2 * guards.length + verge.length);
  globes.name = 'Monticello opal acorns';
  const m = new Matrix4();
  let index = 0;
  for (const [sites, pair] of [[guards, true], [verge, false]]) {
    const { geometry, head } = standard(pair);
    const posts = new InstancedMesh(geometry, walkMetal(), sites.length);
    posts.name = pair ? 'Monticello twin ramp lights' : 'Monticello verge standards';
    posts.castShadow = posts.receiveShadow = true;
    sites.forEach(([x, z, elevation = 0], i) => {
      const y = STREET + elevation;
      posts.setMatrixAt(i, m.makeTranslation(x, y, z));
      for (const offset of pair ? [-arm, arm] : [0]) {
        globes.setMatrixAt(index++, m.makeTranslation(x, y + head, z + offset));
      }
      if (!pair) {
        shadows.disc(x, y, z, .2, .49, .7, 16);
        platform.colliders.push({ name: 'lamp', minX: x - .2, maxX: x + .2, minZ: z - .2, maxZ: z + .2 });
      }
    });
    platform.paving.add(posts);
  }
  platform.paving.add(globes);
}
