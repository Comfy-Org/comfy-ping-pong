// GTFS times count elapsed seconds from local noon minus twelve hours.
// That instant can differ from midnight on the day the clocks change.
export function busClock({ origin, toGame, timeZone, civil = false }) {
  const degree = 6371000 * Math.PI / 180;
  const east = Math.cos(origin.lat * Math.PI / 180);
  const busPoint = (lat, lon) => toGame([(lon - origin.lon) * degree * east, (lat - origin.lat) * degree]);
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = ms => Object.fromEntries(clock.formatToParts(ms).map(v => [v.type, +v.value]));
  function serviceDays(now) {
    const { year, month, day, hour, minute, second } = parts(now * 1000);
    // Some schedules follow local clock readings through both DST transitions.
    if (civil) return [0, 1].map(back => {
      const date = new Date(Date.UTC(year, month - 1, day - back));
      return { date: date.toISOString().slice(0, 10).replaceAll('-', ''), weekday: date.getUTCDay(),
        seconds: back * 86400 + hour * 3600 + minute * 60 + second };
    });
    // Include tomorrow's first hour on a spring-forward eve as well as
    // yesterday's extended service and trips with times over 48 hours.
    return [0, 1, 2, -1].map(back => {
      const date = new Date(Date.UTC(year, month - 1, day - back));
      const noon = date.getTime() + 43200000;
      const p = parts(noon);
      const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - noon;
      return { date: date.toISOString().slice(0, 10).replaceAll('-', ''), weekday: date.getUTCDay(),
        seconds: now - (date.getTime() - offset) / 1000 };
    });
  }
  return { busPoint, serviceDays };
}
