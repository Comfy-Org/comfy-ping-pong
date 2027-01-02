const weekdays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const date = value => /^\d{8}$/.test(value) ? +value : NaN;

// Join on the original string keys, then retain only service indices,
// seconds and measured distances. No route, stop or vessel labels.
export function parseFerry(bytes, { table, seconds, route, dock, project, timeZone, path }) {
  const rows = table(bytes, ['agency','feed_info','routes','trips','stops','stop_times','shapes','calendar','calendar_dates']);
  const info = rows('feed_info').next().value;
  const start = date(info?.feed_start_date), end = date(info?.feed_end_date);
  if (!(start <= end) || ![...rows('agency')].some(r => r.agency_timezone === timeZone) ||
      ![...rows('routes')].some(r => r.route_id === route && r.route_type === '4')) throw Error('No ferry service');
  const trips = new Map(), shapes = new Map(), services = [], indices = new Map();
  for (const t of rows('trips', line => line.includes(route))) {
    if (t.route_id !== route) continue;
    if (!indices.has(t.service_id)) {
      indices.set(t.service_id, services.length);
      services.push({ days: [], exceptions: {} });
    }
    trips.set(t.trip_id, { service: indices.get(t.service_id), shape: t.shape_id, calls: [] });
    shapes.set(t.shape_id, []);
  }
  for (const r of rows('calendar')) {
    const s = services[indices.get(r.service_id)];
    if (s) Object.assign(s, { start: date(r.start_date), end: date(r.end_date), days: weekdays.map(k => r[k] === '1') });
  }
  for (const r of rows('calendar_dates')) {
    const s = services[indices.get(r.service_id)];
    if (s && date(r.date) && ['1','2'].includes(r.exception_type)) s.exceptions[r.date] = r.exception_type === '1';
  }
  function position(lat, lon) {
    if (!lat?.trim() || !lon?.trim() || !(Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180)) return;
    return project(+lat.trim(), +lon.trim());
  }
  const stops = new Map();
  for (const r of rows('stops')) stops.set(r.stop_id, position(r.stop_lat, r.stop_lon));
  for (const r of rows('shapes', line => line.includes(route))) {
    const p = position(r.shape_pt_lat, r.shape_pt_lon);
    if (p) shapes.get(r.shape_id)?.push([...p, +r.shape_pt_sequence]);
  }
  for (const shape of shapes.values()) shape.sort((a,b) => a[2] - b[2]);
  for (const r of rows('stop_times')) {
    const trip = trips.get(r.trip_id);
    if (trip) trip.calls.push(r);
  }
  const legs = [];
  for (const { service, shape, calls } of trips.values()) {
    calls.sort((a,b) => +a.stop_sequence - +b.stop_sequence);
    for (let i = 1; i < calls.length; i++) {
      const a = calls[i-1], b = calls[i], inbound = b.stop_id === dock;
      if ((a.stop_id === dock) === inbound || !stops.get(dock)) continue;
      const far = stops.get(inbound ? a.stop_id : b.stop_id);
      const depart = seconds(a.departure_time), arrive = seconds(b.arrival_time);
      if (!far || !(depart >= 0 && arrive > depart && arrive < 48 * 3600)) continue;
      // Replace the landward portion of the shape with the surveyed
      // channel. Measure the remaining vertices out to this leg's stop.
      const line = inbound ? shapes.get(shape).slice().reverse() : shapes.get(shape);
      let prev = path.point(path.length), distance = path.length;
      const gap = (p,q) => Math.hypot(p[0]-q[0], p[1]-q[1]);
      for (const p of line) {
        if (gap(p, far) < 20) break;
        if (gap(p, far) >= gap(prev, far) || gap(p, stops.get(dock)) < path.length) continue;
        distance += gap(prev,p);
        prev = p;
      }
      distance += gap(prev,far);
      if (Number.isFinite(distance)) legs.push({ service, depart, arrive, inbound, distance });
    }
  }
  if (!legs.length) throw Error('Missing ferry legs');
  return { start, end, services, legs };
}
