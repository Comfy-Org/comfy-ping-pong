// Civil service days are supplied by the host's transit clock. Keep only
// the legs touching the local dock. The rest of each trip stays offstage.
export function validFerry(data, days) {
  return !!data && Array.isArray(data.legs) && Array.isArray(data.services) &&
    days.some(d => +d.date >= data.start && +d.date <= data.end &&
      (d === days[0] || data.legs.some(l => l.arrive > d.seconds)));
}

export function ferryRuns(data, days) {
  const runs = [];
  if (!validFerry(data, days)) return runs;
  for (const day of days) {
    if (+day.date < data.start || +day.date > data.end) continue;
    for (const leg of data.legs) {
      const { depart, arrive, distance, inbound } = leg;
      if (!(day.seconds >= depart && day.seconds < arrive && distance > 0)) continue;
      const service = data.services[leg.service];
      if (!(service?.exceptions?.[day.date] ?? (+day.date >= service?.start &&
          +day.date <= service.end && service.days[day.weekday]))) continue;
      const speed = distance / (arrive - depart);
      runs.push({ inbound, speed, station: speed * (inbound ? arrive - day.seconds : day.seconds - depart) });
    }
  }
  return runs;
}

// Sample by metres, including the invisible continuation to the far
// landing. No chord connects the two remote ends of a loop.
export function crossing(points) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const [x,z] = points[i - 1], [u,v] = points[i];
    distances.push(distances[i - 1] + Math.hypot(u - x, v - z));
  }
  function point(s) {
    const i = distances.findIndex((d, j) => j && d >= s);
    if (i < 1 || s < 0) return;
    const [x,z] = points[i - 1], [u,v] = points[i];
    const f = (s - distances[i - 1]) / (distances[i] - distances[i - 1]);
    return [x + (u - x) * f, z + (v - z) * f];
  }
  const length = distances.at(-1);
  return { length, point, pose(s, inbound) {
    if (s < 0 || s > length) return;
    const [x,z] = point(s);
    const [a,b] = point(Math.max(0, s - 5)), [c,d] = point(Math.min(length, s + 5));
    return { x, z, heading: Math.atan2(c - a, d - b) + (inbound ? Math.PI : 0) };
  } };
}
