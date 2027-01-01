import { toGame } from './frame.js';

const degree = 6371000 * Math.PI / 180;
export function busPoint(lat, lon) {
  return toGame([(lon + 76.2869) * degree * Math.cos(36.8529 * Math.PI / 180), (lat - 36.8529) * degree]);
}

// Use the same survey frame as the OSM chart. Allow fixes on approaches
// just beyond the edge, but only draw complete vehicles on built streets.
export function nearby(x, z) {
  return x >= -520 && x <= 530 && z >= -530 && z <= 520 ||
    x >= -550 && x <= 200 && z > 520 && z <= 1160;
}

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit',
  day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export function serviceDays(now) {
  const p = Object.fromEntries(clock.formatToParts(now * 1000).map(v => [v.type, +v.value]));
  return [0, 1].map(back => {
    const day = new Date(Date.UTC(p.year, p.month - 1, p.day - back));
    const date = day.toISOString().slice(0, 10).replaceAll('-', '');
    return { date, weekday: day.getUTCDay(), seconds: back * 86400 + p.hour * 3600 + p.minute * 60 + p.second };
  });
}
