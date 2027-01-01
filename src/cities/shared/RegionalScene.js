import { quality } from '../../render/Quality.js';
import { readSnapshot } from './Environment.js';
import { arrivalClock } from './transit/RailArrivals.js';
import { shakeView, tremors } from './Seismic.js';
import { passingTrain } from './SkyConditions.js';

// A page-owned clock. Requests are local, independent, and only scheduled
// by active street frames. No timers or upstream URLs reach the scene.
export function regionalScene(street, { toward, station, gateway, localTime, summit, feeds = {} }) {
  const { scene, camera } = street.game;
  const train = passingTrain(street._skyMesh, toward, station, camera);
  const light = quality.name !== 'high';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = Date.now(), shake = tremors(start), clock = arrivalClock(start, light, localTime);
  const effect = { amount: 0, time: 0 }, ripple = { value: 0 };
  const data = {}, pending = {};
  let next = 0, checkArrivals = 0;
  function poll() {
    next = Date.now() + 12000;
    return Promise.all(['rail', 'quakes', 'summit'].map(name => {
      pending[name] ??= readSnapshot(feeds[name] ?? name).then(snapshot => {
        data[name] = snapshot;
      }).catch(() => {
        if (name === 'quakes') delete data[name];
      }).finally(() => { delete pending[name]; });
      return pending[name];
    }));
  }
  const enter = () => gateway.some(point => street.pedestrians?.enterAt(point, [0,1], light ? 3 : 6));
  const show = event => train.show(event, effect.time);
  function update(dt, state) {
    const now = Date.now();
    if (now >= next) void poll();
    effect.time = now;
    effect.amount = shake(data.quakes, now);
    ripple.value = motion.matches ? 0 : effect.amount;
    if (now >= checkArrivals) {
      clock(data.rail, now, show, enter);
      checkArrivals = now + 250;
    }
    train.update(now, state.night, state.visibility);
    summit(data.summit, now, dt, scene.fog.color);
  }
  return { update, poll, effect, ripple, attach: () => shakeView(scene, camera, effect, motion) };
}
