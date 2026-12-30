#!/usr/bin/env node
/**
 * The chat service for the stream (server/chat/), run from the command line.
 *
 *   node scripts/stream-chat.mjs                 the fake chat, once through
 *   node scripts/stream-chat.mjs --loop --crowd=14 --round-every=45 --round-length=60
 *   node scripts/stream-chat.mjs --sources=twitch:NAME,youtube:@HANDLE --round-every=3600 --round-length=3600
 *   node scripts/stream-chat.mjs --sources=twitch:NAME,youtube:@HANDLE --probe
 *
 *   --source=WHERE      a real chat, read and only read: no account, no token, no key, and nothing is
 *                       ever said in it. As often as there are chats: every one of them goes the same
 *                       way (the same votes, ideas and filters), each person counted on their platform
 *                         twitch:NAME        a Twitch channel's chat, as an anonymous visitor
 *                         youtube:@HANDLE    a YouTube channel's live chat: whatever it's streaming
 *                                            now is found by itself, and found again if it restarts
 *   --sources=A,B       the same, several at once
 *   --source=twitch --channel=NAME     the older way of saying twitch:NAME
 *   --probe[=S]         only try the real chats for S seconds (20): connect, listen, say how each is
 *                       doing and how many messages came, and leave. Nothing is counted, kept or written
 *   --feed=FILE         the fake chat to replay (default server/chat/samples/demo.jsonl)
 *   --speed=N           N times as fast
 *   --loop              over again when it ends
 *   --crowd=N           N made-up viewers vote in each round
 *   --flood=N           instead of the file: a made-up busy chat, N messages a second (a load test)
 *   --viewers=N         from this many made-up people                 (default 1500)
 *   --idea-every=S      seconds before another idea from one person is counted   (default 120)
 *   --round-every=S     seconds between rounds        (default 300; on the stream, 3600: an hour)
 *   --round-length=S    seconds a round is open       (default 90; on the stream, 3600)
 *                       When a round is due: no ideas, and the next is a whole wait on; one idea, and
 *                       it's chat's pick with no vote; two, a vote between them; more, the top three
 *   --cap=N             most auto-builds a day        (default 3)
 *   --emote-cooldown=S  seconds after chat's "!dance" is taken before another is, whoever types it
 *                       (default 75: one for the whole chat at a time; typed sooner, it's ignored)
 *   --fresh             forget the board and start again
 *   --for=S             stop after S seconds
 *   --clear             take the page's files away on the way out
 *
 * It needs the decision model answering at JEV_URL (server/chat/config.mjs); `scripts/jev-local.sh
 * serve` runs one on this machine. Without it nothing is accepted: everything waits for Matt.
 *
 * It connects to nothing else but the chats it's given, which it only reads (Twitch's chat server;
 * YouTube's public pages and the public polling behind its chat box). Nothing is sent to any chat,
 * to Codex or anywhere.
 */
import { JEV, PATHS, VOTE, AUTO, FILES, RATE, EMOTE } from '../server/chat/config.mjs';
import { health } from '../server/chat/jev.mjs';
import { Service } from '../server/chat/service.mjs';
import { FakeFeed, Flood, NotConfigured } from '../server/chat/sources.mjs';
import { Many, PLATFORMS, open, wanted } from '../server/chat/platforms.mjs';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** These may be given more than once, and every one counts. */
const EACH = new Set(['source', 'sources']);
const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
  if (!m) {
    console.error(`Not understood: ${a}`);
    process.exit(2);
  }
  if (EACH.has(m[1])) (args[m[1]] ??= []).push(m[2] ?? '');
  else args[m[1]] = m[2] ?? true;
}
const num = (name, otherwise) => (Number.isFinite(Number(args[name])) && args[name] !== true && args[name] !== undefined ? Number(args[name]) : otherwise);
const stamp = () => new Date().toTimeString().slice(0, 8);
const say = (line) => console.log(`${stamp()}  ${line}`);

/** The real chats asked for, each a source of its own; none, and it's the fake chat. */
let real = [];
try {
/**
 * An untracked override for which chats this reader listens to: var/chat/sources-override.json, shaped
 * { "replaces": "<exact CLI --sources string>", "sources": ["twitch:mattmillerai", "x:norfolk"] }.
 * It is used only when the command line has exactly one --sources whose value is exactly "replaces", and no
 * --source or --channel. Any other command line, and no file, behaves exactly as before, so the chats a city's
 * reader listens to can be moved without changing its launchd settings.
 */
const SOURCES_OVERRIDE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'var', 'chat', 'sources-override.json');
function sourcesOverride() {
  if (!existsSync(SOURCES_OVERRIDE)) return null;
  try {
    const data = JSON.parse(readFileSync(SOURCES_OVERRIDE, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (typeof data.replaces !== 'string' || !Array.isArray(data.sources) || !data.sources.every((x) => typeof x === 'string')) return null;
    return data;
  } catch {
    return null;
  }
}
const override = sourcesOverride();
const cliSources = args.sources;
const useOverride = !!override && Array.isArray(cliSources) && cliSources.length === 1 && cliSources[0] === override.replaces && args.source === undefined && args.channel === undefined;
  real = wanted(useOverride ? { sources: [override.sources.join(',')] } : { source: args.source, sources: args.sources, channel: typeof args.channel === 'string' ? args.channel : '' }).map((which) => open(which, { log: say }));
  // (One asked for without what it needs, a channel, is said now: before the board is opened or anything's connected.)
  new Many(real).check();
} catch (e) {
  if (!(e instanceof NotConfigured)) throw e;
  console.error(e.message);
  process.exit(1);
}
const platform = (key) => PLATFORMS[key]?.name ?? key;

if (args.probe) {
  // Only a look: is each chat there to be read? No model, no board, nothing kept.
  if (!real.length) {
    console.error('--probe tries real chats: give it some (--sources=twitch:name,youtube:@handle)');
    process.exit(2);
  }
  const many = new Many(real, { log: say });
  const length = num('probe', 20);
  try {
    many.start(() => {});
  } catch (e) {
    if (!(e instanceof NotConfigured)) throw e;
    console.error(e.message);
    process.exit(1);
  }
  say(`trying ${many.name} for ${length} s: reading only, and nothing heard is kept, counted or written`);
  await new Promise((r) => setTimeout(r, length * 1000));
  for (const line of many.status()) say(line);
  say(`heard meanwhile: ${Object.entries(many.heard).map(([k, n]) => `${n} from ${platform(k)}`).join(', ') || 'nothing (nobody said anything)'}`);
  const ok = real.every((s) => s.reading);
  many.stop();
  process.exit(ok ? 0 : 1);
}

let source;
if (real.length) {
  source = new Many(real, { log: say });
} else if (num('flood', 0) > 0) {
  source = new Flood({ rate: num('flood', 20), viewers: num('viewers', 1500), crowd: num('crowd', 0) });
} else {
  source = new FakeFeed({ file: typeof args.feed === 'string' ? path.resolve(args.feed) : PATHS.feed, speed: num('speed', 1), loop: !!args.loop, crowd: num('crowd', 0) });
}

const model = await health();
if (model.ok) say(`decision model: ${model.model} at ${JEV.url}`);
else {
  say(`NO decision model at ${JEV.url}: nothing will be accepted, everything waits for Matt. (scripts/jev-local.sh serve)`);
  // (Started together at login, the model takes longer to be ready than this does. When it answers, say so.)
  const again = setInterval(async () => {
    const m = await health();
    if (!m.ok) return;
    clearInterval(again);
    say(`decision model: ${m.model} at ${JEV.url} (answering now)`);
  }, 5000);
  again.unref();
}

const service = new Service({
  vote: { ...VOTE, every: num('round-every', VOTE.every), length: num('round-length', VOTE.length) },
  cap: num('cap', AUTO.cap),
  rate: { ...RATE, within: num('idea-every', RATE.within) },
  emote: { ...EMOTE, cooldown: Math.max(0, num('emote-cooldown', EMOTE.cooldown)) },
  fresh: !!args.fresh,
  say,
});
service.onRound = (round) => source.round(round);
if (service.builder.paused) say(`auto-building is PAUSED (${path.join(PATHS.state, FILES.pause)} is there)`);

/** Which platforms something's come from yet: said once each, so the log shows a chat is getting through. */
const arrived = new Set();
try {
  source.start((message) => {
    if (message.platform && !arrived.has(message.platform)) {
      arrived.add(message.platform);
      say(`the first message from ${platform(message.platform)}'s chat is in: it goes the way all chat does (a vote, an idea, or the filters)`);
    }
    service.hear(message).then(
      (done) => {
        // (A command says its own line when it's taken, and nothing when it's too soon: service.mjs.)
        if (done.type === 'vote' || done.type === 'ignore' || done.type === 'rate' || done.type === 'shed' || done.type === 'again' || done.type === 'command') return;
        // (Nobody's name, and not what they typed: this may be on a screen too.)
        if (done.type === 'accept' && !done.merged) say(`new idea: ${done.idea.title}`);
        // (A busy chat is told in sums, below.)
        else if (!busy) say(done.type === 'accept' ? `another for: ${done.idea.title}` : `${done.type}: ${done.why ?? 'one person, too many at once'}`);
      },
      (e) => say(`a message couldn't be dealt with: ${e.message}`),
    );
  });
} catch (e) {
  if (!(e instanceof NotConfigured)) throw e;
  console.error(e.message);
  process.exit(1);
}
say(`listening to ${real.length ? source.name : source.constructor.name}; a round every ${service.rounds.settings.every} s, open ${service.rounds.settings.length} s; ${service.emote.commands.map((c) => `!${c}`).join(', ')} at most every ${service.emote.cooldown} s`);

const clock = setInterval(() => service.tick(), 500);
// With more than a couple of messages a second, a line every ten seconds says how it's going instead of a line a message.
let busy = num('flood', 0) > 2;
let before = { ...service.counts };
let lag = 0;
let beat = Date.now();
const pulse = setInterval(() => {
  // (How late this timer is, is how long something held everything else up.)
  lag = Math.max(lag, Date.now() - beat - 100);
  beat = Date.now();
}, 100);
const sums = setInterval(() => {
  const c = service.counts;
  const d = (k) => c[k] - before[k];
  busy = d('heard') > 20;
  if (busy) {
    const top = service.board.top(3).map((i) => `${i.summary} ×${i.count}`).join(' | ');
    say(`${(d('heard') / 10).toFixed(1)}/s: ${d('accepted')} ideas counted, ${d('dropped') + d('ignored')} filtered, ${d('limited') + d('flooded')} not read (one person, too soon), ${d('shed')} let go unread, ${d('asked')} put to the model; ${service.waiting} waiting; ${service.board.open.length} ideas open; held up ${lag} ms at most${top ? `; ${top}` : ''}`);
  }
  before = { ...c };
  lag = 0;
}, 10000);
// How each real chat is doing, and what's come through from it: a minute in, then every quarter of an hour. (Counts only.)
const report = () => {
  const through = Object.entries(service.from).map(([k, f]) => `${platform(k)} ${f.heard} heard, ${f.votes} vote${f.votes === 1 ? '' : 's'}, ${f.ideas} idea${f.ideas === 1 ? '' : 's'}`);
  say(`reading: ${source.status().join('; ')}. Through the pipeline: ${through.join('; ') || 'nothing yet'}`);
};
const reports = real.length ? [setTimeout(report, 60e3), setInterval(report, 900e3)] : [];
let last = '';
const tally = setInterval(() => {
  const r = service.rounds.round;
  if (r?.state !== 'open') return;
  const line = r.options.map((o) => `!${o.n} ${o.votes}`).join('  ');
  if (line !== last) say(`round ${r.id}: ${(last = line)}`);
}, 5000);

async function leave() {
  clearInterval(clock);
  clearInterval(tally);
  clearInterval(sums);
  clearInterval(pulse);
  for (const t of reports) clearTimeout(t);
  source.stop();
  await service.settled();
  service.write();
  if (args.clear) service.clear();
  const c = service.counts;
  say(`done: ${c.heard} heard, ${c.votes} votes, ${c.accepted} ideas counted (${c.merged} for an idea that was there), ${c.dropped} dropped, ${c.ignored} ignored, ${c.review} for Matt, ${c.flooded + c.limited} not read (one person, too soon), ${c.shed} let go unread, ${c.asked} put to the model`);
  process.exit(0);
}
if (num('for', 0) > 0) setTimeout(leave, num('for', 0) * 1000);
process.on('SIGINT', leave);
process.on('SIGTERM', leave);
