import { fresh, minute } from '../../src/cities/shared/EnvironmentData.js';
import { currentAt, outageTile, outageTiles, predictions, temperature } from '../../src/cities/shared/SkyWaterAirData.js';

export function currentFeeds(add, config) {
  const { station, fallback, gauge, url } = config;
  function endpoint(product, extra) {
    return url + '?' + new URLSearchParams({ product, time_zone:'gmt', units:'metric', format:'json',
      application:'comfy-ping-pong', ...extra });
  }
  for (const site of [station, fallback].filter(Boolean)) add(site === station ? 'current' : 'backupCurrent','currents',60,150000,{
    enabled: site === station ? undefined : (state, id) => state[id.slice(0,-'backupCurrent'.length)+'current']?.failed,
    load(get, now) {
      const date = d => new Date(now + d*86400000).toISOString().slice(0,10).replaceAll('-','');
      return get(endpoint('currents_predictions', { station:site, interval:'MAX_SLACK', begin_date:date(-1), end_date:date(1) }));
    },
    parse:({bytes},now) => predictions(JSON.parse(bytes),now,site),
  });
  for (const key of ['water','air']) add(key+'Temp','currents',8,64000,{
    url:() => endpoint(key+'_temperature',{ date:'latest',station:gauge }),
    parse:({bytes},now) => temperature(JSON.parse(bytes),now),
  });
}

export function currentSnapshot(row, water, air, now, backup) {
  if (!currentAt(row?.data,now) && currentAt(backup?.data,now)) row = backup;
  const current = currentAt(row?.data,now);
  const measured = r => fresh(r?.data?.sourceAt,now,45) ? r.data : undefined;
  const live = [current && row, measured(water) && water, measured(air) && air].filter(Boolean);
  return { snapshot:{
    source:'NOAA CO-OPS', attribution:'NOAA Center for Operational Oceanographic Products and Services',
    status:!live.length ? 'offline' : live.length < 3 ? 'partial' : live.some(r => r.failed) ? 'cached' : 'live',
    stale:!live.length, sourceAt:current?.sourceAt ?? measured(water)?.sourceAt ?? measured(air)?.sourceAt ?? null,
    fetchedAt:live.length ? Math.max(...live.map(r => r.fetchedAt)) : row?.fetchedAt ?? null,
    count:live.reduce((n,r) => n+r.data.count,0), predicted:true,
    station:current ? row.data.station : undefined, events:current ? row.data.events : [],
    predictionFetchedAt:current ? row.fetchedAt : undefined, water:measured(water), air:measured(air),
  } };
}

function clusterLayer(value) {
  if (!value || typeof value !== 'object') return;
  if (/^CLUSTER_LAYER/.test(value.type) && /^[\w-]+$/.test(value.id)) return value.id;
  for (const child of Object.values(value)) {
    const id = clusterLayer(child);
    if (id) return id;
  }
}

// All paths stay under the supplied distribution origin. A current
// summary validates empty tiles but never supplies local outage counts.
export function summaryTime(payload, now) {
  const summary = payload?.summaryFileData ?? payload;
  const stamp = summary?.date_generated;
  const sourceAt = /^\d{10}(\d{3})?$/.test(stamp) ? Number(stamp) * (stamp < 1e11 ? 1000 : 1) : Date.parse(stamp);
  const total = summary?.totals?.[0]?.total_outages;
  if (!/^\d+$/.test(total) || !fresh(sourceAt,now,45))
    throw Error('Invalid summary');
  return sourceAt;
}

export function clusteredOutages(config) {
  const root = new URL(config.base).origin;
  const tiles = outageTiles(config);
  let warned = false;
  return {
    async load(get, now, previous) {
      let budget = 12;
      async function json(url) {
        if (!budget--) throw Error('Tile limit');
        return JSON.parse((await get(url)).bytes);
      }
      const state = await json(config.base+'/currentState?preview=false');
      const deployment = state.stormcenterDeploymentId;
      const generation = state.data?.cluster_interval_generation_data;
      const interval = state.data?.interval_generation_data;
      if (!/^[\w-]+$/.test(deployment ?? '') || !/^[\w/-]+$/.test(interval ?? '') ||
          !/^[\w/-]+\{qkh\}[\w/-]+$/.test(generation ?? '')) throw Error('Invalid generation');
      const layer = previous?.deployment === deployment ? previous.layer :
        clusterLayer(await json(config.base+'/configuration/'+deployment+'?preview=false'));
      if (!layer) throw Error('Missing cluster layer');
      if (previous?.generation === generation && previous.layer === layer &&
          !previous.unknown && fresh(previous.sourceAt,now,45)) return { ...previous, received:0 };
      const summary = await json(root+'/'+interval+'/public/summary-1/data.json');
      const sourceAt = summaryTime(summary,now);
      const points = [], areas = [], queue = tiles.slice();
      let count = 0, unknown = false;
      while (queue.length && budget > 0) {
        const key = queue.shift();
        const path = generation.replace('{qkh}',key.slice(-3).split('').reverse().join(''));
        let body;
        try { body = await json(root+'/'+path+'/public/'+layer+'/'+key+'.json'); }
        catch (err) { if (err.status === 404) continue; throw err; }
        const tile = outageTile(body,config);
        count += tile.count;
        if (tile.clustered && key.length < 14) {
          queue.push(...outageTiles(config,key));
        } else {
          unknown ||= tile.clustered;
          points.push(...tile.points);
          areas.push(...tile.areas);
        }
      }
      return { deployment, generation, layer, sourceAt, count, points, areas, unknown:unknown || queue.length>0 };
    },
    parse: data => data,
    diagnose() {
      if (!warned) console.warn('Local outage layer unavailable');
      warned = true;
    },
  };
}
