#!/usr/bin/env node
/**
 * The chat service for the stream (server/chat/), run from the command line.
 *
 *   node scripts/stream-chat.mjs                 the fake chat, once through
 *   node scripts/stream-chat.mjs --loop --crowd=14 --round-every=45 --round-length=60
 *   node scripts/stream-chat.mjs --source=twitch --channel=NAME --round-every=7200 --round-length=7200
 *
 *   --source=twitch     a Twitch channel's real chat, read as an anonymous visitor: no account, no
 *                       token, and nothing is ever said in it. Needs --channel
 *   --channel=NAME      which channel
 *   --feed=FILE         the fake chat to replay (default server/chat/samples/demo.jsonl)
 *   --speed=N           N times as fast
 *   --loop              over again when it ends
 *   --crowd=N           N made-up viewers vote in each round
 *   --flood=N           instead of the file: a made-up busy chat, N messages a second (a load test)
 *   --viewers=N         from this many made-up people                 (default 1500)
 *   --idea-every=S      seconds before another idea from one person is counted   (default 120)
 *   --round-every=S     seconds between rounds        (default 300)
 *   --round-length=S    seconds a round is open       (default 90)
 *   --cap=N             most auto-builds a day        (default 3)
 *   --fresh             forget the board and start again
 *   --for=S             stop after S seconds
 *   --clear             take the page's files away on the way out
 *
 * It needs the decision model answering at JEV_URL (server/chat/config.mjs); `scripts/jev-local.sh
 * serve` runs one on this machine. Without it nothing is accepted: everything waits for Matt.
 *
 * It connects to nothing else but, with --source=twitch, Twitch's chat, which it only reads.
 * Nothing is sent to Twitch's chat, to Codex or anywhere.
 */
import { JEV, PATHS, VOTE, AUTO, FILES, RATE } from '../server/chat/config.mjs';
import { health } from '../server/chat/jev.mjs';
import { Service } from '../server/chat/service.mjs';
import { FakeFeed, Flood, TwitchSource, NotConfigured } from '../server/chat/sources.mjs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
    if (!m) {
      console.error(`Not understood: ${a}`);
      process.exit(2);
    }
    return [m[1], m[2] ?? true];
  }),
);
const num = (name, otherwise) => (Number.isFinite(Number(args[name])) && args[name] !== true && args[name] !== undefined ? Number(args[name]) : otherwise);
const stamp = () => new Date().toTimeString().slice(0, 8);
const say = (line) => console.log(`${stamp()}  ${line}`);

let source;
if (args.source === 'twitch') {
  source = new TwitchSource({ channel: typeof args.channel === 'string' ? args.channel : '', log: say });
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
  fresh: !!args.fresh,
  say,
});
service.onRound = (round) => source.round(round);
if (service.builder.paused) say(`auto-building is PAUSED (${path.join(PATHS.state, FILES.pause)} is there)`);

try {
  source.start((message) => {
    service.hear(message).then(
      (done) => {
        if (done.type === 'vote' || done.type === 'ignore' || done.type === 'rate' || done.type === 'shed' || done.type === 'again') return;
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
say(`listening to ${source instanceof TwitchSource ? `Twitch chat, #${source.channel} (read-only)` : source.constructor.name}; a round every ${service.rounds.settings.every} s, open ${service.rounds.settings.length} s`);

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
