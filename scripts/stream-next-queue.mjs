#!/usr/bin/env node
/**
 * Perpetual local-model ("jevos-v5" at http://127.0.0.1:8017) queue generator for "Building Next"
 * and Codex's next pass when there is no chat-vote winner.
 *
 * Enforces:
 *   - 80/20 split: 4 "major" (macro-first: whole-block building shapes and massing, exterior facades
 *     and wall textures, rooflines, silhouettes, plazas, and street/roadway geometry)
 *     for every 1 "props" (fine street-level details: lamps, benches, railings, planters, awnings, paving).
 *   - Strict privacy vetting on every title and prompt (Discreet.js + safe.mjs + city vocabulary vet
 *     + extra privacy rules blocking door numbers, office/upstairs/One Market, brands, real people,
 *     and sign text + optional local-model safety opinion).
 *   - Deduplication against recent git commits, current queue items, and recent popped history.
 *   - Atomic update of sidebar.json's "queue" array (top 4 titles <= 44 chars) while preserving
 *     support, notice, and building untouched.
 *
 * CLI:
 *   node scripts/stream-next-queue.mjs --city=sf refill
 *   node scripts/stream-next-queue.mjs --city=sf peek
 *   node scripts/stream-next-queue.mjs --city=sf pop
 *   node scripts/stream-next-queue.mjs --city=norfolk refill
 *   node scripts/stream-next-queue.mjs --city=norfolk peek
 *   node scripts/stream-next-queue.mjs --city=norfolk pop
 */
import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discreet, showable } from '../src/stream/Discreet.js';
import { checked, first, blocked, opinion } from './building/safe.mjs';
import { vet } from './building/status.mjs';
import { normalizeCity } from './building/places.mjs';
import { commits, CODEX, home } from './building/codex.mjs';
import { writeQueue } from './building/sidebar.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

export const QUEUE_TARGET = 5;
export const QUEUE_MIN = 4;
export const SIDEBAR_COUNT = 4;
export const HISTORY_LIMIT = 30;

/** 80/20 split: slots 0,1,2,3 are 'major', slot 4 is 'props' (4 major : 1 props). */
export function tierFor(counter) {
  const n = Number.isFinite(counter) && counter >= 0 ? Math.floor(counter) : 0;
  return n % 5 === 4 ? 'props' : 'major';
}

export function defaultsFor(city = 'sf', root = ROOT) {
  const c = normalizeCity(city);
  if (c === 'norfolk') {
    return {
      city: 'norfolk',
      state: path.join(root, 'var/norfolk-queue/next.json'),
      sidebar: path.join(root, 'dist/stream/norfolk/sidebar.json'),
      repo: root,
      branch: 'feat/norfolk-city',
    };
  }
  return {
    city: 'sf',
    state: path.join(root, 'var/queue/next.json'),
    sidebar: path.join(root, 'dist/stream/sidebar.json'),
    repo: home(CODEX.repo),
    branch: CODEX.branch,
  };
}

// ------------------------------------------------------------------ privacy guard

const EXTRA_BLOCKED = [
  ['sign text or branding', /\bsign\s+text\b|\bsignage\b|\blettering\b|\blogos?\b|\bbrand(?:s|ing)?\b|\bbillboards?\b|\badvertis(?:ing|ements?)\b|\bstarbucks\b|\btarget\b|\bwalmart\b|\bamazon\b|\bgoogle\b|\bapple\b|\bmeta\b|\bcomfy\b/i],
  ['private interior or address', /\b201\s*spear\b|\bone\s+market\b|\b17th\s+floor\b|\boffice\b|\bupstairs\b|\belevator\b|\blobby\s+interior\b/i],
];
const PIER_NUMS = /\bpiers?\s+\d{1,2}(?!\d)/gi;

/**
 * Strict privacy and stream-display check for a generated queue candidate { title, prompt }.
 */
export function isQueueSafe(title, prompt, city = 'sf') {
  const c = normalizeCity(city);
  if (typeof title !== 'string' || typeof prompt !== 'string') return { ok: false, why: 'missing text' };
  const t = title.replace(/\s+/g, ' ').trim();
  const p = prompt.replace(/\s+/g, ' ').trim();
  if (!t || t.length > 44) return { ok: false, why: 'title empty or > 44 chars' };
  if (/\b(\w+)\s+\1\b/i.test(t)) return { ok: false, why: 'doubled word in title' };
  if (!p || p.length > 600) return { ok: false, why: 'prompt empty or too long' };
  if (discreet(t) !== t || !showable({ text: t })) return { ok: false, why: 'title failed discreet' };
  const tc = checked(t, { most: 44 });
  if (!tc.ok) return { ok: false, why: `title failed ${tc.by}: ${tc.why}` };
  const tv = vet(t, { city: c });
  if (!tv.ok) return { ok: false, why: `title failed vet: ${tv.why}` };
  if (discreet(p) !== p || !showable({ text: p })) return { ok: false, why: 'prompt failed discreet' };
  const pf = first(p);
  if (!pf.ok) return { ok: false, why: `prompt failed first: ${pf.why}` };
  const pb = blocked(p);
  if (pb) return { ok: false, why: `prompt blocked: ${pb.what}` };
  if (/\d/.test(p.replace(PIER_NUMS, ' '))) return { ok: false, why: 'prompt has non-pier number' };
  for (const [what, re] of EXTRA_BLOCKED) {
    if (re.test(t) || re.test(p)) return { ok: false, why: what };
  }
  return { ok: true, why: '' };
}

// ------------------------------------------------------------------ candidate catalog

const SF_MAJOR_SPECS = [
  // Macro-first: whole building forms, exterior surfaces, rooflines and street corridors.
  // Fine sub-parts (stonework, windows, steps, lighting, entrances) are left to the 20% props tier.
  { place: 'Ferry Building', aspects: ['west facade', 'clock tower', 'arcade', 'roofline'] },
  { place: 'Harry Bridges Plaza', aspects: ['terrace', 'promenade', 'approach'] },
  { place: 'Embarcadero Plaza', aspects: ['fountain', 'terrace', 'approach'] },
  { place: 'Bocce courts', aspects: ['terrace', 'plaza', 'approach'] },
  { place: 'Rincon Park', aspects: ['promenade', 'waterfront', 'silhouette'] },
  { place: 'Bay Bridge', aspects: ['silhouette', 'skyline'] },
  { place: 'Exploratorium', aspects: ['facade', 'roofline', 'waterfront'] },
  { place: 'Fog Bridge', aspects: ['silhouette', 'waterfront'] },
  { place: 'Cruise Terminal', aspects: ['facade', 'roofline', 'waterfront'] },
  { place: 'Alcatraz Landing', aspects: ['facade', 'waterfront'] },
  { place: 'Aquarium of the Bay', aspects: ['facade', 'roofline'] },
  { place: 'Pier 1', aspects: ['facade', 'roofline'] },
  { place: 'Pier 3', aspects: ['facade', 'roofline'] },
  { place: 'Pier 5', aspects: ['facade', 'waterfront'] },
  { place: 'Pier 7', aspects: ['silhouette', 'waterfront'] },
  { place: 'Pier 9', aspects: ['freight shed', 'facade', 'roofline'] },
  { place: 'Pier 14', aspects: ['silhouette', 'waterfront'] },
  { place: 'Pier 15', aspects: ['facade', 'roofline'] },
  { place: 'Pier 17', aspects: ['freight shed', 'facade', 'roofline'] },
  { place: 'Pier 19', aspects: ['freight shed', 'facade'] },
  { place: 'Pier 23', aspects: ['freight shed', 'facade', 'roofline'] },
  { place: 'Pier 27', aspects: ['facade', 'roofline', 'waterfront'] },
  { place: 'Pier 29', aspects: ['freight shed', 'facade'] },
  { place: 'Pier 31', aspects: ['freight shed', 'facade', 'roofline'] },
  { place: 'Pier 33', aspects: ['facade', 'roofline', 'waterfront'] },
  { place: 'Pier 35', aspects: ['freight shed', 'facade', 'roofline'] },
  { place: 'Pier 39', aspects: ['facade', 'roofline', 'waterfront'] },
  // Street corridors: whole-block facades, building shapes and street geometry.
  { place: 'Embarcadero', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Spear St', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Howard St', aspects: ['streetscape', 'facade', 'skyline'] },
  { place: 'Steuart St', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Broadway', aspects: ['streetscape', 'facade', 'skyline'] },
];

const SF_PROPS_SPECS = [
  { place: 'Embarcadero', aspects: ['street lamps', 'benches', 'palms', 'streetcar stop', 'paving', 'sidewalk', 'railings', 'planters'] },
  { place: 'Ferry Building', aspects: ['street lamps', 'benches', 'awnings', 'planters', 'paving', 'lighting'] },
  { place: 'Harry Bridges Plaza', aspects: ['benches', 'street lamps', 'planters', 'paving', 'palms'] },
  { place: 'Embarcadero Plaza', aspects: ['benches', 'street lamps', 'planters', 'paving', 'street trees'] },
  { place: 'Bocce courts', aspects: ['benches', 'planters', 'street trees', 'lighting', 'paving'] },
  { place: 'Rincon Park', aspects: ['benches', 'street lamps', 'railings', 'planters', 'paving'] },
  { place: 'Exploratorium', aspects: ['railings', 'benches', 'street lamps', 'paving', 'lighting'] },
  { place: 'Cruise Terminal', aspects: ['railings', 'benches', 'street lamps', 'paving', 'planters'] },
  { place: 'Alcatraz Landing', aspects: ['railings', 'benches', 'street lamps', 'gates', 'paving'] },
  { place: 'Pier 7', aspects: ['street lamps', 'benches', 'railings', 'paving'] },
  { place: 'Pier 9', aspects: ['street lamps', 'railings', 'paving', 'gates'] },
  { place: 'Pier 15', aspects: ['street lamps', 'railings', 'benches', 'paving'] },
  { place: 'Pier 17', aspects: ['street lamps', 'railings', 'paving', 'gates'] },
  { place: 'Pier 23', aspects: ['street lamps', 'railings', 'awnings', 'paving'] },
  { place: 'Pier 35', aspects: ['railings', 'street lamps', 'paving', 'gates'] },
  { place: 'Pier 39', aspects: ['street lamps', 'benches', 'railings', 'awnings', 'planters'] },
  { place: 'Spear St', aspects: ['street lamps', 'benches', 'planters', 'paving', 'sidewalk', 'street trees'] },
  { place: 'Howard St', aspects: ['street lamps', 'sidewalk', 'street trees', 'crosswalk', 'paving'] },
  { place: 'Steuart St', aspects: ['street trees', 'street lamps', 'sidewalk', 'benches', 'planters'] },
  { place: 'Broadway', aspects: ['street lamps', 'sidewalk', 'crosswalk', 'street trees', 'paving'] },
];

const NORFOLK_MAJOR_SPECS = [
  // Macro-first: the hero venues keep only their core forms, and the surrounding streets and
  // districts carry whole-block shapes, exterior facades, rooflines and street geometry.
  { place: 'Scope Arena', aspects: ['dome', 'facade', 'silhouette'] },
  { place: 'Chrysler Hall', aspects: ['colonnade', 'facade', 'roofline'] },
  { place: 'Scope Plaza', aspects: ['terrace', 'steps', 'approach'] },
  { place: 'MacArthur Green', aspects: ['plaza', 'terrace', 'approach'] },
  { place: 'Waterside District', aspects: ['facade', 'roofline', 'silhouette', 'promenade'] },
  { place: 'Monticello Avenue', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Brambleton Avenue', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Saint Pauls Boulevard', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Charlotte Street', aspects: ['streetscape', 'facade', 'roofline', 'approach'] },
  { place: 'Granby Street', aspects: ['streetscape', 'facade', 'skyline', 'approach'] },
  { place: 'Boush Street', aspects: ['streetscape', 'facade', 'roofline', 'approach'] },
  { place: 'Downtown Norfolk', aspects: ['skyline', 'streetscape', 'roofline', 'approach'] },
];

const NORFOLK_PROPS_SPECS = [
  { place: 'Scope Plaza', aspects: ['street lamps', 'benches', 'railings', 'planters', 'paving', 'steps', 'lighting'] },
  { place: 'Scope Arena', aspects: ['gates', 'railings', 'street lamps', 'steps', 'lighting', 'paving'] },
  { place: 'Chrysler Hall', aspects: ['street lamps', 'benches', 'railings', 'planters', 'steps', 'lighting'] },
  { place: 'MacArthur Green', aspects: ['benches', 'street lamps', 'planters', 'street trees', 'paving'] },
  { place: 'Waterside District', aspects: ['street lamps', 'benches', 'railings', 'awnings', 'planters', 'paving'] },
  { place: 'Monticello Avenue', aspects: ['street lamps', 'sidewalk', 'street trees', 'crosswalk', 'awnings', 'benches', 'planters'] },
  { place: 'Brambleton Avenue', aspects: ['street lamps', 'sidewalk', 'street trees', 'crosswalk', 'paving'] },
  { place: 'Saint Pauls Boulevard', aspects: ['street lamps', 'sidewalk', 'street trees', 'crosswalk', 'railings'] },
  { place: 'Charlotte Street', aspects: ['street lamps', 'sidewalk', 'street trees', 'benches', 'crosswalk', 'paving'] },
  { place: 'Granby Street', aspects: ['street lamps', 'awnings', 'benches', 'planters', 'sidewalk', 'street trees'] },
  { place: 'Boush Street', aspects: ['street lamps', 'sidewalk', 'street trees', 'crosswalk', 'paving'] },
];

function buildPrompt(city, tier, place, aspect) {
  const area = city === "norfolk" ? "downtown Norfolk" : "the San Francisco waterfront";
  if (tier === "major") {
    return `Macro form and surfaces first: at the ${place} ${aspect} in ${area}, fix the most unfinished, boxy, or flat-textured buildings and street stretches. Correct building shapes and massing, exterior wall textures and materials, rooflines and silhouettes, and street, roadway and curb geometry to match reference photos, rather than re-polishing small details on already-detailed spots. Stay strictly within the existing map border, keep all walking routes clear, and keep surfaces clean and unbranded.`;
  }
  return `Fine street-level detail pass: refine the ${place} ${aspect} in ${area}, adding crisp pedestrian-scale geometry, rhythm, and grounded contact shadows along the public walk. Stay strictly within the existing map border, keep walking paths clear, and keep surfaces clean and unbranded.`;
}

/**
 * All vetted candidates for a city and tier ('major' | 'props').
 */
export function candidatesFor(city = 'sf', tier = 'major') {
  const c = normalizeCity(city);
  const t = tier === 'props' ? 'props' : 'major';
  const specs = c === 'norfolk' ? (t === 'props' ? NORFOLK_PROPS_SPECS : NORFOLK_MAJOR_SPECS) : (t === 'props' ? SF_PROPS_SPECS : SF_MAJOR_SPECS);
  const out = [];
  for (const { place, aspects } of specs) {
    for (const aspect of aspects) {
      const title = `${place} ${aspect}`;
      const prompt = buildPrompt(c, t, place, aspect);
      if (isQueueSafe(title, prompt, c).ok) {
        out.push({ place, aspect, title, prompt, tier: t });
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ deduplication & local-model pick

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function overlapsRecent(candidate, recentCommits, queuedItems, history) {
  const tNorm = norm(candidate.title);
  if (queuedItems.some((q) => norm(q.title) === tNorm)) return true;
  if (history.some((h) => norm(h) === tNorm)) return true;
  // Also avoid repeating the exact same place+aspect mentioned in the newest commits.
  const placeNorm = norm(candidate.place);
  const aspectNorm = norm(candidate.aspect);
  for (const c of recentCommits.slice(0, 12)) {
    const cn = norm(c);
    if (cn.includes(tNorm)) return true;
    if (placeNorm && aspectNorm && cn.includes(placeNorm) && cn.includes(aspectNorm)) return true;
  }
  return false;
}

function shortlist(candidates, recentCommits, queuedItems, history, maxOptions = 6) {
  const usedPlaces = new Set(queuedItems.map((q) => norm(q.place || q.title.split(' ').slice(0, 2).join(' '))));
  const recentText = recentCommits.slice(0, 6).map(norm).join(' | ');
  const fresh = candidates.filter((c) => !overlapsRecent(c, recentCommits, queuedItems, history));
  const pool = fresh.length ? fresh : candidates.filter((c) => !queuedItems.some((q) => norm(q.title) === norm(c.title)));
  if (!pool.length) return [];

  // Prefer places not already in the visible queue and not mentioned in the newest commits.
  const scored = pool.map((c, idx) => {
    const pNorm = norm(c.place);
    const inQueuePlace = usedPlaces.has(pNorm) ? 1 : 0;
    const inRecentPlace = recentText.includes(pNorm) ? 1 : 0;
    const hash = crypto.createHash('sha1').update(`${c.title}:${history.length}:${queuedItems.length}`).digest()[0] / 255;
    return { c, score: inQueuePlace * 4 + inRecentPlace * 2 + hash * 0.5, idx };
  });
  scored.sort((a, b) => a.score - b.score || a.idx - b.idx);

  // Pick up to maxOptions with distinct places first for maximum variety.
  const picked = [];
  const seenPlaces = new Set();
  for (const { c } of scored) {
    if (picked.length >= maxOptions) break;
    const p = norm(c.place);
    if (!seenPlaces.has(p)) {
      picked.push(c);
      seenPlaces.add(p);
    }
  }
  for (const { c } of scored) {
    if (picked.length >= maxOptions) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked;
}

let jevModule = null;
async function loadJev() {
  if (!jevModule) jevModule = await import('../server/chat/jev.mjs');
  return jevModule;
}

async function pickWithModel(options, { city, tier, recentCommits, queuedItems, ask = null, noModel = false }) {
  if (!options.length) return { chosen: null, usedModel: false };
  if (options.length === 1) return { chosen: options[0], usedModel: false };
  let decideFn = ask;
  if (!decideFn && !noModel) {
    try {
      const jev = await loadJev();
      if ((await jev.health()).ok) decideFn = (state, qs) => jev.decide(state, qs);
    } catch {
      decideFn = null;
    }
  }
  if (typeof decideFn !== 'function') return { chosen: options[0], usedModel: false };

  const criteria = {};
  options.forEach((opt, i) => {
    criteria[`c${i}`] = `${opt.title} (${opt.tier}): ${opt.prompt.slice(0, 140)}`;
  });
  const state = {
    city: city === 'norfolk' ? 'Downtown Norfolk' : 'San Francisco Waterfront',
    tier: tier === 'major' ? 'major high-visibility landmark or facade geometry (80% tier)' : 'fine street-level props and details (20% tier)',
    recent_commits: recentCommits.slice(0, 8),
    already_queued: queuedItems.map((q) => q.title),
  };
  const questions = {
    pick: {
      type: 'choice',
      instructions: 'Choose the best next visual refinement pass for this 3D city scene that delivers strong visual improvement and does not repeat recent commits or already-queued items.',
      criteria,
    },
  };
  try {
    const res = await decideFn(state, questions);
    const key = res?.answers?.pick?.choice;
    const idx = typeof key === 'string' && /^c\d+$/.test(key) ? Number(key.slice(1)) : -1;
    const chosen = options[idx] ?? options[0];
    // Secondary safety check via local model opinion() (can only reject, never approve unsafe text).
    const op = await opinion(chosen.title, decideFn);
    if (!op.ok) {
      const alt = options.find((o) => o !== chosen) ?? null;
      return { chosen: alt, usedModel: true };
    }
    return { chosen, usedModel: true };
  } catch {
    return { chosen: options[0], usedModel: false };
  }
}

// ------------------------------------------------------------------ state persistence

async function readState(file, city) {
  try {
    const raw = JSON.parse(await fs.readFile(file, 'utf8'));
    if (raw && typeof raw === 'object') {
      return {
        city: normalizeCity(raw.city ?? city),
        counter: Number.isFinite(raw.counter) && raw.counter >= 0 ? Math.floor(raw.counter) : 0,
        items: Array.isArray(raw.items) ? raw.items.filter((i) => i && typeof i.title === 'string' && typeof i.prompt === 'string') : [],
        history: Array.isArray(raw.history) ? raw.history.filter((h) => typeof h === 'string').slice(-HISTORY_LIMIT) : [],
      };
    }
  } catch {}
  return { city: normalizeCity(city), counter: 0, items: [], history: [] };
}

async function writeState(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`);
  await fs.rename(tmp, file);
}

async function readRecentCommits({ repo, branch, recentCommits }) {
  if (Array.isArray(recentCommits)) return recentCommits;
  if (!repo || !branch) return [];
  const log = await commits({ repo, branch, most: 20 }).catch(() => []);
  return log.map((c) => c.text);
}

// ------------------------------------------------------------------ public API

export async function refillQueue({
  city = 'sf',
  state: stateFile,
  sidebar: sidebarFile,
  repo,
  branch,
  target = QUEUE_TARGET,
  min = QUEUE_MIN,
  force = false,
  ask = null,
  noModel = false,
  recentCommits = null,
} = {}) {
  const c = normalizeCity(city);
  const defs = defaultsFor(c);
  const stPath = stateFile ? path.resolve(home(stateFile)) : defs.state;
  const sbPath = sidebarFile === null ? null : path.resolve(home(sidebarFile ?? defs.sidebar));
  const data = await readState(stPath, c);

  // Drop any existing items that no longer pass strict privacy vetting.
  data.items = data.items.filter((i) => isQueueSafe(i.title, i.prompt, c).ok);

  let added = 0;
  let usedModel = false;
  if (force || data.items.length < min) {
    const recent = await readRecentCommits({ repo: repo ?? defs.repo, branch: branch ?? defs.branch, recentCommits });
    while (data.items.length < target) {
      const tier = tierFor(data.counter);
      const pool = candidatesFor(c, tier);
      const opts = shortlist(pool, recent, data.items, data.history, 6);
      if (!opts.length) break;
      const { chosen, usedModel: m } = await pickWithModel(opts, { city: c, tier, recentCommits: recent, queuedItems: data.items, ask, noModel });
      if (m) usedModel = true;
      if (!chosen || !isQueueSafe(chosen.title, chosen.prompt, c).ok) break;
      data.items.push({
        id: `q-${c}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
        title: chosen.title,
        prompt: chosen.prompt,
        tier,
        place: chosen.place,
        createdAt: new Date().toISOString(),
      });
      data.counter += 1;
      added += 1;
    }
    await writeState(stPath, data);
  }

  const titles = data.items.slice(0, SIDEBAR_COUNT).map((i) => i.title);
  let sidebarStatus = 'skipped';
  if (sbPath) {
    sidebarStatus = await writeQueue(sbPath, titles, c).catch((e) => `failed (${e?.code ?? e?.message ?? e})`);
  }
  return { city: c, counter: data.counter, added, usedModel, sidebar: sidebarStatus, titles, items: data.items };
}

export async function peekQueue(opts = {}) {
  const c = normalizeCity(opts.city);
  const defs = defaultsFor(c);
  const stPath = opts.state ? path.resolve(home(opts.state)) : defs.state;
  let data = await readState(stPath, c);
  if (!data.items.length) {
    const r = await refillQueue(opts);
    return r.items[0] ?? null;
  }
  return data.items[0] ?? null;
}

export async function popQueue(opts = {}) {
  const c = normalizeCity(opts.city);
  const defs = defaultsFor(c);
  const stPath = opts.state ? path.resolve(home(opts.state)) : defs.state;
  let data = await readState(stPath, c);
  if (!data.items.length) {
    await refillQueue(opts);
    data = await readState(stPath, c);
  }
  const popped = data.items.shift() ?? null;
  if (popped) {
    data.history = [...data.history, popped.title].slice(-HISTORY_LIMIT);
    await writeState(stPath, data);
  }
  await refillQueue({ ...opts, force: true });
  return popped ? { id: popped.id, title: popped.title, prompt: popped.prompt, tier: popped.tier, createdAt: popped.createdAt } : null;
}

/**
 * Lightweight hook for stream-building-status.mjs: ensures durable queue has >= 4 items and
 * sidebar.json's "queue" is populated with the top 4 vetted titles.
 */
export async function ensureQueue(opts = {}) {
  return refillQueue({ ...opts, force: false });
}

// ------------------------------------------------------------------ CLI

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const arg = (name, fallback) => {
    const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.slice(name.length + 3) : fallback;
  };
  const has = (name) => process.argv.includes(`--${name}`);
  const cmd = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'refill';
  const city = normalizeCity(arg('city', process.env.STREAM_CITY ?? 'sf'));
  const opts = {
    city,
    state: arg('state', undefined),
    sidebar: has('no-sidebar') ? null : arg('sidebar', undefined),
    repo: arg('repo', undefined),
    branch: arg('branch', undefined),
    target: Number(arg('target', QUEUE_TARGET)) || QUEUE_TARGET,
    force: has('force'),
    noModel: has('no-model'),
  };

  if (cmd === 'refill') {
    const res = await refillQueue(opts);
    console.log(JSON.stringify({ city: res.city, added: res.added, counter: res.counter, usedModel: res.usedModel, sidebar: res.sidebar, queue: res.titles }, null, 2));
  } else if (cmd === 'peek') {
    const item = await peekQueue(opts);
    console.log(JSON.stringify(item ? { id: item.id, title: item.title, prompt: item.prompt, tier: item.tier, createdAt: item.createdAt } : null, null, 2));
  } else if (cmd === 'pop') {
    const item = await popQueue(opts);
    console.log(JSON.stringify(item, null, 2));
  } else {
    console.error(`Unknown command: ${cmd} (use refill, peek, or pop)`);
    process.exit(1);
  }
}
