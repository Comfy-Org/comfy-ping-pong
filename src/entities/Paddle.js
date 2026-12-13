import * as THREE from 'three';

const _tmp = new THREE.Vector3();

/** A blade's outline: round, slightly taller than wide, and (the wood) running down into the handle. */
function bladeShape(r, neck) {
  const s = new THREE.Shape();
  const a = 0.5; // where the round part ends, either side of the bottom (rad)
  const x = r * Math.sin(a), y = -r * 1.04 * Math.cos(a);
  s.absellipse(0, 0, r, r * 1.04, -Math.PI / 2 + a, (3 * Math.PI) / 2 - a, false);
  if (neck) {
    s.quadraticCurveTo(-0.016, y - 0.012, -0.0125, -0.095);
    s.lineTo(0.0125, -0.095);
    s.quadraticCurveTo(0.016, y - 0.012, x, y);
  } else s.lineTo(x, y);
  return s;
}

/**
 * A paddle whose world position is driven directly by a controller.
 * `position` is the center of the blade (the contact point).
 */
export class Paddle {
  constructor({ rubberColor = 0xd32f2f, facing = -1 } = {}) {
    this.facing = facing; // -1 hits toward -Z, +1 toward +Z
    this.group = new THREE.Group();
    this.pivot = new THREE.Group(); // swing rotation happens here
    this.group.add(this.pivot);

    // Wooden blade, a rubber on each side (coloured for the forehand, black for the backhand), and
    // a rounded handle that flares at the end. The middle of the blade is the origin.
    const wood = new THREE.MeshStandardMaterial({ color: 0xc89b6a, roughness: 0.6 });
    const slab = (shape, depth, material, z) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.z = z - depth / 2;
      return mesh;
    };
    const rubber = (color, side) => slab(bladeShape(0.0745, false), 0.002, new THREE.MeshStandardMaterial({ color, roughness: 0.7 }), 0.004 * side);
    const handle = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.178], [0.0155, -0.177], [0.0165, -0.172], [0.0138, -0.14], [0.0132, -0.1], [0.0138, -0.076], [0, -0.075]].map(([x, y]) => new THREE.Vector2(x, y)), 18), wood);
    handle.scale.z = 0.82;
    for (const m of [slab(bladeShape(0.0765, true), 0.006, wood, 0), rubber(rubberColor, facing), rubber(0x151515, -facing), handle]) {
      m.castShadow = true;
      this.pivot.add(m);
    }

    this.position = this.group.position;
    this.velocity = new THREE.Vector3();
    this._prev = new THREE.Vector3();
    this._swing = 0;
  }

  /** Where the arm should attach (bottom of the handle) in world space. */
  getGripWorld(out, y = -0.16) {
    return out.set(0, y, 0).applyMatrix4(this.pivot.matrixWorld);
  }

  /** Move toward target, optionally speed-limited (AI). Tracks smoothed velocity. */
  moveTo(target, dt, maxSpeed = Infinity) {
    this._prev.copy(this.position);
    _tmp.subVectors(target, this.position);
    const maxStep = maxSpeed * dt;
    if (_tmp.length() > maxStep) _tmp.setLength(maxStep);
    this.position.add(_tmp);
    if (dt > 0) {
      _tmp.subVectors(this.position, this._prev).divideScalar(dt);
      this.velocity.lerp(_tmp, 0.35);
    }
  }

  swing() {
    this._swing = 1;
  }

  update(dt) {
    this._swing = Math.max(0, this._swing - dt * 5);
    const s = Math.sin(this._swing * Math.PI);
    this.pivot.rotation.x = this.facing * s * 0.9;
    this.pivot.rotation.z = THREE.MathUtils.clamp(-this.velocity.x * 0.08, -0.5, 0.5);
  }
}
