import { Lobby } from './ui/Lobby.js';

// The start screen, and nothing else. No 3D, no world, none of the game's own code: all of that is fetched once
// you've said where to begin (ui/Lobby.js, then boot.js), and only for the place you chose.
const lobby = new Lobby(document.body);
const asked = new URLSearchParams(location.search);
const room = asked.get('room');
// ?stream=1: no start screen. The game plays itself, for a screen nobody's holding (stream/Stream.js).
// (&brb=1: with the stream's update screen over it, to look at; &brb=0: never. Without either, a file says: stream/Brb.js.)
if (asked.has('stream') && asked.get('stream') !== '0') lobby.stream({ as: asked.get('as'), brisk: asked.get('pace') === 'brisk', from: asked.get('from') ?? '', host: asked.get('host') === '1', brb: asked.get('brb') });
else if (room) lobby.connect(room.toUpperCase());
else lobby.showMenu(notice());

/** Something the last page left to be said on this one (a room that couldn't be joined). */
function notice() {
  try {
    const text = sessionStorage.getItem('notice') ?? '';
    sessionStorage.removeItem('notice');
    return text;
  } catch {
    return '';
  }
}

// Handy for debugging from the console. (`game`, `tv` and `touch` join it once there's a game: boot.js.)
window.lobby = lobby;
