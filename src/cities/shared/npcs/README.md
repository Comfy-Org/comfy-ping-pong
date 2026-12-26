# People on the sidewalks

Passers-by for any city: they walk its sidewalks, go round what stands on them and round each other,
wait at the kerb for the traffic and the lights, and are only there (and only drawn in full) where
they can be seen. A city says where its paths are, what's in the way and where its traffic runs.
Everything else is here, and is the same in every city.

They're nobody: blocks and balls in flat colours, with no face, and nothing written or pictured on
what they wear. Each one's build, colours and walk come from a number (`Figure.js`).

## What a city gives

```js
import { Pedestrians } from '../shared/npcs/index.js';

const people = new Pedestrians(street.group, {
  paths,      // [{ id, kind, pts: [[x, z], …], width, signal? }]   kind: sidewalk | crossing | path | steps
  inside,     // (x, z) → can people be here?            optional: all of every path without it
  colliders,  // [{ minX, maxX, minZ, maxZ }]            optional: the boxes the walker is kept out of
  groundAt,   // (x, z) → y                              optional: flat without it
  road,       // (x, z) → is this roadway?               optional: finds the kerbs and islands to wait on
  lanes,      // [{ points, closed, stops, vehicles }]   optional: as vehicles/Lane.js takes them
  signalAt,   // (name, seconds) → 'g' | 'y' | 'r'       optional: a light for vehicles, now or later
  people,     // () => [{ x, z }]                        optional: the players, to be gone round
  max,        // the most at once (64)
  density,    // people to a metre of sidewalk (1 / 60)
  lod,        // { size, near, mid, far }: Cells.js
});

people.update(dt, { position: camera.position, time });   // every frame
traffic.update(dt, { pedestrians: [...players, ...people.inRoad] });   // so cars stop for them
```

- **`paths`** are lines down the middle of each sidewalk, crossing and footpath. Lines that share a
  point are joined there. A crossing is drawn kerb to kerb; a run of them end to end is one way over.
- **`lanes`** are the middle of each lane of traffic, in the form `vehicles/Lane.js` takes, with
  `vehicles`: an array (or a function returning one) of `{ s, speed, len }`, which is what
  `vehicles/Traffic.js` keeps on every car in a route's `queue`. Where a lane runs over a path,
  people look before they cross it. A lane's `stops` say which light holds its cars, and so which
  light a person waits for there.
- **`signal`** on a path is for a crossing with a light and none of the city's lanes over it.
- **`signalAt`** is asked about the future as well as now: nobody sets out on a light that's about
  to change. A light on a fixed cycle only has to be a function of the time it's given.
- **`inRoad`** is the people on a carriageway that isn't held at a red light. Hand it to the traffic
  with the players and cars stop for them the same way.
- `update` with `hidden: true` draws nothing and moves nobody (a still picture being taken).
  `setEnabled(false)` takes everyone away. `preload(position)` has a place ready before a camera cut.
  `stats` says what there is.

## How far off, and how many

`Cells.js` cuts the city's paths into squares and gives them to `CityChunks` (`../CityChunks.js`,
through its own `new CityChunks(parent, manifest)`, `update` and `preload`, and nothing else of it)
as chunks with a near, a middling and a far version. Which of the three it's showing for a square is
how people in that square are treated:

| | within | walked | drawn |
|---|---|---|---|
| near | 34 m | in full: steering, each other, the players | every limb, bag and hat; shadows |
| middling | 90 m | the same | straight arms and legs |
| far | 210 m | along the middle of the path; traffic still minded | two blocks and a ball |
| out of range | | not kept | |

A square that comes into range gets its share of people at once, while it's too far off to see
them arrive. A square that goes out gives its people up. Nobody appears close to. However many
squares are in range, there are never more than `max` people, and all of them are drawn in four
instanced meshes with one shared material.

## The files

| | |
|---|---|
| `Pedestrians.js` | the one thing a city makes; who's kept where |
| `WalkGraph.js` | the paths as a graph; how wide each is once what stands on it is taken off |
| `Obstacles.js` | the city's colliders, in a grid |
| `Lanes.js` | where traffic runs over the paths, and whether stepping out there is safe |
| `Crowd.js` | the people: where each is going, each other, the kerb, the road |
| `Cells.js` | the squares, and `CityChunks`' verdict on each |
| `Figure.js` | who each one is, and their pose at a moment of their walk |
| `Figures.js` | the four instanced meshes |

`WalkGraph`, `Obstacles`, `Lanes` and `Crowd` need neither three.js nor a browser:
`tests/city-npcs.test.mjs` walks crowds for minutes at a time in Node.

## Norfolk

`cities/norfolk/Pedestrians.js` is all of Norfolk's part: the map's own footways (`plan.paths`), the
street's colliders and ground, the two lanes of Saint Paul's Boulevard and the lights at Brambleton
Avenue. `Ground.js` makes it on the way in and calls it each frame. `?npcs=0` leaves them out.

## San Francisco, or anywhere else

Nothing here knows which city it's in. To put people on Howard and Spear Streets, San Francisco
needs a file like Norfolk's that gives:

- `paths`: its sidewalks as lines (the street's a grid: each block face is a line from corner to
  corner, each crosswalk a `crossing` between two corners, with the corner points shared);
- `colliders`, `groundAt`: `world/Lobby.js` has both already, and `inside` can be its `rects`;
- `lanes`: one for each of `LANES` in `world/Lobby.js`. Those are straight (`axis`, `c`, `dir`), so
  each is two points, with `stops: [{ s, signal: lane.phase }]` where its stop line is (`stop`) and
  `vehicles` the cars on it;
- `signalAt`: `(name, t) => lobby._phase(t)[name]`: its lights' cycle is already a function of the
  time;
- `people`: the players' `walk.pos`.

Then `new Pedestrians(lobby.group, { … })`, `update` each frame, and `inRoad` added to what the
traffic is told about. No change to anything in this folder.
