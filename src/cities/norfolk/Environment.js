import { createEnvironment as environment } from '../shared/Environment.js';
import { layeredLocalSky } from '../shared/SkyOptics.js';
import { currentEffects } from '../shared/CurrentEffects.js';
import { quality } from '../../render/Quality.js';
import { toward } from './frame.js';
import { waterAt, sunPosition, localTime } from './EnvironmentData.js';
import { environmentEffects } from './EnvironmentEffects.js';
import { boundary, location } from './SkyLocation.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { lampPool, riverFinishes } from './materials.js';

// The western bank bends round the park before the marina breakwater.
// Keep the nearer run clear of the landing and both inside the floor envelope.
const channels = [
  [[-416,1019],[-350,1055],[-294,1076],[-243,1084],[-197,1087]],
  [[-453,999],[-405,1028],[-345,1058],[-285,1083],[-219,1089],[-149,1090]],
];

export function createEnvironment(street) {
  const sky = layeredLocalSky(street, { location, sunPosition, toward, boundary, smokeTint:false });
  const river = currentEffects(street, { channels, toward, localTime, grade:STREET,
    count: { low:36, medium:76, high:120 }[quality.name] ?? 36,
    paint:riverFinishes().paint, mist:lampPool() });
  const apply = environmentEffects(street,sky.power,river.shift);
  function sample(weather, now, data) {
    const combined = sky.sample(weather,now,data);
    river.sample(data.currents,now,combined.wind);
    return combined;
  }
  function effects(dt,state) {
    sky.update(dt,state);
    river.update(dt,state);
    apply(dt,state);
  }
  function attach() {
    const release = sky.attach();
    return () => { river.dispose(); release(); };
  }
  return { ...environment(street, { toward, waterAt, effects, sample, shadow:sky.shadow,
    extra:[...sky.extra,'currents'] }), attach };
}
