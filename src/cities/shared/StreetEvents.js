export const roadAge = 10 * 60000, permitAge = 6 * 3600000;
export const layers = ['major','minor','work','bridges'];
export function currentEvents(layer, now, age) {
  if (layer?.status !== 'live' || layer.stale || !Array.isArray(layer.records) ||
      !(layer.fetchedAt <= now + 10000 && now - layer.fetchedAt < age)) return [];
  return layer.records.filter(r => r && Number.isFinite(r.x) && Number.isFinite(r.z) &&
    Number.isFinite(r.heading) && (r.start == null || r.start <= now) && (r.end == null || now < r.end));
}

export function opening(record, now) {
  return record?.state === 'open' || (record?.state === 'scheduled' &&
    record.start > 0 && record.start <= now && now < record.end);
}

export function visibleWork(roads, permits, now, limit) {
  const sites = [];
  const add = r => {
    if (sites.length >= limit || sites.some(s => (s.x-r.x)**2 + (s.z-r.z)**2 < 8**2)) return;
    if (['incident','work','lane','sidewalk','scaffold','utility'].includes(r.kind)) sites.push(r);
  };
  if (roads?.status === 'live' && !roads.stale) {
    for (const key of ['major','work','minor']) currentEvents(roads.layers?.[key], now, roadAge).forEach(add);
  }
  currentEvents(permits, now, permitAge).forEach(add);
  return sites;
}
