import { Color, DataTexture, LinearFilter, RedFormat, Vector2, Vector3 } from 'three';
import { approach, clamp, skyWeather, fair, weatherAt } from './EnvironmentData.js';
import { airEffects } from './SkyAirData.js';
import { observer } from './Orbit.js';
import { radarWeather, size } from './Radar.js';
import { powerMask } from './PowerMask.js';

export function localSky(street, { location, sunPosition, toward, boundary }) {
  const observe = observer(location,sunPosition);
  const power = powerMask(boundary);
  const { material } = street._skyMesh;
  const u = material.uniforms;
  const radar = new DataTexture(new Uint8Array(size*size),size,size,RedFormat);
  radar.minFilter = radar.magFilter = LinearFilter;
  radar.needsUpdate = true;
  const axis = angle => {
    const [x,,z] = toward(angle);
    return new Vector2(x,z);
  };
  material.defines.LOCAL_SKY = 1;
  Object.assign(u,{
    uEcho:{value:radar}, uEchoOffset:{value:new Vector2()}, uEast:{value:axis(90)}, uSouth:{value:axis(180)},
    uBand:{value:0}, uStation:{value:new Vector3()}, uLight:{value:0}, uSmoke:{value:0},
  });
  material.needsUpdate=true;
  let frame, air, pass, haze=0, last=-Infinity, lastOrbit, orbit, offset;
  const direction = new Vector3(), smoke = new Color('#ce8754'), mist = new Color('#cac3ae');
  function sample(weather,now,data) {
    const base = skyWeather(weather,now);
    const wind = !weather?.stale && Number.isFinite(weather?.wind) && Number.isFinite(weather.bearing) &&
      weatherAt(weather,now) !== fair ? base.wind : 0;
    const combined = radarWeather(data.radar,now,base,wind);
    offset = combined.offset;
    if (offset && frame !== data.radar) {
      frame = data.radar;
      radar.image.data.set(frame.grid.map(v => Math.round(clamp((v-9)/37)*255)));
      radar.needsUpdate=true;
    }
    orbit = data.iss;
    air = airEffects(data.air,now);
    power.update(data.outages,now);
    return combined;
  }

  function update(dt,state,ridge) {
    const now = Date.now();
    power.frame(dt);
    const fog = street.game.scene.fog;
    haze = approach(haze, air.haze,dt,14);
    u.uSmoke.value = approach(u.uSmoke.value,air.smoke,dt,14);
    const day = 1-state.night, warm = u.uSmoke.value;
    fog.near *= 1-.78*haze;
    fog.far *= 1-.69*haze;
    fog.color.lerp(mist,day*haze*.47).lerp(smoke,day*warm*.74);
    street.game.scene.background.copy(fog.color);
    u.uHaze.value.copy(fog.color).convertLinearToSRGB();
    ridge.material.opacity *= (1-.52*haze)*(1-.79*warm);
    ridge.material.color.lerp(smoke,day*warm*.48);
    u.uBand.value=approach(u.uBand.value,offset ? 1 : 0,dt,5);
    if (offset) u.uEchoOffset.value.set(...offset);
    if (Math.abs(now-last)>=500 || orbit !== lastOrbit) {
      pass=observe(orbit,now);
      last=now;
      lastOrbit=orbit;
      if (pass?.visible) direction.set(...toward(pass.azimuth,pass.elevation));
    }
    const light = pass?.visible ? (1-u.uCloud.value)**2*(1-state.rain) : 0;
    if (light) {
      if (!u.uLight.value) u.uStation.value.copy(direction);
      else u.uStation.value.lerp(direction,approach(0,1,dt,.19)).normalize();
    }
    u.uLight.value=light;
  }
  function attach() {
    radar.needsUpdate=true;
    power.resume();
    return () => { radar.dispose(); power.dispose(); };
  }
  return { power, sample, update, attach, extra:['radar','air','iss','outages'] };
}
