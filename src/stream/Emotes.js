/**
 * What chat can make the avatar do, there and then, and what the page says back to chat. (The
 * stream never says anything in a chat: what it has to say, it says on the screen.)
 *
 *   "!dance"   typed in chat, the walker stops where it is, turns to the camera and dances for a few
 *   "!cheer"   seconds (or throws its arms up and jumps), with a line over the walk that says chat
 *              did it; then the walk goes on. One for the whole chat at a time, whichever it is:
 *              the chat service (server/chat/emotes.mjs) takes one and then no other for a while,
 *              and tells the page with a record in /stream/ideas.json:
 *
 *                  "action": { "id": "dance-…", "cmd": "dance", "at": "…", "cooldownUntil": "…" }
 *
 *              A command's word and two times: nobody's name, and nothing anybody typed. The page
 *              does one when its id is one it hasn't seen and it's news (EMOTE.fresh); stream/Stream.js
 *              has the walker do it. To see it without any chat: &emote=dance in the address.
 *
 *   a line     in the panel when the service takes note of something (`acks` in the same file): an
 *              idea's in the running for the next vote, or it's one more for one that is; somebody's
 *              asked for what's been built already ("Already built. Type !dance in chat!"); something
 *              chat picked is live. Its words are fixed ones here, with at most the service's own
 *              summary of an idea, which is checked twice like every other line the stream shows
 *              (stream/Queue.js: line) and left out if it doesn't pass.
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { line } from './Queue.js';

/**
 * The emotes: the ones that are seen to work on the walker, out on the walk. (The models have no
 * clip of a wave; the table's own cheers need the table and a racket.) `clip`: the model's clip
 * that's played (characters/Character.js: emote; every character has it), over and over for
 * `seconds`. `does`: what the avatar does, for a line that says so. `title`, `summary`: what the
 * chat service called it while it was only an idea (server/chat/words.mjs), which is how something
 * asking to have it built is known for what's built already. `words`: the same, in what anyone
 * might write of the avatar.
 */
export const EMOTES = Object.freeze({
  dance: Object.freeze({ cmd: 'dance', say: '!dance', clip: 'win_floss', seconds: 6, does: 'dances', title: 'Teach the avatar to dance', summary: 'Avatar dance', words: /\b(?:danc(?:e|es|ed|ing|er|ers)|boogie|moon ?walk\w*|floss\w*)\b/i }),
  cheer: Object.freeze({ cmd: 'cheer', say: '!cheer', clip: 'win_victory_jump', seconds: 4.8, does: 'cheers', title: 'Add a cheer emote', summary: 'Cheer emote', words: /\b(?:cheer(?:s|ed|ing)?|celebrat\w*|fist ?pump\w*)\b/i }),
});

/**
 * `fresh`: an action older than this when it's read (s, by the service's own clock) is old news,
 * and isn't done. `wait`: one that can't be done at the moment (the screen's taken up with
 * something else) is done when it can be, if that's within this long (s); after that it's let go.
 * `turn`: how long the walker has to come round to the camera before the clip starts (s). `again`:
 * with &emote=… in the address, how long after one before the next (s). `said`: what the line over
 * the walk says before the command's word.
 */
export const EMOTE = Object.freeze({ fresh: 30, wait: 25, turn: 0.9, again: 14, said: 'Chat triggered' });

/** The emote a word names ('dance', '!dance', 'DANCE'), or null. */
export function emoteOf(word) {
  const key = String(word ?? '').trim().replace(/^!/, '').toLowerCase();
  return Object.hasOwn(EMOTES, key) ? EMOTES[key] : null;
}

/** Words that are about the avatar: what it's called, or an emote of its. */
const ITS = /\b(?:avatar|emote|him|her|them|he|she|they)\b/i;

/**
 * The emote that some words about something to build are about, or null: it's built. The chat
 * service's own words for it ("Teach the avatar to dance", "Avatar dance"), or anything that says
 * it of the avatar ("teach him to dance"). Not a thing for the waterfront that happens to have the
 * word in it ("a dance floor at Pier 39").
 */
export function builtAs(text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  return Object.values(EMOTES).find((e) => t === e.title || t === e.summary || (e.words.test(t) && ITS.test(t))) ?? null;
}

const seconds = (a, b) => (Date.parse(a) - Date.parse(b)) / 1000;
const id = (v) => (typeof v === 'string' && /^[\w.:-]{1,48}$/.test(v) ? v : '');

/**
 * The service's record of the last thing chat made the avatar do, as the page takes it:
 * { id, cmd, age, cooldown } (how old it was when the file was written, and how long before chat
 * can do another, both s). null if there's none, or it isn't one the page knows how to do.
 */
export function readAction(file) {
  const a = file?.action;
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  const emote = typeof a.cmd === 'string' ? emoteOf(a.cmd) : null;
  const age = seconds(file.updated, a.at);
  if (!emote || !id(a.id) || !Number.isFinite(age)) return null;
  const cooldown = seconds(a.cooldownUntil, a.at);
  return { id: a.id, cmd: emote.cmd, age, cooldown: Number.isFinite(cooldown) ? Math.max(0, Math.min(3600, cooldown)) : 0 };
}

/** The commands the service says it takes, of those the page can do: ['dance']. (None, from a service that doesn't know of them.) */
export function readCommands(file) {
  const out = [];
  for (const c of Array.isArray(file?.commands) ? file.commands.slice(0, 12) : []) {
    const emote = emoteOf(typeof c === 'string' ? c : c?.cmd);
    if (emote && !out.includes(emote.cmd)) out.push(emote.cmd);
  }
  return out;
}

/** How long a line in the panel is up (s), how old one may be and still be said (s, by the service's clock), and how many wait their turn. */
export const ACK = Object.freeze({ show: 7, fade: 0.45, fresh: 40, waiting: 3, summary: 56 });

/** What each kind says over its words. */
export const ACK_SAYS = Object.freeze({ queued: 'Added to the next vote', backed: 'One more vote of support', built: 'Already built', live: "Now live · chat's pick" });

/** What to type for an emote, as a line: "Type !dance in chat!" */
export const typeIt = (emote) => `Type ${emote.say} in chat!`;

/**
 * The acknowledgements in the service's file, as the page may say them, oldest first:
 * [{ id, kind, tag, text, age }]. `tag` is the small line and `text` the one under it:
 *
 *   queued   "Added to the next vote" / the idea, in the service's own summary of it
 *   backed   "One more vote of support" / the same
 *   built    "Already built" / "Type !dance in chat!"
 *   live     "Now live · chat's pick" / the summary, and what to type if it's one of those
 *
 * A summary is the service's fixed words, and is still checked twice here (Queue.js: line: no
 * address, no number but a pier's, nothing of indoors). One that doesn't pass isn't rewritten: that
 * acknowledgement isn't said. Nor is one of a kind the page doesn't know, or that's old news.
 */
export function readAcks(file) {
  const out = [];
  const seen = new Set();
  for (const k of Array.isArray(file?.acks) ? file.acks.slice(-12) : []) {
    if (!k || typeof k !== 'object' || !Object.hasOwn(ACK_SAYS, k.kind) || !id(k.id) || seen.has(k.id)) continue;
    const age = seconds(file.updated, k.at);
    if (!Number.isFinite(age) || age < -5 || age > ACK.fresh) continue;
    const emote = typeof k.cmd === 'string' ? emoteOf(k.cmd) : null;
    const summary = typeof k.summary === 'string' ? line(k.summary, ACK.summary) : '';
    let text = '';
    if (k.kind === 'built') text = emote ? typeIt(emote) : '';
    else if (k.kind === 'live') text = summary ? (emote ? `${summary}. ${typeIt(emote)}` : summary) : '';
    // (An idea that's really something built already isn't said to be in the running: a service that didn't know would say so.)
    else text = summary && !builtAs(summary) ? summary : '';
    if (!text) continue;
    seen.add(k.id);
    out.push({ id: k.id, kind: k.kind, tag: ACK_SAYS[k.kind], text, age });
  }
  return out;
}
