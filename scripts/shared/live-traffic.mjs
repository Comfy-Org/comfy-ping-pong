// Node watcher only. No direct tile requests or credentials in the scene.
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { received } from '../../src/cities/shared/DataFlow.js';
import { trafficHome, reserve, feedback, pollMs } from './trafficQuota.mjs';
import { decodeTraffic, byteLimit } from './trafficTile.mjs';
import { lifetime, currentTile } from '../../src/cities/shared/LiveTrafficData.js';

async function body(response, sample) {
  if (Number(response.headers.get('content-length')) > byteLimit) {
    await response.body?.cancel();
    throw Error();
  }
  const parts = [];
  for await (const part of response.body) {
    sample.bytes += part.length;
    if (sample.bytes > byteLimit) throw Error();
    parts.push(part);
  }
  return Buffer.concat(parts);
}

export function trafficWatcher({ city, tiles, project, boundary, file, publish,
  key, record, clock = Date.now, request = fetch, dir = trafficHome, log = console.warn }) {
  let busy = false, latest, wake = 0, written;
  const poll = async now => {
    wake = now + 30000;
    const token = await key(join(dir,'tomtom.env'), /^\s*(?:export\s+)?TOMTOM_API_KEY\s*=\s*['"]?([a-zA-Z0-9._~-]+)['"]?\s*$/m).catch(() => null);
    if (!token) return;
    for (const [index,tile] of tiles.entries()) {
      if (tile.length !== 3 || !tile.every(Number.isSafeInteger)) break;
      const attemptedAt = index ? clock() : now;
      const quota = { city, dir, now:attemptedAt, index, cycle:now };
      if (!reserve(quota)) break;
      wake = now + pollMs;
      const sample = { attemptedAt, bytes:0, records:0, ok:false };
      try {
        const url = new URL('https://api.tomtom.com/traffic/map/4/tile/flow/relative/' + tile.join('/') + '.pbf');
        url.searchParams.set('key',token);
        const response = await request(url,{ redirect:'error', signal:AbortSignal.timeout(12000) });
        const { status } = response;
        if ([401,403,429].includes(status)) {
          feedback({ ...quota, now:clock(), status, retry:response.headers.get('retry-after') });
          if (status !== 429) log('Road flow authorization unavailable');
          await body(response, sample).catch(() => {});
          break;
        }
        if (!response.ok) { await body(response, sample); continue; }
        const bytes = await body(response, sample);
        const { records, segments } = decodeTraffic(bytes, tile, { project, boundary });
        sample.records = records;
        sample.ok = true;
        const fetchedAt = clock();
        latest[index] = { fetchedAt, expiresAt:fetchedAt + lifetime, segments };
        feedback({ ...quota, now:fetchedAt, status });
      } catch { /* Never forward network errors. They may contain the key. */ }
      finally { if (record) received({ record },'roads',sample); }
    }
  };

  // The published snapshot is the only disk cache. Keep valid rows in
  // memory over a rebuild and drop expired rows even during backoff.
  return async function tick() {
    if (busy) return;
    busy = true;
    try {
      if (!latest) {
        const saved = await readFile(file,'utf8').then(JSON.parse).catch(() => null);
        latest = tiles.map((_,i) => saved?.city === city && saved.version === 1 &&
          currentTile(saved.tiles?.[i],clock()) ? saved.tiles[i] : null);
      }
      if (clock() >= wake) await poll(clock());
      const now = clock();
      latest = latest.map(tile => currentTile(tile,now) ? tile : null);
      const signature = latest.map(t => t?.fetchedAt).join(',');
      if (signature === written && await stat(file).catch(() => false)) return;
      const count = latest.filter(Boolean).length;
      const status = !count ? 'unavailable' : count === tiles.length ? 'live' : 'partial';
      await publish(file, { version:1, city, status, tiles:latest });
      written = signature;
    } catch { log('Road flow unavailable'); }
    finally { busy = false; }
  };
}
