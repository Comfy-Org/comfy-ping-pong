/**
 * The chat service's settings, all in one place (scripts/stream-chat.mjs runs it; README: "Chat
 * suggestions and votes").
 *
 * It is local only. There is a fake chat (a file of sample messages, replayed) and a Twitch reader
 * that is a stub with nothing to connect with; no credentials are read or kept anywhere here, and
 * nothing is sent to Codex or to any other site. The one thing it talks to is the decision model,
 * and that is on this machine.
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

/** A round of voting: how often (s), how long it's open (s), how many ideas are in it, and how long its result stays up (s). */
export const VOTE = {
  every: env('CHAT_ROUND_EVERY', 300),
  length: env('CHAT_ROUND_LENGTH', 90),
  options: 3,
  result: env('CHAT_ROUND_RESULT', 20),
  /** Fewer open ideas than this, and there's nothing to vote between. */
  least: 2,
};

/** Building a winner without asking: at most this many a day, and not at all while the pause file is there. */
export const AUTO = {
  cap: env('CHAT_AUTOBUILD_CAP', 3),
};

/** One person can't fill the board: at most this many suggestions are read from them in this long (s). */
export const FLOOD = { most: 4, within: 120 };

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
