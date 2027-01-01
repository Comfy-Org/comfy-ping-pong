# Missions, discoveries and Easter eggs

Things to find on a city's street. One framework for every city, and a pack of plain data for each.

- **Discovery**: a place, found by walking up to it. Its name isn't shown until it's found.
- **Easter egg**: something hidden. Nothing says it's there, unless its pack gives it a hint, or a clue for whoever comes near.
- **Mission**: something to do in steps. Its name and steps are in the list from the start.

It is never on the stream. See [Never on the stream](#never-on-the-stream).

## What's where

| File | What it is |
| --- | --- |
| `index.js` | `attach(game)`, and everything else re-exported |
| `schema.js` | what a pack is: `definePack` checks one, fills it in and freezes it, or throws a `PackError` listing every problem |
| `privacy.js` | what a pack's words may say: `lint(text)` |
| `triggers.js` | near, area, zone, interact, found; all, any, sequence; `facing`, which way the eye is turned; and where each is done |
| `Engine.js` | what's found and what's left. Nothing of the game or the browser in it |
| `store.js` | what's found, a race's best time and the times of that run's steps, which Easter eggs have given their clue, and which mission has the tracker's line, kept in `localStorage` as `missions:<city>` |
| `mode.js` | `onAir()`: is this the stream? `pictured()`: is a fixed view being photographed? |
| `effects.js` | what a find does besides its toast: a sound, confetti, a dance |
| `finish.js` | what the tracker says when a mission or an Easter egg is finished (or a race is run again), for how long, and whose turn it is |
| `Missions.js` | the Engine in the game: follows the walker, lends Explore its F spots, drives the HUD |
| `Hud.js`, `missions.css` | the count in the corner, the mission tracker (how far along, which way, which step is next, time left; and what's just been finished), the toast (a find, a milestone among the places, a mission whose turn has come, an Easter egg's clue, everything found), the list (with its arrows: back to a find, to follow a mission, or to the nearest place not found yet) |
| `src/cities/norfolk/missions.js` | Norfolk's pack: 24 places (4 of them views), 9 Easter eggs, 8 missions (2 of them races, to be run again) |
| `src/cities/sf/missions.js` | a start on San Francisco's. Not switched on |

No three.js anywhere in here, and nothing is added to the scene: no mesh, no material, no light.

## Giving a city a pack

One line in the city's manifest (`cities/<id>/index.js`), like every other thing a city says of itself:

```js
missions: () => import('./missions.js'),
```

`boot.js` sees it and calls `attach(game)`. A city that says nothing has nothing, and none of this is fetched for it. The pack is its own chunk, fetched once the game is going, so the manifest stays light.

San Francisco is that one line away (`src/cities/sf/missions.js` says where it goes). It hasn't been added, so San Francisco is exactly as it was.

The module the manifest names exports `pack`, and may export `effects`: functions of the city's own, by name, each given `{ game, entry, me, missions }`.

A pack may live in the city's own folder instead (`cities/<id>/missions.js`): nothing here cares where it comes from.

## A pack

```js
export const pack = {
  city: 'norfolk',                     // the manifest's id: attach() refuses another city's pack
  title: 'Downtown finds',             // heads the list (optional)
  done: 'One line, for when all of it is found.',  // optional: see "Everything found" below
  bounds: { minX, maxX, minZ, maxZ },  // every point must be inside it (optional)
  entries: [
    { id: 'great-dome', kind: 'discovery', title: 'The Great Dome',
      note: 'One line, shown when it is found.',
      hint: 'Shown in the list until then.',          // optional
      clue: 'Said when the walker comes near.',       // optional, and only on an Easter egg: see below
      trigger: { type: 'near', at: [-14.8, 27], r: 9 },
      chunk: 'arena',                                 // optional: see below
      after: ['another-id'],                          // optional: not live until those are found
      effect: 'chime' },                              // optional: a name, or a list of them

    { id: 'full-circle', kind: 'mission', title: 'Full Circle', note: '…',
      order: 'any',                                   // or 'sequence'; with 'sequence', `within: seconds`
      guide: false,                                   // optional: the tracker isn't to point the way (see below)
      done: 'Every buttress passed.',                 // optional, and for an egg too: said when it's finished (see below)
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
| `{ type: 'zone', id, at, r }` | is in one of the street's named zones (`zoneAt`). `at` and `r` are optional: somewhere in it to make for, when the way to it is shown |
| `{ type: 'interact', at, r, label }` | presses F at a spot. The game's own prompt offers it |
| `{ type: 'found', ids: [...] }` or `{ kind }` | has found those entries, or every entry of a kind |
| `{ type: 'all', of: [...] }` | has done each, in any order |
| `{ type: 'any', of: [...] }` | has done any one |
| `{ type: 'sequence', of: [...], within }` | has done them in order. With `within` it's a race: see below |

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

### `within`: a race

A `sequence` with `within: seconds` is against the clock, and so is a mission with `order: 'sequence'` and `within`:

```js
{ id: 'victory-lap', kind: 'mission', title: 'Victory Lap', note: '…', order: 'sequence', within: 90,
  steps: [{ title: 'On your marks', trigger: { type: 'near', at: START, r: 6, dwell: 1, still: true } }, … ] }
```

- The clock starts as the walker leaves the first step. Being at the first again is starting again, with all the time.
- Running out of time is starting again too. A mission says so ("Out of time"), if it had got past its first step.
- It may end where it began: a lap. Being there when that's the step that's due is the finish, not a new start.
- A first step with `dwell` and `still` is a standing start: nobody begins the race by walking past, and the clock is held until the walker moves off.
- While a mission against the clock is under way, the tracker shows its time left beside its name, and the list says how long it's given.
- The clock doesn't stop when the walker steps off the street (into a public interior, say): `Missions.js` counts the time away and gives it to `Engine.pass()` on the way back.
- A race isn't kept between visits: it's run in one go.
- A race is timed, from leaving its first step to its last (the wait on the mark is no part of it). The time is said to the tenth of a second ("1:09.4"): on its finished line where its clock was, and in the list ("Done in 1:09.4."). An Easter egg against the clock has one too.

Give it time by measuring, not by guessing: the browser check works out the shortest way on foot between a race's steps on the real ground, and fails one that a sprint (5.2 m/s) can't make with 15% of its time to spare.

### `again`: a race to run again

A mission against the clock can say it's worth running twice:

```js
{ id: 'victory-lap', kind: 'mission', title: 'Victory Lap', order: 'sequence', within: 90, again: true, steps: [ … ] }
```

- It's found once, like anything else: the count doesn't go up for a second run, and `missionFound` isn't said again.
- After that it's run again from its first step, by the same rules: the same standing start, the same clock in the tracker, the same arrow to its next step, "Out of time" if the clock wins. A run that isn't finished loses nothing.
- Its best time is kept between visits (`best` in what `store.js` keeps: an id and a number of seconds). A run under way isn't, as the first wasn't.
- Each run that's finished has the tracker's line, with its time where the clock was: "A new best. It was 1:12.0." or "Not this time. Best is still 1:09.4." (`RERUN` in `finish.js`), and a toast: "New best" or "Run again".
- A better time has the mission's effects over again. A slower one has the small sound a step has.
- In the list its row says "Best 1:09.4. Run it again from its start.", and the row's arrow shows the way back to that start.
- One that was found before times were kept has none: its next run is its first on record ("A time to beat.").
- While its own last time is on the line, standing on the mark again doesn't hurry it off: it stays to be read until the walker sets off. A run under way gives the line for a moment to anything found for the first time.
- Only a mission with `within` may say it. A place and an Easter egg are found once.

The Engine says `'again'` with `{ entry, took, best, was, better }`, and `'found'` carries `took` for a race. The game's bus says `missionAgain` with `{ id, city, took, best, better }`.

#### How the run stands, step by step

A race that's run again is told how it's doing at each step, against its own best run. Nothing is written for it in a pack.

- What the clock said at each step of a race's best run is kept with its time (`splits` in what `store.js` keeps: an id and a short list of seconds, from nought to how long it took).
- Run again, each step's toast has a third line under the step's name: "1.2 s behind your best", "0.8 s ahead of your best", or "Level with your best" (`PACE` in `finish.js`). Ahead is a find's green, and behind is the colour of the clock when it's nearly up.
- The tracker keeps it, too, in short: "+1.2 s", "−0.8 s" or "level", at the end of the line that names the next step, in the same two colours. It's as of the step last reached and stays until the next one, so it's there to be read whatever became of the toast: a toast waits its turn behind others, and on a quick run may not have one.
- On a phone with the list open, the line that names the next step is given up to the list, and a toast isn't shown over the list. How the run stands isn't given up with them: it moves up beside the clock, on the one line the mission keeps. That line stays one line and no wider than the list under it: a name too long for it gives way to its dots.
- The mark says nothing: the clock hasn't started there. The end has its own word already ("A new best…", "Not this time…").
- A better run's times take the place of the old ones, with its time. A slower run changes nothing.
- Back on the mark part way round is starting again, and how the run stands starts again with it. Out of time, the same.
- The first run has nothing to go by, and neither has a race whose best was kept before its times were: it's told nothing until that best is beaten.
- What's kept is taken back only if it's that race's: one time for each of its steps, ending in its best. Forgetting the race (`reset`) forgets them.

The Engine's `'step'` has `gap`: seconds behind at that step, to the tenth, less than nought for ahead, and null where there's nothing to say. `engine.pace()` answers the same at any moment for the race that's under way (`{ id, gap }`, or null), which is what the tracker asks each frame. `engine.splits` has the times. It isn't on the game's bus: `missionStep` is as it was.

### `after`: one thing after another

An entry that says `after: ['another-id']` isn't live until everything it names is found.

- A mission that waits is in the list from the start, by name, with what it waits for ("After Down to the River") and no steps or arrow. Walking its places meanwhile finds them as places, and does nothing for it.
- When the last of what it waits on is found, its turn has come, and that's said once, there and then: a toast, "New mission", with its name and its `note`, after the toast of the find that did it. Its row in the list has its steps and its arrow from then on.
- It follows on: the tracker's line is its own, with none of it done, unless the walker's busy with another (see "Following on", below).
- Several whose turn comes at once are named together in one toast: "New missions", "Full Circle · Two Lengths".
- **Only a mission.** A place or an Easter egg that waits on something is nobody's business until it's found: nothing says its turn has come.
- It isn't said again on a later visit. If toasts are piling up (no more than four wait), a step's gives way first and then this one: the list has it either way.
- Give a mission that waits a `note`: it's what that toast has under its name.

The Engine says `'open'` (`{ entries, by }`), and the game's bus `missionOpen` (`{ id, city, after }`) for each.

### The way: where a mission goes next

A mission under way is pointed out: the tracker has an arrow and a distance beside its name. Nothing is written for it in a pack. Every trigger can say where it's done (`node.where()` in `triggers.js`), and `Engine.way()` asks the mission that's under way:

- In order (`order: 'sequence'`), it's the step that's due. In any order, it's whichever step still to do is nearest the walker.
- A `near` or `interact` is its point, and the distance is to its edge. An `area` is the nearest point of the box.
- A step that waits for other entries (`found` with `ids`) is done where they are: the nearest of them not yet found. So a mission made of places follows the places if they move.
- In the place with something still to do (a `dwell`), it says "here". In a view's place it says "look", and the arrow is to what's looked at (`facing`).
- While a step that takes a while (`dwell`) is being held, it says so, and for how long yet: "hold 2 s", "hold 1 s", in the green of something done. The step's clock runs only while everything it asks is so (in the place, standing still if it says `still`, the eye on what's looked at if it has `facing`), so "hold" means the walker has it right and has only to wait; a step aside, and it's "here" or "look" again. A view's moment and a race's standing start are both said this way. `node.wait()` in `triggers.js` says how long is left, and `Engine.wait()` asks it of the mission under way.
- A `zone` has no one place unless it says where in it to make for (`at`, and `r`, 8 m if it isn't given). `found` with a `kind` has none. Nothing is shown for a step with no place.
- An Easter egg is never pointed at, even as a mission's step. It's to be looked for.
- `guide: false` on a mission turns it off for that mission: one that's meant to be worked out from its steps' names.

The step the arrow is to is named under the mission's name ("Theatre Row", "South side"): `Engine.next()` says which, and it's the step's own `title`, so nothing more is written for it.

- In order, it's the step that's due. In any order, it's the one the way leads to: the nearest still to do.
- With no way to show (`guide: false`, or nothing that's left has a place), it's the first step still to do, as they're written: that says nothing of where.
- A step is named whether or not it has a place. A mission says what its steps are from the start, in the list; an Easter egg that's a step is named there too, and still never pointed at.
- It's on the mission's own line only: not on what's just been finished, and not on the way back to something.
- Keep a step's `title` short enough for one line there. The browser check writes every step of the pack on that line in turn, and fails one that's cut.
- On a phone with the list open it gives its line up to the list, which has every step.

The arrow is turned from straight up by as much as the place is round from where the camera looks: up is ahead, down is behind. It's a compass, not a route: it points through walls, and the way round is the walker's to find. `Missions.js` works the turn out from `game.camera` and nothing of a city, so another city's missions are pointed out the same way with nothing added.

### Following a mission

A mission can be taken up from the list before any of it is done. Nothing is written for it in a pack: it's the same line and the same arrow, given to the mission that's asked for.

- In the list, each mission that isn't done and whose turn has come has a small arrow at its right, beside the count of its steps. A click or a tap on it shuts the list and gives the tracker's line to that mission: its name, "0/3", and the way to its next step.
- Where that is, is as it is for any mission under way: where one that's walked in order sets out, or the nearest step of one that's done in any order. A mission with `guide: false`, or whose next step has no one place, has the line without the arrow.
- It keeps the line while other missions get further. Their steps are still said, in their toasts: only the line stays where it was put.
- A race that's on its marks has the line while its clock is up, as it has over everything else. The followed mission has it again afterwards.
- The arrow is lit in the list while the mission's followed. A click on it again stops, and leaves the list open for another to be chosen. Then the line is the mission that last got somewhere, as it was before.
- It's let go of when the mission's done. A mission that waits on another (`after`) can't be followed until its turn comes, and nothing that isn't a mission can be at all.
- Following a mission lets go of what was being gone back to. Going back to something afterwards is a turn aside: the way back has the line until the walker's there, and then the mission has it again.
- It's kept between visits (`follow` in what `store.js` keeps: the mission's id, and nothing else), as it's asked. The next visit begins with the same mission followed: on the tracker from the first, and lit in the list. Letting go of it is kept the same way.
- Like the rest of the HUD it's never on the stream.

From the console it's `game.missions.follow('an-id')`, and `game.missions.follow(null)` to stop. In the Engine it's `engine.follow(id)` and `engine.chosen`, and `Engine.current()` is what answers to it: the tracker, the way and the clock all ask that.

### Following on: a chain that carries on by itself

When finding something gives a mission its turn (`after`), that mission follows on. Nothing is written for it in a pack beyond the `after` that's there already.

- Once the finished one's line has had its few seconds, the tracker's line is the next mission's, unasked: its name, "0/4", the step that's next and the way to it. So Plaza Rounds leads on to Full Circle, Full Circle to Victory Lap (the way is to its mark, and its clock doesn't start until it's left), and Down to the River to Along the Shore.
- If several have their turn at once, it's the first of them in the pack's order. The others are in the list, and the toast names them all.
- It gives way to anything the walker is actually doing: a mission that's been chosen (followed from the list) keeps the line, and so does one that has just got somewhere. When that's done, the line is what followed on again, if none of it has been begun.
- Begun, it's a mission like any other: under way because it got somewhere.
- In the list its arrow is lit while it has the line this way, and it's let go of like anything followed: a click on the lit arrow, and the line is whatever it would have been without it.
- It's kept between visits (`sequel`, an id): the next visit begins with it under way still, unasked, until it's begun or let go of.

In the Engine it's `engine.sequel` (an id, or null), and `Engine.current()` answers to it after what's chosen and what last got somewhere, and before the furthest along. `game.missions.state.sequel` says which, and `game.missions.follow(null)` lets go of it.

### Between visits: the line is where it was left

A visit begins with the same mission under way as the last one ended with. Nothing is written for it in a pack.

- Three ids are kept beside what's found, each only while there is one: the mission that was asked for (`follow`), the one that last got somewhere (`going`), and the one that follows on (`sequel`). `Engine.current()` answers from them as it does within a visit, so the tracker, the step that's named and the way are as they were left.
- Without them the line would be whichever mission happens to be furthest along, which may not be the one the walker was in the middle of.
- Each is taken back only if it still can be: a mission of this pack that isn't done, and whose turn has come. One that was last to get somewhere has to have something done still. Anything else in there is dropped, and what's kept is put right at the next frame.
- A race's run isn't kept, so neither is the line it had: it starts again from its mark, and the line is whatever it would have been without it.
- The way back to something found, and the way to somewhere new, are turns aside and aren't kept: the next visit begins with the mission.
- Nothing is said of it: no toast, no sound. The line is simply there.

### Milestones: halfway, and one place left

Nothing is written for these in a pack. The places are counted, and two finds among them are said to be what they are:

- **Halfway**: the find that makes it half of the pack's places, or the first to make it more than half (12 of 24, 3 of 5). A toast after the find's own: "Halfway", "12 of 24 places".
- **One place left**: the find that leaves one. "One place left", "23 of 24 places", and under it the `hint` of the one that's left, which is what the list says of it already. Never its name. "Somewhere new" in the list will show the way to it.
- The last place of all is no milestone here. If finding every place is worth something, that's an Easter egg for the pack to have (Norfolk's "Seen It All": `{ type: 'found', kind: 'discovery' }`). Finding everything of every kind is said by itself: see below.
- **Only places.** Easter eggs are hidden, and how many are left isn't for a toast to say; missions say their own steps.
- Every place in the pack counts, whether or not its turn has come (`after`, `chunk`): it's what the list counts.
- A pack with fewer than 4 places has none (`MILESTONES_FROM` in `Engine.js`): every find would be one.
- It's the finding that's said, as it happens. Nothing's kept of it, and nothing's said on a later visit for the count being what it is. A place forgotten (`reset`) and found again is a milestone again.

The Engine says `'milestone'` (`{ at: 'half' | 'last', found, total, left }`). Nothing of it goes on the game's bus: the find itself has.

### Everything found: the pack's last line

The last thing in the pack found, whatever kind it is, is the whole of it found, and that's said. A pack may have a line of its own for it: `done`, at the top of the pack beside its `title`.

```js
export const pack = {
  city: 'norfolk',
  title: 'Downtown finds',
  done: 'From the dome to the water, and nothing left unturned.',
  entries: [ … ],
};
```

- A toast, in its turn after the last find's own and anything else that find had to say: "Everything found", "41 of 41", and under it the pack's line. A find's gold, with a ring round it. It stays a little longer than any other, and is never the one to give way when toasts are waiting.
- The count in the corner is gold from then on, as it always was.
- The list has the pack's line first of all, under its heading, for as long as everything's found: a toast is a few seconds, and this is what the walker did. A pack with no `done` has "Everything found" there. Opened while the toast is fresh, the list is at its top, where the line is.
- Said once, as it happens. A visit that begins with everything found is told nothing: the count is gold and the list has its line, and that's all.
- Something forgotten (`reset`), and it isn't so any more; found again, it's said again.
- A race run again afterwards is a run, and nothing more.
- `done` is words like any others: no longer than an entry's own last line (60), read for the same things (`privacy.js`), and it says nothing of where an Easter egg is. It's read after the last find's own line, so it says something else.

The Engine says `'complete'` (`{ tally, by }`, `by` being the entry that was last), and `engine.complete` says whether it's so. The game's bus says `missionsComplete` (`{ id, city, tally }`, `id` being that last entry's), and `game.missions.state.complete` is there to ask.

### `clue`: an Easter egg that's been walked past

An Easter egg is hidden, and most are walked straight past. One that says `clue: 'a short line'` gives that line to a walker who comes near it without finding it.

- **Near** is within 12 m of the edge of its place (`CLUE_WITHIN` in `Engine.js`): where it's done, or, for one done in order, where it begins. Close enough that the walker is beside the thing the clue is about.
- It's given once: a toast, "A clue", with the line and a small sound. Not the egg's name, which it hasn't got until it's found, and nothing of where: no arrow, no distance.
- From then on the line is the egg's row in the list, with a gold rim to its diamond, in place of being counted among the "more to find". (An egg with a `hint` as well has the hint there until the clue's given, and the clue after.)
- It's kept between visits (`clues` in what `store.js` keeps: the egg's id, and nothing else), so it isn't said again. Found, the egg has its name and its note, and nothing's kept of the clue.
- An egg that's found before its clue's toast has had a turn never has it said, and one found while its clue is on the screen has the clue give way at once.
- If toasts are piling up, a clue pushes nothing out but a step's toast: the list has it either way.
- It isn't given for an egg whose turn hasn't come (`after`), whose piece of the city isn't built (`chunk`), or that has no place of its own (one that waits on other finds: give that a `hint`).
- Nothing of it goes on the game's bus. The Engine says `'clue'` (`{ entry }`), and `game.missions.state.clues` lists the ids.
- **Only an Easter egg.** A place has its `hint`, and a mission is in the list from the start.

### `done`: a line for when it's finished

When a mission or an Easter egg is finished, the tracker's line is its own for a few seconds: its name with a tick, every step counted, and a short note under it.

```js
{ id: 'victory-lap', kind: 'mission', title: 'Victory Lap', note: 'Once round the dome against the clock, from a standing start.',
  done: 'Round in time, with breath to spare.', … }
```

- `done` is that note. It's optional: a mission without one says "Mission complete", and an Easter egg "Easter egg found" (`FINISHED` in `finish.js`), so a pack that says nothing still has the line.
- It's 60 characters at most, and held to every rule the pack's other words are held to (below). A pack with a `done` that breaks one is refused whole.
- A place has no `done`: it's found, not finished, and its `note` is what's said.
- Write it about the doing, where `note` is about the thing: "Not a soul clapped. A fine bow, all the same."
- It stays 6 seconds. Two things finished at once take turns, and no more than three wait.
- A race keeps its clock: nothing finished while one is running takes the line, and a race that starts while a line is up has it back after 2.5 seconds, long enough for the line to be read.
- A race's own line has how long it took, where its clock was.
- The toast is as it was. The line says what was done; the toast says what the thing is.
- Like the rest of the HUD it's never on the stream, and never over a fixed view that's being pictured.

### Going back to something found

What's been found can be gone back to. Nothing is written for it in a pack, and nothing is put in the scene: it's the tracker's arrow again, pointed at a find instead of a mission's next step.

- In the list, each found row that has a place has a small arrow at its right. A click or a tap on it shuts the list and gives the tracker's line to the way back: the find's name with a gold diamond, the arrow, and how far.
- The arrow is lit in the list while the way is being shown. A click on it again stops, and leaves the list open for another to be chosen.
- When the walker gets there, it's let go of and said over again in the tracker for a few seconds: a mission's or an Easter egg's `done` line as it was, and a place's own `note`.
- Where "there" is (`Engine.back(id)`): a place or an Easter egg is where it was found. A mission done in order is where it began (so a race that can be run again is gone back to at its mark). A mission, or an Easter egg, made of other places is whichever of them is nearest.
- Only what's found can be asked for. Asking for anything else says nothing of where it is, an Easter egg least of all.
- A place found by `zone` can only be gone back to if its trigger says where in the zone to make for (`at`). It's still found anywhere in the zone.
- A race keeps the line while it's run, for its clock. What was being gone back to has it again afterwards.
- A view's place is somewhere to be, here, not somewhere to look from: getting there is enough.
- It isn't kept between visits, and like the rest of the HUD it's never on the stream.

From the console it's `game.missions.revisit('an-id')`, and `game.missions.revisit(null)` to stop.

### Somewhere new: the way to a place that isn't found

The third use of the same arrow: at a place nobody's been to yet. Nothing is written for it in a pack either.

- In the list, the places have a line at their head, "Somewhere new", with the arrow at its right. A click or a tap on it shuts the list and gives the tracker's line to the way to the nearest place that isn't found yet: a hollow diamond, "Somewhere new", the arrow, and how far.
- The place isn't named: it has no name until it's found. Under "Somewhere new" is its `hint`, if the pack gave it one, which is what the list says of it already. So a `hint` is worth writing for every place, and mustn't have the place's name in it (the unit check holds Norfolk's to that).
- It's the place that was nearest when it was asked for (`Engine.nearest(at)`: to its edge, as the crow flies), and stays that one though the walker passes nearer another on the way.
- When it's found, it's found as any place is, with its toast and its name, and that's the end of it. Ask again for the next.
- The arrow is lit in the list while the way is being shown. A click on it again stops, and leaves the list open.
- **Only a place.** An Easter egg is never the one, however near and whether or not it has a hint: where one is, is never said. A mission is followed instead (below). A place whose turn hasn't come (`after`) isn't offered, and neither is one found by `zone` that doesn't say where in the zone to make for (`at`).
- A place in a piece of the city that isn't built yet (`chunk`) is offered all the same: it's built by the time the walker is near.
- In a view's place the way is to what's looked at from it ("look"), as for a mission's step: getting there isn't enough to find it. Looked at, its moment is counted down the same way ("hold 2 s").
- It and the way back are one or the other: asking for either lets go of the other. Following a mission lets go of both; asking afterwards is a turn aside, and the mission is still followed.
- A race keeps the line while it's run. It isn't kept between visits, and it's never on the stream.
- With every place found the line isn't in the list.

From the console it's `game.missions.seek()`, and `game.missions.seek(false)` to stop; `game.missions.engine.nearest()` says which place it would be.

### `chunk`: pieces of the city that are built late

A street built in pieces (`cities/shared/CityChunks.js`) may not have a landmark up yet. An entry that names a `chunk` isn't live until the street's `chunks.get(id)` answers. `Missions.js` only calls that public method; `CityChunks.js` isn't changed and needs no hook. A street with no chunks counts everything as built.

### Effects

`chime` (what a discovery does unless it says), `ding` (an egg), `fanfare` (a mission), `gull`, `confetti`, `dance`, `cheer`, `none`. Each is something the game already does.

### Limits

`LIMITS` in `schema.js`: 200 entries, 8 steps, titles of 40 characters, notes of 100, hints and clues of 70, `done` lines of 60, `near` radii of 1 to 80 m, a `facing` arc of 5 to 90 degrees.

## What a pack may say

The scene is broadcast, and the rules for it are the pack's rules too, although the pack is never on the stream. `definePack` refuses a pack whose words (titles, notes, hints, clues, `done` lines, step titles, F labels) have in them:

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
- A mission under way has one line under the count: its name and how far along; which way its next step is and how far ("20 m", "1.2 km", "here", "look", and "hold 2 s" while a step that takes a moment is being held); and, if it's against the clock, its time left. Under its name is which step that is.
- A place found that makes it half of them, or all but one, has a second toast to say so: "Halfway", or "One place left" with that place's hint.
- A mission that was waiting on something has a toast of its own when its turn comes: "New mission", its name and its note. Then the tracker's line is that mission's, unasked, with the way to where it begins.
- An Easter egg that has a clue gives it when the walker first comes near: a toast, "A clue", and the egg's line in the list from then on.
- A mission or an Easter egg that's just been finished has that line for a few seconds: a tick by its name, and its `done` note under it. On a phone with the list open, the note gives its line up to the list.
- A race that's been run says how long it took, on that line and in the list. One that can be run again says so in the list, with its best time.
- `J`, or a tap on the count, opens the list. `Esc` shuts it.
- In the list, what's found has an arrow to be shown the way back to it: the tracker's line is then that find's, until the walker's there. (With the mouse held for looking, `Esc` frees it first.)
- In the list, a mission that isn't done has the same arrow to follow it: the tracker's line is then that mission's from the first, with the way to where it begins.
- In the list, the places have a line at their head, "Somewhere new", with the same arrow: the tracker's line is then the way to the nearest place that isn't found yet, with its hint and not its name, until it's found.
- The list is long, and what a toast has just said may be far down it: an Easter egg's clue is at the very end. Opened while a toast is on the screen, or within 12 seconds of one going up (`RECENT` in `Hud.js`, by the game's time), the list opens at the row of what that toast was about, and that row is a little lighter than the rest for as long as the list stays open. A find's own row; a mission's, for a step or a turn that's come (the first of them, if several); the clue's line, for an Easter egg; the hint of the one that's left, for "One place left". A toast about no one row (halfway, or everything found) has the list from its top for as long, where the list says the same. Opened at any other time nothing's marked, and it's where it was left.
- Where it was left: the row that was first in view when the list was shut is first in view again, at the same place in it. Only a few rows show at once on a phone (as few as three on one held sideways), and a reader's place among the places or the Easter eggs is a long way from the list's top. It's the row that's kept to, not a distance: it's put back where it was though rows over it have more to say by then. Left at its top, or never opened, it's the list from the top. It's for the visit, and isn't kept between visits. `game.missions.state.hud.left` is that row's id.
- A row can leave the list. What's found may be forgotten (`game.missions.reset()`, all of it or the entries named), and a place or an Easter egg that the pack gives no hint for then has no name again: it's counted, not listed. The reader's place isn't lost with it. If the row the list was left at has gone, the list opens at the nearest row that was in it then and still is: the one that was under it before the one over it (that one was in view with it), then two away, and so on. That row is shown whole, at the top of the list's window, or as far down it as the other was. With none of them left it's the list from the top. Nothing here knows why a row went: it's the same whatever a pack or a city does to its list.
- Opened far down like that, the list would show a few rows and nothing to say what they're rows of. So the heading of the part that's being read ("Places 5/24") is held at the top of the list's window, from when its own place has gone off the top until the next part's has. In its own place a heading looks as it always did.
- Rows go under a heading that's held, and aren't to show through it. It has no ground of its own to hide them with: the list's glass is the street behind it, dimmed, and a ground of any one colour is a band across the list, darker than the glass by day and lighter by night. So the glass belongs to what the list is in (`.mh-pane`: it has the list's place in the column, and is what's hidden, moved and measured, while `.mh-list` is what scrolls), the list is cut off a heading's height down (`--mh-held`), and the heading's words are written over the cut, on the pane's glass (`.mh-pin`). The strip is as light or as dark as the street behind that part of the glass, and no more: pictured with its words out of sight it's the bare glass to the pixel, which the tests check on a ground of bands and colours.
- None of that moves with the list, and no heading is `sticky`. A list is scrolled by the browser's own hand, many times between two turns of this page's script (the street is drawn in those): what a script places is late by a frame on a quick phone and by many on a slow one. A heading held by the stylesheet is in place at once and the cut a script makes for it isn't, so rows were read through it, and scrolled back it was seen twice. So each heading stays in its own place and goes under the cut like a row; the cut and the pin stay where they are; `Hud.js` only says whose words the pin has, and that there's a cut at all (none at the list's own top), and marks that heading `held`, which leaves its words unseen in its own place from the same moment (unseen, not gone: it's still the part's heading to whatever reads the page aloud, which the pin isn't). Late, the pin says the part before for a frame, and that's all that's late: nothing is over anything, and no heading is seen twice. The next part's heading has the pin once it's all under it. The tests hold `_stick()` back altogether and look at every few px of the way.
- The list is long, and a phone on its side shows three rows of it: a pack's Easter eggs, last of all, are a long way down. So a part's heading is also the way on to the next part. A press anywhere on it, in its own place or held at the top, puts the next part's heading at the top of the window, held, with that part's first row under it; on the last part's, or at the list's end, it's back to the list's own top. What's pressed is a button with no words at the heading's end (`.mh-hop`: a small angle by the count, down or up), named for where it goes ("Go to Places", "Back to the top of the list"); the heading's own is in the keys' way round, and the pin's copy of it isn't. Nothing's written for it in a pack: the parts are whichever of missions, places and Easter eggs the pack has.
- At the list's very end the last part's heading isn't left part-way under the pin. In a window a little taller than that part it would come to rest there, cut through its letters, under the words of the part before and over rows that aren't that part's. Where it would rest less than a heading's height down, `Hud.js` gives the list just that much more to scroll (`--mh-end`, under the last row), and at its end that heading is the one that's held. Where it rests lower, whole in its own place, none is given.
- A toast that has its turn while the list is open marks its row where it lies, and scrolls nothing under whoever's reading. On a phone, where no toast is shown over the open list, that's how the list shows a find.
- Something with no row (an Easter egg that isn't found and has given no clue, "Halfway") marks nothing. Nothing is marked that the list wouldn't have shown anyway.
- `H` hides the count with the game's other hints.
- On a phone the open list stops above the game's own "drag to look" hint, and is where a find is seen: no toast is put under it. Both are rules in `missions.css`; the touch UI isn't touched.
- That hint is three quarters of the way across and 58% of the way down, with the phone upright or on its side, which is under the list either way: the list stops short of it both ways up. It's there until the first drag. Once that's seen it off, the list has its room (`:has(.tc-coach.look.done)`: the hint's own mark, looked at and not changed). A browser that can't ask keeps the list short.
- How much of a list that is depends on the screen. Where there's 200px or more over the hint the list is at least that. On a short screen (a phone on its side) there isn't: the list is what there is over the hint, a few rows that scroll, and never one with the hint written across a row. Two rows is the least.
- The game's run button has the bottom corner under this one, and the list's right edge is over its left one. On a phone held on its side the button is close under the list, and on a short one the list would come down onto it: the list stops 8px above it, whatever else it's allowed (`--mh-foot` in `missions.css`).
- With the list shut, a toast is over that same hint, and how far down it comes depends on what it says and on the mission's line above it. On a short phone held sideways the tallest (a place's, with three lines under its name) under a line of two rows would have the hint written across its foot. The hint isn't ours, and beside it is the middle of the screen, so the toast says less: `Hud.js` measures the hint as it does the pills, and what's under the toast's name is cut to the lines there's room for (`--mh-lines`), ending in an ellipsis and stopping 4px above the hint. Never to less than one line, and a toast with nothing under its name is left as it is. The first drag sees the hint off and toasts are whole from then on; the list has every word all along.
- Over the run button the game stacks its action pills: an "F" for whatever its prompt is offering, which this module's own Easter eggs are among ("Make a wish", "Take a bow"), and one more for each further key a place offers. With the phone on its side that's where the open list ends, and a pill would be on the list's last rows. The pills aren't ours to move, they come and go with where the walker stands, and there may be several, so no rule in a stylesheet knows where they are: `Hud.js` measures them (`_under()`) while the list is open or a toast is up.
  - The list stops 8px above them for as long as they're there (`--mh-under`), where that leaves a list worth the name: its heading and the name of the row under it, 96px.
  - Where it doesn't, on a short screen or under two pills, the list stands beside them instead, 8px to their left and as tall as it was (`--mh-beside`).
  - A toast can't be made shorter. With the list shut, where the pills would be under its foot, it stands beside them the same way, still under the mission's line.
  - With the phone upright the pills are well below all of it, and nothing changes.
- A city's map is in the other top corner, with its credit under it (`cities/city.css`). On a phone that's narrow and upright (520px across or less) those come as far across the screen as this corner does. The count stays beside the options button, clear of the map; everything under the count (the mission's line, a toast, the list) starts below the map's credit, so the map isn't drawn over the line and the credit can always be read. `--mh-drop` in `missions.css` is how far down that is, worked out from the map's own measures, and the list's height takes it off. A city with no map has no drop.
- A narrow window with a mouse and keys is the same from 460px across down: the city measures its map by the window, whatever it's held in, and this corner is 16px in from the window's edge and as wide as ever. There too the count keeps the corner and everything under it starts below the credit, by the same `--mh-drop`. Wider than that there's room beside the map and its credit, and nothing is lower than it need be.
- Evaluated 15 times a second, only on the street, never behind the curtain or during a scripted camera.

`game.missions` from the console: `.state`, `.reset()`, `.reset(['an-id'])`, `.revisit('an-id')`, `.follow('an-id')`, `.seek()`, `.destroy()`, and `.engine.best` for the times. The game's bus says `missionFound`, `missionStep`, `missionAgain`, `missionOpen` and `missionsComplete`.

## Checking it

```sh
node --test tests/missions.test.mjs            # no browser: the rules, the triggers, the packs
node tests/missions-test.mjs --url=…           # the real game: Norfolk, the stream, San Francisco, a phone upright and on its side, a narrower one both ways up, and a narrow window with a mouse
```

The browser check walks Norfolk's ground out from the start and fails if any point of the pack can't be reached, is where a public interior stands you once you're in, or names a zone or chunk that isn't there. It stands at each view with the camera turned away and then toward it, and holds the Easter egg for looking into the sun to where the scene has its sun. It measures every race on the ground, and runs the lap of the dome against its clock. It turns the camera a quarter at a time and reads the tracker's arrow off the screen, and reads "look" at each view. It finishes an Easter egg, a mission and a race, and reads each one's line off the tracker: its words, its tick, that it's all on the screen (on a phone too), and that a race has the line back from it. It asks the list for the way back to a place and to an Easter egg, reads the line and its arrow, walks there, and reads what's said again; and it holds a race's clock against something being gone back to. Run it after moving anything in the scene that a pack points at.

## Adding to a pack

Norfolk's pack was written in four rounds. The second is the pattern for more places, the third for more views, and the fourth for a race:

1. Stand at the place in the game and look at it. Write what's there, not what the map calls it.
2. Give a place a `near` circle that doesn't overlap another place's (the unit check refuses two that do), so walking up to one thing finds one thing.
3. If a mission walks between places, say each point once and use it for both the place and the step (`SECOND` and `SHORE` in `src/cities/norfolk/missions.js`). A walk can be made of places the pack already has: move their triggers into one such table, and nothing about the places changes.
4. Name a `chunk` only for something built in its own time that the place is about (the avenue's trees).
5. Run both checks. The browser one is what says a point is on ground that can be walked to, out of doors.
6. Give a place a `hint` that says roughly where it is and what, without its name. It's what the list has for it until it's found, what the tracker has under "Somewhere new" when the way to it is shown, and what's said of it if it's the one place left.

For a view (`view()` in `src/cities/norfolk/missions.js`):

1. Find where the thing is best seen from, on a pavement and not in a road: a walker stands still there.
2. Keep the place to stand small (`r` of 5 or 6), and clear of every other place's circle.
3. Say in the `hint` where to stand and which way to look: "From the south end of the pool, looking back at the dome".
4. Run the browser check with `--shots`, and look at the picture it takes of the view.

For a place that's found by `zone`:

1. Give its trigger an `at` inside the zone, on ground a walker can stand on, so the place can be gone back to. The browser check fails one that's outside its zone or can't be reached.

For a `done` line:

1. Say what was done, in a few words, and not the name or the note over again. The unit check holds Norfolk's to that, and to there being one for every mission and Easter egg.
2. No figures in it, and nothing the map names: the unit check puts every line by this module's rules, the stream's own two, and the names in the city's map data.

For a toast of a new kind (`Hud.js`):

1. Give it the `id` of the entry it's about, so that the list opens at that entry's row. If it's about another entry than the one it's named for, say which with `row`; if it's about none, `row: null` ("Halfway").

For a `clue`:

1. Write it for someone standing beside the thing and not seeing it: what sort of thing might be done here, or what's worth a second look. "Water this still is asking to be wished on."
2. Never where, and never how far: by then the walker is there. No compass point, and none of the egg's name (the unit check holds Norfolk's to both).
3. One sentence or two, 70 characters at most: it's a toast, and a line in the list on a phone.
4. Leave it off an egg that should stay a surprise, and off one with no place of its own.
5. Mind what else is within 12 m of the egg's place. The unit check walks to every place in Norfolk's pack and fails if two clues would be given at once.

For a race (`lap()` and `lengths` in `src/cities/norfolk/missions.js`):

1. Make it of places that are already there and already checked (the lap goes by Full Circle's four sides), and put it `after` the mission that shows the way round.
2. Give it a standing start in a small place off the usual way, so nobody is put on a clock by walking past.
3. Run the browser check and read what it measures ("victory-lap: 361 m, 69 s of 90"). Set `within` so a sprint has time in hand and a jog (3.3 m/s) hasn't.
4. Say `again: true` if a better time is worth coming back for: a lap, a dash. Leave it off a race that's a journey, which is done when it's done.
5. A city can have more than one. Give each a mark of its own, out of reach of every other entry's place, so that standing on it starts that race and nothing else (the unit check holds Norfolk's second, along the pool's rim, to that). Each keeps its own best time and has its own line in the list.

For a walk that comes after another ("Along the Shore", after "Down to the River"):

1. Say `after: ['the-first']`. Until that's done its row in the list says "After …" and has no steps or arrow, and nothing of it is done by walking its places: they're found as places, and no more. When the first is done a toast says the second's turn has come, and the line is the second's from there.
2. Begin it near where the first ends, and take it one way: the unit check holds the shore walk to going west and then north, a stroll from each step to the next.
3. Read what the browser check measures ("along-the-shore: 663 m on foot, 606 m as the crow flies"). It fails a walk whose way on foot is half as far again as the straight line, which is a walk that's led a dance.
4. Give it a `done` line about the walking of it, as every mission has.
