import { busPoint } from '../src/cities/norfolk/BusClock.js';
import { toward } from '../src/cities/norfolk/frame.js';
import { plan } from '../src/cities/norfolk/plan.js';
import { waterfrontFloor } from '../src/cities/norfolk/WaterfrontFloor.js';
import { streetSnap, permitClock } from './shared/streetEvents.mjs';

const floor = waterfrontFloor();
const base = 'https://data.511-atis-ttrip-prod.iteriscloud.com/datasets/';
export const streetFeeds = {
  agent:'comfy-ping-pong/1.0 Norfolk river and streets watcher',
  urls:{
    minor:base+'incidentUnfiltered/minor_incidents.geojson',
    major:base+'incidentUnfiltered/major_incidents.geojson',
    work:base+'eventUnfiltered/active_construction.geojson',
    bridges:base+'bridge/bridge_openings.geojson',
    permits:'https://data.norfolk.gov/resource/mi4h-8pn3.json',
  },
  calendar:permitClock('America/New_York'), box:[36.870,-76.305,36.830,-76.270],
  project:busPoint,
  bridge:(id,name,[x,z]) => Math.hypot(x-555,z-1154)<150 &&
    (id === 'berkley' || name === 'Berkley Bridge'),
  snap:streetSnap({
    roads:plan.roads.filter(r => r.name), paths:plan.paths, buildings:plan.buildings,
    inside:(x,z) => floor.some(b => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ),
    direction:letter => {
      const [x,,z] = toward('NESW'.indexOf(letter)*90);
      return [x,z];
    },
  }),
};
