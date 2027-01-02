import { Color, Vector2 } from 'three';
import { clamp } from './EnvironmentData.js';
import { beamEcho } from './Radar.js';
import { localSky } from './SkyAir.js';

// Display response, not a measurement of aerosol optical depth. A longer
// slant path costs more contrast near the horizon, especially in smoke.
export function airTransmission(up, haze, smoke) {
  return Math.exp(-(.13*haze + .22*smoke) / Math.max(.18,up));
}

// Use the sky's sun and satellite rays for a broad phase response. Keep a
// floor for diffuse light from the structure. Eclipse and pass eligibility
// are already accounted for by the orbital samples.
export function passBrightness(station, sun, haze, smoke) {
  const phase = clamp((1 - station.dot(sun)) * .5);
  return (.65 + .35*Math.sqrt(phase)) * airTransmission(station.y,haze,smoke);
}

// For a low light source, the ray can cross rain below the deck without
// meeting an echo at cloud height. Read the same accumulated green channel
// as the sky, never rain on the far side of the intersection.
export function rainPath(ray, u) {
  if (ray.y <= .008 || ray.y >= .99999) return 0;
  const east = u.uEast.value, north = u.uNorth.value;
  const angle = Math.atan2(ray.x*east.x + ray.z*east.y,ray.x*north.x + ray.z*north.y);
  const km = u.uCeiling.value*Math.hypot(ray.x,ray.z)/ray.y;
  if (km <= 1) return 0;
  return beamEcho(u.uEcho.value.image.data,angle,km,u.uEchoBlend.value,1);
}

// Opt in only on streets with the layered sky and shared daylight rig.
// The rig resets its light each frame. Apply the current air sample once,
// without moving the caster or changing the sky ambient during outages.
export function layeredLocalSky(street, options) {
  const sky = localSky(street,options);
  const u = street._skyMesh.material.uniforms;
  const copper = new Color('#ffae67');
  street._skyMesh.material.defines.LOCAL_OPTICS = 1;
  u.uBeam = { value:1 };
  u.uSlant = { value:new Vector2() };
  return { ...sky,
    shadow(ray,state,dt) {
      const echo = sky.shadow(ray,state,dt);
      return Math.max(echo,.85*rainPath(ray,u));
    },
    update(dt,state,ridge) {
      sky.update(dt,state,ridge);
      // Horizontal wind in m/s relative to a representative falling drop.
      u.uSlant.value.copy(state.wind).multiplyScalar(1/(3.6*7)).clampLength(0,1.4);
      const haze = u.uAir.value, smoke = u.uSmoke.value;
      if (u.uLight.value > 0) u.uLight.value *= passBrightness(u.uStation.value,u.uSun.value,haze,smoke);
      const sun = street.daylight.sun;
      u.uBeam.value = airTransmission(u.uSun.value.y,haze,smoke);
      const moon = airTransmission(u.uMoon.value.y,haze,smoke);
      const transmission = u.uSun.value.y < -.052 ? moon : u.uBeam.value;
      sun.intensity *= transmission;
      sun.color.lerp(copper,smoke*(1-transmission)*(1-state.night));
      u.uDisc.value *= moon;
    },
  };
}
