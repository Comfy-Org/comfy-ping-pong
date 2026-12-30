import { BoxGeometry, Color, Group, InstancedMesh, LatheGeometry, Matrix4, Shape, Vector2 } from 'three';
import { FRONTAGE, lampGlass, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { indexedSection } from './BenchFittings.js';
import { indexedCasting } from './Casting.js';

const { tires, paint, shop, precast, slate, silver } = FRONTAGE;
const arm = 0.61;
const turn = (points, sides = 16) => new LatheGeometry(points.map(p => new Vector2(...p)), sides);

// A bowed web under each arm runs from the pole collar to the
// lamp socket. Leave daylight between the web and the crossbar.
function bracket() {
  const web = new Shape();
  web.moveTo(.044, -.455);
  web.quadraticCurveTo(.19, -.12, arm, -.084);
  web.lineTo(arm, -.046);
  web.quadraticCurveTo(.19, -.083, .044, -.361);
  web.closePath();
  return indexedSection(web, .048, 8);
}

function finishStandard(iron, head) {
  // Each lathe meridian holds the whole profile. Recess every
  // other meridian between the two circular collar seats.
  const profile = [[.064, 1.08], [.064, 1.16], [.051, head - .2], [.051, head - .11]];
  const shaft = turn(profile, 24);
  const p = shaft.attributes.position;
  for (let i = profile.length; i < p.count; i += 2 * profile.length) {
    for (let j = i + 1; j < i + profile.length - 1; j++) {
      p.setXYZ(j, p.getX(j) * .87, p.getY(j), p.getZ(j) * .87);
    }
  }
  const flutes = shaft.toNonIndexed();
  flutes.computeVertexNormals();
  // Keep the hardware indexed. Only the shaft needs separate corners
  // for the flat normals and alternating shade in its grooves.
  iron.push([flutes, slate]);
  const geometry = indexedCasting(iron);
  const colors = geometry.attributes.color;
  const start = colors.count - flutes.attributes.position.count;
  const shadow = new Color(tires);
  for (let i = 0; i < shaft.index.count; i++) {
    const j = shaft.index.getX(i);
    if (Math.floor(j / profile.length) % 2) shadow.toArray(colors.array, 3 * (start + i));
  }
  return geometry;
}

// The station's twin lights face along the track. Seat each shaft
// on a guard post, with the lower bell wrapping the black cap rail.
// The single lights on the brick walk have a full flared pedestal.
function standard(pair) {
  const iron = [], head = pair ? 3.71 : 3.18;
  if (pair) {
    iron.push([turn([[.055, .91], [.075, .94], [.075, 1.05], [.062, 1.09]]), tires]);
    iron.push([new BoxGeometry(.108, .088, arm * 2 + .12).translate(0, head, 0), tires]);
    const brace = bracket();
    for (const side of [-1, 1]) {
      iron.push([new BoxGeometry(.13, .022, arm * 2 + .13).translate(0, head + side * .052, 0), slate]);
      iron.push([brace.clone().rotateY(side < 0 ? Math.PI : 0).translate(0, head, 0), paint[6]]);
    }
    iron.push([turn([[.049, -.48], [.072, -.465], [.072, -.414], [.048, -.40]])
      .translate(0, head, 0), slate]);
    iron.push([turn([[.076, .063], [.076, .086], [.042, .105], [.056, .15], [0, .23]])
      .translate(0, head, 0), paint[6]]);
  } else {
    iron.push([turn([[.32, 0], [.32, .009], [.29, .018], [0, .018]], 8), precast]);
    iron.push([turn([[.2, .016], [.2, .062], [.165, .078], [.148, .124],
      [.142, .21], [.116, .262], [.105, .69], [.127, .73], [.127, .78],
      [.105, .793], [.095, .86], [.068, .94], [.068, 1.09]]), tires]);
  }
  iron.push([turn([[.06, 1.056], [.077, 1.07], [.077, 1.104], [.055, 1.114]]), slate]);
  iron.push([turn([[.048, -.15], [.086, -.104], [.086, -.069], [.065, -.058],
    [.065, .082], [0, .082]]).translate(0, head, 0), tires]);
  for (const z of pair ? [-arm, arm] : [0]) {
    iron.push([turn([[.058, .06], [.087, .073], [.087, .104], [.064, .122],
      [.064, .18], [.09, .238], [.145, .285], [.145, .318], [.106, .33]]).translate(0, head, z), tires]);
    iron.push([turn([[.143, .289], [.154, .297], [.154, .311], [.143, .317]])
      .translate(0, head, z), shop]);
    iron.push([turn([[.084, .788], [.099, .804], [.099, .822], [.044, .849],
      [.027, .883], [.035, .91], [0, .946]], 12).translate(0, head, z), shop]);
  }
  return { geometry: finishStandard(iron, head), head };
}

// Ceiling rose, suspension rod, stepped shade holder and bottom button.
function pendant() {
  return indexedCasting([
    [turn([[.024, 3.394], [.056, 3.437], [.103, 3.456], [.103, 3.49]]), silver],
    [turn([[.033, 3.16], [.022, 3.18], [.022, 3.406], [.036, 3.417]]), slate],
    [turn([[.072, 3.069], [.107, 3.086], [.107, 3.108], [.08, 3.119],
      [.056, 3.154], [.039, 3.164], [.039, 3.179], [.022, 3.184]]), paint[6]],
    [turn([[.106, 3.09], [.111, 3.095], [.106, 3.103]]), shop],
    [turn([[0, 2.81], [.037, 2.814], [.067, 2.825], [.067, 2.838], [.055, 2.843]]), shop],
  ]);
}

export function buildStationLamps({ guards, verge, pendants }) {
  const group = new Group();
  group.name = 'Monticello station lights';
  const opal = turn([[.108, .314], [.142, .375], [.206, .475], [.223, .56],
    [.219, .625], [.198, .69], [.153, .75], [.089, .79], [.078, .81]], 24);
  const globes = new InstancedMesh(opal, lampGlass(), 2 * guards.length + verge.length + pendants.length);
  globes.name = 'Monticello opal acorns';
  globes.userData.lodLimit = false;
  const m = new Matrix4();
  let index = 0;
  for (const [sites, pair] of [[guards, true], [verge, false]]) {
    const { geometry, head } = standard(pair);
    const posts = new InstancedMesh(geometry, walkMetal(), sites.length);
    posts.name = pair ? 'Monticello twin ramp lights' : 'Monticello verge standards';
    // Mid removes collapsed cap faces. Only the twin brackets still
    // have adjacent corners to share at the far tier.
    posts.userData.lodLimit = pair ? 'far' : 'mid';
    posts.castShadow = posts.receiveShadow = true;
    sites.forEach(([x, z, elevation = 0], i) => {
      const y = STREET + elevation;
      posts.setMatrixAt(i, m.makeTranslation(x, y, z));
      for (const offset of pair ? [-arm, arm] : [0]) {
        globes.setMatrixAt(index++, m.makeTranslation(x, y + head, z + offset));
      }
    });
    group.add(posts);
  }
  const hangers = new InstancedMesh(pendant(), walkMetal(), pendants.length);
  hangers.name = 'Monticello shelter pendants';
  hangers.userData.lodLimit = 'mid';
  hangers.receiveShadow = true;
  pendants.forEach(([x, z, rise], i) => {
    const y = STREET + rise;
    hangers.setMatrixAt(i, m.makeTranslation(x, y, z));
    // Turn the same opal downwards and fit it between the two rims.
    globes.setMatrixAt(index++, m.makeScale(.68, -.55, -.68).setPosition(x, y + 3.26, z));
  });
  group.add(hangers, globes);
  return group;
}
