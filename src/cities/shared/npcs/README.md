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
  linger,     // how much standing about: 1 as it comes, 0 for none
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

## Each other, and a narrow place

Where a path has room for two, people keep right and pass. How much room it has is measured, not
taken from its width: `WalkGraph.clear` feels across each path every half metre for what stands on
it, and keeps the clear run at each station that leads into the next one's, so a way round a planter
is one way from end to end. A way round that is off the path is room for two if the ground beside it
allows (the city's `inside`, and not its `road` unless there's no other way). A path with no joined-up
way through is shut, and nobody is sent down it.

The point a person follows keeps to that clear run, and begins to go round a thing a few metres
before it. The person is a step behind the point and comes after it by the short way, which round a
corner, or past the end of a wall, is across the thing itself. So each person minds what stands on
the path for themselves too (`_astray` in `Crowd.js`, from what `clear` measured at each station
before any rounding off, `edge.free`): clear of it where they are, and in line for it for three
metres ahead, on the stretch they're on and round a bend onto the next. Out of line, they step
over as they walk, and slow for it, instead of walking on into the end of the thing and sliding
along it. Where a post stands on the very point two stretches meet at, it's the stretch ahead that
says which side of it the way goes. Only what stands on a path counts: with nothing on it, its side
is only where the map says the paving stops, and a corner cut a foot wide of that is left alone.
All of this is for walking on. Someone stood, held to a stand by someone else, or in the last step
to where they're stopping is left where they are.

Where there isn't room for two (`Crowd.js`):

- **One at a time.** Whoever is in the gap comes through. Whoever isn't waits before it, over to
  their right, at the last place wide enough to be passed in. If neither is in it yet, the one with
  nowhere short of it to stand aside comes through, and the one with the room waits (`_prior`):
  told to wait where there's no room to be passed in, a person a step from it stopped inside it,
  had the right to it after all, and met the other in the middle. Both with somewhere, or neither,
  the one with the lower number goes first, so two never wait for each other.
  A wait is given up, for another way, when whoever it's for has stood twelve seconds themselves
  and come no nearer (`WAIT`). While anyone it's for is walking, the count starts again (`due` on
  the person): a few coming through one behind another are waited out, and so is someone who
  stops a few seconds for somebody else and then comes on. Half a minute of people coming and
  it's given up all the same (`WAIT_LONG`). (There was one count of twelve seconds for the lot,
  and it was up as the last of them came out: the one who'd stood for them all turned back with
  the way clear a step later.)
  And nobody waits for someone who is standing for somebody else. With neither in the gap yet,
  a person who has stopped at its far mouth for people on their way isn't coming through until
  they're by, so whoever comes up to the near mouth meanwhile goes through with them, first by
  number or not (`held`, in `_mind`; who a wait is for is `dueFor` on the person). (Made to wait,
  they stood at the near mouth in the way of the very people the other was standing for, who
  stopped behind them, went by shoulder first or turned back; and after twelve seconds of the
  other standing still they gave the wait up, a few seconds before the way cleared.) It's for
  somebody else that counts: between two alone, the one who has stopped for the other is waited
  for as before. (Each going by the other's stand of a frame ago, both set off at once, and out
  of a pocket between two narrow places they met in the next one.)
  And a wait is a wait, wherever across the path the two of them are. Someone 2.5 m to one side or
  more is on another path beside this one, and nobody to wait for: but nobody on a person's own
  way is that, or coming round a bend in it (`_onWay`). How far to one side is by how far across
  the path each of them is, and the step over to wait is in that count. On a wide walk, at the far
  mouth of a narrow place, waiting for someone round the corner, the step took a person to 2.5 m:
  no wait, so no step, and a centimetre back they were waiting again. A wait let go of and taken up
  every frame or two (dozens by the count), and a slow walk on toward the mouth all the while.
- **Met in the middle.** With 36 cm of room they turn shoulder first and go by slowly (`turn` on the
  person, which `Figure.js` draws). With less, the one who has come less far into it goes back out
  the way they came, and the other follows them through. A player is never the one to go back.
  Two who are level at the mouth of a narrow place, one a step into it and the other a step from
  out, and clear of each other across the path, haven't met in it (`LEVEL`): they're going by in
  the room there is there. (In it by the count, both of them, for the half metre widths are read
  off at: and the one just in was sent back by someone walking past beside them.)
- **What counts as room for two.** Not the width alone. Each keeps to their own side, so the room
  two have to pass in is from one's side of the path where they are to the far side of it a step
  on, where the other is before they're by (`_passable`). Where the clear part of a path runs at a
  slant across it (the walk beside a wall that isn't square to it, a pocket and a pinch every few
  metres), that's less than the width: 0.6 m across can be 0.45 m to pass in. Such a place was
  taken for room for two. Someone told to wait for whoever was coming stopped in it, and was
  squeezed past where they stood, shoulder first at 0.4 m, or the two stood till one went back.
  Now it's part of the narrow place, and the wait is at the last of the room before it. Where the
  slant runs the other way, and takes each away from the other as they come, nothing is changed.
  (Room to wait in is 0.8 m of path, and a hair under: read off between two stations 0.8 m comes
  out as 0.799, and the wait was a metre further back, beside whoever happened to be standing
  there.) The measure is along one stretch at a time. Round a corner the next stretch lies another
  way, and its sides aren't set against this one's: a corner is as wide as the path is there.
  And a slant makes a place to wait before only for someone who has somewhere to wait. With no
  place short of it wide enough to be passed in, they would stand in the slant itself, in the way
  of whoever came through, till one went back: so they don't wait. They go on as on any path with
  the room, and by shoulder first if it comes to that. (A place too narrow across is still waited
  for, wherever that has to be.)
- **Not where ways join.** The place to wait for a narrow place isn't within a step and a half of
  where three ways or more meet (`JOINING`), if there's a place with the room short of that.
  Whoever comes out of the narrow place there may turn any of them, and someone waiting at its
  mouth, over to their right, stood where one of those turns goes.
- **Short of the joining, where they are.** With no such place left, and the ways still meeting
  between a person and the narrow place, the wait is where they are (`mouthShort` on the person),
  not on through the joining to the mouth of the narrow place. That's the usual case round a
  square corner: there's no seeing who's in the narrow place till the point a person follows is
  round the corner, a step short of it. They stand over to their own side of the stretch they're
  on (to the right of the next one is along this one: round a corner to the left, that was a walk
  through the joining into the way straight on, where whoever came out turned into them at
  0.43 m), and stay till the other is clear of where the ways meet as well, whichever way they
  take (`shortFor`; while that one's walking: stood there, they're someone standing, like anyone).
  Out of one narrow place into a pocket, with another still to come through before the joining,
  they're waited for too (`_beyond`): let go there, the one waiting made for the nearer narrow
  place as the other came on into it, and one of them was sent back. Out of the last narrow place,
  with room from there to the joining, they aren't: that's someone to walk on and pass.
  Short of the joining is on the ground, not by how far along the way a person counts as having
  come: cutting the corner they're past it by that count while a step short of it where they
  stand (`_joinAt`), and went on to stand in the mouth of the narrow place. (Only where the narrow
  place opens onto the joining within a step or two. Set further back, there's room between.)
  Out of the narrow place is on the ground as well. The point a person follows turns the corner
  a step ahead of them, and by that count they're out of it with a metre of it still to walk
  (`leaving` on the person). They're waited for till they're out of it where they stand: let go of
  sooner, the one waiting set off into its mouth and the two stood face to face there till one
  went back. Someone in a narrow place themselves doesn't take them for met in the middle, though:
  they're a step from out, and nobody's sent back for that. And it's while they walk. If it's the
  one waiting they've stopped for, a step short of the end, they're someone standing: waited for
  still, each of the two stood for the other till the one coming out went back in.
  Round a corner to the right they don't step over: the right of their own
  stretch there is the mouth of the way the other is coming out of. Past where the ways meet
  already, the wait is at the last of the room, as it was.
- **A pocket between two narrow places.** Two who are each in a narrow place of their own, with
  room between them, haven't met in the middle of anything. Both walk on to the room, and whoever
  is out into it first waits there for the other. (They were taken for met in the middle, and one
  was sent back.) A pocket a metre long is still a close pass: half a metre, not less.
- **Single file.** A path with room for two abreast and no more is full from side to side while
  one person goes round another, and a quick walker gains only centimetres a second on a slow one:
  that's a quarter of a minute. Someone coming the other way had a step to the right to take for
  the one and a step to the left for the other, stopped facing both, and went on between them
  shoulder first at 0.4 m. So with someone coming within 9 m (`COMING`), whoever is out on the left
  of someone going their way, or behind and about to go round, falls back in line behind them
  (`single` on the person) till whoever's coming is by, and goes round afterwards. Whoever's coming
  keeps right of the pair, and never goes round the far side of someone falling in. Where three
  can walk abreast nobody gives up going round anybody. Not at the end of a path or on a crossing.
- **Crossing ways.** Whoever has the other on their right slows and lets them by. Someone on a
  roadway is never the one to wait. Nor, of two who aren't, is someone in a narrow place or on
  their way out of one (`tight`, `leaving`), for someone who isn't: stopped there for whoever is
  coming across where it comes out, they're stood in the way of them if that's where they're going.
- **Side by side to where their ways part.** Two walking the same way together, whose ways cross
  where they part (the one on the right is going off to the left of the other), settle it before
  they get there. Left to the corner, each turns into the other with no room to stop; and where
  one of the ways doubles back, each takes the other for someone coming at them, and both stand
  half a metre apart till one gives up and goes back. So from four metres short of it, by what each
  has planned, whoever's in front goes first and the other drops in behind and turns after them
  (`_parting` in `Crowd.js`; of two level, the lower number). Whoever turns the less counts as
  further in front, by half a metre a radian (`SHARPER`): someone doubling back comes round through
  where the other was walking, so they go second, and find it empty. Where both double back, the
  one behind keeps further back than usual (`DOUBLING`), clear of the way the first comes back by.
  It holds while the one in front is walking: stood, they're someone to go round, like anyone. Two
  whose ways part without crossing walk on as they were, and nobody waits.
- **Head-on at a bend.** Two coming opposite ways along the one way, who meet where it bends. Each
  cuts the corner, so from where either is facing the other is off to one side: someone standing
  in the way, to go round, or someone coming across it, to wait for. One of them took the other so,
  or both did, and neither had a step aside to take between two stretches; they stood till one
  gave it up and went back. So each person's own stretch is kept, and how far to the right of its
  middle they are on it (`on` and `lane`: the point they follow is a step ahead, often round the
  bend already), and two who are each on their way onto the other's stretch pass by those, as on
  the straight: each to their right, and not into each other while there isn't the room
  (`_oncoming`). Short of an easy bend (up to about 65°, `HARD`) a person sees others the way they
  face, and steps aside across the stretch they're on, no further than is clear where they come
  onto the next: what stands at the start of that is in front of them. At a bend each makes for a
  quarter of a metre more room than on the straight (`BEND`; all of it from half a square corner
  on, none straight on), where the path has it to give, and holds out for it only at a hard
  corner, all of it at a square one. A corner sharper than square (`SQUARE`) is left as it was:
  someone coming across. So is a joining of three ways where one of the two is leaving by another:
  how far over each is on their own stretch says nothing there of where they are to each other.
- **Who to step aside for.** Someone going round a slower walker who meets someone coming the other
  way is wanted a step to the left by the one and a step to the right by the other, and as far.
  They took neither, and stood facing whoever was coming, who had the edge of the path at their
  shoulder; one of them went back in the end. Now whoever is coming at them within a step and a
  half, and in their way, is who they step aside for first (`PRESSING`), and they drop back in
  behind the one they were passing. And two stood face to face with all the room there is between
  them, and not quite enough of it (a centimetre short, with a third person alongside), go by
  shoulder first after half a second (`STOOD`), if there's that much room, and not a stand till one
  gives it up. Neither rule is used at the end of a path, where those leaving are given the other
  side as it is.
- **Past someone standing, with someone coming.** Two who meet beside someone stood on the path (a
  player, as often as not) each have two people to mind: one to go round and one to step aside
  for. Those were a step one way and a step the other, taken by turns from one frame to the next
  as either came a centimetre nearer, which is no step at all: the two stood facing each other
  beside whoever it was for six seconds or more, till one went back. Now whose step it is is
  settled. Whoever is coming at a person within a step and a half is who they step aside for, in
  their way yet or not. Short of that, someone standing that near in front is who they go round,
  whoever is coming from further off. With someone coming who will be at whoever's standing before
  they are by themselves (`MEETING`), and room on that side for one and no more, they go round by
  their own side of the path if it has the room, so the two go by one each side; and if it
  hasn't, they wait behind till whoever's coming is through, as at any gap that takes one at a
  time. A wait there counts as a wait (`waited`), whether for someone coming at them or for
  someone walking by on the side they mean to step out to: it isn't being held up, and nobody
  gives it up and goes back for it. It's the same behind one of the crowd stood at the side of a
  path as behind a player. The room to go round someone in is the room a person keeps from them
  going by (more for a player than for one of the crowd), and held to a stand behind them it's
  measured where the person is, which is where their step out is taken. Where that leaves no way
  round at all, they're held up, and go back as anyone held up does: someone a centimetre either
  side of being in the way, held and let go a frame at a time, counts as held (they used to stand
  there for good).
- **At a kerb.** Those waiting keep to their own half of the path, side by side and then in rows, so
  the other half is clear for whoever is coming over. An island in the road holds as many as fit on
  its own half; nobody sets out for one with no room left. Whoever is in front goes first: nobody
  sets out from behind someone stood at the kerb who hasn't, and someone who set out as they came
  up, and finds those in front stopped there, waits with them. Nobody pushes past people who are
  only waiting to cross.
- **Where a path ends.** A person walks to the end on their own side of the path, stands a few
  seconds, turns where they are, and goes back. Someone who arrives to find another stood there (a
  player too) stops behind them, not beside, has their own few seconds where they've stopped, and
  turns back from there: nobody crowds in to the end, or moves up as those in front leave. Up to
  three metres from the end counts; anyone held up further back than that turns back as for any
  hold-up. Everyone standing keeps to their own half, as at a kerb, so the other half is clear for
  those leaving. Someone on their way over a road isn't held to this: they have the whole crossing.
- **Where it ends too narrow for two.** Nobody follows another into the end of a path that's too
  narrow to pass in. They stop at the last of the room before it, hard over to their own side,
  and the one inside comes out past them. Within three metres of the end that's as far as they go,
  as behind anyone stood at an end; further back, they wait there and go in when it's free.
- **Beside.** Nobody steps or drifts sideways into someone alongside them: a step aside goes only
  as far as leaves passing room, and waits for the rest. The same for someone a step in front and
  nearer than passing room: a step across is never one that brings them nearer than that.
- **How far along.** Where a person is along their way is measured along the path, not by how far
  off the point they follow is. Someone stood at the side for another is level with that point, not
  a step short of it, so the narrow place ahead of them is as near as it is: they know they're at
  its mouth, and wait there for whoever is coming out instead of meeting them in it. (At a bend,
  where the two are much the same, it's still how far off the point is.)
- **Nobody walks through anybody.** The one exception is a person held up on a roadway, who goes by
  shoulder first rather than stand in front of the traffic.

## Getting nowhere

Someone walking into something the path's measured width didn't allow for (three seconds of steps
and no ground gained) makes for the middle of the clear width first, then turns back from where they
stand. If they are stopped again straight after, they stand for a few seconds and try again. Someone
held up by another person for longer than they'll put up with turns back too. Wherever someone
turns back, the point they follow starts beside them and stays within the stretch that's planned: a
turn a step from a corner goes round the corner by the path.

This is for what nothing else allows for (a thing put on a path after it was measured), and it
should be rare: on Norfolk's map, four hundred people walked far off for ten minutes don't come to
it once. Two things keep it so. What the path's width did allow for is gone round by the person as
well as by the point they follow (above). And someone who has stopped where they meant to stop
isn't walking: wherever a person stops there is one place they're stopping at. Stepping aside for
somebody, they walk only what's left along the path and the step takes them across it; stopping
for a stand, the side they stop at is the side of what's clear both where they are and a step on.
(Two places, one for the person and one for the point they follow, and they'd go at one and step
back to the other for as long as they stood, with their time there never beginning.)

Nobody is ever taken away for being stuck. People leave only when their square goes out of range,
where they can't be seen going. `people.stats.events` counts, since the start: `waited` (for another,
at a gap or behind someone standing), `sidled`, `gaveWay` (went back out of a gap), `wentBack` (held up too long, or kept waiting by someone who never came), `jammed`,
`rested`, `squeezed` (shoulder first on a roadway), `gaveUp` (a crossing that never cleared),
`lingered` (stopped for a stand).

## A stand

Not everyone is always walking. Now and then a person steps to the side of the path, turns to face
it, stands for six to eighteen seconds looking about, and walks on. About one in twenty of those in
view is doing it at any time; `linger` scales that (0 for none).

They only stop where they're in nobody's way: where the clear width is enough that two can still
pass each other beside them; not on a crossing or within twelve metres of the kerb before one; not
within three metres of a corner; not before a narrow place; not on roadway or up against anything;
and not with anyone within three and a half metres, a player included, so nobody stops short in
front of someone. If someone does end up held up by them, they move on.

When each person stops, and for how long, comes from that person's own number and not from the
crowd's run of chances. With `linger: 0` the crowd walks exactly as it would have: a check that
measures one behaviour can turn this one off and change nothing else.

Feet go as fast as the ground goes by (`step` on the person, which `Figure.js` draws from): a step
to the side is taken as steps, and someone pressed up against a wall isn't striding on the spot.

## How far off, and how many

`Cells.js` cuts the city's paths into squares and gives them to `CityChunks` (`../CityChunks.js`,
through its own `new CityChunks(parent, manifest)`, `update` and `preload`, and nothing else of it)
as chunks with a near, a middling and a far version. Which of the three it's showing for a square is
how people in that square are treated:

| | within | walked | drawn |
|---|---|---|---|
| near | 34 m | in full: steering, each other, the players | every limb, bag and hat; shadows |
| middling | 90 m | the same | straight arms and legs |
| far | 210 m | the same, but nobody is looked for while there's nobody within metres, and nobody stops for a stand | two blocks and a ball |
| out of range | | not kept | |

Everyone is walked the same way at any distance: after the point they follow, at their own pace,
turning as fast as a person turns, round what stands on the path, waiting for the traffic.
Someone far off goes round a corner as someone near does, and is never moved further in a frame
than a step. What a square's tier changes is how its people are drawn, how often the ground
under them is asked for, and the one thing that costs: looking for other people.

Far off, **company** is anyone within seven metres: another of the crowd, or a player. Someone
with company looks for other people every frame, as someone near does, and so does whoever
they're with, so two people never go through each other at any distance, a narrow place is taken
one at a time, and the end of a path is queued at. Someone with no company doesn't look: there's
nobody to find. Company is looked for a few times a second and lasts a second after the last of
it has gone. A square coming nearer finds everyone in it exactly where they'd be had it been
near all along: nobody is found stood in somebody, and nobody is moved.

Most of those far off are by themselves most of the time, which is what keeps them cheap.

A square that comes into range gets its share of people at once, while it's too far off to see
them arrive. A square that goes out gives its people up. Nobody appears close to. However many
squares are in range, there are never more than `max` people, and all of them are drawn in four
instanced meshes with one shared material.

What the scene holds doesn't change with any of this. The four meshes are made once, each as large
as it will ever need to be (`max` people's worth), named, and left in the scene; a tier showing or
not showing changes only how many of a mesh's instances are drawn. So a count of the scene's objects
(`stream/sceneCount.js` counts the crowd by what's allocated) is the same whether everyone is near,
far, or gone. The squares' own marker objects hang from a holder that is in no scene.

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

Which crossings wait for a light is the adapter's to say, and its header has the whole account. In
short: a person can only wait for a light that changes, and the scene runs one junction's (Saint
Paul's at Brambleton). All four of the map's crossings there are waited at: three by the lanes' own
stop lines, one named in `LIT`. Every other signal head in the scene is drawn once and never
changes, so there is nothing at them to wait for. The one crossing under a steady hand (`HAND`, at
Wood and Charlotte) is left out of the walk. When another junction's lights are made to change, its
crossings go in `LIT` by the name of the light that holds the cars, and nothing else is needed.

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
