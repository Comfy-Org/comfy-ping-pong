import { Color, Vector3 } from 'three';
import { approach, skyWeather, fair, weatherAt } from './EnvironmentData.js';
import { airEffects } from './SkyAirData.js';
import { observer, passTrack } from './Orbit.js';
import { radarWeather } from './Radar.js';
import { radarSky, radarProjection, veilBackdrop } from './RadarSky.js';
import { powerMask } from './PowerMask.js';

export function localSky(street, { location, sunPosition, toward, boundary, backdrop, smokeTint = true }) {
  const track = passTrack(observer(location,sunPosition),toward);
  const power = powerMask(boundary), radar = radarSky(toward);
  const { material } = street._skyMesh;
  const u = material.uniforms;
  const atmosphere = { ...radar.uniforms, uAir:{value:0}, uSmoke:{value:0} };
  if (backdrop) veilBackdrop(backdrop.material,atmosphere,backdrop.distanceKm);
  material.defines.LOCAL_SKY = 1;
  material.fragmentShader = radarProjection + material.fragmentShader;
  Object.assign(u,atmosphere,{ uStation:{value:new Vector3()}, uLight:{value:0} });
  material.needsUpdate=true;
  let air = airEffects(), orbit;
  const direction = [0,0,0], smoke = new Color('#ce8754'), mist = new Color(smokeTint ? '#cac3ae' : '#b8bec3');
  function sample(weather,now,data) {
    const base = skyWeather(weather,now);
    const wind = !weather?.stale && Number.isFinite(weather?.wind) && Number.isFinite(weather.bearing) &&
      weatherAt(weather,now) !== fair ? base.wind : 0;
    const combined = radarWeather(data.radar,now,base,wind);
    radar.sample(data.radar,combined.offset);
    orbit = data.iss;
    air = airEffects(data.air,now);
    power.update(data.outages,now);
    return combined;
  }

  // A host can show the radar without driving directional shadows. Advance
  // exactly once whether daylight sampled the beam this frame or not.
  let shaded = false;
  function shadow(ray, weather, dt) {
    shaded = true;
    return radar.shadow(ray, weather, dt);
  }
  function update(dt,state,ridge) {
    if (!shaded) radar.advance(state, dt);
    shaded = false;
    power.frame(dt);
    const fog = street.game.scene.fog;
    u.uAir.value = approach(u.uAir.value,air.haze,dt,14);
    u.uSmoke.value = approach(u.uSmoke.value,smokeTint ? air.smoke : 0,dt,14);
    const day = 1-state.night, warm = u.uSmoke.value, haze = u.uAir.value;
    fog.near *= 1-.78*haze;
    fog.far *= 1-.69*haze;
    fog.color.lerp(mist,day*haze*.47).lerp(smoke,day*warm*.74);
    street.game.scene.background.copy(fog.color);
    u.uHaze.value.copy(fog.color).convertLinearToSRGB();
    if (ridge) {
      ridge.material.opacity *= (1-.39*haze)*(1-.72*warm);
      ridge.material.color.lerp(smoke,day*warm*.48);
    }
    const light = track(orbit,Date.now(),direction);
    if (light) u.uStation.value.fromArray(direction).normalize();
    u.uLight.value = light*(1-u.uCloud.value)**2*(1-state.rain)*(1-.7*haze);
  }
  function attach() {
    radar.texture.needsUpdate=true;
    power.resume();
    return () => { radar.texture.dispose(); power.dispose(); };
  }
  return { power, sample, update, attach, shadow, extra:['radar','air','iss','outages'] };
}
