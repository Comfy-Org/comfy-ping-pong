/**
 * What happens when something's found, besides the toast: a sound, a little paper in the air, the
 * walker pleased with itself. A pack names them (`effect: 'chime'`, or a list); each is something
 * the game already does, asked for the way the game asks:
 *
 *   chime      a soft note (audio/Sfx.js: ready)             what a discovery does unless it says
 *   ding       two notes of a bell (ding)                    what an egg does unless it says
 *   fanfare    five notes going up (fanfare)                 what a mission does unless it says
 *   gull       a gull, somewhere overhead (gull)
 *   confetti   a burst of paper over the walker (game/Konami.js: Confetti)
 *   dance      the walker dances for a few seconds, or until it's walked on
 *   cheer      …or throws its arms up and jumps
 *   none       nothing at all
 *
 * A city that wants one of its own exports it beside its pack (`export const effects = { name(ctx) {} }`),
 * and is given { game, entry, me, missions }.
 *
 * Nothing's made here: no mesh, no material, no light. So nothing of this is ever in a picture of
 * the scene that the game couldn't already have had in it.
 */

/** The clips the walker has for these out on a walk, and how long each is played (s): as chat's emotes have them (stream/Emotes.js). */
const CLIPS = { dance: ['win_floss', 6], cheer: ['win_victory_jump', 4.8] };

/** A clip played out on the walk (characters/Character.js: emote), until it's had its time or the walker's moved on (Missions.js sees to that). */
function emote(name) {
  return ({ me, missions }) => {
    const [clip, seconds] = CLIPS[name];
    if (!me?.walk || me.walk.sit || !me.emote?.(clip, { loop: true, walk: true })) return;
    missions.emoting = { who: me, action: me._emote, left: seconds };
  };
}

export const EFFECTS = Object.freeze({
  none() {},
  chime: ({ game }) => void game.sfx?.ready?.(),
  ding: ({ game }) => void game.sfx?.ding?.(true),
  fanfare: ({ game }) => void game.sfx?.fanfare?.(true),
  gull: ({ game }) => void game.sfx?.gull?.(0.8),
  confetti({ game, me }) {
    const at = me?.root?.position?.clone?.();
    if (!at || !game.confetti) return;
    at.y += 1.7;
    game.confetti.burst(at, 180);
  },
  dance: emote('dance'),
  cheer: emote('cheer'),
});

/** What an entry does when it's found, if it doesn't say. */
export const USUAL = Object.freeze({ discovery: ['chime'], egg: ['ding'], mission: ['fanfare'] });
