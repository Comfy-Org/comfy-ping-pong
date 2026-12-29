import * as THREE from 'three';
import { loadCars, makeCar, CAR_KINDS } from '../Cars.js';
import { VehicleFinishes } from '../Finishes.js';
import { standard, basic, phong } from '../../world/Materials.js';

/**
 * Every vehicle kind on a plain street, for looking at the shared models away from either city.
 *
 *   /src/vehicles/dev/garage.html?kind=sedan,bus   which kinds (default: all of them, in a row)
 *     &lod=0|1|2      hold every vehicle at one level of detail (default: by distance, as in a city)
 *     &view=front|rear|side|top|low   where the camera stands (default: front)
 *     &brake=1 &turn=-1|1             lamp states
 *     &kerb=right     as a street that drives on the right has them
 *     &parked=1       as they stand at the kerb: lamps unlit, nobody in them
 *     &driver=none|0|1|2…  nobody at the wheel, or which figure (default: by the vehicle's place in the row)
 *     &lean=2,-1.5    the body on its springs: nose down and +x side up, degrees (close to only)
 *     &roll=8         every wheel going round as it would at so many metres a second
 *     &curb=1         a street's own finishes (VehicleFinishes), and a sedan is the one that stands at its kerb
 *     &dist=12        how far back the camera stands, metres
 *     &line=z &yaw=-60   stand them down the street instead of across it, each turned so many degrees
 *
 * `window.garage` has the cars and `look(view, dist, target)`, for taking pictures from a script
 * (`view` is one of the names above, or the direction to stand in as [x, y, z]).
 */
const query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const sky = '#aebccb';
scene.background = new THREE.Color(sky);
scene.fog = new THREE.Fog(sky, 120, 420);
scene.add(new THREE.HemisphereLight('#dfe9f5', '#6f6a60', 1.5));
const sun = new THREE.DirectionalLight('#fff3df', 3.1);
sun.position.set(-18, 26, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 90 });
sun.shadow.bias = -.0004;
scene.add(sun);

// A street to stand on and blocks to reflect: none of it is either city's.
const street = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), standard({ color: '#5f6264', roughness: .93 }));
street.receiveShadow = true;
scene.add(street);
for (let i = 0; i < 26; i++) {
  const h = 9 + (i * 7 % 5) * 6, w = 16 + (i * 5 % 4) * 5;
  const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), standard({ color: ['#b9b2a6', '#8f9aa0', '#a9876f', '#cfd2d0'][i % 4], roughness: .8 }));
  block.position.set((i - 13) * 24, h / 2, i % 2 ? -34 : 38);
  scene.add(block);
  for (let row = 0; row < h / 3.4 - 1; row++) {
    const glazing = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, 1.5), basic({ color: '#39505f' }));
    glazing.position.set(block.position.x, 2.4 + row * 3.4, block.position.z + (i % 2 ? 7.02 : -7.02));
    if (!(i % 2)) glazing.rotation.y = Math.PI;
    scene.add(glazing);
  }
}

// One curb-height capture, shared by every car's paint and glass, as a city's street probe is.
const target = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const probe = new THREE.CubeCamera(.3, 400, target);
probe.position.set(0, 1.3, 0);
scene.add(probe);
probe.update(renderer, scene);
const envMap = target.texture;
const glass = phong({ color: '#52616a', transparent: true, opacity: .58, depthWrite: false, envMap, combine: THREE.MixOperation, reflectivity: .43, shininess: 96 });
const busGlass = phong({ color: '#26343d', envMap, combine: THREE.MixOperation, reflectivity: .38 });
await loadCars();
// A street that has reflections of its own gives its vehicles finishes of its own. Here its glass is plain.
const curb = query.get('curb') === '1';
const finishes = curb ? new VehicleFinishes({
  environment: () => envMap,
  clearGlass: (at, look) => new THREE.MeshPhongMaterial({ transparent: true, depthWrite: false, envMap, combine: THREE.MixOperation, shininess: 96, ...look }),
  glass: (at, look) => new THREE.MeshPhongMaterial({ envMap, combine: THREE.MixOperation, ...look }),
}, 'garage') : { envMap, paints: new Map(), glass, tintedGlass: glass, busGlass };

const kinds = (query.get('kind') ?? CAR_KINDS.join(',')).split(',').filter(k => CAR_KINDS.includes(k));
const spacing = +(query.get('gap') ?? 3.4);
const cars = kinds.map((kind, i) => {
  const car = makeCar(i, { kind, finishes, color: query.get('color') ?? undefined, parked: curb || query.get('parked') === '1', curbSedan: curb, kerb: query.get('kerb') ?? undefined,
    driver: query.get('driver') === 'none' ? false : query.has('driver') ? +query.get('driver') : undefined });
  car.obj.position[query.get('line') === 'z' ? 'z' : 'x'] = (i - (kinds.length - 1) / 2) * spacing;
  car.obj.rotation.y = THREE.MathUtils.degToRad(+(query.get('yaw') ?? 0));
  scene.add(car.obj);
  if (query.get('brake') === '1') car.setBraking(true);
  if (query.has('turn')) car.setIndicator?.(+query.get('turn'), true);
  return car;
});
if (query.has('lod')) for (const car of cars) car.detail?.hold(+query.get('lod'));
if (query.has('lean')) {
  const [nose = 0, side = 0] = query.get('lean').split(',').map((degrees) => THREE.MathUtils.degToRad(+degrees));
  for (const car of cars) car.lean(nose, side);
}

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .1, 900);
const VIEWS = {
  front: [.55, .26, 1], rear: [-.6, .28, -1], side: [1, .12, .02], top: [.02, 1, .3], low: [.75, .06, .8],
  nose: [0, .14, 1], tail: [0, .16, -1],
};
function look(view = 'front', dist = 12, at = [0, .75, 0]) {
  const [x, y, z] = Array.isArray(view) ? view : VIEWS[view] ?? VIEWS.front;
  const dir = new THREE.Vector3(x, y, z).normalize().multiplyScalar(dist);
  camera.position.set(at[0] + dir.x, at[1] + dir.y, at[2] + dir.z);
  camera.lookAt(at[0], at[1], at[2]);
  renderer.render(scene, camera);
  return renderer.info.render;
}
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
window.garage = { THREE, scene, camera, renderer, cars, look, finishes };
const dist = +(query.get('dist') ?? Math.max(11, kinds.length * 4.2));
let spin = 0;
renderer.setAnimationLoop(() => {
  if (query.get('spin') === '1') for (const car of cars) car.obj.rotation.y = (spin += .0004);
  // roll=8: every wheel goes round as it would at 8 m/s, a sixtieth of a second to the frame.
  if (query.has('roll')) for (const car of cars) for (const wheel of car.wheels) wheel.rotation.x += +query.get('roll') / 60 / wheel.userData.radius;
  look(query.get('view') ?? 'front', dist);
});
window.garage.ready = true;
