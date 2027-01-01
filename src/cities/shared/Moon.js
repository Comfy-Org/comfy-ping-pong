import { clamp } from './EnvironmentData.js';

// Truncated Meeus lunar series (Astronomical Algorithms, ch. 47).
// UTC days from J2000, east-positive longitude. For the visual sky we
// omit refraction, nutation and the small difference between UTC and TT.
const epoch = Date.UTC(2000, 0, 1, 12);
const rad = Math.PI / 180;
const { sin, cos, atan2, hypot } = Math;

export function moonPosition(ms, latitude, longitude) {
  if (typeof latitude === 'object') ({ latitude, longitude } = latitude);
  const days = (ms - epoch) / 86400000;
  const angle = (base, rate) => ((base + rate * days) % 360) * rad;
  const L = angle(218.31645, 13.17639648); // mean lunar longitude
  const D = angle(297.85019, 12.19074912); // mean elongation
  const M = angle(357.52911, 0.98560028);  // solar anomaly
  const m = angle(134.96340, 13.06499295); // lunar anomaly
  const F = angle(93.27210, 13.22935024);  // argument of latitude
  const lon = L + rad * (6.289*sin(m) + 1.274*sin(2*D-m) + 0.658*sin(2*D)
    + 0.214*sin(2*m) - 0.186*sin(M) - 0.114*sin(2*F) + 0.059*sin(2*D-2*m)
    + 0.057*sin(2*D-M-m) + 0.053*sin(2*D+m) + 0.046*sin(2*D-M)
    - 0.041*sin(M-m) - 0.035*sin(D) - 0.030*sin(M+m));
  const lat = rad * (5.128*sin(F) + 0.281*sin(m+F) + 0.278*sin(m-F)
    + 0.173*sin(2*D-F) + 0.055*sin(2*D-m+F) + 0.046*sin(2*D-m-F)
    + 0.033*sin(2*D+F) + 0.017*sin(2*m+F));
  const km = 385001 - 20905*cos(m) - 3699*cos(2*D-m) - 2956*cos(2*D) - 570*cos(2*m);

  // USNO approximate solar longitude. Phase counts cycles from new;
  // the lit area also accounts for latitude out of the ecliptic plane.
  const sun = angle(280.459, 0.98564736) + rad * (1.915*sin(M) + 0.020*sin(2*M));
  const cycles = (lon - sun) / (2 * Math.PI);
  const phase = cycles - Math.floor(cycles);
  const illumination = (1 - cos(lat) * cos(lon - sun)) / 2;

  // Rotate ecliptic to equatorial, then into the observer's local sky.
  // Subtract a spherical Earth radius along local up for parallax
  // (nearly a degree at moonrise). No civil time or DST correction.
  const tilt = (23.4393 - 0.00000036 * days) * rad;
  const x = cos(lat)*cos(lon), y = cos(lat)*sin(lon), z = sin(lat);
  const q = y*cos(tilt) - z*sin(tilt), pole = y*sin(tilt) + z*cos(tilt);
  const sidereal = angle(280.460618 + longitude, 360.985647366);
  const phi = latitude * rad;
  const meridian = x*cos(sidereal) + q*sin(sidereal);
  const east = q*cos(sidereal) - x*sin(sidereal);
  const north = pole*cos(phi) - meridian*sin(phi);
  const up = meridian*cos(phi) + pole*sin(phi) - 6371 / km;
  const altitude = atan2(up, hypot(east, north)) / rad;
  const azimuth = (atan2(east, north) / rad + 360) % 360;
  const radius = 1737.4 / (km * hypot(east, north, up)); // sine of angular radius
  return { phase, waxing: phase < 0.5, illumination, altitude, azimuth, radius };
}

export function moonlight(moon, cloud, rain) {
  const sky = (1 - clamp(cloud)) ** 2 * (1 - clamp(rain));
  return moon.illumination ** 2 * Math.max(0, sin(moon.altitude * rad)) ** .65 * sky;
}
