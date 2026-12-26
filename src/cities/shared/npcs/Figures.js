import * as THREE from 'three';
import { standard } from '../../../world/Materials.js';
import { PARTS, looks, pose, target } from './Figure.js';

/**
 * The crowd, drawn: every figure in the city in four draw calls.
 *
 * A figure is blocks and balls (Figure.js), so the whole crowd is two shapes drawn many times each,
 * every one with its own place and colour. Near and middling figures share one pair of instanced
 * meshes, which cast shadows; far ones have a pair of their own that don't. Each frame the arrays
 * behind them are written afresh from wherever the crowd is (draw), and only the part that was
 * written is sent to the graphics card.
 *
 * One material between all four, from world/Materials.js: plain, matt, lit like everything else in
 * the street, and tinted an instance at a time. Nothing is printed on anything.
 */

/** A block a metre each way with its upright edges cut off, a fifth narrower at the bottom: a limb, a trunk, a foot. */
function blockShape() {
  const cut = 0.14;
  // (Round the way that faces every side outward: anticlockwise, seen from above.)
  const ring = [[0.5, 0.5 - cut], [0.5, -0.5 + cut], [0.5 - cut, -0.5], [-0.5 + cut, -0.5], [-0.5, -0.5 + cut], [-0.5, 0.5 - cut], [-0.5 + cut, 0.5], [0.5 - cut, 0.5]];
  const taper = 0.8;
  const at = [];
  const tri = (a, b, c) => at.push(...a, ...b, ...c);
  const top = ring.map(([x, z]) => [x, 0.5, z]);
  const bottom = ring.map(([x, z]) => [x * taper, -0.5, z * taper]);
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(top[i], bottom[i], bottom[j]);
    tri(top[i], bottom[j], top[j]);
  }
  for (let i = 1; i < n - 1; i++) {
    tri(top[0], top[i], top[i + 1]);
    tri(bottom[0], bottom[i + 1], bottom[i]);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.computeVertexNormals(); // (no corner is shared, so each face is flat)
  return shape;
}

/** A ball a metre across, in eighty flat faces. */
function ballShape() {
  const shape = new THREE.IcosahedronGeometry(0.5, 1);
  shape.deleteAttribute('uv');
  shape.computeVertexNormals();
  return shape;
}

export class Figures {
  /**
   * @param parent what the crowd is put in (the city's own group)
   * @param max the most figures there'll ever be at once
   * @param shadows whether near figures throw them
   */
  constructor(parent, { max = 64, shadows = true } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'pedestrians';
    const material = standard({ roughness: 0.92 }, 'instanced colour');
    this._shapes = [blockShape(), ballShape()];
    const mesh = (shape, count, name, cast) => {
      const m = new THREE.InstancedMesh(shape, material, count);
      m.name = name;
      m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.castShadow = cast;
      m.receiveShadow = true;
      m.frustumCulled = false; // (they're all over the street, and written every frame)
      this.group.add(m);
      return m;
    };
    const [block, ball] = this._shapes;
    this.blocks = mesh(block, max * PARTS.blocks, 'pedestrian limbs', shadows);
    this.balls = mesh(ball, max * PARTS.balls, 'pedestrian heads', shadows);
    this.farBlocks = mesh(block, max * PARTS.farBlocks, 'distant pedestrians', false);
    this.farBalls = mesh(ball, max * PARTS.farBalls, 'distant pedestrian heads', false);
    this._near = target(this.blocks.instanceMatrix.array, this.blocks.instanceColor.array, this.balls.instanceMatrix.array, this.balls.instanceColor.array);
    this._far = target(this.farBlocks.instanceMatrix.array, this.farBlocks.instanceColor.array, this.farBalls.instanceMatrix.array, this.farBalls.instanceColor.array);
    this._looks = new Map();
    parent?.add(this.group);
  }

  /** Writes every figure where the crowd has it now. `agents`: Crowd.js's; each one's `tier` says how much of it is drawn (3: none). */
  draw(agents, time = 0) {
    const near = this._near;
    const far = this._far;
    near.nBlocks = near.nBalls = far.nBlocks = far.nBalls = 0;
    for (const a of agents) {
      if (!a.active || a.tier > 2) continue;
      let who = this._looks.get(a.id);
      if (!who || who.seed !== a.seed) this._looks.set(a.id, (who = Object.assign(looks(a.seed), { seed: a.seed })));
      pose(a.tier === 2 ? far : near, a, who, a.tier, time);
    }
    sent(this.blocks, near.nBlocks);
    sent(this.balls, near.nBalls);
    sent(this.farBlocks, far.nBlocks);
    sent(this.farBalls, far.nBalls);
  }

  set visible(on) {
    this.group.visible = on;
  }

  get visible() {
    return this.group.visible;
  }

  dispose() {
    this.group.removeFromParent();
    for (const m of [this.blocks, this.balls, this.farBlocks, this.farBalls]) m.dispose();
    for (const shape of this._shapes) shape.dispose();
    // (The material is a shared one: it isn't ours to dispose of.)
  }
}

/** This many of a mesh's instances were written: draw that many, and send only those. */
function sent(mesh, count) {
  mesh.count = count;
  if (!count) return;
  for (const [attribute, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * size);
    attribute.needsUpdate = true;
  }
}
