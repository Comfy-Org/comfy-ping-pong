import * as THREE from 'three';

// StreetLevel waits for ready() before entering. Keep the scene swap
// with the street download and hold its previous state only until exit.
export function enterStreet(street, haze, span, { map, capture, finishes, aircraft, arrive, transit, animate, createEnvironment, fogRange = [230, 1650] }) {
  const g = street.game;
  const ex = street.explore;
  const me = g.players[g.localSide];
  const keep = new Set([street.group, me.root, me.paddle.group, me.arm]);
  const hidden = g.scene.children.filter((c) => c.visible && !keep.has(c));
  for (const c of hidden) c.visible = false;
  street.group.visible = true;
  capture?.(street);
  const stopWatching = street.chunks.watch(g.scene, g.camera, street.sun);
  // Keep moving cars out of the static reflection probes. Reuse the fleet on re-entry.
  if (!street.traffic) {
    street.traffic = street._makeTraffic(street.group, street.trafficRoutes, {
      enabled: ex.trafficEnabled ?? (new URLSearchParams(location.search).get('traffic') !== '0'),
      finishes: finishes?.(street), camera: g.camera,
    });
  }
  const depart = arrive?.(street);
  street.pedestrians ??= street._makePedestrians?.(street) ?? null;
  const far = g.camera.far;
  g.camera.far = Math.max(far, 5200);
  g.camera.updateProjectionMatrix();
  const fog = g.scene.fog;
  const bg = g.scene.background;
  g.scene.fog = new THREE.Fog(haze, ...fogRange);
  g.scene.background = new THREE.Color(haze);
  if (createEnvironment && street.daylight) street.environment ??= createEnvironment(street);
  street.environment?.update(0);
  if (aircraft && street.daylight) {
    street.aircraft = aircraft(street);
    street.aircraft.update(street.environment.state.night);
  }
  const detach = street.environment?.attach?.();
  const was = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
  Object.assign(ex, { colliders: street.colliders, rects: street.rects, camRects: street.camRects, camBlocks: street.camBlocks, spots: [...street.spots], seats: null });
  ex.world = 'lobby';
  ex.zoneAt = (x, z) => street.zoneAt(x, z);
  ex.surfaceAt = (x, z) => street.surfaceAt(x, z);
  const groundFns = new Map();
  for (const p of g.players) {
    const sample = (x, z) => street.groundAt(x, z);
    groundFns.set(p, sample);
    p.groundAt = sample;
  }
  ex.zone = ''; // (so the place you begin in is said, as you arrive)
  street.active = true;
  street._city = g.sfx.city?.();
  street._cityK = 0;
  // The map in the corner, when it's you that's walking. (The stream has its own, in its overlay: stream/Stream.js.)
  if (!g.stream && !street.map) street.map = map(street);
  street.map?.show(true);

  function update(dt) {
    const w = g.players[g.localSide].walk;
    street._skyMesh.position.copy(g.camera.position);
    street.environment?.update(dt);
    street.aircraft?.update(street.environment.state.night);
    if (street.traffic.enabled) {
      street.trafficTime += Math.min(dt, .25);
      street.trafficSignals = street.junctionPhase?.(street.trafficTime);
      street.showSignals?.(street.trafficSignals);
      // Explore takes over this tick in builds with the shared traffic controls.
      if (!ex._updateTraffic) {
        street.traffic.update(dt, { signals: street.trafficSignals, pedestrians: g.players.map((p) => p.walk?.pos) });
      }
    }
    transit?.(street);
    street.pedestrians?.frame(dt);
    animate?.(street, dt);
    if (w) street._nearby(w.pos.x, w.pos.z);
    // Shadows where you are; or where a picture's being taken of.
    const f = street._focus;
    if (f) street._aim(f.x, f.z, f.span);
    else if (w) street._aim(w.pos.x, w.pos.z, span);
    if (street._city) {
      street._cityK += (0.8 - street._cityK) * Math.min(1, dt * 2);
      street._city.set(street._cityK);
    }
    if (w) street.map?.update(w.pos.x, w.pos.z, w.yaw);
  }

  function leave() {
    for (const c of hidden) c.visible = true;
    detach?.();
    depart?.();
    if (aircraft) {
      street.aircraft?.dispose();
      street.aircraft = null;
    }
    stopWatching();
    street.group.visible = false;
    g.camera.far = far;
    g.camera.updateProjectionMatrix();
    g.scene.fog = fog;
    g.scene.background = bg;
    Object.assign(ex, was);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    for (const [p, sample] of groundFns) if (p.groundAt === sample) p.groundAt = () => 0;
    street.active = false;
    street._city?.stop();
    street._city = null;
    street.map?.show(false);
  }
  return { update, leave };
}
