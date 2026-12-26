import * as THREE from 'three';

/**
 * The mark on the ground at a door you can go through: a ring with a chevron in it, pointing the
 * way the door takes you. No lettering, no number, no sign: a shape, the same at every door in
 * every city, lit a little and breathing slowly so it's found from across a square.
 *
 * It's all that's added to the outside of a building. The building's own files aren't touched: the
 * marks are meshes of their own, under the street's group, and go when the street does.
 *
 * Every mark is the one shape, and all of them wear two materials made here (they breathe, so
 * they're not shared ones: world/Materials.js, "a material that's animated is constructed the old way").
 */
const REACH = 70; // further off than this a mark isn't drawn (m)
const LIFT = 0.022; // above the ground it lies on (m)
const BREATH = 1.7; // radians a second

let shape = null;

/** A ring, and a chevron inside it pointing along +z. Flat, in metres, facing up. */
function markShape() {
  if (shape) return shape;
  const ring = new THREE.RingGeometry(0.5, 0.56, 48).rotateX(-Math.PI / 2);
  // Two bars meeting at a point, the point toward +z: 0.4 across, 0.17 from heel to tip.
  const bar = (side) => {
    const g = new THREE.PlaneGeometry(0.062, 0.28).rotateX(-Math.PI / 2).rotateY(-side * 0.94);
    return g.translate(side * 0.094, 0, 0.008);
  };
  const parts = [ring, bar(1), bar(-1)];
  let count = 0;
  for (const g of parts) count += g.index.count;
  const position = new Float32Array(count * 3);
  let k = 0;
  for (const g of parts) {
    const p = g.attributes.position;
    for (let i = 0; i < g.index.count; i++) {
      const j = g.index.getX(i);
      position[k++] = p.getX(j);
      position[k++] = p.getY(j);
      position[k++] = p.getZ(j);
    }
    g.dispose();
  }
  shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(position, 3));
  shape.computeVertexNormals();
  return shape;
}

export class Markers {
  constructor(parent) {
    this.parent = parent;
    this.list = [];
    this._t = 0;
    const common = { color: '#ffd98a', transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    /** The mark itself, and the soft pool of light it lies in. */
    this.line = new THREE.MeshBasicMaterial({ ...common, opacity: 0.9 });
    this.pool = new THREE.MeshBasicMaterial({ ...common, opacity: 0.16 });
    this._disc = new THREE.CircleGeometry(0.5, 40).rotateX(-Math.PI / 2);
  }

  /**
   * A mark at (x, z), lying at height `y`, its chevron pointing along `yaw` (as a walker's: the
   * direction (sin yaw, cos yaw)). `when`: 'out' shows while you're on the street, 'in' while
   * you're in the interior called `owner`.
   */
  add({ x, z, yaw }, y, when, owner) {
    const group = new THREE.Group();
    group.name = 'interior portal';
    const line = new THREE.Mesh(markShape(), this.line);
    const pool = new THREE.Mesh(this._disc, this.pool);
    pool.position.y = -0.004;
    for (const m of [line, pool]) {
      m.renderOrder = 3;
      m.castShadow = m.receiveShadow = false;
      group.add(m);
    }
    group.position.set(x, y + LIFT, z);
    group.rotation.y = yaw;
    group.visible = false;
    this.parent.add(group);
    const mark = { group, when, owner, x, z };
    this.list.push(mark);
    return mark;
  }

  /** Put a mark at a new height (the ground under it has only just been built). */
  settle(mark, y) {
    mark.group.position.y = y + LIFT;
  }

  remove(mark) {
    mark.group.removeFromParent();
    this.list = this.list.filter((m) => m !== mark);
  }

  /**
   * @param position where you are
   * @param inside   the id of the interior you're in, or null
   * @param hidden   nothing's to be over the picture (a fixed view's being taken)
   */
  update(dt, position, inside = null, hidden = false) {
    this._t = (this._t + dt * BREATH) % (Math.PI * 2);
    const breath = 0.5 + 0.5 * Math.sin(this._t);
    this.line.opacity = 0.62 + 0.3 * breath;
    this.pool.opacity = 0.1 + 0.1 * breath;
    for (const m of this.list) {
      const shown = !hidden && (m.when === 'in' ? inside === m.owner : !inside);
      m.group.visible = shown && Math.hypot(m.x - position.x, m.z - position.z) < REACH;
    }
  }

  dispose() {
    for (const m of this.list) m.group.removeFromParent();
    this.list = [];
    this.line.dispose();
    this.pool.dispose();
    this._disc.dispose();
  }
}
