import * as THREE from 'three';

/** A racket handle's thickness, from its middle to the palm (m). */
const HANDLE = 0.0125;
/** How far across the palm the handle slants: the blade end sits further up the hand (rad). */
export const SLANT = 0.5;
/** The tightest the fingers close round it (rad, knuckles to tips). */
const CLOSED = 4.6;
/** How thick a drinks can is, from its middle (m), and how far round one the fingers go (rad). */
const CAN = 0.033;
const ROUND = 2.6;

/**
 * The rig has no finger bones, so the hands were modelled flat with the fingers straight. Bakes
 * three morph targets per hand that bend the fingers toward the palm in an arc, from the knuckles
 * to the tips: `curl`, loosely (a relaxed hand, the way they start out), `grip`, right round a
 * racket's handle, and `hold`, round a drinks can. Also measures each hand, so that things can be
 * put in it.
 *
 * Returns { set(side, shape, amount), l, r }, with side 'l' | 'r', or null if the model has no
 * hands. Each hand, in its bone's own frame:
 *   fingers, palm, thumb   which way the fingers point, the palm faces and the thumb is (unit vectors)
 *   handle                 the middle of a gripped handle
 *   hold                   the middle of a can that's held (it stands along the thumb)
 *   cup                    where something lies in the open palm
 */
export function shapeHands(model, { knuckle = 0.5, curl = 1.75 } = {}) {
  let mesh = null;
  model.traverse((o) => o.isSkinnedMesh && !mesh && (mesh = o));
  const geo = mesh?.geometry;
  if (!geo?.attributes.skinIndex) return null;
  model.updateWorldMatrix(true, true);
  const bones = mesh.skeleton.bones;
  const idx = (n) => bones.findIndex((b) => b.name === n);
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  // (Not bindMatrixInverse: in 'attached' mode three keeps that as the mesh's current world inverse.)
  const bind = mesh.bindMatrix, unbind = mesh.bindMatrix.clone().invert();
  const origin = (i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert());
  const v = new THREE.Vector3();
  const relative = geo.morphTargetsRelative || !geo.morphAttributes.position?.length;
  const targets = {};
  const hands = {};
  for (const [side, hand, fore] of [['l', 'LeftHand', 'LeftForeArm'], ['r', 'RightHand', 'RightForeArm']]) {
    const h = idx(hand), f = idx(fore);
    if (h < 0 || f < 0) continue;
    const W = origin(h);
    const d = W.clone().sub(origin(f)).normalize();
    // The hand's vertices (bind space) and how much of each the hand bone carries.
    const pts = [];
    for (let i = 0; i < P.count; i++) {
      let wh = 0;
      for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === h) wh += SW.getComponent(i, k);
      if (wh > 0.05) pts.push([i, wh, v.fromBufferAttribute(P, i).applyMatrix4(bind).clone()]);
    }
    if (pts.length < 20) continue;
    let len = 0;
    for (const [, , p] of pts) len = Math.max(len, p.clone().sub(W).dot(d));
    // Refine the direction toward the middle of the fingers.
    const tip = new THREE.Vector3();
    let nt = 0;
    for (const [, , p] of pts) if (p.clone().sub(W).dot(d) > 0.75 * len) tip.add(p), nt++;
    if (nt) d.copy(tip.divideScalar(nt).sub(W).normalize());
    len = 0;
    for (const [, , p] of pts) len = Math.max(len, p.clone().sub(W).dot(d));
    // Palm normal: the thinnest direction across the fingers (2D PCA perpendicular to d).
    const e1 = new THREE.Vector3(0, 1, 0).cross(d);
    if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0).cross(d);
    e1.normalize();
    const e2 = d.clone().cross(e1).normalize();
    let sxx = 0, syy = 0, sxy = 0, mx = 0, my = 0, n = 0;
    const fing = pts.filter(([, , p]) => p.clone().sub(W).dot(d) > knuckle * len);
    for (const [, , p] of fing) { const q = p.clone().sub(W); mx += q.dot(e1); my += q.dot(e2); n++; }
    mx /= n; my /= n;
    for (const [, , p] of fing) { const q = p.clone().sub(W); const x = q.dot(e1) - mx, y = q.dot(e2) - my; sxx += x * x; syy += y * y; sxy += x * y; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy) + Math.PI / 2; // minor axis
    const nrm = e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e2, Math.sin(ang)).normalize();
    // The palm faces in toward the body (and down) at rest.
    const inward = new THREE.Vector3(-Math.sign(W.x || 1), -0.3, 0);
    if (nrm.dot(inward) < 0) nrm.negate();
    const lat = d.clone().cross(nrm).normalize();
    if (lat.z < 0) lat.negate(); // the thumbs point forward at rest
    const mean = (dir) => fing.reduce((sum, [, , p]) => sum + p.clone().sub(W).dot(dir), 0) / fing.length;
    const mid = mean(nrm), across = mean(lat);
    const half = Math.sqrt(fing.reduce((sum, [, , p]) => sum + (p.clone().sub(W).dot(nrm) - mid) ** 2, 0) / fing.length) * 0.65; // about half a finger's thickness

    // Into the bone's frame, and metres to bind units.
    const inv = mesh.skeleton.boneInverses[h];
    const metre = 1 / (bones[h].getWorldScale(new THREE.Vector3()).x * new THREE.Vector3().setFromMatrixScale(inv).x);
    const toBone = (p) => p.clone().applyMatrix4(inv);
    const dirToBone = (dir) => dir.clone().transformDirection(inv);

    const a0 = knuckle * len;
    const round = HANDLE * metre + half; // middle of the handle to the middle of the fingers
    const around = CAN * metre + half; // and of a can
    const along = lat.clone().multiplyScalar(Math.cos(SLANT)).addScaledVector(d, Math.sin(SLANT)); // the handle, toward the blade
    const wraps = d.clone().multiplyScalar(Math.cos(SLANT)).addScaledVector(lat, -Math.sin(SLANT)); // across it, the way the fingers go round
    const knuckles = W.clone().addScaledVector(d, a0).addScaledVector(lat, across);
    hands[side] = {
      bone: bones[h],
      fingers: dirToBone(d), palm: dirToBone(nrm), thumb: dirToBone(lat),
      handle: toBone(knuckles.clone().addScaledVector(nrm, mid + round)),
      hold: toBone(knuckles.clone().addScaledVector(nrm, mid + around)),
      cup: toBone(knuckles.clone().addScaledVector(nrm, mid + half)),
    };

    // Bends the fingers about a line across the hand at the knuckles.
    const bend = (key, dir, side2, from, radius, most) => {
      const start = from.clone().sub(W).dot(dir);
      const delta = new Float32Array(P.count * 3);
      for (const [i, wh, p] of pts) {
        const q = p.clone().sub(W);
        const a = q.dot(dir);
        // (Not the thumb: it's beside the knuckles, not past them.)
        if (a <= start) continue;
        const nn = q.dot(nrm) - mid, l = q.dot(side2);
        const th = Math.min(most, (a - start) / radius);
        const rest = a - start - th * radius; // past the tightest bend, straight on
        const na = start + (radius - nn) * Math.sin(th) + rest * Math.cos(th);
        const nn2 = radius - (radius - nn) * Math.cos(th) + rest * Math.sin(th);
        const np = W.clone().addScaledVector(dir, na).addScaledVector(nrm, nn2 + mid).addScaledVector(side2, l);
        // Back to geometry space; weighted by how much the hand bone carries the vertex.
        const g0 = p.clone().applyMatrix4(unbind), g1 = np.applyMatrix4(unbind);
        g1.sub(g0).multiplyScalar(Math.min(1, wh));
        delta[i * 3] = g1.x; delta[i * 3 + 1] = g1.y; delta[i * 3 + 2] = g1.z;
      }
      if (!relative) for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) delta[i * 3 + k] += P.array[i * 3 + k];
      targets[key] = new THREE.BufferAttribute(delta, 3);
    };
    bend(`curl_${side}`, d, lat, knuckles, (len - a0) / curl, curl);
    bend(`grip_${side}`, wraps, along, knuckles, round, CLOSED);
    bend(`hold_${side}`, d, lat, knuckles, around, ROUND);
  }
  if (!Object.keys(targets).length) return null;
  geo.morphAttributes.position ??= [];
  geo.morphTargetsRelative = relative;
  const normals = geo.morphAttributes.normal;
  mesh.morphTargetDictionary ??= {};
  mesh.morphTargetInfluences ??= [];
  for (const [key, attr] of Object.entries(targets)) {
    mesh.morphTargetDictionary[key] = geo.morphAttributes.position.length;
    geo.morphAttributes.position.push(attr);
    if (normals) normals.push(new THREE.BufferAttribute(new Float32Array(P.count * 3), 3));
    mesh.morphTargetInfluences.push(key.startsWith('curl') ? 1 : 0);
  }
  // Other morph attributes (the jaw's colour) need an entry per target too.
  for (const [name, list] of Object.entries(geo.morphAttributes)) {
    if (name === 'position' || name === 'normal') continue;
    while (list.length < geo.morphAttributes.position.length) list.push(new THREE.BufferAttribute(new Float32Array(list[0].count * list[0].itemSize), list[0].itemSize));
  }
  return {
    ...hands,
    /** Shape a hand: 'curl' | 'grip' | 'hold', the rest of the way open (`amount` 0..1). */
    set(side, shape, amount = 1) {
      for (const s of ['curl', 'grip', 'hold']) {
        const i = mesh.morphTargetDictionary[`${s}_${side}`];
        if (i !== undefined) mesh.morphTargetInfluences[i] = s === shape ? amount : 0;
      }
    },
  };
}
