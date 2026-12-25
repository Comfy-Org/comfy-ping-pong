/**
 * A dry-run chat replier. It writes the reply it WOULD post to var/chat/reply-drafts.jsonl and never
 * sends anything anywhere: there is no network code in this file, and `sent` is always false.
 *
 *   draft(kind, { place, idea })  the wording for one kind of reply
 *   safeReply(text)               '' if the wording may be shown, or why not
 *   Replier                       cooldowns (per viewer, and for the whole chat), and the log
 *
 * Kinds:
 *   queued   an idea went on the board for the next vote
 *   backed   one more for an idea already on the board
 *   future   a request for a place outside the current map, saved for when the map expands
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export const REPLY = {
  /** Longest reply, so it fits X's chat too. */
  most: 140,
  /** Seconds before the same viewer gets another reply. */
  viewer: 600,
  /** Seconds between any two replies in the whole chat. */
  global: 45,
};

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function draft(kind, { place = '', idea = '' } = {}) {
  const p = clean(place);
  const i = clean(idea);
  if (kind === 'future') return p ? `Saved! ${p} is outside the current map, so it's queued for when the map expands that way.` : `Saved! That's outside the current map, so it's queued for when the map expands that way.`;
  if (kind === 'backed') return i ? `Thanks! Another vote for "${i}", which is already in the running for the next vote.` : `Thanks! That's already in the running for the next vote.`;
  if (kind === 'queued') return i ? `Thanks! "${i}" is queued for the next vote. Vote with !1 !2 !3 when the vote opens.` : `Thanks! Your idea is queued for the next vote.`;
  return '';
}

/** Words that must never be in a reply shown to viewers. */
const FORBIDDEN = [
  [/\bcodex\b/i, 'names the tool'],
  [/\b(?:openai|chatgpt|gpt|claude|grok)\b/i, 'names a tool or model'],
  [/\b201\b/, 'has the building number'],
  [/\bone\s+market\b/i, 'has the plaza named for its address'],
  [/\b\d{1,5}\s+(?:[a-z]+\s+)?(?:st|street|ave|avenue|blvd|boulevard)\b/i, 'has a door number'],
  [/https?:|www\./i, 'has a link'],
  [/@\w+/, 'has a handle'],
];

export function safeReply(text) {
  const s = String(text ?? '');
  if (!s.trim()) return 'empty';
  if (s.length > REPLY.most) return `longer than ${REPLY.most} characters`;
  for (const [re, why] of FORBIDDEN) if (re.test(s)) return why;
  return '';
}

/** Shorten a name put into a reply so the whole reply fits. */
function fit(kind, fields) {
  let text = draft(kind, fields);
  if (text.length <= REPLY.most) return text;
  const cut = { ...fields };
  if (cut.idea) cut.idea = clean(cut.idea).slice(0, Math.max(8, clean(cut.idea).length - (text.length - REPLY.most) - 1)).trim() + '…';
  text = draft(kind, cut);
  return text.length <= REPLY.most ? text : draft(kind, { place: fields.place });
}

export class Replier {
  /**
   * `file`: where drafts are written. `settings`: REPLY. Nothing is sent.
   */
  constructor({ file, settings = {}, now = Date.now } = {}) {
    this.file = file;
    this.settings = { ...REPLY, ...settings };
    this.now = now;
    this.last = -Infinity;
    this.viewers = new Map();
    this.counts = { drafted: 0, cooled: 0, unsafe: 0 };
  }

  /**
   * Draft a reply for one viewer. Returns the record written, or null if a cooldown or the safety
   * check held it back. Always dry-run: `sent: false`.
   */
  offer(kind, { who = '', platform = '', place = '', idea = '', time = this.now() } = {}) {
    const text = fit(kind, { place, idea });
    if (!text) return null;
    const why = safeReply(text);
    if (why) {
      this.counts.unsafe++;
      return this._write({ time, kind, platform, who, text, drafted: false, why });
    }
    const lastViewer = this.viewers.get(who) ?? -Infinity;
    if (time - this.last < this.settings.global * 1000 || time - lastViewer < this.settings.viewer * 1000) {
      this.counts.cooled++;
      return null;
    }
    this.last = time;
    this.viewers.set(who, time);
    if (this.viewers.size > 5000) for (const [k, t] of this.viewers) if (time - t > this.settings.viewer * 1000) this.viewers.delete(k);
    this.counts.drafted++;
    return this._write({ time, kind, platform, who, text, drafted: true });
  }

  _write(r) {
    const record = { time: new Date(r.time).toISOString(), kind: r.kind, platform: r.platform || '', viewer: r.who || '', text: r.text, drafted: r.drafted, ...(r.why ? { why: r.why } : {}), dryRun: true, sent: false };
    try {
      mkdirSync(path.dirname(this.file), { recursive: true });
      appendFileSync(this.file, JSON.stringify(record) + '\n');
    } catch {}
    return record;
  }
}
