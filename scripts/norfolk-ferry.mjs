import { parentPort, workerData } from 'node:worker_threads';
import { table, seconds } from './hrt-gtfs.mjs';
import { parseFerry } from './shared/ferry.mjs';
import { busPoint } from '../src/cities/norfolk/BusClock.js';
import { riverPath } from '../src/cities/norfolk/RiverRoute.js';

export function ferryTimetable(bytes) {
  return parseFerry(bytes, { table, seconds, route: '090', dock: 'F001', project: busPoint,
    timeZone: 'America/New_York', path: riverPath });
}
if (parentPort && workerData?.archive) parentPort.postMessage(ferryTimetable(workerData.archive));
