/**
 * Is anybody playing? The stream (?stream=1: stream/Stream.js) is the game walking itself about
 * for a broadcast that never stops, and nothing of this is for it: no toast, no tracker, no list,
 * no prompt, nothing found on anybody's behalf. And while one of a city's fixed views is being
 * pictured (cities/norfolk/Ground.js: photo) nothing's laid over the picture.
 *
 * The game says it's the stream in four places, and any one of them is believed, so that this is
 * right however early or late it's asked:
 *
 *   the address        ?stream=1 (main.js; it's also what the broadcaster opens: scripts/stream-broadcast.mjs,
 *                      scripts/norfolk-broadcast.mjs). ?stream=0 is not the stream.
 *   lobby.streaming    the start screen, from the moment it reads the address (ui/Lobby.js: stream)
 *   game.stream        the Stream itself, once it's made
 *   body.stream        the class the Stream puts on the page (stream/stream.css hangs off it)
 *
 * Nothing here needs anything of the game.
 */

/** The page is the stream: it's being broadcast, and nobody's at the controls. `env`: the page (the checks pass their own). */
export function onAir(game = null, env = globalThis) {
  if (game?.stream) return true;
  if (env.lobby?.streaming) return true;
  if (env.document?.body?.classList?.contains('stream')) return true;
  try {
    const asked = new URLSearchParams(env.location?.search ?? '');
    return asked.has('stream') && asked.get('stream') !== '0';
  } catch {
    return false;
  }
}

/** A picture's being taken of the scene: nothing over it. */
export function pictured(env = globalThis) {
  return !!env.document?.body?.classList?.contains('photo');
}

/** ?missions=0 in the address: none of this, for anyone who'd rather walk without it (or is timing frames). */
export function declined(env = globalThis) {
  try {
    return new URLSearchParams(env.location?.search ?? '').get('missions') === '0';
  } catch {
    return false;
  }
}
