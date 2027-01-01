import { Vector2 } from 'three';
import { toward } from './frame.js';
import { approach, fair, waterAt, weatherAt } from './EnvironmentData.js';
import { environmentEffects } from './EnvironmentEffects.js';

async function read(name) {
  const path = (import.meta.env?.DEV ? '/dist/' : '/') + '__' + name + '.json';
  const response = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw Error('snapshot unavailable');
  return response.json();
}

// One clock per active street. No intervals survive leaving the city.
// A failed local read retains its original age and expires normally.
export function createEnvironment(street) {
  const effects = environmentEffects(street);
  const state = { ...fair, wind: new Vector2(), wetness: 0, offset: 0, night: 0 };
  const data = {};
  let next = 0, sampled = -Infinity;
  let weather, water, windX, windZ;
  function poll() {
    next = Date.now() + 60000;
    return Promise.allSettled(['weather', 'water'].map(async key => {
      data[key] = await read(key);
      sampled = -Infinity;
    }));
  }
  function update(dt) {
    const now = Date.now();
    if (now >= next) void poll();
    // Only the easing and moving geometry need frame-rate updates.
    if (Math.abs(now - sampled) >= 1000) {
      sampled = now;
      weather = weatherAt(data.weather, now);
      water = waterAt(data.water, now);
      // Meteorological bearing is where the wind comes from.
      const [x, , z] = toward(weather.bearing + 180);
      windX = x * weather.wind;
      windZ = z * weather.wind;
    }
    for (const key of ['cloud', 'rain', 'visibility']) state[key] = approach(state[key], weather[key], dt, 8);
    state.wind.x = approach(state.wind.x, windX, dt, 6);
    state.wind.y = approach(state.wind.y, windZ, dt, 6);
    const wet = Math.sqrt(weather.rain);
    state.wetness = approach(state.wetness, wet, dt, wet > state.wetness ? 15 : 270);
    state.offset = approach(state.offset, water.offset, dt, 27);
    state.night = street.daylight.update(now, state, street.game.scene);
    effects(dt, state);
  }
  return { state, poll, update };
}
