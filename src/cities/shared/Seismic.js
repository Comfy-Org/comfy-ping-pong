import { clamp, fresh } from './EnvironmentData.js';

const rad = Math.PI / 180;
export function surfaceDistance({ lat, lon }, latitude, longitude) {
  const h = Math.sin((latitude - lat) * rad / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(latitude * rad) * Math.sin((longitude - lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(clamp(h)));
}

// Visual approximation of local MMI. USGS mmi is a regional maximum,
// not what a viewer at this location would feel.
export function shaking(magnitude, distance, depth) {
  const radius = Math.max(1, Math.hypot(distance, Math.max(depth ?? 8, 1)));
  const intensity = 2 + 1.4 * magnitude - 2.8 * Math.log10(radius);
  const shake = magnitude >= 2 && distance <= 100 && intensity >= 3;
  const level = clamp((intensity - 3) / 4);
  return { intensity, shake, strength: shake ? .004 + .11 * level ** 1.65 : 0,
    duration: 3 + 5 * clamp((magnitude - 2) / 5) };
}

export function nearbyQuakes(json, origin, now, previous, initial = false) {
  if (!Array.isArray(json?.features)) throw Error('Invalid quake feed');
  const sourceAt = json.metadata?.generated ?? now;
  if (!fresh(sourceAt, now, 5)) throw Error('Old quake feed');
  const seen = new Map(previous?.seen ?? []), events = [];
  for (const f of json.features) {
    const { mag, type, time, updated } = f?.properties ?? {};
    const coords = f?.geometry?.coordinates;
    if (!f?.id || type !== 'earthquake' || !fresh(time, now, 60) || !Number.isFinite(mag) || !Array.isArray(coords)) continue;
    const [lon, lat, km] = coords;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    const distance = surfaceDistance(origin, lat, lon);
    if (distance > 100) continue;
    const depth = Number.isFinite(km) ? km : null;
    const id = String(f.id);
    if (!seen.has(id)) seen.set(id, !initial && fresh(time, now, 15) ? now : null);
    events.push({ id, time, updated: Number.isFinite(updated) ? updated : time,
      magnitude: mag, distance, depth, ...shaking(mag, distance, depth), detectedAt: seen.get(id) });
  }
  return { sourceAt, events, seen: [...seen].slice(-512) };
}

// Use the strongest envelope, never a sum. The short attack and smooth
// decay start and end at zero, even with several simultaneous events.
export function tremors(start) {
  const seen = new Set();
  let active = [], first = true;
  return (snapshot, now) => {
    if (!Array.isArray(snapshot?.events) || snapshot.stale || !fresh(snapshot.fetchedAt, now, 3) || !fresh(snapshot.sourceAt, now, 5)) {
      active = [];
      return 0;
    }
    for (const q of snapshot.events) {
      if (!q?.id || seen.has(q.id)) continue;
      seen.add(q.id);
      if (first || !q.shake || !(q.detectedAt >= start) || !fresh(q.detectedAt, now, 2) ||
          !fresh(q.time, now, 15) || ![q.distance,q.magnitude].every(Number.isFinite)) continue;
      const effect = shaking(q.magnitude, q.distance, q.depth);
      if (effect.shake) active.push({ ...effect, at: now });
    }
    first = false;
    while (seen.size > 512) seen.delete(seen.values().next().value);
    let amount = 0;
    active = active.filter(q => {
      const t = (now - q.at) / (1000 * q.duration);
      if (t < 0 || t >= 1) return false;
      amount = Math.max(amount, q.strength * Math.sin(Math.PI * t) ** 2);
      return true;
    });
    return amount;
  };
}

// Install for the street session only. Offset the final view, after either
// camera controller has run. Never feed the offset back to the controller.
export function shakeView(scene, camera, effect, motion) {
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  const pos = camera.position.clone(), rot = camera.quaternion.clone();
  let moved = false;
  function begin(renderer, root, view, target) {
    if (view === camera && effect.amount && !motion.matches) {
      const a = Math.min(.115, effect.amount), t = effect.time * .001;
      pos.copy(camera.position);
      rot.copy(camera.quaternion);
      camera.position.x += a * .8 * Math.sin(t * 29);
      camera.position.y += a * .55 * Math.sin(t * 43);
      camera.rotateZ(.035 * a * Math.sin(t * 23));
      camera.updateMatrixWorld();
      moved = true;
    }
    before.call(scene, renderer, root, view, target);
  }
  function end(renderer, root, view) {
    if (view === camera && moved) {
      camera.position.copy(pos);
      camera.quaternion.copy(rot);
      camera.updateMatrixWorld();
      moved = false;
    }
    after.call(scene, renderer, root, view);
  }
  scene.onBeforeRender = begin;
  scene.onAfterRender = end;
  return () => {
    if (scene.onBeforeRender === begin) scene.onBeforeRender = before;
    if (scene.onAfterRender === end) scene.onAfterRender = after;
  };
}
