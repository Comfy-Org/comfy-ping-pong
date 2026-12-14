/**
 * What the bakers share: which of our joints each recorded bone drives, and how a recording's rest
 * pose lines up with the standard T-pose the clips are stored against (arms out along ±X, legs
 * straight down, facing +Z).
 */
import * as THREE from 'three';

/** Our joint → the bone that drives it, in each source. */
export const JOINTS = {
  Hips: ['root', 'Hips'],
  Spine02: ['lowerback', 'Chest'],
  Spine01: ['upperback', 'Chest2'],
  Spine: ['thorax', 'Chest4'],
  neck: ['lowerneck', 'Neck'],
  Head: ['head', 'Head'],
  LeftShoulder: ['lclavicle', 'LeftCollar'],
  LeftArm: ['lhumerus', 'LeftShoulder'],
  LeftForeArm: ['lradius', 'LeftElbow'],
  LeftHand: ['lwrist', 'LeftWrist'],
  RightShoulder: ['rclavicle', 'RightCollar'],
  RightArm: ['rhumerus', 'RightShoulder'],
  RightForeArm: ['rradius', 'RightElbow'],
  RightHand: ['rwrist', 'RightWrist'],
  LeftUpLeg: ['lfemur', 'LeftHip'],
  LeftLeg: ['ltibia', 'LeftKnee'],
  LeftFoot: ['lfoot', 'LeftAnkle'],
  RightUpLeg: ['rfemur', 'RightHip'],
  RightLeg: ['rtibia', 'RightKnee'],
  RightFoot: ['rfoot', 'RightAnkle'],
  // (Not the toes: they're too noisy in the recordings. The game bends them on the floor.)
};
export const NAMES = Object.keys(JOINTS);
export const other = (n) => (n.startsWith('Left') ? n.replace('Left', 'Right') : n.replace('Right', 'Left'));
/** Where each limb points in the standard T-pose (CMU's rest legs are splayed 20°). */
export const tposeDir = (n) =>
  /Arm|Hand/.test(n) ? new THREE.Vector3(n.startsWith('Left') ? 1 : -1, 0, 0) : /UpLeg|Leg$/.test(n) ? new THREE.Vector3(0, -1, 0) : null;

export const Y = new THREE.Vector3(0, 1, 0);
export const quat = () => new THREE.Quaternion();
export const yawOf = (q) => {
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  return Math.atan2(f.x, f.z);
};
export const aboutY = (a) => quat().setFromAxisAngle(Y, a);

export function mean(qs) {
  const s = [0, 0, 0, 0];
  for (const q of qs) {
    const k = q.dot(qs[0]) < 0 ? -1 : 1;
    q.toArray().forEach((v, i) => (s[i] += v * k));
  }
  return quat().fromArray(s).normalize();
}

/** Per joint: from the standard T-pose to a CMU skeleton's rest pose. */
export const alignment = (asf) =>
  Object.fromEntries(
    NAMES.map((n) => {
      const d = tposeDir(n);
      return [n, d ? quat().setFromUnitVectors(d, asf.bones[JOINTS[n][0]].dir.clone().normalize()) : quat()];
    })
  );
