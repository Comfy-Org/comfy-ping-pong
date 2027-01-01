// satellite.js 7.2.0, JavaScript SGP4 only. No network or rendering here.
import { twoline2satrec } from './vendor/satellite.js/dist/io.js';
import { propagate, gstime } from './vendor/satellite.js/dist/propagation.js';
import { jday } from './vendor/satellite.js/dist/ext.js';
import { sunPos } from './vendor/satellite.js/dist/sun.js';
import { shadowFraction } from './vendor/satellite.js/dist/shadow.js';
import { eciToGeodetic, eciToEcf, ecfToLookAngles } from './vendor/satellite.js/dist/transforms.js';
import { fresh, clamp } from './EnvironmentData.js';

const rad = Math.PI / 180;
export const orbitAge = 14 * 24 * 60;

function checked(line, n) {
  if (line?.length !== 69 || !line.startsWith(n + ' 25544')) return false;
  let sum = 0;
  for (const c of line.slice(0,68)) sum += c === '-' ? 1 : Number(c) || 0;
  return String(sum % 10) === line[68];
}

export function parseOrbit(text, now) {
  const [a,b] = text.trim().split(/\r?\n/).slice(-2);
  if (!checked(a,1) || !checked(b,2)) throw Error('Invalid elements');
  const year = +a.slice(18,20), day = +a.slice(20,32);
  const sourceAt = Math.round(Date.UTC(year < 57 ? 2000 + year : 1900 + year, 0, 1) + (day - 1) * 86400000);
  if (!(day >= 1 && day < 367) || !fresh(sourceAt, now, orbitAge)) throw Error('Expired elements');
  const sat = twoline2satrec(a,b);
  if (sat.error || !Number.isFinite(sat.no) || !(sat.no > 0)) throw Error('Invalid orbit');
  return { lines: [a,b], sourceAt, count: 1 };
}

export function observer({ latitude, longitude, height = 0 }, sunPosition) {
  const site = { latitude: latitude * rad, longitude: longitude * rad, height };
  let record, key, epoch;
  return (data, now) => {
    if (!Array.isArray(data?.lines) || data.lines.length !== 2 ||
        !data.lines.every(line => typeof line === 'string') || data.stale || data.status === 'offline' || !fresh(data.sourceAt, now, orbitAge)) return null;
    const id = data.lines.join('\n');
    if (id !== key) {
      try {
        const orbit = parseOrbit(id, now);
        if (orbit.sourceAt !== data.sourceAt) return null;
        record = twoline2satrec(...orbit.lines);
        key = id;
        epoch = orbit.sourceAt;
      } catch { return null; }
    }
    if (data.sourceAt !== epoch) return null;
    const date = new Date(now), eci = propagate(record,date)?.position;
    if (!eci || !Number.isFinite(eci.x)) return null;
    const sidereal = gstime(date);
    const geo = eciToGeodetic(eci,sidereal);
    const view = ecfToLookAngles(site,eciToEcf(eci,sidereal));
    const illumination = 1 - shadowFraction(sunPos(jday(date)).rsun,eci);
    const sunlit = illumination > .01;
    const elevation = view.elevation / rad, sun = sunPosition(now).elevation;
    return { elevation, azimuth: view.azimuth / rad, latitude: geo.latitude / rad,
      longitude: geo.longitude / rad, height: geo.height, sunlit, sun, illumination,
      visible: elevation >= 10 && sun < -6 && sunlit };
  };
}

// Interpolate unit sightlines, never azimuths (which wrap at north).
// Hold only the two observations bracketing the actual clock. A resumed
// tab or a replaced TLE immediately starts a fresh segment.
export function passTrack(observe, toward) {
  let last, start, a, b;
  function sample(data, ms) {
    const view = observe(data,ms);
    if (!view) return null;
    return { ...view, ray:toward(view.azimuth,view.elevation) };
  }
  return (data, now, direction) => {
    if (!data) return 0;
    const at = Math.floor(now/500)*500;
    if (at !== start || data !== last) {
      a = b && data === last && at === start+500 ? b : sample(data,at);
      b = a ? sample(data,at+500) : null;
      start = at;
      last = data;
    }
    if (!a || !b) return 0;
    const t = (now-at)/500;
    const mix = (x,y) => x+(y-x)*t;
    const elevation = mix(a.elevation,b.elevation);
    const twilight = mix(a.sun,b.sun);
    const lit = mix(a.illumination,b.illumination);
    if (elevation < 10 || twilight >= -6 || lit <= .01) return 0;
    for (let i=0;i<3;i++) direction[i] = mix(a.ray[i],b.ray[i]);
    return Math.sqrt(lit)*clamp((elevation-10)/2)*clamp((-6-twilight)/2);
  };
}
