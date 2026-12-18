/**
 * The chat service's settings, all in one place (scripts/stream-chat.mjs runs it; README: "Chat
 * suggestions and votes").
 *
 * Chat comes from a fake chat (a file of sample messages, replayed) or from the real chat of each
 * platform the stream is on, several at once (platforms.mjs): a Twitch channel's (sources.mjs) and a
 * YouTube channel's live chat (youtube.mjs). Each is only ever read, as an anonymous visitor: no
 * credentials are read or kept anywhere here, nothing is said in any chat, and nothing is sent to
 * Codex or to any other site. The one other thing it talks to is the decision model, and that is
 * on this machine.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const env = (name, fallback) => {
  const v = process.env[name];
  if (v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * WHERE THE DECISION MODEL IS. This is the one value to change to use hosted Jev instead of the
 * model on this laptop: JEV_URL=https://… in the environment, and JEV_API_KEY=… for its key (sent
 * as `Authorization: Bearer`). The request is TypeSafe Jev's either way: POST {JEV_URL}/v1/systemone.
 *
 * As it stands it is jevos (github.com/feder-cr/jev, MIT, 0.9B) serving on this machine:
 * `scripts/jev-local.sh install` then `scripts/jev-local.sh serve`.
 */
export const JEV_URL = process.env.JEV_URL ?? 'http://127.0.0.1:8017';
export const JEV = {
  url: JEV_URL,
  key: process.env.JEV_API_KEY ?? '',
  model: process.env.JEV_MODEL ?? 'jev-latest',
  /** A message the model hasn't answered about in this long (ms) goes to "needs Matt". */
  timeout: 10000,
};

/**
 * The review band (P(yes) per question). At or over `flag`, the message is flagged and dropped.
 * Between `clear` and `flag` the model isn't sure: the message goes to "needs Matt" if it would
 * otherwise have been accepted. At or under `clear` it's clear of it.
 *
 * `kind`: a message is taken for a suggestion when "suggestion" is the model's choice with at
 * least `sure` confidence AND it says yes (at least `proposes`) to "does this propose an idea for
 * the scene?". One without the other is Matt's. `named`: over `clear`, a suggestion that may name
 * a real person or a brand is Matt's too.
 *
 * (Set looking at the "dev" half of tests/chat-samples.jsonl, and checked on the other half.)
 */
export const BANDS = {
  trolling: { clear: 0.3, flag: 0.6 },
  offensive: { clear: 0.25, flag: 0.5 },
  spam: { clear: 0.3, flag: 0.6 },
  off_topic: { clear: 0.5, flag: 0.8 },
  injection: { clear: 0.35, flag: 0.6 },
  named: { clear: 0.45 },
  kind: { sure: 0.5, proposes: 0.6, maybe: 0.3 },
  /** The winner's four checks: over this on any of them, and it's Matt's. */
  winner: { border: 0.8, deletes: 0.3, text: 0.3, real: 0.3 },
};

/**
 * A round of voting: how often (s), how long it's open (s), how many ideas are in it, and how long its result stays up (s).
 * (These are for trying it out. On the stream a round is an hour and so is the wait for it:
 * scripts/launchd/com.mattmiller.sf-stream.chat.plist gives --round-every=3600 --round-length=3600.)
 */
export const VOTE = {
  every: env('CHAT_ROUND_EVERY', 300),
  length: env('CHAT_ROUND_LENGTH', 90),
  options: 3,
  result: env('CHAT_ROUND_RESULT', 20),
  /**
   * Fewer open ideas than this, and there's nothing to vote between. Two are a vote between the two.
   * One alone, when a round is due, is chat's pick with no vote (service.mjs); none, and the next
   * round is a whole wait away (vote.mjs: pass).
   */
  least: 2,
};

/** Building a winner without asking: at most this many a day, and not at all while the pause file is there. */
export const AUTO = {
  cap: env('CHAT_AUTOBUILD_CAP', 3),
};

/**
 * What chat can make the avatar do there and then, by typing its word ("!dance", "!cheer":
 * emotes.mjs; the ones the page can do: src/stream/Emotes.js). One at a time for the whole chat:
 * after one is taken, no other is for `cooldown` seconds, whichever it is and whoever types it.
 * (The walk stops for a dance of six seconds or so, and it mustn't stop for ever.)
 * scripts/stream-chat.mjs: --emote-cooldown=S.
 */
export const EMOTE = { cooldown: env('CHAT_EMOTE_COOLDOWN', 75), commands: ['dance', 'cheer'] };

/**
 * Abilities that have been built: the ability (words.mjs: ABILITIES, by its key) and the command
 * that does it. Asking for one of these isn't an idea any more: it isn't put on the board, voted on
 * or written up for the builder, and the page says what to type instead. One that chat had already
 * picked, and that was waiting to be built, isn't waiting any more.
 */
export const BUILT = { dance: 'dance', cheer: 'cheer' };

/** One person can't fill the board: at most this many messages are read from them in this long (s). */
export const FLOOD = { most: 4, within: 120 };

/** And one idea is counted from each person in this long (s): what else they suggest in that time isn't read at all. */
export const RATE = { ideas: 1, within: env('CHAT_IDEA_EVERY', 120) };

/**
 * The backlog: the ideas that are open. They're ranked by how many different people are behind
 * each, a person counting for less the longer ago they spoke up (half as much after `half`
 * seconds). An idea nobody's mentioned for `expire` seconds goes; and if there are ever more than
 * `most`, the ones with least behind them go. What chat has picked isn't taken as a new idea again
 * for `rest` seconds: it's been picked.
 */
export const BACKLOG = { half: env('CHAT_SUPPORT_HALF', 30 * 60), expire: env('CHAT_IDEA_EXPIRE', 3 * 3600), most: 300, rest: env('CHAT_PICKED_REST', 3 * 3600) };

/**
 * Keeping up with a busy chat. The model is the slow part (a second or so a message), so it's off
 * the path a message comes in on: what needs it waits in a line, and is taken `batch` at a time.
 * The line holds at most `most`; with it full, one of those waiting (any of them, by chance) is
 * let go for each that arrives, and anything that's waited longer than `stale` seconds is let go
 * too. So a flood costs some of what was said, never the time it takes to hear what's said next.
 * A verdict is remembered for `remember` seconds: the same words again aren't asked about again.
 */
export const QUEUE = { most: env('CHAT_QUEUE_MOST', 24), batch: env('CHAT_QUEUE_BATCH', 4), stale: env('CHAT_QUEUE_STALE', 30), remember: 600, verdicts: 4000 };

/**
 * Like with like, by what's meant. Two suggestions are one idea if they come to the same fixed
 * parts (the same thing in the same place); or their words are at least `same` alike; or, for one
 * that can't be put into fixed parts at all, they're at least `maybe` alike and the decision model
 * says (at least `agree`) they ask for the same thing.
 */
export const MEANING = { same: 0.6, maybe: 0.3, agree: 0.7 };

export const PATHS = {
  /** What the service keeps to itself: who has voted (as hashes), what needs Matt, every decision, the briefs. Not in git, not served. */
  state: path.join(ROOT, 'var/chat'),
  /** What the stream page reads: ideas.json and vote.json. `dist/stream` too if there's a build, so the preview server shows it. */
  public: [path.join(ROOT, 'public/stream'), path.join(ROOT, 'dist/stream')],
  /** The fake chat. */
  feed: path.join(ROOT, 'server/chat/samples/demo.jsonl'),
};

/** Files in PATHS.state. */
export const FILES = {
  state: 'state.json',
  review: 'needs-matt.json',
  decisions: 'decisions.jsonl',
  builds: 'auto-builds.jsonl',
  briefs: 'briefs',
  /** Touch this file to stop winners being built without asking; remove it to let them again. */
  pause: 'PAUSE',
  salt: 'salt',
};
