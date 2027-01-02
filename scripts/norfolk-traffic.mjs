// Run only as a child of the local data watcher. Keep tile decoding,
// disk locks and credentials off the transit clock.
import { parentPort } from 'node:worker_threads';
import { trafficWatcher } from './shared/live-traffic.mjs';
import { credential } from './shared/trafficCredential.mjs';
import { boundary } from '../src/cities/norfolk/SkyLocation.js';
import { busPoint } from '../src/cities/norfolk/BusClock.js';
import { publish } from './norfolk-tide.mjs';

export const trafficConfig = {
  city:'norfolk', key:credential, project:busPoint, boundary,
  tiles:[[13,2359,3192],[13,2359,3193],[13,2360,3192],[13,2360,3193]],
  file:new URL('../dist/__traffic.json',import.meta.url), publish,
};

if (parentPort && process.argv.includes('--watch')) {
  const tick = trafficWatcher({ ...trafficConfig,
    record:(_,sample) => parentPort.postMessage({ sample }),
    async publish(file,data) {
      await publish(file,data);
      parentPort.postMessage({ until:Math.max(0,...data.tiles.map(t => t?.expiresAt ?? 0)) });
    },
  });
  void tick();
  setInterval(tick,5000);
}
