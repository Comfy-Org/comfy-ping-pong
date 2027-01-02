import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { skyAirWatcher } from './shared/sky-water-air.mjs';
import { boundary, location } from '../src/cities/norfolk/SkyLocation.js';
import { busPoint } from '../src/cities/norfolk/BusClock.js';

export const skyFeeds = {
  location, prefix:'',
  monitor:{ id:'517100024',state:'VA',lat:36.85555,lon:-76.30135 },
  currents:{ station:'ACT5251', fallback:'ACT5261', gauge:'8638610', url:'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter' },
  outages:{ source:'Dominion Energy', attribution:'Dominion Energy public outage map',
    base:'https://kubra.io/stormcenter/api/v1/stormcenters/9c691bb6-767e-4532-b00e-286ac9adc223/views/38b5394c-8bca-4dfd-ac59-b321615446bd',
    project:busPoint,boundary },
  meter:{ radar:'radar',currents:'currents',iss:'orbit',air:'quality',outages:'power' },
};

export function localSky({ dist, cache, publish, ...options }) {
  return skyAirWatcher({ ...skyFeeds, ...options, dist:fileURLToPath(dist),cache:fileURLToPath(cache),
    async publish(file,value) {
      const url = pathToFileURL(file);
      await mkdir(new URL('.',url),{ recursive:true });
      await publish(url,value);
    },
  });
}
