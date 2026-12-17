#!/usr/bin/env node
/**
 * The chat service for the stream (server/chat/), run from the command line.
 *
 *   node scripts/stream-chat.mjs                 the fake chat, once through
 *   node scripts/stream-chat.mjs --loop --crowd=14 --round-every=45 --round-length=60
 *
 *   --feed=FILE         the fake chat to replay (default server/chat/samples/demo.jsonl)
 *   --speed=N           N times as fast
 *   --loop              over again when it ends
 *   --crowd=N           N made-up viewers vote in each round
 *   --round-every=S     seconds between rounds        (default 300)
 *   --round-length=S    seconds a round is open       (default 90)
 *   --cap=N             most auto-builds a day        (default 3)
 *   --fresh             forget the board and start again
 *   --for=S             stop after S seconds
 *   --clear             take the page's files away on the way out
 *   --source=twitch     refuses: Twitch isn't set up here, and nothing connects
 *
 * It needs the decision model answering at JEV_URL (server/chat/config.mjs); `scripts/jev-local.sh
 * serve` runs one on this machine. Without it nothing is accepted: everything waits for Matt.
 *
 * It connects to nothing else. Nothing is sent to Twitch, to Codex or anywhere.
 */
import { JEV, PATHS, VOTE, AUTO, FILES } from '../server/chat/config.mjs';
import { health } from '../server/chat/jev.mjs';
import { Service } from '../server/chat/service.mjs';
import { FakeFeed, TwitchSource, NotConfigured } from '../server/chat/sources.mjs';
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
  source = new TwitchSource();
} else {
  source = new FakeFeed({ file: typeof args.feed === 'string' ? path.resolve(args.feed) : PATHS.feed, speed: num('speed', 1), loop: !!args.loop, crowd: num('crowd', 0) });
}

const model = await health();
if (model.ok) say(`decision model: ${model.model} at ${JEV.url}`);
else say(`NO decision model at ${JEV.url}: nothing will be accepted, everything waits for Matt. (scripts/jev-local.sh serve)`);

const service = new Service({
  vote: { ...VOTE, every: num('round-every', VOTE.every), length: num('round-length', VOTE.length) },
  cap: num('cap', AUTO.cap),
  fresh: !!args.fresh,
  say,
});
service.onRound = (round) => source.round(round);
if (service.builder.paused) say(`auto-building is PAUSED (${path.join(PATHS.state, FILES.pause)} is there)`);

try {
  source.start((message) => {
    service.hear(message).then(
      (done) => {
        if (done.type === 'vote' || done.type === 'ignore') return;
        // (Nobody's name, and not what they typed: this may be on a screen too.)
        if (done.type === 'accept') say(`${done.merged ? 'another for' : 'new idea'}: ${done.idea.title}`);
        else say(`${done.type}: ${done.why ?? 'one person, too many at once'}`);
      },
      (e) => say(`a message couldn't be dealt with: ${e.message}`),
    );
  });
} catch (e) {
  if (!(e instanceof NotConfigured)) throw e;
  console.error(e.message);
  process.exit(1);
}
say(`listening to ${source.constructor.name}; a round every ${service.rounds.settings.every} s, open ${service.rounds.settings.length} s`);

const clock = setInterval(() => service.tick(), 500);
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
  source.stop();
  await service.settled();
  service.write();
  if (args.clear) service.clear();
  const c = service.counts;
  say(`done: ${c.heard} heard, ${c.votes} votes, ${c.accepted} accepted (${c.merged} merged), ${c.dropped} dropped, ${c.review} for Matt, ${c.ignored} ignored`);
  process.exit(0);
}
if (num('for', 0) > 0) setTimeout(leave, num('for', 0) * 1000);
process.on('SIGINT', leave);
process.on('SIGTERM', leave);
