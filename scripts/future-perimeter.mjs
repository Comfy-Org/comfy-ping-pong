#!/usr/bin/env node
/**
 * The requests saved for when the map expands (var/chat/future-perimeter.jsonl).
 *
 *   node scripts/future-perimeter.mjs list                 what's waiting, and whether it's inside the border now
 *   node scripts/future-perimeter.mjs unlock               which waiting requests the current border now reaches (a look only)
 *   node scripts/future-perimeter.mjs unlock --apply       release those: marked released, and put on the build queue
 *                                                          (var/queue/next.json, or var/norfolk-queue/next.json)
 *   --border=minX,maxX,minZ,maxZ                           check against another box instead of the current border
 *                                                          (a look at what an expansion would release; changes no border)
 *   --city=sf|norfolk                                      (default: STREAM_CITY, or sf)
 *
 * It never changes a border. A request is released only if its spot is inside the border and it passes
 * the privacy checks.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { FutureBacklog, borderOf, cityOf, releasable, toGame, inside } from '../server/chat/future.mjs';
import { discreet, addressed, upstairs } from '../src/stream/Discreet.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
  if (m) args[m[1]] = m[2] ?? true;
  else args._ = a;
}
const city = args.city === 'norfolk' || args.city === 'sf' ? args.city : cityOf();
const file = path.join(ROOT, 'var/chat/future-perimeter.jsonl');
const queueFile = path.join(ROOT, city === 'norfolk' ? 'var/norfolk-queue/next.json' : 'var/queue/next.json');

let box = borderOf(city);
if (typeof args.border === 'string') {
  const n = args.border.split(',').map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) {
    console.error('--border=minX,maxX,minZ,maxZ');
    process.exit(2);
  }
  box = { minX: n[0], maxX: n[1], minZ: n[2], maxZ: n[3] };
}

/** '' if a released request may be queued, or why not. */
function safe(e) {
  const texts = [e.place, ...(e.said ?? [])];
  for (const t of texts) {
    if (addressed(t)) return 'has an address';
    if (upstairs(t)) return 'is about upstairs';
    if (/\bcodex\b/i.test(t)) return 'names the tool';
  }
  return '';
}

const backlog = new FutureBacklog(file, city);
const cmd = args._ ?? 'list';
const where = city === 'norfolk' ? 'Norfolk' : 'San Francisco';

if (cmd === 'list') {
  const mine = backlog.entries.filter((e) => e.city === city);
  console.log(`${where}: ${mine.length} saved request${mine.length === 1 ? '' : 's'} for places outside the map (${file})`);
  for (const e of mine) {
    const [x, z] = toGame(city, e.lat, e.lng);
    console.log(`- ${e.place}: asked ${e.count}x, ${e.status ?? 'waiting'}, at x ${x}, z ${z}, ${inside(box, x, z) ? 'inside' : 'outside'} the border`);
  }
  process.exit(0);
}

if (cmd !== 'unlock') {
  console.error('list or unlock');
  process.exit(2);
}

const { ready, blocked } = releasable(backlog.entries, city, box, safe);
console.log(`${where}: border x ${box.minX}..${box.maxX}, z ${box.minZ}..${box.maxZ}${typeof args.border === 'string' ? ' (given on the command line)' : ''}`);
console.log(`${ready.length} waiting request${ready.length === 1 ? '' : 's'} now inside it${blocked.length ? `, ${blocked.length} held back by the privacy checks` : ''}`);
for (const e of ready) console.log(`- ${e.place} (asked ${e.count}x)`);
for (const b of blocked) console.log(`- held: ${b.entry.place}: ${b.why}`);

if (!args.apply || !ready.length) {
  if (ready.length) console.log('A look only: add --apply to release them.');
  process.exit(0);
}

let queue = null;
if (existsSync(queueFile)) {
  try {
    queue = JSON.parse(readFileSync(queueFile, 'utf8'));
  } catch {
    queue = null;
  }
}
const now = new Date().toISOString();
for (const e of ready) {
  e.status = 'released';
  e.releasedAt = now;
  if (queue && Array.isArray(queue.items)) {
    const title = discreet(`${e.place} from chat`).slice(0, 44);
    if (!queue.items.some((i) => i.title === title)) {
      queue.items.push({
        id: `q-${city}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
        title,
        prompt: `Chat asked for ${discreet(e.place)}, which is now inside the map border. Macro form and surfaces first: match reference photos of ${discreet(e.place)}, keep all walking routes clear, and keep surfaces clean and unbranded.`,
        tier: 'major',
        place: discreet(e.place),
        source: 'chat-future',
        createdAt: now,
      });
    }
  }
}
backlog.save();
if (queue) {
  const tmp = queueFile + '.tmp';
  writeFileSync(tmp, JSON.stringify(queue, null, 2) + '\n');
  renameSync(tmp, queueFile);
  console.log(`Released ${ready.length} onto the build queue (${queueFile}).`);
} else {
  console.log(`Released ${ready.length}. There is no build queue at ${queueFile}, so they are only marked released.`);
}
