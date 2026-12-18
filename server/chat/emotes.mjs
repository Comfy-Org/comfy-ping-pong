/**
 * What chat can make the avatar do there and then, by typing its word: "!dance".
 *
 *   command(text)   which command a message is ("!dance", "!Dance", "!dance please"), or ''
 *
 * It's the service that says when (service.mjs): ONE AT A TIME FOR THE WHOLE CHAT. After one is
 * taken, no other is for a while (config.mjs: EMOTE.cooldown), whoever types it: the walk stops for
 * a dance, and it mustn't stop for ever. One typed in that time is ignored; it isn't kept for later.
 * The page is told with a record of its own in the file it reads (ideas.json: `action`), which has
 * a command's word and two times in it, and nobody's name and nothing anybody typed. What the
 * avatar does with it is the page's (src/stream/Emotes.js, src/stream/Stream.js).
 *
 * An ability that's been built this way isn't an idea any more (config.mjs: BUILT): asking for it
 * ("teach him to dance") isn't put on the board, voted on or written up for the builder. The page
 * is told that too (ideas.json: `acks`), and says how to do it instead.
 *
 * Nothing here says anything in any chat: like the rest of the service, it only reads.
 */
import { EMOTE } from './config.mjs';

/** Which command a message is: its word ('dance'), or '' if it's none of `commands`. Whatever follows the word isn't read. */
export function command(text, commands = EMOTE.commands) {
  const m = /^\s*!\s?([a-z]{2,16})(?![a-z0-9_])/i.exec(String(text ?? ''));
  const word = m ? m[1].toLowerCase() : '';
  return word && commands.includes(word) ? word : '';
}

/**
 * What the page is told when something's taken note of, for a line in the panel. Each is a kind
 * and at most a summary in the service's own fixed words (never what was typed) or a command's word:
 *
 *   queued   a suggestion went on the board as a new idea: it's in the running for the next vote
 *   backed   a suggestion was one more for an idea that's there
 *   built    somebody asked for an ability that's been built: `cmd` is what to type instead
 *   live     something chat picked has been built (`cmd`, if it's one of those)
 *
 * `again`: the same thing isn't said twice in this long (s). `keep`: how long one is in the page's
 * file (s). `most`: how many are kept.
 */
export const ACKS = { again: 20, keep: 45, most: 6 };
