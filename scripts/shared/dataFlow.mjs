import { mkdir, readFile } from 'node:fs/promises';
import { dataFlow, heartbeatMs } from '../../src/cities/shared/DataFlow.js';

// No feed ever waits on disk. One in-flight writer coalesces all completions.
// The heartbeat also replaces a missing public file after a build.
export function flowWriter(config, { file, journal, publish, clock = Date.now }) {
  const counter = dataFlow(config, clock);
  let busy = false, dirty = true, last = -Infinity, savedDay;
  const ready = readFile(journal, 'utf8').then(text => counter.restore(JSON.parse(text))).catch(error => {
    if (error.code !== 'ENOENT') console.warn('Data flow journal unavailable');
  });
  async function tick() {
    if (busy || clock() - last < 1000) return;
    busy = true;
    try {
      await ready;
      const value = counter.snapshot();
      const save = dirty || savedDay !== value.day;
      if (!save && value.updatedAt - last < heartbeatMs) return;
      dirty = false;
      last = value.updatedAt;
      if (save) {
        try {
          await mkdir(new URL('.', journal), { recursive: true });
          await publish(journal, value);
          savedDay = value.day;
        } catch {
          dirty = true;
          console.warn('Data flow journal write unavailable');
        }
      }
      await mkdir(new URL('.', file), { recursive: true });
      await publish(file, value);
    } catch {
      dirty = true;
      console.warn('Data flow publication unavailable');
    } finally {
      busy = false;
    }
  }
  return { tick, creditUntil:counter.creditUntil, record(id, sample) { counter.record(id, sample); dirty = true; } };
}

// Read exactly once. The fetch body is already decompressed. For tests a
// plain decoded object has no wire representation and contributes no bytes.
export async function responseJSON(response, sample) {
  if (typeof response?.arrayBuffer !== 'function') return response;
  const body = await response.arrayBuffer();
  sample.bytes = body.byteLength;
  if (!response.ok) throw Error('HTTP ' + response.status);
  if (body.byteLength === 0) {
    sample.empty = true;
    return null;
  }
  return JSON.parse(new TextDecoder().decode(body));
}
