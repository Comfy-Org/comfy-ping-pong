import { Vector3 } from 'three';

// Loaded only when holding a view. Keep the original camera settings
// across a sequence of shots and restore them on release.
export async function streetPhoto(street, shot, shadowSpan, profile) {
  const g = street.game;
  const ex = street.explore;
  const cam = g.camera;
  if (typeof shot === 'string') shot = g.city?.shots?.[shot] ?? null;
  const was = street._photo;
  if (!shot) {
    if (!was) return false;
    street._photo = street._focus = null;
    street.traffic.setEnabled(was.traffic);
    street.showSignals(street.trafficSignals);
    if (ex.cinematic === was.hold) ex.cinematic = null;
    Object.assign(cam, { fov: was.fov, near: was.near });
    cam.updateProjectionMatrix();
    g.edgeHints.on = was.hints;
    g.resolution.configure(profile);
    document.body.classList.remove('photo');
    return true;
  }
  const w = g.players[g.localSide].walk;
  if (!street.active || !w) return false;
  const { from, to, fov = 50, span = shadowSpan, stand = null } = shot;
  if (stand) {
    Object.assign(w.pos, { x: stand.x, z: stand.z });
    Object.assign(w, { yaw: stand.yaw, speed: 0, _body: undefined });
    ex._vel?.set(0, 0, 0);
  }
  const look = new Vector3(...to);
  const hold = {
    photo: true,
    update: () => {
      cam.position.set(...from);
      cam.lookAt(look);
    },
  };
  street.parkSpray?.(0);
  street.gardens?.update(0); // Hold the water at the same instant in every fixed view.
  street._photo = {
    hold, fov: was?.fov ?? cam.fov, near: was?.near ?? cam.near, hints: was?.hints ?? g.edgeHints.on,
    traffic: was?.traffic ?? street.traffic.enabled,
  };
  street.traffic.setEnabled(false);
  street.showSignals(street.junctionPhase(0));
  ex.cinematic = hold;
  // (A long lens from far off: nothing's nearer than a few metres, and the depth is better spent further out.)
  Object.assign(cam, { fov, near: Math.max(0.05, Math.min(4, look.distanceTo(new Vector3(...from)) / 120)) });
  cam.updateProjectionMatrix();
  street._focus = { x: to[0], z: to[2], span };
  g.edgeHints.on = false;
  // Every dot of the picture, however long a frame takes (render/DynamicResolution.js draws fewer when frames are slow).
  g.resolution.configure({ pixelRatio: Math.max(1, Math.min(2, window.devicePixelRatio || 1)), floor: 1 });
  document.body.classList.add('photo');
  await new Promise((done) => {
    let n = 8;
    const tick = () => (--n > 0 ? requestAnimationFrame(tick) : done());
    requestAnimationFrame(tick);
  });
  return true;
}
