/**
 * What the panel suggests chat might suggest, while it waits for an idea (stream/Overlay.js: the
 * "Drop an idea in chat!" card).
 *
 * A bank of them, written here by hand: things for the waterfront, each a thing the builder knows
 * at a public place on the walk, and abilities for the avatar. Three are up at a time, two for the
 * waterfront and one for the avatar, and every so often the next three take their place, so the
 * panel isn't saying the same three all day.
 *
 * The things are all of the kind that comes and goes: people, animals, what's being carried or
 * ridden, boats and streetcars, the weather. Never a permanent one, a bench or a fountain or a
 * street lamp: what's really on a pier isn't chat's to change, so the chat service sends a
 * suggestion for one of those to Matt and not to the vote (server/chat/words.mjs: FIXTURES), and
 * the panel doesn't ask for what it would turn away.
 *
 * Each is something that works if it's typed as it stands, so each is an asking ("add gulls on
 * Pier 7", not "gulls on Pier 7": the chat service's decision model takes a bare "gulls on Pier 7"
 * for chatter, and it isn't counted). The chat service reads it by its rules as an idea in its own
 * fixed words, not one for Matt, and its model takes it for a suggestion with nothing flagged
 * (tests/chat-test.mjs checks every one both ways, against server/chat/ideas.mjs and against the
 * model itself; so there's none about pelicans, which that model takes offence at whatever is said
 * of them). And each is put through the stream's two checks before it's shown, like every other
 * line (stream/Queue.js: line): no address, no number but a pier's, nothing of indoors. One that
 * didn't pass would be left out, not rewritten.
 *
 * What's been built already isn't suggested: an ability the avatar has (stream/Emotes.js: dancing),
 * and anything chat has picked that's built or waiting to be (`has`: the words a title for the same
 * thing would have in it). Nothing here is asked of a model: the chat service's own is one that
 * answers yes or no, and doesn't write.
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { line } from './Queue.js';
import { builtAs } from './Emotes.js';

/** How long three are up (s), how long the change takes (s), and how many are up: of the waterfront, and of the avatar. */
export const PROMPTS = Object.freeze({ every: 24, fade: 0.45, details: 2, abilities: 1, most: 40 });

/**
 * The bank. `say`: what's shown, as someone might type it (an asking: "add …", "teach the avatar …"). `has`: what the chat service's title for
 * it has in it, in small letters ("Add a ferry at Alcatraz Landing": 'ferry', 'alcatraz landing').
 */
export const PROMPT_BANK = Object.freeze({
  details: [
    { say: 'add a ferry at Alcatraz Landing', has: ['ferry', 'alcatraz landing'] },
    { say: 'add gulls on Pier 7', has: ['seagull', 'pier 7'] },
    { say: 'add sea lions at Pier 39', has: ['sea lion', 'pier 39'] },
    { say: 'add clouds over the Ferry Building', has: ['cloud', 'ferry building'] },
    { say: 'add a busker in Harry Bridges Plaza', has: ['street musician', 'harry bridges plaza'] },
    { say: 'add a taco truck by the Exploratorium', has: ['food cart', 'exploratorium'] },
    { say: 'add a coffee cart at Pier 9', has: ['food cart', 'pier 9'] },
    { say: 'add a kite over Rudy Park', has: ['kite', 'rudy park'] },
    { say: 'add kayaks by Pier 1', has: ['kayak', 'pier 1'] },
    { say: 'add cyclists rolling by Pier 5', has: ['cyclist', 'pier 5'] },
    { say: 'add a black cat by Pier 17', has: ['cat', 'pier 17'] },
    { say: 'add fog rolling over Pier 7', has: ['fog', 'pier 7'] },
    { say: 'add a dog at the bocce courts', has: ['dog', 'bocce courts'] },
    { say: 'add sailboats by Pier 23', has: ['sailboat', 'pier 23'] },
    { say: 'add a streetcar at the Ferry Building', has: ['streetcar', 'ferry building'] },
    { say: 'add puddles at Pier 35', has: ['puddle', 'pier 35'] },
    { say: 'add waves rolling in at Pier 29', has: ['wave', 'pier 29'] },
    { say: 'add a yellow bike at Broadway', has: ['bicycle', 'broadway'] },
    { say: 'add joggers along the Embarcadero', has: ['jogger', 'embarcadero'] },
    { say: 'add people fishing on Pier 3', has: ['angler', 'pier 3'] },
    { say: 'add balloons at Pier 39', has: ['balloon', 'pier 39'] },
    { say: 'add pedestrians on Fog Bridge', has: ['pedestrian', 'fog bridge'] },
    { say: 'add umbrellas outside the Exploratorium', has: ['umbrella', 'exploratorium'] },
    { say: 'add pigeons in Harry Bridges Plaza', has: ['pigeon', 'harry bridges plaza'] },
  ],
  abilities: [
    { say: 'teach the avatar to juggle', has: ['juggle'] },
    { say: 'teach the avatar a backflip', has: ['backflip'] },
    { say: 'let the avatar ride a skateboard', has: ['skateboard'] },
    { say: 'add a wave emote', has: ['wave emote'] },
    { say: 'make the avatar do a cartwheel', has: ['cartwheel'] },
    { say: 'add a high five emote', has: ['high five'] },
    { say: 'teach the avatar a handstand', has: ['handstand'] },
    { say: 'let the avatar roller skate', has: ['roller skate'] },
    { say: 'add a selfie emote', has: ['selfie'] },
    { say: 'teach the avatar to whistle', has: ['whistle'] },
    { say: 'add a thumbs up emote', has: ['thumbs up'] },
  ],
});

/** Is this prompt for something that's built, or picked to be: an emote the avatar has, or one of `built` (titles, in the chat service's words)? */
export function done(prompt, built = []) {
  if (builtAs(prompt.say)) return true;
  const has = prompt.has.map((h) => h.toLowerCase());
  return built.some((title) => typeof title === 'string' && has.every((h) => title.toLowerCase().includes(h)));
}

/**
 * The prompts that may be shown now: { details: [say, …], abilities: [say, …] }, in the bank's
 * order. `built`: the titles of what chat has picked that's built or waiting to be.
 */
export function pool({ built = [], bank = PROMPT_BANK } = {}) {
  const ok = (list) => list.filter((p) => p && typeof p.say === 'string' && Array.isArray(p.has) && !done(p, built) && line(p.say, PROMPTS.most) === p.say).map((p) => p.say);
  return { details: ok(bank.details ?? []), abilities: ok(bank.abilities ?? []) };
}

/**
 * The ones that are up at turn `n` (0, 1, 2, …): two for the waterfront and one for the avatar,
 * each list gone round in its own time, so the same three don't come back together for a long
 * while. Fewer if there are fewer to show; none of them twice.
 */
export function trio(from, n = 0) {
  const turn = Math.max(0, Math.floor(n) || 0);
  const take = (list, each) => {
    const out = [];
    for (let i = 0; i < Math.min(each, list.length); i++) out.push(list[(turn * each + i) % list.length]);
    return out;
  };
  return [...new Set([...take(from.details ?? [], PROMPTS.details), ...take(from.abilities ?? [], PROMPTS.abilities)])];
}
