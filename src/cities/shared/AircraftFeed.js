// Data and motion only. The local watcher and the city use the same
// units and expiry rules. No renderer, transport or device clock here.
const degree = Math.PI / 180;
const metres = 6371000 * degree;
const finite = Number.isFinite;
const wrap = angle => (angle % 360 + 360) % 360;
const recent = (time, now, age) => finite(time) && time <= now + 5000 && now - time < age;
const coordinates = (lat, lon) => finite(lat) && Math.abs(lat) <= 90 && finite(lon) && Math.abs(lon) <= 180;
export const kinds = ['airliner', 'regional', 'prop', 'helicopter', 'military'];

export function aircraftKind(row) {
  const category = String(row.category ?? '').toUpperCase();
  const type = String(row.t ?? '').toUpperCase();
  if (category.startsWith('C')) return null;
  if (category === 'A7' || /^(H60|S70|R22|R44|R66|B06|B407|EC35|H64|H47|S76|UH1)$/.test(type)) return 'helicopter';
  if ((row.dbFlags & 1) || category === 'A6') return 'military';
  if (/^(C172|C182|C208|P28A|BE20|PC12|DH8[A-D]|AT4[235]|AT7[256])$/.test(type)) return 'prop';
  if (['A3', 'A4', 'A5'].includes(category)) return 'airliner';
  if (category === 'A2') return 'regional';
  if (category === 'A1') return 'prop';
  if (/^(B7[347578]\w|A3[1235]\w)$/.test(type)) return 'airliner';
  return 'regional';
}

export function aircraftPoint(city, lat, lon, altitude) {
  const east = (lon - city.longitude) * metres * Math.cos(city.latitude * degree);
  const north = (lat - city.latitude) * metres;
  const [x, z] = city.toGame([east, north]);
  return { x, y: altitude, z };
}

export function parseAircraft(data, now, city, identify) {
  const rows = data?.ac ?? data?.aircraft;
  if (data?.error || !Array.isArray(rows) || !finite(data.now)) throw Error('invalid aircraft response');
  const sourceAt = Math.round(data.now < 1e12 ? data.now * 1000 : data.now);
  if (!recent(sourceAt, now, 60000)) throw Error('old aircraft response');
  // Resolve duplicates before filtering for flight. A landing or a
  // boundary crossing must supersede an older airborne position.
  const fixes = new Map();
  for (const row of rows) {
    if (!row || typeof row.hex !== 'string' || !row.hex.trim() || !coordinates(row.lat, row.lon) ||
        !finite(row.seen_pos) || row.seen_pos < 0) continue;
    const positionAt = sourceAt - Math.round(row.seen_pos * 1000);
    const key = row.hex.trim().toLowerCase();
    if (!recent(positionAt, now, 60000) || fixes.get(key)?.positionAt >= positionAt) continue;
    fixes.set(key, { row, positionAt });
  }
  const aircraft = [];
  for (const [key, { row, positionAt }] of fixes) {
    const kind = aircraftKind(row);
    if (!kind || row.alt_baro === 'ground') continue;
    const feet = finite(row.alt_baro) ? row.alt_baro : row.alt_geom;
    if (!finite(feet) || feet <= 0) continue;
    const altitude = feet * 0.3048;
    const { x, z } = aircraftPoint(city, row.lat, row.lon, altitude);
    if (Math.hypot(x, z) > city.radius) continue;
    const track = finite(row.track) ? row.track : row.true_heading;
    const heading = finite(track) ? wrap(track) : null;
    const speed = heading !== null && finite(row.gs) && row.gs > 0 ? row.gs * 0.514444 : 0;
    const rate = finite(row.baro_rate) ? row.baro_rate : row.geom_rate;
    const vertical = finite(rate) ? rate * 0.3048 / 60 : 0;
    if (altitude + vertical * Math.max(0, now - positionAt) / 1000 <= 0) continue;
    aircraft.push({ id: identify(key), lat: row.lat, lon: row.lon, altitude, heading, speed, vertical, positionAt, kind });
  }
  return { sourceAt, aircraft };
}

export function liveUntil(data, city, now) {
  const source = [city.primary, city.fallback].find(s => s.name === data?.source);
  if (data?.status !== 'live' || !source || !Array.isArray(data.aircraft) ||
      !recent(data.fetchedAt, now, source.ttl * 1000) || !recent(data.sourceAt, data.fetchedAt, 60000)) return 0;
  return data.fetchedAt + source.ttl * 1000;
}

// A fix continues moving during reconciliation. Decay the error from
// the last drawn pose, including a shortest-arc correction to the nose.
export function aircraftTracks(city) {
  const tracks = new Map();
  let last, until = 0;
  function sample(now) {
    if (now >= until) tracks.clear();
    for (const [id, p] of tracks) {
      const seconds = Math.max(0, now - p.time) / 1000;
      const x = p.start.x + seconds * p.dx, y = p.start.y + seconds * p.dy, z = p.start.z + seconds * p.dz;
      if (now >= p.expires || y <= 0 || Math.hypot(x, z) > city.radius) {
        tracks.delete(id);
        continue;
      }
      const t = Math.max(0, Math.min(1, (now - p.changed) / 4000));
      const weight = 1 - t * t * (3 - 2 * t);
      p.x = x + weight * p.offset.x;
      p.y = y + weight * p.offset.y;
      p.z = z + weight * p.offset.z;
      p.heading = wrap(p.bearing + weight * p.offset.heading);
      p.pitch = p.slope + weight * p.offset.pitch;
      if (p.y <= 0 || Math.hypot(p.x, p.z) > city.radius) tracks.delete(id);
    }
    return tracks;
  }
  function accept(data, now) {
    const end = liveUntil(data, city, now);
    if (!end || !data.aircraft.length) { tracks.clear(); last = undefined; return; }
    if (last === data.fetchedAt) return;
    const old = new Map(sample(now));
    tracks.clear();
    last = data.fetchedAt;
    until = end;
    for (const row of data.aircraft) {
      if (!row || typeof row.id !== 'string' || !row.id || !kinds.includes(row.kind) ||
          !coordinates(row.lat, row.lon) || !finite(row.altitude) || row.altitude <= 0 ||
          !finite(row.speed) || row.speed < 0 || !finite(row.vertical) ||
          !(row.heading === null || finite(row.heading)) || !recent(row.positionAt, data.fetchedAt, 60000)) continue;
      const prev = old.get(row.id);
      const bearing = row.heading ?? prev?.heading ?? 0;
      const speed = row.heading === null ? 0 : row.speed;
      const [vx, , vz] = city.toward(bearing);
      const slope = Math.max(-0.18, Math.min(0.18, Math.atan2(row.vertical, Math.max(speed, 25))));
      const start = aircraftPoint(city, row.lat, row.lon, row.altitude);
      const elapsed = Math.max(0, now - row.positionAt) / 1000;
      const dx = speed * vx, dz = speed * vz, dy = row.vertical;
      const offset = prev ? {
        x: prev.x - start.x - elapsed * dx, y: prev.y - start.y - elapsed * dy,
        z: prev.z - start.z - elapsed * dz, heading: wrap(prev.heading - bearing + 180) - 180,
        pitch: prev.pitch - slope,
      } : { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
      tracks.set(row.id, { id: row.id, kind: row.kind, start, bearing, slope, dx, dy, dz, offset,
        changed: now, time: row.positionAt, expires: row.positionAt + (end - data.fetchedAt) });
    }
    sample(now);
  }
  return { accept, sample };
}
