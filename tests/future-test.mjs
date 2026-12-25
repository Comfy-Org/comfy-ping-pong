// The future-perimeter backlog, the landmark allowlist, the unlock command, the dry-run replier, and
// picking one city's live stream on a YouTube channel that has two (server/chat/future.mjs, reply.mjs,
// scripts/future-perimeter.mjs, server/chat/youtube.mjs).
//
//   node tests/future-test.mjs
//
// Nothing here connects anywhere, and nothing is sent to any chat. Everything written goes in a temporary folder.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { named } from '../server/chat/words.mjs';
import { barred } from '../server/chat/ideas.mjs';
import { Service } from '../server/chat/service.mjs';
import { FutureBacklog, LANDMARKS, borderOf, cityOf, inside, landmarkIn, releasable, toGame } from '../server/chat/future.mjs';
import { REPLY, Replier, draft, safeReply } from '../server/chat/reply.mjs';
import { YouTubeSource, liveForCity } from '../server/chat/youtube.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(path.join(tmpdir(), 'future-test-'));
let passed = 0;
let failed = 0;
const check = (what, ok, detail = '') => {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && detail ? ` (${detail})` : ''}`);
};
const folder = (name) => {
  const d = path.join(tmp, name);
  mkdirSync(d, { recursive: true });
  return d;
};
const lines = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)) : []);

const standIn = () => {
  const ask = async (state, questions) => {
    const answers = {};
    for (const [name, q] of Object.entries(questions)) {
      if (q.type === 'choice') answers[name] = { type: 'choice', choice: 'suggestion', p: 0.95, confidence: 0.92, probabilities: {} };
      else answers[name] = { type: 'noul', p: name === 'proposes' ? 0.97 : 0.03, confidence: 0.9 };
    }
    return { model: 'stand-in', answers, usage: {} };
  };
  return ask;
};

// ---------------------------------------------------------------- landmarks and the name filter
check('[landmarks] "Lyon Street Steps" is not taken for a person or a brand', named('Add the Lyon Street Steps') === '' && barred('Add the Lyon Street Steps') === '', `${named('Add the Lyon Street Steps')} / ${barred('Add the Lyon Street Steps')}`);
check('[landmarks] nor is it with Pacific Heights after it', named('Can you do the Lyon Street Steps in Pacific Heights?') === '');
check('[landmarks] a real name beside a landmark is still noticed', named('Add the Lyon Street Steps like Taylor Swift') !== '');
const lyon = landmarkIn('Add the Lyon Street Steps', 'sf');
check('[landmarks] Lyon Street Steps is a known place outside the SF border', lyon?.name === 'Lyon Street Steps' && !inside(borderOf('sf'), lyon.x, lyon.z), JSON.stringify(lyon));
check('[landmarks] a place inside the border is not a future request', landmarkIn('add a bench at Pier 7', 'sf') === null && landmarkIn('the Ferry Building', 'sf') === null);
check('[landmarks] Norfolk has its own outside places', landmarkIn('do Town Point Park', 'norfolk')?.name === 'Town Point Park' && landmarkIn('do Town Point Park', 'sf') === null);
const ferry = toGame('sf', 37.7955, -122.3937);
const p39 = toGame('sf', 37.8087, -122.4098);
check('[frame] SF lat/lng land in the SF game frame (the Ferry Building and Pier 39 inside the border)', inside(borderOf('sf'), ...ferry) && inside(borderOf('sf'), ...p39), JSON.stringify([ferry, p39]));
check('[frame] the borders are the walks\' own: SF Tour.js BORDER, Norfolk frame.js WALK', JSON.stringify(borderOf('sf')) === JSON.stringify({ minX: -2700, maxX: 60, minZ: -600, maxZ: 40 }) && JSON.stringify(borderOf('norfolk')) === JSON.stringify({ minX: -430, maxX: 430, minZ: -430, maxZ: 430 }));

// ---------------------------------------------------------------- the backlog file
{
  const file = path.join(folder('backlog'), 'future-perimeter.jsonl');
  const b = new FutureBacklog(file, 'sf');
  const t0 = Date.UTC(2026, 11, 25, 5);
  const a1 = b.note(lyon, { who: 'aaaa', platform: 'x', time: t0, text: 'Lyon Street Steps' });
  const a2 = b.note(landmarkIn('lyon st steps please', 'sf'), { who: 'bbbb', platform: 'youtube', time: t0 + 60000, text: 'lyon st steps please' });
  const again = new FutureBacklog(file, 'sf');
  const e = again.entries[0];
  check('[backlog] a new place is one line, and asking again counts up on the same line', a1.added && !a2.added && again.entries.length === 1 && e.count === 2, JSON.stringify(again.entries));
  check('[backlog] the line has the place, lat/lng, game x/z, platform, hashed viewer, first/last seen and count',
    e.place === 'Lyon Street Steps' && e.lat === 37.8024 && e.lng === -122.4477 && Number.isFinite(e.x) && Number.isFinite(e.z) && e.platform === 'x' && e.viewer === 'aaaa' && e.viewers.length === 2 && e.count === 2 && e.firstSeen === new Date(t0).toISOString() && e.lastSeen === new Date(t0 + 60000).toISOString() && e.platforms.x === 1 && e.platforms.youtube === 1,
    JSON.stringify(e));
}

// ---------------------------------------------------------------- through the service
{
  const state = folder('svc');
  const svc = new Service({ ask: standIn(), state, out: [folder('svc-out')], fresh: true, built: {} });
  let t = Date.UTC(2026, 11, 25, 6);
  const hear = (user, text, platform = 'youtube') => svc.hear({ user, text, platform, time: (t += 120000) });
  const r1 = await hear('evan j', 'Add the Lyon Street Steps', 'x');
  const r2 = await hear('someone', 'Can you do the Lyon Street Steps in Pacific Heights?', 'twitch');
  const r3 = await hear('third', 'add seagulls at Pier 7');
  await svc.settled();
  const saved = lines(path.join(state, 'future-perimeter.jsonl'));
  check('[service] a request for Lyon Street Steps is saved for later, not put on the board or Matt\'s list', r1.type === 'future' && saved.length === 1 && saved[0].place === 'Lyon Street Steps' && !svc.board.open.some((i) => /lyon/i.test(i.title)) && !svc.review.some((w) => /lyon/i.test(w.text ?? '')), `${r1.type} ${JSON.stringify(saved)}`);
  check('[service] asked again, even as a question from another platform, it counts up', r2.type === 'future' && saved[0].count === 2 && saved[0].platforms.x === 1 && saved[0].platforms.twitch === 1, JSON.stringify(saved[0]));
  check('[service] the saved viewer is a hash, not the name', saved[0].viewer && !JSON.stringify(saved).includes('evan'), JSON.stringify(saved[0].viewers));
  check('[service] an idea inside the border still goes on the board as before', r3.type === 'accept', `${r3.type}: ${r3.why ?? ''}`);
  const drafts = lines(path.join(state, 'reply-drafts.jsonl'));
  check('[replier] drafts are written, marked dry-run and never sent', drafts.length >= 2 && drafts.every((d) => d.dryRun === true && d.sent === false), JSON.stringify(drafts));
  check('[replier] the out-of-border draft says it is saved for when the map expands', drafts.some((d) => d.kind === 'future' && d.text === "Saved! Lyon Street Steps is outside the current map, so it's queued for when the map expands that way."), JSON.stringify(drafts.map((d) => d.text)));
  check('[replier] the in-border draft says the idea is queued for the next vote', drafts.some((d) => d.kind === 'queued' && /queued for the next vote/.test(d.text)), JSON.stringify(drafts.map((d) => [d.kind, d.text])));
  check('[replier] no draft names the tool, an address or a handle', drafts.every((d) => safeReply(d.text) === ''));
  svc.clear?.();
}

// ---------------------------------------------------------------- replier wording and cooldowns
{
  check('[replier] every draft is at most 140 characters, even with a long idea', draft('future', { place: 'Lyon Street Steps' }).length <= 140 && new Replier({ file: path.join(folder('long'), 'd.jsonl') }).offer('queued', { who: 'a', idea: 'x'.repeat(300), time: 1e12 })?.text.length <= REPLY.most);
  check('[replier] wording that names the tool, an address or a handle is refused', safeReply('Codex will build it') !== '' && safeReply('at 201 Spear') !== '' && safeReply('One Market Plaza') !== '' && safeReply('thanks @someone') !== '' && safeReply('Thanks! Queued.') === '');
  const file = path.join(folder('cool'), 'reply-drafts.jsonl');
  const rp = new Replier({ file, settings: { viewer: 600, global: 45 } });
  const t = 1e12;
  const a = rp.offer('queued', { who: 'a', idea: 'gulls', time: t });
  const b = rp.offer('queued', { who: 'b', idea: 'gulls', time: t + 10000 });
  const c = rp.offer('queued', { who: 'b', idea: 'gulls', time: t + 60000 });
  const d = rp.offer('queued', { who: 'a', idea: 'gulls', time: t + 120000 });
  const e = rp.offer('queued', { who: 'a', idea: 'gulls', time: t + 800000 });
  check('[replier] the whole chat gets at most one reply per global cooldown', a?.drafted && b === null);
  check('[replier] another viewer is answered once the global cooldown has passed', c?.drafted === true);
  check('[replier] the same viewer is not answered again within the per-viewer cooldown', d === null);
  check('[replier] and is answered again after it', e?.drafted === true);
  check('[replier] only the drafted replies are logged', lines(file).length === 3);
}

// ---------------------------------------------------------------- unlock
{
  const entries = [
    { city: 'sf', place: 'Lyon Street Steps', lat: 37.8024, lng: -122.4477, status: 'waiting', count: 1 },
    { city: 'sf', place: 'Painted Ladies', lat: 37.7763, lng: -122.4328, status: 'waiting', count: 1 },
    { city: 'norfolk', place: 'Town Point Park', lat: 36.8447, lng: -76.2905, status: 'waiting', count: 1 },
  ];
  const now = releasable(entries, 'sf');
  check('[unlock] with the current SF border, nothing outside it is released', now.ready.length === 0, JSON.stringify(now.ready.map((e) => e.place)));
  const bigger = { minX: -5000, maxX: 60, minZ: -600, maxZ: 3000 };
  const later = releasable(entries, 'sf', bigger);
  check('[unlock] once the border reaches a spot, its request is ready, and only that city\'s', later.ready.some((e) => e.place === 'Lyon Street Steps') && !later.ready.some((e) => e.city === 'norfolk'), JSON.stringify(later.ready.map((e) => e.place)));
  const held = releasable(entries, 'sf', bigger, (e) => (e.place === 'Lyon Street Steps' ? 'held' : ''));
  check('[unlock] one that fails the privacy check is held back', !held.ready.some((e) => e.place === 'Lyon Street Steps') && held.blocked.length === 1);

  // The command itself, on a copy of a repo layout in the temporary folder.
  const repo = folder('repo');
  for (const d of ['scripts', 'server/chat', 'src/stream', 'var/chat', 'var/queue']) mkdirSync(path.join(repo, d), { recursive: true });
  for (const f of ['scripts/future-perimeter.mjs', 'server/chat/future.mjs', 'src/stream/Discreet.js']) copyFileSync(path.join(ROOT, f), path.join(repo, f));
  const fut = path.join(repo, 'var/chat/future-perimeter.jsonl');
  writeFileSync(fut, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
  writeFileSync(path.join(repo, 'var/queue/next.json'), JSON.stringify({ city: 'sf', counter: 1, items: [], history: [] }));
  const run = (...a) => spawnSync(process.execPath, [path.join(repo, 'scripts/future-perimeter.mjs'), ...a], { encoding: 'utf8' });
  const look = run('unlock', '--city=sf');
  check('[unlock] the command, as a look, releases nothing', look.status === 0 && /0 waiting/.test(look.stdout) && lines(fut).every((e) => e.status === 'waiting'), look.stdout + look.stderr);
  const wide = run('unlock', '--city=sf', '--border=-5000,60,-600,3000');
  check('[unlock] given a wider box, it says what would be released and still changes nothing', /Lyon Street Steps/.test(wide.stdout) && lines(fut).every((e) => e.status === 'waiting'), wide.stdout + wide.stderr);
  const apply = run('unlock', '--city=sf', '--border=-5000,60,-600,3000', '--apply');
  const after = lines(fut);
  const q = JSON.parse(readFileSync(path.join(repo, 'var/queue/next.json'), 'utf8'));
  check('[unlock] with --apply, the reached requests are marked released and put on the build queue', apply.status === 0 && after.find((e) => e.place === 'Lyon Street Steps').status === 'released' && after.find((e) => e.place === 'Town Point Park').status === 'waiting' && q.items.some((i) => /Lyon Street Steps/.test(i.title) && i.source === 'chat-future'), apply.stdout + apply.stderr + JSON.stringify(q.items));
}

// ---------------------------------------------------------------- YouTube: one city on a channel with two live streams
{
  const lockup = (vid, title, live) => `{"lockupViewModel":{"contentImage":{"thumbnailViewModel":{"image":{"sources":[{"url":"https://i.ytimg.com/vi/${vid}/hq720.jpg"}]}}},"overlays":[${live ? '{"thumbnailBadgeViewModel":{"badgeStyle":"THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE"}}' : ''}],"metadata":{"title":{"content":"${title}"}}}}`;
  const page = `<script>var ytInitialData = {"contents":[${lockup('EwejLpaRQ2w', '24/7 AI Building a GTA-Style Open-World San Francisco', true)},${lockup('KLQltZjs9zM', '24/7 AI Building a GTA-Style Open-World Norfolk', true)},${lockup('8wir1dMh0BM', '24/7 AI Building a GTA-Style Open-World Norfolk', false)}]}</script>`;
  check('[youtube] the Norfolk live stream is picked by its title, not the ended one', liveForCity(page, 'norfolk').video === 'KLQltZjs9zM');
  check('[youtube] and the SF one for SF', liveForCity(page, 'sf').video === 'EwejLpaRQ2w');
  const n = new YouTubeSource({ channel: '@mattmiller_ai:norfolk' });
  const v = new YouTubeSource({ channel: 'video:KLQltZjs9zM' });
  const h = new YouTubeSource({ channel: '@mattmiller_ai' });
  check('[youtube] @handle:norfolk reads the streams page, video:ID one video, and a plain handle is as before', n.configured && n.city === 'norfolk' && n.path === '/@mattmiller_ai/streams' && v.configured && v.video_ === 'KLQltZjs9zM' && h.path === '/@mattmiller_ai/live' && !h.city);
}

rmSync(tmp, { recursive: true, force: true });
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
