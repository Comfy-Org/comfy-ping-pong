import { Game } from './game/Game.js';
import { TV } from './world/TV.js';
import { Narrator } from './audio/Narrator.js';
import { lineupFor } from './characters/roster.js';
import { TouchControls } from './ui/TouchControls.js';

/**
 * The game itself: everything with three.js in it. The start screen (ui/Lobby.js) fetches this file
 * once you've chosen, and calls boot() with who you are and where you begin. That place is all the
 * game then loads (game/Loading.js); the screen's count follows it, and you're let in at the end.
 *
 * `online`: there'll be another player (both characters are wanted from the start).
 * `stream`: nobody's playing (stream/Stream.js walks the character about). The office TV and the
 * narrator are left out, and the touch controls: nothing is fetched from anywhere but this site.
 * `world`: the city's scene, for a city that brings one (cities/index.js). One with no office over its
 * street has no wall for the TV and no match for the narrator, so they're left out there too.
 */
export function boot({ lobby, pick, start, online = false, stream = false, world = null }) {
  const app = document.getElementById('app');
  const lineup = lineupFor(pick);
  const game = new Game(app, { characters: lineup.characters, side: lineup.side, start, online, world });
  game.lineup = lineup.characters.map((c) => c.id).join(',');
  game.start();
  // Things to find on the street, in a city that has any (cities/shared/missions/). Never on the stream: nothing of it is even fetched there.
  if (game.city.missions && !stream) import('./cities/shared/missions/index.js').then(({ attach }) => attach(game)).catch((e) => console.warn('[missions]', e));
  if (stream || !game.city.office) {
    // (A TV that's off, and stays off: the elevator's screen goes by it, and plays nothing either.)
    game.tv = { asleep: true, waking: false, items: [], wake() {} };
    window.game = game;
    if (stream) return game;
    const touch = new TouchControls(game, lobby);
    if (lobby.pointer === 'touch') touch.enable();
    window.touch = touch;
    return game;
  }
  const tv = new TV(game); // purz.tv on the office wall
  game.tv = tv;
  game.narrator = new Narrator(game); // C toggles the dramatic narrator
  const touch = new TouchControls(game, lobby); // a stick and buttons, where there's a finger and no keys
  if (lobby.pointer === 'touch') touch.enable(); // (it was a finger that pressed the start screen's button, before these were here to see it)

  // Handy for debugging from the console.
  // TODO(dev): the rest of the dev view + `window.__dev` test/benchmark hooks. See TODO.md (Dev tooling).
  // The debug view (collision boxes, seat hulls, FPS) is in src/dev/DebugView.js: press ` or add ?debug.
  Object.assign(window, { game, tv, touch });
  return game;
}
