import { clusteredOutages, currentFeeds, currentSnapshot } from './skySources.mjs';
import { localFeeds } from './localFeeds.mjs';
import { minute, fresh } from '../../src/cities/shared/EnvironmentData.js';
import { airFile, airObservation, outageRecords, outageShapes } from '../../src/cities/shared/SkyAirData.js';
import { radarTiles, tileGrid, radarMotion, size } from '../../src/cities/shared/Radar.js';
import { radarPng } from '../../src/cities/shared/RadarPng.js';
import { parseOrbit, orbitAge } from '../../src/cities/shared/Orbit.js';

const credit = {
  radar: 'Iowa Environmental Mesonet, NEXRAD N0Q',
  iss: 'CelesTrak, ISS orbital elements',
  air: 'U.S. EPA AirNow and state/local agencies. Preliminary data.',
};
const source = { radar:'IEM', iss:'CelesTrak', air:'AirNow' };
function info(kind, rows, now, ttl) {
  const valid = rows.filter(r => r?.data && fresh(r.data.sourceAt,now,ttl) && fresh(r.fetchedAt,now,ttl));
  const live = valid.length > 0;
  const stamp = live ? valid : rows.filter(r => r?.data);
  const oldest = read => stamp.length ? Math.min(...stamp.map(read)) : null;
  const status = !live ? 'offline' : valid.length < rows.length || (rows.length > 1 && valid.some(r => r.failed)) ?
    'partial' : valid.some(r => r.failed) ? 'cached' : 'live';
  return { valid, meta: { source:source[kind], attribution:credit[kind], status, stale:!live,
    sourceAt:oldest(r => r.data.sourceAt), fetchedAt:oldest(r => r.fetchedAt),
    count:valid.reduce((n,r) => n+r.data.count,0) } };
}

async function airDownload(get, now) {
  for (let back=0; back<=3; back++) {
    try {
      return await get('https://files.airnowtech.org/airnow/' + airFile(now,back));
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
  throw Error('No hourly file');
}

async function outagePages(get, config, layer) {
  const features = [];
  for (let page=0;page<4;page++) {
    const query = new URLSearchParams({ f:'json', where:'1=1', geometry:config.envelope.join(','),
      geometryType:'esriGeometryEnvelope', inSR:'4326', spatialRel:'esriSpatialRelIntersects', outSR:'4326',
      returnGeometry:'true', outFields:'OBJECTID,IncidentId,OutageStatus,StartDate', orderByFields:'OBJECTID',
      resultOffset:String(features.length), resultRecordCount:'200' });
    const { bytes } = await get(config.service + '/' + layer + '/query?' + query);
    const data = JSON.parse(bytes);
    if (data.error || !Array.isArray(data.features)) throw Error('Invalid outage layer');
    features.push(...data.features);
    if (!data.exceededTransferLimit) return features;
  }
  throw Error('Incomplete outage layer');
}

export function skyAirWatcher({ location, monitor, outages, currents, prefix, ...options }) {
  const endpoints = {}, outputs = {};
  const id = name => prefix + name;
  function add(name, output, minutes, limit, feed) {
    endpoints[id(name)] = { interval: minutes*minute, limit, output:id(output),
      timeout:12000, agent:'downtown-scene/1.0 (sky conditions)', ...feed };
  }
  add('iss','iss',120,8192,{
    url: () => 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle',
    accept:'text/plain', parse: ({bytes},now) => parseOrbit(bytes.toString(),now),
  });
  add('air','air',30,4000000,{
    load:airDownload, accept:'text/plain,*/*', parse: ({bytes},now) => airObservation(bytes.toString(),monitor,now),
  });
  for (const kind of ['iss','air']) outputs[id(kind)] = (state,prior,now) => {
    const { valid,meta } = info(kind,[state[id(kind)]],now,kind==='iss'?orbitAge:180);
    return { snapshot:{ ...valid[0]?.data, ...meta } };
  };

  const tiles = radarTiles(location);
  tiles.forEach((tile,i) => add('tile'+i,'radar',5,600000,{
    url: () => 'https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/nexrad-n0q-900913/' + tile.id + '.png',
    // IEM permanently redirects its tile service to Weather.IM. Permit
    // the same tile on that one HTTPS origin, with no query or credentials.
    redirect: url => url.href === 'https://iem.weather.im/cache/tile.py/1.0.0/nexrad-n0q-900913/' + tile.id + '.png',
    diagnose: error => ['png-structure','png-signature','png-format','png-interlace'].includes(error.reason)
      ? error.reason : undefined,
    accept:'image/png', parse: ({bytes,headers},now) => {
      // Last-Modified on this cache is a request time, not a scan time.
      const scan = Date.parse(headers.get('x-observation-time'));
      return { grid:tileGrid(tile,radarPng(bytes)), count:1, sourceAt:Number.isFinite(scan)?scan:now,
        timeBasis:Number.isFinite(scan)?'observation':'fetch' };
    },
  }));
  outputs[id('radar')] = (state,prior,now) => {
    const rows = tiles.map((_,i) => state[id('tile'+i)]);
    const {valid,meta} = info('radar',rows,now,30);
    if (!valid.length) return { snapshot:meta };
    const key = valid.map(r => r.fetchedAt).join('/');
    let memory = prior;
    if (key !== prior?.key) {
      const grid = Array(size*size).fill(0);
      for (const row of valid) row.data.grid.forEach((v,i) => { grid[i]=Math.max(grid[i],v??0); });
      const motion = radarMotion(prior?.grid, grid, meta.sourceAt - prior?.at);
      memory = { grid, motion, key, at:meta.sourceAt };
    }
    return { memory, snapshot:{ ...meta, grid:memory.grid, motion:memory.motion, timeBasis:valid[0].data.timeBasis } };
  };

  if (currents) {
    currentFeeds(add,currents);
    outputs[id('currents')] = (state,prior,now) => currentSnapshot(state[id('current')],
      state[id('waterTemp')],state[id('airTemp')],now,state[id('backupCurrent')]);
  }
  if (outages.base) {
    add('localPower','outages',15,2000000,clusteredOutages(outages));
    outputs[id('outages')] = (state,prior,now) => {
      const { valid,meta } = info('outages',[state[id('localPower')]],now,45);
      const data = valid[0]?.data;
      if (data?.unknown) meta.status = 'partial';
      return { snapshot:{ ...meta,source:outages.source,attribution:outages.attribution,
        areas:data?.areas ?? [],points:data?.points ?? [], pointsAt:meta.sourceAt, areasAt:meta.sourceAt } };
    };
    return localFeeds({ ...options,endpoints,outputs });
  }

  for (const layer of [0,1]) add('layer'+layer,'outages',15,2000000,{
    load:get => outagePages(get,outages,layer),
    parse:(features,now) => ({ sourceAt:now, count:features.length,
      records:outageRecords(features,layer===1,outages,now) }),
  });
  outputs[id('outages')] = (state,prior,now) => {
    const rows = [state[id('layer0')],state[id('layer1')]];
    const { valid,meta } = info('outages',rows,now,45);
    meta.source = outages.source;
    meta.attribution = outages.attribution;
    const [points,areas] = rows.map(r => valid.includes(r) ? r.data.records : []);
    return { snapshot:{ ...meta, ...outageShapes(areas,points), timeBasis:'fetch',
      pointsAt:valid.includes(rows[0]) ? rows[0].fetchedAt : null, areasAt:valid.includes(rows[1]) ? rows[1].fetchedAt : null } };
  };
  return localFeeds({ ...options,endpoints,outputs });
}
