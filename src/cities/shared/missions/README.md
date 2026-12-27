# Missions, discoveries and Easter eggs

Things to find on a city's street. One framework for every city, and a pack of plain data for each.

- **Discovery**: a place, found by walking up to it. Its name isn't shown until it's found.
- **Easter egg**: something hidden. Nothing says it's there, unless its pack gives it a hint.
- **Mission**: something to do in steps. Its name and steps are in the list from the start.

It is never on the stream. See [Never on the stream](#never-on-the-stream).

## What's where

| File | What it is |
| --- | --- |
| `index.js` | `attach(game)`, and everything else re-exported |
| `schema.js` | what a pack is: `definePack` checks one, fills it in and freezes it, or throws a `PackError` listing every problem |
| `privacy.js` | what a pack's words may say: `lint(text)` |
| `triggers.js` | near, area, zone, interact, found; all, any, sequence; and `facing`, which way the eye is turned |
| `Engine.js` | what's found and what's left. Nothing of the game or the browser in it |
| `store.js` | what's found, kept in `localStorage` as `missions:<city>` |
| `mode.js` | `onAir()`: is this the stream? `pictured()`: is a fixed view being photographed? |
| `effects.js` | what a find does besides its toast: a sound, confetti, a dance |
| `Missions.js` | the Engine in the game: follows the walker, lends Explore its F spots, drives the HUD |
| `Hud.js`, `missions.css` | the count in the corner, the mission tracker, the toast, the list |
| `packs/norfolk.js` | Norfolk's pack: 24 places (4 of them views), 8 Easter eggs, 5 missions |
| `packs/sf.js` | a start on San Francisco's. Not switched on |

No three.js anywhere in here, and nothing is added to the scene: no mesh, no material, no light.

## Giving a city a pack

One line in the city's manifest (`cities/<id>/index.js`), like every other thing a city says of itself:

```js
missions: () => import('../shared/missions/packs/norfolk.js'),
```

`boot.js` sees it and calls `attach(game)`. A city that says nothing has nothing, and none of this is fetched for it. The pack is its own chunk, fetched once the game is going, so the manifest stays light.

San Francisco is that one line away (`packs/sf.js` says where it goes). It hasn't been added, so San Francisco is exactly as it was.

The module the manifest names exports `pack`, and may export `effects`: functions of the city's own, by name, each given `{ game, entry, me, missions }`.

A pack may live in the city's own folder instead (`cities/<id>/missions.js`): nothing here cares where it comes from.

## A pack

```js
export const pack = {
  city: 'norfolk',                     // the manifest's id: attach() refuses another city's pack
  title: 'Downtown finds',             // heads the list (optional)
  bounds: { minX, maxX, minZ, maxZ },  // every point must be inside it (optional)
  entries: [
    { id: 'great-dome', kind: 'discovery', title: 'The Great Dome',
      note: 'One line, shown when it is found.',
      hint: 'Shown in the list until then.',          // optional
      trigger: { type: 'near', at: [-14.8, 27], r: 9 },
      chunk: 'arena',                                 // optional: see below
      after: ['another-id'],                          // optional: not live until those are found
      effect: 'chime' },                              // optional: a name, or a list of them

    { id: 'full-circle', kind: 'mission', title: 'Full Circle', note: '…',
      order: 'any',                                   // or 'sequence'; with 'sequence', `within: seconds`
      steps: [{ title: 'North side', trigger: { … } }, … ] },
  ],
};
```

Coordinates are metres on the ground in the street's own frame, `[x, z]`.

### Triggers

| Trigger | Fires when the walker… |
| --- | --- |
| `{ type: 'near', at: [x, z], r }` | is within `r` of a point. `dwell: 4` for that long without leaving; `still: true` standing still the while; `facing: [x, z]` looking toward that point the while |
| `{ type: 'area', box: [minX, minZ, maxX, maxZ] }` | is inside a rectangle (`dwell`, `still`, `facing` as above) |
| `{ type: 'zone', id }` | is in one of the street's named zones (`zoneAt`) |
| `{ type: 'interact', at, r, label }` | presses F at a spot. The game's own prompt offers it |
| `{ type: 'found', ids: [...] }` or `{ kind }` | has found those entries, or every entry of a kind |
| `{ type: 'all', of: [...] }` | has done each, in any order |
| `{ type: 'any', of: [...] }` | has done any one |
| `{ type: 'sequence', of: [...], within }` | has done them in order. With `within`, the clock starts on leaving the first, and running out starts it again |

Groups nest three deep. Progress through `all` and an untimed `sequence` is kept between visits; a timed one is a race, and isn't.

### `facing`: a view

A `near` or an `area` may also ask which way the walker is looking:

```js
{ type: 'near', at: [-15, 88], r: 5, facing: [-14.8, -37.1], arc: 25, dwell: 1.5, still: true }
```

That is a view: a place to stand, and a thing to look at from it. It fires when the eye is within `arc` degrees either side of the line from the walker to the `facing` point (30 if `arc` isn't given; 5 to 90). With `dwell` and `still` it has to be looked at for that long, standing: a glance in passing isn't it.

- The eye is the game's camera, on the ground: `Missions.js` reads `game.camera` and nothing of a city. Looking up at a roof or down at the paving is still looking that way.
- The `facing` point is what's looked at. It needn't be anywhere a walker can get to, and it isn't held to the pack's `bounds`: it can be a ship in the river, or the sun.
- It must be at least twice `r` from `at` (and outside an `area`'s box), so that "toward it" is the same way from anywhere in the place. `definePack` refuses one that's nearer.
- Nothing checks that the thing can be seen from there. Stand there and look; `tests/missions-test.mjs --shots` pictures every view as it's found (`missions-view-<id>.png`), to be looked at again when what's between the two has changed.

### `chunk`: pieces of the city that are built late

A street built in pieces (`cities/shared/CityChunks.js`) may not have a landmark up yet. An entry that names a `chunk` isn't live until the street's `chunks.get(id)` answers. `Missions.js` only calls that public method; `CityChunks.js` isn't changed and needs no hook. A street with no chunks counts everything as built.

### Effects

`chime` (what a discovery does unless it says), `ding` (an egg), `fanfare` (a mission), `gull`, `confetti`, `dance`, `cheer`, `none`. Each is something the game already does.

### Limits

`LIMITS` in `schema.js`: 200 entries, 8 steps, titles of 40 characters, notes of 100, `near` radii of 1 to 80 m, a `facing` arc of 5 to 90 degrees.

## What a pack may say

The scene is broadcast, and the rules for it are the pack's rules too, although the pack is never on the stream. `definePack` refuses a pack whose words (titles, notes, hints, step titles, F labels) have in them:

- a brand or a business
- a real person, or a building by the person it's named for
- a number that isn't a San Francisco pier's
- anything indoors or upstairs: an office, a floor, a suite, a desk
- what a sign says, a logo, a plate
- an address, a link, a contact

And a pack can't be anywhere but the street: `world` is `'lobby'` or absent.

Write what's there in plain words: "The Great Dome", "Reflecting Pool", "The Colonnade".

`tests/missions.test.mjs` holds the shipped packs to more: the stream's own two checks (`scripts/building/safe.mjs`), and for Norfolk every name on the map (`osm-scope.json`).

## Never on the stream

Four things say a page is the stream, and any one is enough (`mode.js`): `?stream` in the address, the start screen's `lobby.streaming`, `game.stream`, and the page's `stream` class. Three layers, each enough alone:

1. `boot.js` doesn't fetch the module when it's booted for the stream, and `attach()` returns `null` there. No code, no pack, no styles, nothing in `localStorage`.
2. `Missions.update` checks every frame. A page that went on air later would have its HUD hidden and its F spots withdrawn at once, and nothing would be found.
3. `missions.css` hides `.missions-hud` under `body.stream` with `display: none !important`.

The fixed views (`body.photo`, Norfolk's timelapse) are covered the same way: nothing over the picture, and nothing found by the walker being stood somewhere for it.

`?missions=0` turns it off for a visit.

## In the game

- Nothing for the first 6 seconds on the street: the game's welcome has the screen.
- Then a small count in the top right corner, under the status line (beside the options button on a phone).
- A find is a toast under the count, off to the side, for about 4 seconds. Several take turns.
- A mission under way has one line under the count: its name and how far along.
- `J`, or a tap on the count, opens the list. `Esc` shuts it.
- `H` hides the count with the game's other hints.
- On a phone the open list stops above the game's own "drag to look" hint, and is where a find is seen: no toast is put under it. Both are rules in `missions.css`; the touch UI isn't touched.
- Evaluated 15 times a second, only on the street, never behind the curtain or during a scripted camera.

`game.missions` from the console: `.state`, `.reset()`, `.reset(['an-id'])`, `.destroy()`. The game's bus says `missionFound` and `missionStep`.

## Checking it

```sh
node --test tests/missions.test.mjs            # no browser: the rules, the triggers, the packs
node tests/missions-test.mjs --url=…           # the real game: Norfolk, the stream, San Francisco, a phone
```

The browser check walks Norfolk's ground out from the start and fails if any point of the pack can't be reached, is where a public interior stands you once you're in, or names a zone or chunk that isn't there. It stands at each view with the camera turned away and then toward it, and holds the Easter egg for looking into the sun to where the scene has its sun. Run it after moving anything in the scene that a pack points at.

## Adding to a pack

Norfolk's pack was written in three rounds. The second is the pattern for more places, and the third for more views:

1. Stand at the place in the game and look at it. Write what's there, not what the map calls it.
2. Give a place a `near` circle that doesn't overlap another place's (the unit check refuses two that do), so walking up to one thing finds one thing.
3. If a mission walks between places, say each point once and use it for both the place and the step (`SECOND` in `packs/norfolk.js`).
4. Name a `chunk` only for something built in its own time that the place is about (the avenue's trees).
5. Run both checks. The browser one is what says a point is on ground that can be walked to, out of doors.

For a view (`view()` in `packs/norfolk.js`):

1. Find where the thing is best seen from, on a pavement and not in a road: a walker stands still there.
2. Keep the place to stand small (`r` of 5 or 6), and clear of every other place's circle.
3. Say in the `hint` where to stand and which way to look: "From the south end of the pool, looking back at the dome".
4. Run the browser check with `--shots`, and look at the picture it takes of the view.
