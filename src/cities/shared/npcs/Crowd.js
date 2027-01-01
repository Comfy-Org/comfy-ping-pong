import { seeded, clamp, wrap } from './random.js';
import { wet, FUNNEL } from './WalkGraph.js';

/**
 * The people themselves: who's where, where each is going, and how they keep out of each other's
 * way and out from under the traffic. No picture of them is made here (Figures.js draws what this
 * works out), and nothing here needs three.js or a browser, so a check can walk a crowd for an hour
 * in a second.
 *
 * HOW ONE WALKS. Each person follows a point that runs ahead of them down the middle of the path,
 * a little to the right of it as people do: the point keeps to the path exactly, turning its corners
 * square, and the person walks toward it at their own pace, which rounds the corners off. Where they
 * are along the way is a count of metres since they set out (`odo`), so everything ahead of them
 * (the next crossing, the place to wait for it) is a number to compare with that.
 *
 * WHAT STANDS ON THE PATH (a tree, a post, the end of a wall: WalkGraph.clear) the point goes
 * round, a step ahead of the person, who comes after it by the short way. Round a corner, or past
 * the end of a wall, the short way is across the thing itself. So a person minds it for themselves
 * as well (`_astray`): clear of what stands on the path where they are, and in line for what
 * stands on it for a few metres ahead, on the stretch they're on and round a bend onto the next
 * one. Out of line, they step over as they walk, and slow for it, rather than walk on into the end
 * of the thing and slide along it. It's for walking on: someone stood, or held to a stand by
 * someone else, or in the last step to where they're stopping, is left where they are.
 *
 * WHERE THEY GO. Nowhere in particular: at each joining of paths, mostly straight on, sometimes a
 * turn, now and then over a crossing; back the way they came from a dead end.
 *
 * EACH OTHER. Someone coming the other way: both keep right. Someone slower ahead: round them where
 * there's room, behind them where there isn't. Someone coming across: whoever has the other on
 * their right slows, and lets them by. Anyone given in `people` (the players) is gone round the same
 * way, with more room, and is never the one to give way. Nobody steps or drifts sideways into
 * someone alongside them.
 *
 * SIDE BY SIDE TO WHERE THEIR WAYS PART. Two walking the same way together, the one on the right
 * about to go off to the left of the other: at the corner each turns into the other, with no room
 * left to stop in and nobody to see coming, and where one of the ways doubles back each takes the
 * other for someone coming at them, and both stand till one gives up and goes back. So it's settled
 * a few metres before, from what each has planned (`_parting`): whoever's in front goes first, and
 * the other drops in behind them and turns after them. Of two about level, it's the one who turns
 * the less: whoever doubles back comes round through where the other was walking, and is better
 * doing it behind them. Two whose ways part without crossing walk on as they were.
 *
 * HEAD-ON AT A BEND. Two coming opposite ways along the one way, who meet where it bends, each
 * cutting the corner. From where either faces, the other is off to one side: someone standing in
 * the way to go round, or coming across it to wait for, to one of them or to both; and neither,
 * between two stretches, had a step aside to take. They stood till one gave it up and went back.
 * So each person's own stretch is kept, and how far to the right of its middle they are on it (`on`,
 * `lane`), and two who are each on their way onto the other's stretch (`_oncoming`) pass by those,
 * as they would on the straight: each to their right, and not into each other while there isn't
 * the room. Short of an easy bend a person looks the way they face, and steps aside across the
 * stretch they're on, no further than is clear where they come onto the next. At a bend they make
 * for a little more room than on the straight (`BEND`), where the path has it, and hold out for it
 * only at a hard corner. Past a square corner, or where three ways meet and one of the two is
 * leaving by another, it's someone coming across, as it was.
 *
 * WHO TO STEP ASIDE FOR. Someone going round a slower walker who met someone coming the other way
 * was wanted a step to the left by the one and a step to the right by the other: they took
 * neither, and stood facing whoever was coming till one of them went back. Whoever's coming at
 * them within a step and a half, and in their way, is who they step aside for (`PRESSING`). And two
 * stood face to face with all the room there is between them, and not quite enough of it, go by
 * shoulder first after half a second (`STOOD`), if there's that much. Neither at the end of a path.
 *
 * SINGLE FILE. Someone quick going round someone a little slower gains a few centimetres a second
 * on them: the two are side by side for a quarter of a minute, and on a path with room for two
 * abreast and no more, that's the path full from side to side. Whoever came the other way was
 * wanted a step to the right by the one and a step to the left by the other, stopped facing the
 * two of them, and went on between them shoulder first, 0.4 m from each. So nobody is passed, with
 * someone coming, where three can't walk abreast. With someone coming the other way within nine
 * metres (`COMING`, `faced`), whoever's out on the left of someone going their way, or behind them
 * and about to go round, is back in line behind them (`_fallIn`, `single`) till whoever's coming
 * has gone by, and goes round them afterwards. It's the one on the left that falls in: the one on
 * the right is where they should be. Whoever's coming keeps right of the pair as of anyone, and
 * doesn't go round the far side of someone who's falling in. Once they're by the one in front
 * it's each to their right, as ever. With room for three nothing is changed, and nor is it at the
 * end of a path or on a crossing.
 *
 * PAST SOMEONE STANDING, WITH SOMEONE COMING. Two who met beside someone stood on the path (a
 * player, as often as not) each had two people to mind: whoever's standing, to go round, and
 * whoever's coming, to step aside for. Round the one was a step one way and aside for the other a
 * step the other way, by turns from one frame to the next as either came a centimetre nearer:
 * neither step was taken, the two stood facing each other beside whoever it was, and after six
 * seconds or more of it one of them went back. So whose step it is is settled. Whoever's coming at
 * a person within a step and a half is who they step aside for, in their way yet or not. Short of
 * that, someone standing that near in front of them is who they go round, whoever's coming from
 * further off. With someone coming who'll be at whoever's standing before they're by themselves
 * (`MEETING`), and room on that side for one and no more, they go round by their own side of the
 * path if it has the room; and if it hasn't, they wait behind till whoever's coming is through,
 * as at any gap that takes one at a time. A wait there is a wait (for someone coming at them, or
 * for someone walking by on the side they mean to step out to): it isn't being stuck, and nobody
 * gives it up and goes back for it. And nobody steps across into whoever's a step in front of them.
 * Where there's no way round at all (the room beside whoever's standing a few centimetres short,
 * and no further over to go), that's being held up, and they go back for it: held and let go by
 * turns, a frame at a time, counts as held.
 *
 * THE END OF A PATH. To the end of it on their own side, a moment's stand, and back from where
 * they stood. Someone who finds another stood there already stops behind them, stands their own
 * moment there, and turns back from there: nobody crowds in to the end, or moves up as those in
 * front leave. All of them on their own side of the path, as at a kerb, so the other side is clear
 * for those leaving. Till a person turns, ahead of them is still the end and whoever's at it.
 * Where the end is too narrow for two to pass in, nobody follows another into it: they stop at the
 * last of the room before it, and the one inside comes out past them.
 *
 * A NARROW PLACE (a tree in the sidewalk, a post, a gap between a wall and a bench) takes one at a
 * time. Whoever's in it comes through; whoever isn't waits at its mouth, to one side, till they're
 * out. With neither in it yet, it's whoever has nowhere short of it to stand aside that comes
 * through, and whoever has the room that waits (`_prior`); both or neither, the first of the
 * two by who they are. Two who meet in the middle of one go by shoulder first if there's that much room, and if
 * there isn't, the one who's come less far into it goes back. Nobody walks through anybody. (One
 * exception: someone held up on a roadway doesn't stand there in front of the traffic, or go back
 * into it. They go by shoulder first, however little room there is.)
 * Too narrow is by the room there is to pass in, which isn't always the width (`_passable`). Each
 * keeps to their own side: the room is from my side of the path where I am to the far side of it
 * a step on, where whoever's coming is before they're by. Where what's clear of a path runs at a
 * slant across it (the walk beside a wall that isn't square to it), that's less than its width,
 * and a place with passing room across it has none to pass in. Taken for room for two, it was
 * where someone waiting for whoever was coming stopped, to be squeezed past where they stood.
 * And two each in a narrow place of their own, with room between the two, haven't met in one:
 * they walk on to the room, and whoever's out into it first waits there for the other. (Taken
 * for met in the middle, one of them was sent back.) Nor have two who are level with each
 * other at the mouth of one, a step into it and a step from out of it, and clear of each other
 * across the path (`LEVEL`): they're by each other, in the room there is there.
 * Someone on another path beside this one, 2.5 m to one side or more, is nobody to wait for. But
 * nobody on a person's own way is that (`_onWay`), or coming round a bend in it, however far
 * across the path the two of them are: a person's own step over to wait is in that count, and at
 * the mouth of a narrow place it put whoever was round the corner 2.5 m to one side of them. No
 * wait then, and no step; and a centimetre back, waiting again, every frame or two.
 * A wait is given up, for another way, when whoever it's for has stood twelve seconds themselves
 * and come no nearer (`WAIT`). It isn't given up for people on their way: while someone waited
 * for is walking (`due`) the count starts again, whether that's one person or a few through one
 * behind another, short of half a minute of them (`WAIT_LONG`). (One count of twelve for the lot
 * was up as the last of them came out: whoever had stood for them all turned and left, with the
 * way clear a step later.)
 * And nobody waits for someone who's standing for somebody else. With neither in the narrow place
 * yet, whoever has stopped at the far mouth of it for people on their way isn't coming through
 * till they're by: it's the other's to go meanwhile, with them, whichever of the two is the
 * first by who they are (`held`, in `_mind`; who a wait is for is `dueFor`). Made to wait, they
 * stood at the near mouth in the way of the people the first was standing for, and gave the wait
 * up after twelve seconds of the first standing still. (Somebody else: between two alone, the
 * one who's stopped for the other is waited for as before.)
 * The slant is counted along one stretch of the way at a time: round a corner the next stretch
 * lies another way, and its sides aren't to be set against this one's. And it makes a place to
 * wait before only for someone with somewhere to wait: with no place short of it wide enough to
 * be passed in, they'd stand in it, in the way of whoever came through. They go on, as on any
 * path with the room, and by shoulder first if it comes to that.
 * The place to wait isn't where three ways or more join (`JOINING`), if there's a place short of
 * that: whoever comes out of the narrow place there may turn any of them, and someone stood at its
 * mouth, on the right of their own way in, is in the way of whoever turns that way out.
 * With no place short of that, and the ways meeting between them and the narrow place still,
 * it's where they are (`mouthShort`): not on through the joining to the last of the room, in the
 * mouth of the narrow place. That's how it is round a square corner from one, where there's no
 * seeing who's in it till the point a person follows is round the corner, a step short of it
 * themselves. There they stand, over to their own side of the stretch they're on, till whoever
 * came out is clear of where the ways meet too, whichever of them they take (`shortFor`): out
 * of the narrow place isn't through the joining. (While that one's walking. Stood there, they're
 * someone standing, as anyone is.) (And short of the joining is on the ground: someone cutting
 * the corner is past it by how far along their way they've come, and a step short of it where
 * they stand. `_joinAt`.) Out of the narrow place is on the ground too: the point someone
 * follows turns the corner a step ahead of them, and by that count they're out of it with a
 * metre of it still to walk (`leaving`). Waited for till they're out of it where they stand,
 * while they walk (stood there for the one who waits, they'd each be waiting for the other);
 * and not stopped in it, or in the mouth of it, for someone coming across the joining, who
 * may be coming to go in. Nor is out of one narrow place into a pocket, with another to
 * come through before the ways meet (`_beyond`): let go of there, the one waiting set off for the
 * nearer narrow place as the other came on into it, and the two met in the middle. Out of the
 * last of them, with room from there to the joining, they're someone to walk on and pass.
 * (Over to the right of the stretch round the
 * corner is along this one. Round a corner to the left it was a walk on through the joining, to
 * stand in the way straight on: whoever came out turned into them, and the two went by shoulder
 * first. Round a corner to the right, they stay as they are: over to the right of their own
 * stretch there is into the mouth of that way.)
 * At a kerb, those waiting keep to their own side of the path, side by side and in rows behind,
 * so whoever's coming over has the other side to land on; and nobody sets out for an island in
 * the road that has no room left on it.
 * Whoever's in front at the kerb goes first: nobody sets out from behind someone stood there who
 * hasn't, and someone who has set out and finds them stopped at the kerb in front waits with them.
 * (The kerb isn't the roadway: nobody goes shoulder first past people who are only waiting to cross.)
 *
 * STUCK. Someone walking and getting nowhere (up against something the path's width didn't allow
 * for) first makes for the middle of the path; then turns back; and if that's no good either,
 * stands a while and tries again. They're never taken away for it: people leave only by going out
 * of range (Pedestrians.js), where nobody sees them go. It's for what nothing else allows for, and
 * rare: what the path's width did allow for is gone round (above), and someone who has stopped
 * where they meant to stop isn't walking. So wherever a person stops there's one place they're
 * stopping at: stepping aside for somebody, they walk only what's left along the path, and the
 * step takes them across it. (Walked at the point they follow as well, which beside a gap can't be
 * where they're stepping to, they'd go at it and step back from it for as long as they stood.)
 *
 * A STAND. Now and then someone steps to the side of the path, turns to it and stands a while
 * looking about, then walks on: where the path is wide enough that two can still pass beside them,
 * and nowhere near a kerb, a corner, a narrow place or anyone else who's standing. How often is the
 * city's to say (`linger`: 1 as it comes, 0 never). When and for how long comes from each person's
 * own number, not from the crowd's run of chances, so who walks where is the same with or without.
 * The side they stop at is the side of what's clear both where they are and a step on, where the
 * point they follow is: the one place, so they come to a stop at it and their time there runs.
 *
 * TRAFFIC. Where a lane of traffic runs over the path ahead (a gate: Lanes.js), a person stops at
 * the kerb before it and looks: at every vehicle that could reach any lane of the crossing before
 * they're over it, and at the light that holds those lanes, now and for as long as crossing takes.
 * Only when all of it is clear do they set out, briskly; caught out halfway, they hurry. A crossing
 * the city has given a light of its own (`signal` on the path) is waited at the same way.
 * `inRoad` is the people on a carriageway that isn't held at a red: the list a city hands its
 * traffic, so that cars stop for them as they do for a player.
 *
 * FAR OFF (`tierAt`, from Cells.js). Everyone is walked the same way at any distance: after the
 * point they follow, at their own pace, turning as fast as a person turns, round what stands on
 * the path. So nobody far off goes round a corner square, or is moved further in a frame than a
 * step. The one thing spared someone far off is the looking for other people, and only while
 * there's nobody to find: with anyone within a few metres (`COMPANY`: another of the crowd, or a
 * player) they're looked for every frame, as near, and so is whoever that is. So all of the above
 * holds at any distance, and a street coming nearer has everyone in it where they'd have been had
 * it been near all along. (Nobody far off starts a stand at the side of the path, either.)
 */

/** How far ahead of a person the point they follow runs (m). */
const LEASH = 1.1;
/** A person's own half-width (m), and the room one leaves another, and a player. */
const BODY = 0.28;
const ROOM = 0.72;
const BERTH = 0.9;
/** The least room beside someone to go past them without brushing (m, middle to middle). */
const PASSING = 0.56;
/** And turned shoulder first, as people do in a gap (m, middle to middle). */
const SIDLE = 0.36;
/** How far ahead someone coming the other way is taken notice of, and a narrow place between is looked for (m). */
const SEEN = 6.5;
/**
 * How far off someone coming the other way is, for whoever's walking beside someone going their
 * own way to be back in line with them before they're here (m): see "single file", in `_mind`.
 */
const COMING = 9;
/** Nearer than this, two people are brushing: eased apart (m, middle to middle). */
const CLOSE = 0.5;
/** A path this wide or more has room to stand aside in while someone comes by (m). */
const ASIDE = 0.8;
/** How far apart along a path its width is asked after, looking ahead (m): as it's measured (WalkGraph's stations). */
const STEP = 0.5;
/** Nearer than this to where three ways or more meet is no place to stand and wait for someone to come through a narrow place (m). */
const JOINING = 1.5;
/** How far apart people stand side by side at a kerb (m, middle to middle). */
const ABREAST = 0.6;
/** How much of a queue one person takes up (m). */
const QUEUE = 0.75;
/** How fast a person steps aside (m/s). */
const SIDESTEP = 0.9;
/** How far in from the edge of what's clear someone stands (m), and the least clear width to stop and stand at the side of: two can still pass each other in what's left. */
const INSET = 0.1;
const STAND = ROOM + PASSING + INSET + 0.02;
/** How far round from the way they were going someone standing at the side of a path turns, to face it (radians). */
const FACE = 1.25;
/**
 * Far off, anyone this near is company: each looks for the other, as anyone near does (m).
 * (Further than anyone is taken notice of, `SEEN`: by the time it matters, both are looking.)
 */
const COMPANY = 7;
/** Held up by someone this near the end of a path, a person has come as far as they're going (m). */
const ENDS = 3;
/** How far before the nearest lane the wait is, when there's no kerb to wait at (m). */
const BACK = 3;
/** A lane's half-width as a person counts it: clear of it this far past its middle (m). */
const LANE = 2.4;
/** How far ahead the way is kept planned (m). */
const AHEAD = 40;
/** How far ahead a person lines themselves up for what stands on the path (m). */
const LOOK = 3;
/** Someone coming the other way this near in front, and in the way, is who a person steps aside for first (m). */
const PRESSING = 1.5;
/**
 * Someone coming the other way who'll be where someone's standing in front of me before I'm this
 * far past them meets me there (m): no nearer me than twice my own way there and this much more.
 */
const MEETING = 2.5;
/** This near behind someone standing I'm as good as beside them: on round, the way I was going (m). */
const SHORT = 0.3;
/** How long two stand face to face, neither with room to step further, before they go by shoulder first (s). */
const STOOD = 0.5;
/** This little ahead of me, someone coming the other way is level with me: beside me, going by, and not ahead to be met (m). */
const LEVEL = 0.3;
/** How long someone stands waiting for somebody who's standing themselves, and coming no nearer, before they give it up and go back (s). */
const WAIT = 12;
/** …and how long for people who keep coming, one behind another, before they do (s). */
const WAIT_LONG = 30;
/**
 * How sharp a bend two coming opposite ways still pass at as they would on the straight, each
 * keeping to their side: one less the cosine of the turn, so 0 is straight on and 1 a square corner.
 * (Sharper, and they're coming across each other's way: one waits.)
 */
const SQUARE = 1.1;
/**
 * How much more room across the path two leave each other who pass at a bend in it (m): both cut the
 * corner, and are that much nearer as they go by than they are across the path. They make for all
 * of it from half a square corner on (`EASY`), where the path has it to give; and don't walk into
 * each other for want of it only at a corner sharper than `HARD`, all of it at a square one.
 */
const BEND = 0.25;
const EASY = 0.3;
const HARD = 0.6;
/** How far before the place two people's ways part it's settled which of them goes first (m). */
const PARTING = 4;
/** How much further in front someone is counted there for each radian less they turn than the other (m). */
const SHARPER = 0.5;
/** How much further behind someone keeps who follows a person about to double right back (m). */
const DOUBLING = 0.8;
/** A hurry (m/s). */
const JOG = 2.6;

/** The next of a person's own run of chances, from 0 up to 1 (mulberry32, kept on them as `dice`). */
function roll(a) {
  a.dice = (a.dice + 0x6d2b79f5) | 0;
  let t = Math.imul(a.dice ^ (a.dice >>> 15), 1 | a.dice);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The same stretch of a way, walked the same way? (Steps of two people's plans.) */
const same = (p, q) => !!p && !!q && p.edge === q.edge && p.dir === q.dir;

const KIND_WEIGHT = { sidewalk: 1, path: 0.8, steps: 0.5, crossing: 0.4 };
const NONE = [];

export class Crowd {
  /**
   * @param graph where they walk (WalkGraph.js)
   * @param obstacles what stands in the way (Obstacles.js), or null
   * @param lanes the traffic (Lanes.js, already marked on the graph), or null
   * @param groundAt (x, z) → y, or null for flat ground
   * @param max how many people there can be at once
   * @param pace the slowest and fastest anyone ambles (m/s)
   */
  constructor({ graph, obstacles = null, lanes = null, groundAt = null, max = 64, seed = 1, pace = [1.05, 1.55], linger = 1 }) {
    this.graph = graph;
    this.obstacles = obstacles;
    this.lanes = lanes;
    this.groundAt = groundAt;
    this.pace = pace;
    /** How much standing about there is: 1 as it comes, more for more of it, 0 for none. */
    this.linger = linger;
    this.random = seeded(seed);
    this.time = 0;
    this.count = 0;
    /** Everyone there could be: `active` says who's there now. A person keeps their place in this list for life. */
    this.agents = Array.from({ length: max }, (_, id) => ({ id, active: false, plan: [], pending: [], road: { x: 0, y: 0, z: 0 } }));
    /** The people on a carriageway that traffic isn't being held off: { x, y, z } each. */
    this.inRoad = [];
    this._people = [];
    this._hash = new Map();
    this._w = { lo: 0, hi: 0 };
    this._isle = { lo: 0, hi: 0 };
    this._right = 0;
    this._across = 0;
    this._nth = 0;
    this._room = { nose: 0, tail: 0 };
    this._p = { x: 0, z: 0 };
    // (`_astray`: the stretch it measured across, and what it found clear there.)
    this._on = null;
    this._lo = 0;
    this._hi = 0;
    this._lead = 0; // (`_parting`: how far ahead along the way the other is)
    this._berth = 0; // (and how much more than the usual to keep behind them)
    this._frame = 0;
    /** What's happened since it began, for the checks: how often someone gave way, went back, or stood stuck. */
    this.events = { waited: 0, gaveWay: 0, sidled: 0, wentBack: 0, gaveUp: 0, jammed: 0, rested: 0, squeezed: 0, lingered: 0 };
  }

  // ------------------------------------------------------------------ coming and going

  /**
   * Puts someone on an edge, `s` metres along it, walking toward its `b` end (dir 1) or its `a`
   * end (−1). Returns them, or null if everyone's out already or the edge is shut.
   */
  spawn(edge, s, dir = 1) {
    if (this.count >= this.agents.length || !this.graph.clear(edge, this.obstacles, BODY)) return null;
    const a = this.agents.find((x) => !x.active);
    const r = this.random;
    const sigma = dir > 0 ? s : edge.len - s;
    a.active = true;
    a.visitor = false;
    a.seed = (r() * 4294967296) >>> 0;
    a.pref = this.pace[0] + (this.pace[1] - this.pace[0]) * r();
    a.speed = a.pref * 0.9;
    a.side = BODY + 0.05 + r() * Math.max(0, edge.half - BODY - 0.1); // how far right of the middle they like to walk
    a.lat = a.side;
    a.odo = sigma;
    a.plan.length = a.pending.length = 0;
    a.plan.push({ edge, dir, start: 0 });
    a.from = a.last = a.back = a.on = a.stepOn = null;
    a.met = a.meet = Infinity; // how far off the nearest of those walking toward them is: last frame's, and this frame's so far
    a.faced = a.face = Infinity; // and the nearest coming the other way on their own path, walking or stood: likewise
    a.single = false; // back into line with someone going their way, while whoever's coming goes by
    a.mouthShort = a.waitShort = false; // waiting for a narrow place short of where ways join before it: found so, and doing so
    a.shortFor = a.shortJoin = a.mouthJoin = -1; // (for whom, and where it is they join)
    a.lastAt = 0;
    a.shortAt = -9; // (as of which frame)
    a.inLine = Infinity; // (how far ahead of them that someone is)
    a.stander = -1; // the pace someone standing in front has them down to (-1: nobody has)
    a.heldAt = -9; // the frame they were last held to a stand by someone, with nothing to wait for
    a.passer = 0; // someone walking by right beside them: 1 on their right, 2 on their left
    a.pressed = a.coming = a.lets = a.rounding = false;
    a.far = sigma;
    a.lane = 0;
    a.hold = a.crossing = null;
    a.pause = a.blocked = a.squeeze = a.turned = a.jam = 0;
    a.rest = a.mid = a.sidle = a.turn = a.yielded = a.kept = a.inTight = a.px = a.pz = a.own = a.right = a.stepTo = a.stand = 0;
    // Their own run of chances, for when they next stop for a look about and for how long.
    a.dice = a.seed;
    a.inWay = -9;
    a.bother = 0;
    a.lingerIn = this.linger > 0 ? (15 + 300 * roll(a)) / this.linger : Infinity;
    a.step = 0;
    a.turnTo = 1;
    a.queued = a.yielding = a.due = a.giveWay = a.tight = a.leaving = a.kerb = a.beside = a.ends = false;
    a.dueFor = -1;
    a.roomRight = a.roomLeft = Infinity;
    a.company = 0;
    a.cared = false;
    a.toEnd = Infinity;
    a.w = edge.half * 2;
    a.scanned = -1;
    a.pinchAt = a.pinchW = a.pinchTo = Infinity;
    a.mouthAt = 0;
    a.patience = 1.5 + r() * 2;
    a.blocker = 0;
    a.tier = 0;
    a.at = a.lat;
    a.phase = r() * Math.PI * 2;
    a.look = 0;
    a.waiting = false;
    a.vx = a.vz = 0;
    this._gates(a, a.plan[0]);
    this._carrot(a);
    a.x = this._p.x;
    a.z = this._p.z;
    a.here = a.odo;
    a.left = a.lo;
    a.heading = Math.atan2(edge.ex * dir, edge.ez * dir);
    a.y = this.groundAt ? this.groundAt(a.x, a.z) || 0 : this.graph.height(edge, s);
    this.count++;
    return a;
  }

  remove(a) {
    if (!a.active) return;
    a.active = false;
    a.plan.length = a.pending.length = 0;
    a.hold = a.crossing = null;
    this.count--;
  }

  clear() {
    for (const a of this.agents) this.remove(a);
    this.inRoad.length = 0;
  }

  // ------------------------------------------------------------------ the way ahead

  /** Where the path goes on from the end of a step: mostly straight ahead, sometimes a turn, and back again from a dead end. */
  _next(step) {
    const { graph } = this;
    const { edge, dir } = step;
    const at = dir > 0 ? edge.b : edge.a;
    const fx = edge.ex * dir;
    const fz = edge.ez * dir;
    let total = 0;
    const ways = [];
    for (const e of graph.nodes[at].edges) {
      if (e === edge || !graph.clear(e, this.obstacles, BODY)) continue;
      const d = e.a === at ? 1 : -1;
      const straight = (1 + fx * e.ex * d + fz * e.ez * d) / 2; // 1 dead ahead … 0 straight back
      // (Halfway over a road, the rest of the crossing is where you're going.)
      const w = edge.kind === 'crossing' && e.kind === 'crossing' ? 4 : (0.15 + straight * straight) * (KIND_WEIGHT[e.kind] ?? 0.8);
      ways.push(e, d, w);
      total += w;
    }
    if (!ways.length) return { edge, dir: -dir, start: step.start + edge.len };
    let pick = this.random() * total;
    let i = 0;
    for (; i < ways.length - 3; i += 3) if ((pick -= ways[i + 2]) < 0) break;
    return { edge: ways[i], dir: ways[i + 1], start: step.start + edge.len };
  }

  /**
   * What has to be looked at before walking a step: each lane over it, and its own light if it has
   * one. Each is a stretch of roadway on the way, `wetFrom` to `wetTo` (metres since they set out):
   * for a lane, its own width about where it runs (`odo`); for a light, the roadway under the edge,
   * which an island in the middle makes two stretches of. `end` is where they're clear of it, and
   * `back` how far short of it they wait when there's no kerb to say.
   */
  _gates(a, step) {
    const { edge, dir, start } = step;
    const signal = edge.signal;
    if (signal && edge.dry) {
      let from = 0; // (along the way they're walking it)
      const n = edge.dry.length;
      for (let i = 0; i <= n; i++) {
        const dry = i < n ? edge.dry[dir > 0 ? i : n - 1 - i] : null;
        const to = !dry ? edge.len : dir > 0 ? dry[0] : edge.len - dry[1];
        if (to - from > 0.05) a.pending.push({ gate: null, signal, odo: start + from, wetFrom: start + from, wetTo: start + to, end: start + to, back: 0.3, dir });
        if (dry) from = Math.max(from, dir > 0 ? dry[1] : edge.len - dry[0]);
      }
    } else if (signal) {
      // (Nothing known of its kerbs: roadway from end to end.)
      const odo = start + Math.min(1.5, edge.len / 2);
      a.pending.push({ gate: null, signal, odo, wetFrom: odo - LANE / 2, wetTo: start + edge.len, end: start + edge.len, back: LANE, dir });
    }
    const n = edge.gates.length;
    for (let i = 0; i < n; i++) {
      const gate = edge.gates[dir > 0 ? i : n - 1 - i];
      const odo = start + (dir > 0 ? gate.s : edge.len - gate.s);
      a.pending.push({ gate, signal: null, odo, wetFrom: odo - LANE / 2, wetTo: odo + LANE / 2, end: odo + LANE, back: LANE, dir });
    }
    if (signal && n) a.pending.sort((p, q) => p.odo - q.odo);
  }

  /** Keeps the way planned a little ahead, and through to the far kerb of any crossing it's reached. */
  _extend(a) {
    const plan = a.plan;
    for (let guard = 0; guard < 16; guard++) {
      const last = plan[plan.length - 1];
      if (last.start + last.edge.len >= a.odo + AHEAD && last.edge.kind !== 'crossing') break;
      if (plan.length >= 24) break;
      const step = this._next(last);
      plan.push(step);
      this._gates(a, step);
    }
  }

  /**
   * Turns back the way they came, from where they are themselves: the point they follow is put
   * beside them, and runs on ahead the other way from there. (Not from where it was: that's a step
   * further on, toward whatever turned them back.)
   */
  _turn(a) {
    const { edge, dir } = a.plan[0];
    const s = clamp((a.x - edge.ax) * edge.ex + (a.z - edge.az) * edge.ez, 0, edge.len);
    a.plan.length = a.pending.length = 0;
    a.plan.push({ edge, dir: -dir, start: a.odo - (dir > 0 ? edge.len - s : s) });
    a.from = a.last = a.back = null;
    a.lat = -a.lat; // (their right is the other side of the path now)
    a.hold = a.crossing = null;
    a.waiting = a.queued = a.kerb = false;
    a.stand = 0;
    a.turned = 8;
    a.scanned = -1;
    this._gates(a, a.plan[0]);
    // (What's behind them now on this edge isn't theirs to wait for.)
    while (a.pending.length && a.pending[0].odo < a.odo) a.pending.shift();
  }

  /**
   * Back from the end of a path, after a moment's stand there. At the end itself the way back is
   * planned already, and whatever's to be waited for on it: onto that, with the point they follow
   * left where it is (which is on their left now, so they don't cut across the path to turn).
   * Short of the end, because someone was stood there already: back from where they are.
   */
  _back(a) {
    a.pause = 0;
    const step = a.plan[0];
    const next = a.plan[1];
    if (next && next.edge === step.edge && a.odo >= next.start - 1e-3) {
      a.plan.shift();
      a.from = a.last = a.back = null;
      a.lat = -a.lat;
      a.turned = 8; // (and not back to the end again because someone's in the way out)
      a.scanned = -1;
    } else if (!a.crossing) this._turn(a);
  }

  /** The point a person follows → this._p, kept inside the path's clear width. Returns its step. */
  _carrot(a) {
    const plan = a.plan;
    // (Not round the end of a path: the person goes back from it themselves, `_back`.)
    // (`from`: the stretch it's just left, which the person themselves is on for a step yet.
    // `last` is the same, and is kept once they're off it: `_step` asks whether they're past its end.)
    while (plan.length > 1 && plan[1].edge !== plan[0].edge && a.odo - plan[0].start > plan[0].edge.len) a.from = a.last = plan.shift();
    const step = plan[0];
    const e = step.edge;
    const sigma = clamp(a.odo - step.start, 0, e.len);
    const s = step.dir > 0 ? sigma : e.len - sigma;
    const w = this.graph.width(e, s, this._w);
    // (To a person's right is the edge's left when they're walking it backwards.)
    let lo = step.dir > 0 ? -w.hi : w.lo;
    let hi = step.dir > 0 ? -w.lo : w.hi;
    if (a.latMin > lo) lo = Math.min(a.latMin, hi);
    if (a.latMax < hi) hi = Math.max(a.latMax, lo);
    const lat = clamp(a.lat, lo, hi);
    this._p.x = e.ax + e.ex * s - step.dir * e.ez * lat;
    this._p.z = e.az + e.ez * s + step.dir * e.ex * lat;
    a.lo = lo;
    a.hi = hi;
    return step;
  }

  // ------------------------------------------------------------------ the road

  /**
   * The nearest dry ground on the way at or before `odo`, looking back from step `i`: where to stand
   * and wait, a little in from its edge. null if the way is roadway right back to where they are.
   */
  _kerb(a, i, odo) {
    const plan = a.plan;
    for (let j = i; j >= 0; j--) {
      const { edge, dir, start } = plan[j];
      const upTo = Math.min(odo - start, edge.len);
      if (upTo < 0) continue;
      if (!wet(edge)) return start + upTo - 0.3; // (a sidewalk: its end is the kerb)
      let best = null;
      for (const [s0, s1] of edge.dry ?? NONE) {
        const lo = dir > 0 ? s0 : edge.len - s1;
        const hi = Math.min(dir > 0 ? s1 : edge.len - s0, upTo);
        if (hi >= lo && (best === null || hi > best)) best = Math.max(lo, hi - 0.35, (lo + hi) / 2 - 0.35);
      }
      if (best !== null) return start + best;
    }
    return null;
  }

  /**
   * Is there an island to stand on, on the way between two places? (A stretch of dry ground a pace
   * and a half long.) Where it begins and ends along the way is left in this._isle.
   */
  _island(a, from, to) {
    const isle = this._isle;
    for (const { edge, dir, start } of a.plan) {
      if (start > to) break;
      if (start + edge.len < from) continue;
      if (!wet(edge)) {
        isle.lo = Math.max(from, start);
        isle.hi = Math.min(to, start + edge.len);
        if (isle.hi - isle.lo >= 1.5) return true;
        continue;
      }
      for (const [s0, s1] of edge.dry ?? NONE) {
        isle.lo = Math.max(from, start + (dir > 0 ? s0 : edge.len - s1));
        isle.hi = Math.min(to, start + (dir > 0 ? s1 : edge.len - s0));
        if (isle.hi - isle.lo >= 1.5) return true;
      }
    }
    return false;
  }

  /** Where the middle of the path is, `odo` metres along the way → out.x, out.z. */
  _where(a, odo, out) {
    const plan = a.plan;
    let i = 0;
    while (i < plan.length - 1 && odo - plan[i].start > plan[i].edge.len) i++;
    const { edge, dir, start } = plan[i];
    const sigma = clamp(odo - start, 0, edge.len);
    const s = dir > 0 ? sigma : edge.len - sigma;
    out.x = edge.ax + edge.ex * s;
    out.z = edge.az + edge.ez * s;
    return out;
  }

  /**
   * The next thing ahead to wait for, with everything that has to be clear at once: every lane
   * from this kerb to the next dry ground, be that the far kerb or an island halfway. An island is
   * only so long: how many it'll hold, standing one behind another, is kept with it.
   */
  _hold(a, here) {
    const first = a.pending[0];
    const plan = a.plan;
    let i = 0;
    while (i < plan.length - 1 && plan[i].start + plan[i].edge.len < first.odo) i++;
    const group = [first];
    let end = first.end;
    let wetTo = first.wetTo;
    let next = null;
    for (let n = 1; n < a.pending.length; n++) {
      const p = a.pending[n];
      const before = group[group.length - 1];
      // (Anything this side of where the last one ends is part of the same go, island or no.)
      if (p.odo > end && (p.odo - before.odo > 40 || this._island(a, before.wetTo, p.wetFrom))) {
        next = p;
        break;
      }
      group.push(p);
      end = Math.max(end, p.end);
      wetTo = Math.max(wetTo, p.wetTo);
    }
    // The island this go ends on, if it does: where it is, and how many it has room for on their
    // own half of it (so many rows of so many side by side).
    let island = null;
    if (next && next.wetFrom - wetTo < 14) {
      const isle = this._isle;
      if (!this._island(a, wetTo, next.wetFrom)) {
        isle.lo = wetTo;
        isle.hi = next.wetFrom;
      }
      const long = isle.hi - isle.lo;
      const middle = (isle.lo + isle.hi) / 2;
      const at = this._where(a, middle, { x: 0, z: 0 });
      const rows = Math.max(1, Math.floor((long - 0.3) / QUEUE));
      const wide = this._wide(a, middle);
      island = { x: at.x, z: at.z, reach: long / 2 + 0.6 + wide / 2, most: rows * (1 + Math.floor(wide / 2 / ABREAST)) };
    }
    const kerb = this._kerb(a, i, first.wetFrom) ?? first.odo - BACK;
    const r = this.random;
    a.hold = { odo: Math.max(here, Math.min(kerb, first.odo - first.back)), group, end, island, wait: 0, timer: 0, patience: 45 + r() * 30, look: r() < 0.4 ? 0.3 + r() * 0.9 : 0 };
  }

  /** Is everything a person is waiting for clear, for as long as it'll take them to get over it, and room for them where they'll land? */
  _clear(a, here, pace) {
    const { lanes } = this;
    for (const p of a.hold.group) {
      const over = Math.max(0, p.end - here) / pace + 0.4;
      if (p.gate ? lanes.threat(p.gate, over, this.time) : !lanes.red(p.signal, this.time, over + 0.5)) return false;
    }
    // An island: those on it who are going the same way (standing, or drawing up), and those on their way to it.
    const island = a.hold.island;
    if (island) {
      const fx = Math.sin(a.heading);
      const fz = Math.cos(a.heading);
      let there = 0;
      for (const o of this.agents) {
        if (!o.active || o === a || o.tier > 2 || fx * Math.sin(o.heading) + fz * Math.cos(o.heading) < 0.3) continue;
        const to = o.crossing?.island;
        if (to ? Math.abs(to.x - island.x) + Math.abs(to.z - island.z) < 1 : !o.crossing && (o.x - island.x) ** 2 + (o.z - island.z) ** 2 < island.reach * island.reach) there++;
      }
      if (there >= island.most) return false;
    }
    return true;
  }

  /** Halfway over: is anything coming, or the light about to change? And is there a car standing in the way? */
  _cross(a, here, dt) {
    const c = a.crossing;
    const { lanes } = this;
    if (here > c.end) {
      a.crossing = null;
      return Infinity;
    }
    let limit = Infinity;
    c.timer -= dt;
    const look = c.timer <= 0;
    if (look) {
      c.timer = 0.3;
      c.hurry = false;
    }
    let exposed = false;
    for (const p of c.group) {
      if (p.end < here) continue;
      if (!p.gate) {
        if (look && !lanes.red(p.signal, this.time, Math.max(0, p.end - here) / c.pace)) c.hurry = true;
        continue;
      }
      if (!lanes.held(p.gate, this.time)) exposed = true;
      if (look && lanes.threat(p.gate, Math.max(0, p.end - here) / c.pace, this.time, 0.5)) c.hurry = true;
      // A car standing on the crossing, or with its nose over the line: round the end of it, or wait for it to go.
      const d = p.odo - here;
      if (d > 4.5 || d < -1.2) continue;
      const room = lanes.room(p.gate, this._room);
      if (room.nose > 2.5 && room.tail > 2.5) continue;
      const kr = -p.dir * p.gate.k; // a step to their right, along the lane
      const need = BODY + 0.4;
      let lo = -Infinity;
      let hi = Infinity;
      if (Math.abs(kr) > 0.35) {
        const a0 = (need - room.nose) / kr;
        const a1 = (room.tail - need) / kr;
        lo = Math.min(a0, a1);
        hi = Math.max(a0, a1);
        if (kr > 0 ? a0 > a1 : a1 > a0) lo = Infinity; // no room either end
      } else if (room.nose < need || room.tail < need) lo = Infinity;
      if (lo > a.hi || hi < a.lo) {
        if (d > 1.2) limit = Math.min(limit, p.odo - 1.6);
      } else {
        a.latMin = lo;
        a.latMax = hi;
      }
    }
    // Kept on the kerb by someone in the way till it's too late to go: not this time, then.
    if (c.hurry && here < c.kerb + 0.5) {
      a.pending.unshift(...c.group);
      a.crossing = null;
      return c.kerb;
    }
    if (exposed && here > c.from) {
      a.road.x = a.x;
      a.road.y = a.y;
      a.road.z = a.z;
      this.inRoad.push(a.road);
    }
    return limit;
  }

  // ------------------------------------------------------------------ each other

  /**
   * How wide the path is, `odo` metres along the way. (And how far over its right-hand edge is
   * there: this._right. And which stretch of the way that's on: this._nth.)
   */
  _wide(a, odo) {
    const plan = a.plan;
    let i = 0;
    while (i < plan.length - 1 && odo - plan[i].start > plan[i].edge.len) i++;
    this._nth = i;
    const { edge, dir, start } = plan[i];
    const sigma = clamp(odo - start, 0, edge.len);
    const w = this.graph.width(edge, dir > 0 ? sigma : edge.len - sigma, this._w);
    this._right = dir > 0 ? -w.lo : w.hi;
    return w.hi - w.lo;
  }

  /**
   * The room there for two coming opposite ways to pass in, `odo` metres along the way. No more
   * than the path is wide there; and no more than there is from my own side of it there to the
   * other side of it a step on, which is whoever's coming's own side, where they are before
   * they're by. Where what's clear of a path runs at a slant across it (beside a wall that isn't
   * square to it), each keeping to their own side comes at the other across the width of it, and
   * a path with passing room across it has none to pass in.
   * (Along the one stretch. A step on round a corner is another path, lying another way, and its
   * sides aren't to be set against this one's: taken so, a corner with room for two was a narrow
   * place, with someone stood waiting at it in the way of whoever came round.)
   */
  _passable(a, odo) {
    const on = this._wide(a, odo + STEP);
    const left = this._right - on; // (the other side of it, a step on)
    const nth = this._nth;
    const wide = (this._across = this._wide(a, odo));
    return nth === this._nth ? Math.min(wide, this._right - left) : wide;
  }

  /** The width of one stretch of a way (`step`, as a person's plan has them), `s` metres along it the way it's walked. */
  _roomOn(step, s) {
    const { edge, dir } = step;
    const sigma = clamp(s, 0, edge.len);
    const w = this.graph.width(edge, dir > 0 ? sigma : edge.len - sigma, this._w);
    return w.hi - w.lo;
  }

  /**
   * How far over a person would have to step to be clear of what stands on the path where they are
   * themselves, and in line for what stands on it ahead of them (to their right is positive; 0 if
   * they are), and which stretch of their way that's across (`this._on`).
   *
   * Clear, by what was measured at the stations either side of them (WalkGraph.clear, `edge.free`).
   * In line, by what's clear at each station for a few metres ahead, on this stretch and round a
   * bend onto the next, allowed to be as far out of line as there's still path to get over in
   * (`FUNNEL`, the same slope the point they follow is led round things by). Only what stands on
   * the path counts: the side of a path with nothing on it is only where the map says the paving
   * stops, and a corner cut a foot wide of that is nobody's business. Nor does anything they've
   * passed: once by the end of a wall they can swing as wide as they like.
   *
   * Round a bend from the stretch the point they follow is on (`a.from`: the one they've not yet
   * left), it's that next stretch they line up for first, as it lies ahead of them: which side of
   * a post at the bend the way goes is the next stretch's to say. In line for that, they're kept
   * clear of what stands on the stretch they're still on too, so far as it doesn't put them out
   * again. Round a sharp corner there's no lining up to do till they've turned it.
   */
  _astray(a) {
    const step = a.plan[0];
    const e = step.edge;
    const dir = step.dir;
    this._on = step;
    // How far along it they are, the way they're going (less than nothing: not on it yet).
    const s = (a.x - e.ax) * e.ex + (a.z - e.az) * e.ez;
    const sigma = dir > 0 ? s : e.len - s;
    if (sigma > e.len + 0.3) return 0;
    let from = null;
    let bend = 0;
    if (sigma < -0.3) {
      from = a.from;
      if (!from) return 0;
      bend = (from.edge.ex * e.ex + from.edge.ez * e.ez) * from.dir * dir;
      if (bend <= 0.5) return 0;
    } else a.from = null; // (round the bend themselves now)
    let next = from ? null : a.plan[1];
    if (next && (next.edge === e || !next.edge.free)) next = null; // (the end of the path, or nothing on the next stretch)
    if (!e.free && !next && !(from && from.edge.free)) return 0; // (nothing on any of it: most of a city's paths)
    this._lo = -Infinity;
    this._hi = Infinity;
    if (e.free) this._clearOn(e, dir, sigma, from !== null);
    // Round a bend onto the next stretch: what's on that, as it lies from here.
    if (next && e.len - sigma < LOOK) {
      const e2 = next.edge;
      const d2 = next.dir;
      const turn = (e.ex * e2.ex + e.ez * e2.ez) * dir * d2;
      if (turn > 0.5) {
        const { free, half } = e2;
        const n = free.length / 2 - 1;
        for (let k = d2 > 0 ? 0 : n; k >= 0 && k <= n; k += d2) {
          const s2 = (e2.len * k) / n;
          const bx = e2.ax + e2.ex * s2;
          const bz = e2.az + e2.ez * s2;
          const d = dir * ((bx - a.x) * e.ex + (bz - a.z) * e.ez);
          if (d > LOOK) break;
          if (d <= 0) continue;
          // (A point of the next stretch so far to its right is this far to the right of this one.)
          const base = dir * ((bz - e.az) * e.ex - (bx - e.ax) * e.ez);
          const l = d2 > 0 ? -free[k * 2 + 1] : free[k * 2];
          const h = d2 > 0 ? -free[k * 2] : free[k * 2 + 1];
          if (l > 0.05 - half && base + l * turn - FUNNEL * d > this._lo) this._lo = Math.min(base + l * turn - FUNNEL * d, this._hi);
          if (h < half - 0.05 && base + h * turn + FUNNEL * d < this._hi) this._hi = Math.max(base + h * turn + FUNNEL * d, this._lo);
        }
      }
    }
    const lo = this._lo;
    const hi = this._hi;
    const own = dir * ((a.z - e.az) * e.ex - (a.x - e.ax) * e.ez);
    if (own > hi + 0.02) return hi - own;
    if (own < lo - 0.02) return lo - own;
    if (!from || !from.edge.free) return 0;
    // In line for the stretch ahead, and still on the one before it: clear of what stands on that.
    const e0 = from.edge;
    const d0 = from.dir;
    const s0 = (a.x - e0.ax) * e0.ex + (a.z - e0.az) * e0.ez;
    const sigma0 = d0 > 0 ? s0 : e0.len - s0;
    if (sigma0 < -0.3 || sigma0 > e0.len + 0.3) return 0;
    this._lo = -Infinity;
    this._hi = Infinity;
    this._clearOn(e0, d0, sigma0, false);
    const own0 = d0 * ((a.z - e0.az) * e0.ex - (a.x - e0.ax) * e0.ez);
    let over = own0 > this._hi + 0.02 ? this._hi - own0 : own0 < this._lo - 0.02 ? this._lo - own0 : 0;
    // (A step that far across this one is `bend` of it across the next.)
    over = over > 0 ? Math.min(over, Math.max(0, (hi - own) / bend)) : Math.max(over, -Math.max(0, (own - lo) / bend));
    if (over) this._on = from;
    return over;
  }

  /**
   * What stands on one stretch, for someone `sigma` along it the way they're going (`dir`), or
   * coming up to it (`before`): `this._lo`, `this._hi` are brought in to what's clear of it across
   * the path where they are, and in line for it ahead of them. (See `_astray`.)
   */
  _clearOn(e, dir, sigma, before) {
    const { free, half } = e;
    const n = free.length / 2 - 1;
    const st = e.len / n;
    // (Stations counted the way they're going: the one behind them and the one in front are both
    // where they are, the nearer of them first, and it has the last word. What's past those is ahead.)
    const t = sigma / st;
    const back = Math.max(0, Math.min(n, Math.floor(t)));
    const front = Math.min(n, back + 1);
    const nearer = before || t - back <= 0.5 ? back : front;
    let lo = this._lo;
    let hi = this._hi;
    for (let c = before ? 1 : 0, k = nearer; k <= n; c++) {
      const d = c < 2 && !before ? 0 : Math.max(0, k - t) * st;
      if (d > LOOK) break;
      const i = dir > 0 ? k : n - k;
      const l = dir > 0 ? -free[i * 2 + 1] : free[i * 2];
      const h = dir > 0 ? -free[i * 2] : free[i * 2 + 1];
      if (l > 0.05 - half && l - FUNNEL * d > lo) lo = Math.min(l - FUNNEL * d, hi);
      if (h < half - 0.05 && h + FUNNEL * d < hi) hi = Math.max(h + FUNNEL * d, lo);
      k = c === 0 ? back + front - nearer : c === 1 && !before ? front + 1 : k + 1;
    }
    this._lo = lo;
    this._hi = hi;
  }

  /** Is `odo` metres along `a`'s way, which is on stretch `n` of it, within `JOINING` of where three ways or more meet? */
  _joining(a, n, odo) {
    const { edge, dir, start } = a.plan[n];
    const nodes = this.graph.nodes;
    const into = odo - start;
    return (into < JOINING && nodes[dir > 0 ? edge.a : edge.b].edges.length > 2) || (edge.len - into < JOINING && nodes[dir > 0 ? edge.b : edge.a].edges.length > 2);
  }

  /**
   * The next place ahead too narrow for two to pass (`_passable`), looked for once a frame at
   * most: how far off it begins (`a.pinchAt`, 0 if they're in it; Infinity if there's none in
   * sight) and ends (`a.pinchTo`; Infinity if that's out of sight), the least width in it
   * (`a.pinchW`), and how far off the last place before it with room to stand aside is
   * (`a.mouthAt`; 0 if that's here, less if there's none). Too narrow is by the room to pass in; the
   * least width, and room to stand aside, are by how wide the path is. (`a.mouthShort`: that's here
   * for being short of where ways join, with no place clear of the joining. `a.lastAt`: the last of
   * the room, joining or not.)
   */
  _narrows(a) {
    if (a.scanned === this._frame) return;
    a.scanned = this._frame;
    a.pinchAt = a.pinchW = a.pinchTo = Infinity;
    a.mouthAt = -1;
    a.mouthShort = false;
    let joined = -1; // (the last place with the room that's where ways join: for want of another)
    // (The room at each step as `_passable` has it: what's a step on from one is the next.)
    let wide = this._wide(a, a.here);
    let right = this._right;
    let nth = this._nth;
    for (let d = 0; d <= SEEN + 0.5; d += STEP) {
      const on = this._wide(a, a.here + d + STEP);
      const room = nth === this._nth ? Math.min(wide, right - (this._right - on)) : wide;
      if (room < PASSING) {
        if (a.pinchAt === Infinity) a.pinchAt = d;
        if (wide < a.pinchW) a.pinchW = wide;
      } else if (a.pinchAt !== Infinity) {
        a.pinchTo = d;
        break;
      } else if (wide >= ASIDE - 0.01) {
        if (this._joining(a, nth, a.here + d)) joined = d;
        else a.mouthAt = d;
      }
      // (A hair under counts. Between two stations a width of 0.8 m is read off as 0.799, and
      // the place to wait was the next one back, a metre short: wherever that happened to be.)
      // (And not where ways join, if there's a place short of that. Whoever comes out of the
      // narrow place there may turn any of them, and stood at the mouth of it, on what's the
      // right of the way in, a person is in the way of whoever turns that way out.)
      wide = on;
      right = this._right;
      nth = this._nth;
    }
    // No such place left. Short of where the ways meet still, with the narrow place the far side
    // of it: where I am, then, and no nearer (`mouthShort`). On to the last of the room before
    // the narrow place would be through the joining to stand in the mouth of it, and over to the
    // right there is across whichever way joins on that side. (Round a square corner there's no
    // seeing who's in the narrow place till the point I follow is round it, a step short of the
    // corner: that's where this is.) Past where they meet already, it's the last of the room,
    // as it would be anywhere.
    // (`lastAt`: the last of the room all the same. It's where someone stops who finds another
    // gone on into a narrow place that goes nowhere: near enough the end of the path to be as far
    // as they're going themselves, and to stand their own moment there.)
    a.lastAt = a.mouthAt;
    if (a.mouthAt < 0 && joined >= 0) {
      // (Cutting the corner, and past where the ways meet by the count of it, `_joinAt`: short
      // of the joining only if the narrow place opens onto it, within a step or two. Set
      // further back there's room between the two to wait in, and from the outside of the
      // corner it's a walk across the joining into whoever's coming out.)
      const join = this._joinAt(a);
      a.mouthShort = join < a.pinchAt && (join > 0 || a.pinchAt - join < 2 * STEP);
      a.mouthAt = a.mouthShort ? 0 : joined;
      a.lastAt = joined;
      a.mouthJoin = this._join;
    }
  }

  /**
   * Of two with a narrow place between them and neither in it yet, whether `a` is the first of
   * them. Whoever's on the way into it with nowhere short of it to stand aside (`mouthAt`), where
   * the other has somewhere: it's the one with the room that waits. Both, or neither: by who
   * they are. (By who they are alone, the one with nowhere was as often the one told to wait.
   * They stopped as they could, which a step from it was inside it; in it, it was theirs after
   * all; and the other, a step from their own end of it by then and stopping in their turn, was
   * in it as well. Met in the middle, and one of them sent back.)
   */
  _prior(a, o) {
    this._narrows(a);
    this._narrows(o);
    const mine = a.pinchAt !== Infinity && a.mouthAt < 0;
    const theirs = o.pinchAt !== Infinity && o.mouthAt < 0;
    return mine === theirs ? a.id < o.id : mine;
  }

  /**
   * Is `o` on `a`'s own way: on the stretch `a` is on, or on one of those ahead of them along it
   * within sight (`SEEN`)? (With a narrow place between the two of them, that's someone with the
   * one way through it that `a` has, wherever across the path they are.)
   */
  _onWay(a, o) {
    const { edge } = o.on ?? o.plan[0];
    if (a.on !== null && a.on.edge === edge) return true;
    for (const step of a.plan) {
      if (step.start - a.here > SEEN) break;
      if (step.edge === edge) return true;
    }
    return false;
  }

  /** `a` stops for `o`, who's walking: someone on their way (`due`), and who (`dueFor`: -2 for more than one of them). */
  _due(a, o) {
    a.due = true;
    a.dueFor = a.dueFor === -1 || a.dueFor === o.id ? o.id : -2;
  }

  /**
   * Whether `o` has a narrow place between themselves and `a` still, who is waiting short of where
   * ways join (`a.shortJoin`) for them: out of one narrow place into a pocket, with another to
   * come through before the ways meet. By how far along `a`'s way on from the joining they are,
   * against where the narrow place ahead of `a` begins. (Not: out of the last of them, with
   * nothing but room from there to the joining. That's someone to walk on and pass, as anyone is.)
   */
  _beyond(a, o) {
    this._narrows(a);
    if (a.pinchAt === Infinity) return false;
    const join = this._joinAt(a);
    if (this._join !== a.shortJoin) return false;
    const node = this.graph.nodes[this._join];
    const { edge, dir } = this._joinStep;
    const on = ((o.x - node.x) * edge.ex + (o.z - node.z) * edge.ez) * dir;
    return on < SEEN && join + on > a.pinchAt + STEP;
  }

  /**
   * How far ahead of `a` themselves (not the point they follow) the next place where three ways or
   * more meet is, along their way (m), which it is (this._join), and the stretch of their way that
   * leaves it (this._joinStep). Infinity: none in sight. (Nothing or less: the one they're cutting
   * the corner at, on the stretch before it still.)
   */
  _joinAt(a) {
    const nodes = this.graph.nodes;
    // (Cutting a corner, they're as far along their way as the point they follow, less the
    // straight line to it: past where the ways meet by that count, and on the ground short of
    // it yet, on the stretch before. Short of it, then, by nothing or less: someone who first
    // saw who was coming from there was taken to be through the joining, and went to stand in
    // the mouth of the narrow place, to set off into it as the other came out.)
    const first = a.plan[0];
    if (a.on !== null && a.on !== first && a.on === a.back && first.start <= a.here) {
      const node = first.dir > 0 ? first.edge.a : first.edge.b;
      if (nodes[node].edges.length > 2) {
        this._join = node;
        this._joinStep = first;
        return first.start - a.here;
      }
    }
    for (const step of a.plan) {
      const { edge, dir, start } = step;
      if (start - a.here > SEEN) break;
      const node = dir > 0 ? edge.a : edge.b;
      if (start > a.here && nodes[node].edges.length > 2) {
        this._join = node;
        this._joinStep = step;
        return start - a.here;
      }
    }
    this._join = -1;
    this._joinStep = null;
    return Infinity;
  }

  /**
   * Two walking the same way together whose ways part further on, and cross where they part: the
   * one on the right is going off to the left of the other. Side by side they'd turn into each
   * other at the corner, each in the other's way and neither with room to stop. So it's settled
   * before they get there, from what each has planned: whoever's in front goes first (of two
   * level, the one with the lower number), and the other drops in behind them.
   * Whoever turns the less there counts as that much in front (`SHARPER`). Someone doubling back
   * comes round across where the other was walking: going second they find it empty, and going
   * first they'd find the other stood in it, and each would be held by the other.
   * Returns 1 if it's the other who goes first, with how far ahead of `a` they are along the way
   * in `this._lead` and how much more room than usual to leave them in `this._berth`; -1 if it's
   * `a`; 0 if there's nothing to settle.
   */
  _parting(a, o) {
    const pa = a.plan;
    const po = o.plan;
    // (The stretches of each one's way, counted from the one the point they follow is on: -1 is
    // the one before, while they're on that still themselves.)
    let i = a.back ? -1 : 0;
    let j = o.back ? -1 : 0;
    const mine = a.back ?? pa[0];
    const theirs = o.back ?? po[0];
    // On the same stretch, or one of them a stretch on from the other.
    let lead = o.far - a.far;
    let via = mine;
    let short = mine.edge.len - a.far; // (how far short of the end of `via` I am)
    if (!same(mine, theirs)) {
      if (same(pa[i + 1], theirs)) {
        lead = short + o.far;
        via = pa[++i];
        short += via.edge.len;
      } else if (same(po[j + 1], mine)) {
        lead = -(theirs.edge.len - o.far + a.far);
        j++;
      } else return 0;
    }
    if (lead > 1.5 || lead < -1.5) return 0;
    // On together to where their ways part.
    let x = pa[i + 1];
    let y = po[j + 1];
    while (same(x, y)) {
      if (short > PARTING + 1.5) return 0;
      via = x;
      short += x.edge.len;
      x = pa[++i + 1];
      y = po[++j + 1];
    }
    if (!x || !y) return 0; // (no telling yet)
    if (short > PARTING && short - lead > PARTING) return 0; // (some way off still, for both)
    if (x.edge === via.edge || y.edge === via.edge) return 0; // (one of them is going back from the end of it)
    // Which side of me they are, as we walk.
    const e = mine.edge;
    const across = mine.dir * ((o.z - a.z) * e.ex - (o.x - a.x) * e.ez);
    if (across > 1.6 || across < -1.6 || (across < 0.12 && across > -0.12)) return 0; // (not beside me: nowhere near, or one behind the other)
    // And which of us turns the further to the right, from the way we're both going.
    const dx = via.edge.ex * via.dir;
    const dz = via.edge.ez * via.dir;
    const mx = x.edge.ex * x.dir;
    const mz = x.edge.ez * x.dir;
    const tx = y.edge.ex * y.dir;
    const tz = y.edge.ez * y.dir;
    const my = Math.atan2(mz * dx - mx * dz, mx * dx + mz * dz);
    const their = Math.atan2(tz * dx - tx * dz, tx * dx + tz * dz);
    if ((my - their) * across < 0.2 * Math.abs(across)) return 0; // (each to their own side, or as good as the same way)
    this._lead = lead;
    // (Where both double back, one of them has to go first all the same. The other keeps further
    // behind them than behind anyone else, by the more the further round they're coming: out of
    // the way they come back by.)
    this._berth = DOUBLING * Math.max(0, -Math.cos(their));
    const ahead = lead + SHARPER * (Math.abs(my) - Math.abs(their));
    // (Level is within a hand's breadth, and then it's the lower number. Each of the two works this
    // out for themselves, a moment apart, so where one has it as level and the other as not they
    // must both give way for that moment, never neither: whoever's given way the more is then
    // clearly behind.)
    return ahead > (o.id < a.id ? -0.15 : 0.05) ? 1 : -1;
  }

  /**
   * Is `o` coming the other way along `a`'s own way, the two of them at a bend in it: on the stretch
   * `a` is on, or on the one `a` goes onto next and on their way onto `a`'s? How sharp the bend, if
   * so (0 straight on, 1 a square corner), and -1 if not, or if it's sharper than `SQUARE`.
   * (Both on the one stretch, with the points they follow on it too, there's no bend in it: that's
   * not asked here.)
   */
  _oncoming(a, o) {
    const mine = a.on;
    const theirs = o.on;
    if (!mine || !theirs || o.turned > 0) return -1;
    if (mine.edge === theirs.edge) {
      // (One of us with the point they follow round the bend already, and about to turn.)
      if (mine.dir === theirs.dir || (a.beside && o.beside)) return -1;
      const sharp = Math.max(this._bent(mine, a.plan[0]), this._bent(theirs, o.plan[0]));
      return sharp > SQUARE ? -1 : sharp;
    }
    const sharp = 1 + (mine.edge.ex * theirs.edge.ex + mine.edge.ez * theirs.edge.ez) * mine.dir * theirs.dir;
    if (sharp > SQUARE) return -1;
    // (Each on their way onto the stretch the other's on: where three ways meet, someone turning
    // onto mine as I leave it by another is coming across my way, not along it, and how far over
    // each of us is on our own stretch says nothing of where we are to each other.)
    const next = mine === a.plan[0] ? a.plan[1] : a.plan[0];
    const after = theirs === o.plan[0] ? o.plan[1] : o.plan[0];
    return next && after && next.edge === theirs.edge && next.dir !== theirs.dir && after.edge === mine.edge && after.dir !== mine.dir ? sharp : -1;
  }

  /** How sharp the turn from one step of a way onto another: 0 straight on, 1 square, 2 right back. */
  _bent(from, to) {
    return from === to ? 0 : 1 - (from.edge.ex * to.edge.ex + from.edge.ez * to.edge.ez) * from.dir * to.dir;
  }

  /** Not into them: no faster than leaves `gap` behind someone `f` ahead who's going `going` the same way. */
  _behind(a, f, going, gap, who) {
    const v = Math.max(0, Math.max(0, going) + (f - gap) * 1.5);
    if (v >= a.top) return false;
    a.top = v;
    a.blocker = who;
    return true;
  }

  /**
   * Into line behind someone `f` ahead and `side` to my right, who's going my way at `going`:
   * single file, while someone comes by the other way. (Behind the nearest of them, if there's
   * more than one. The step is theirs, whoever else wanted one: see where `single` is asked.)
   */
  _fallIn(a, f, side, going, gap, who) {
    if (f < a.inLine) {
      a.inLine = f;
      a.shift = side || 1e-4; // (right behind them is a place to keep, not no step at all)
    }
    a.single = true;
    this._behind(a, f, going, gap, who);
  }

  /**
   * One other person, as `a` sees them: which way to step for them (a.shift), how fast it's safe to
   * go (a.top), and whether it's `a` that waits, or goes back.
   */
  _mind(a, o, person, fx, fz) {
    const dx = o.x - a.x;
    const dz = o.z - a.z;
    // In the same place (they came into range that way, or were crowded into it): apart.
    // (Not two going by each other shoulder first: that near is how it's done.)
    if (!person && dx * dx + dz * dz < CLOSE * CLOSE && !(a.sidle > 0 && o.sidle > 0 && fx * Math.sin(o.heading) + fz * Math.cos(o.heading) < 0)) {
      const d = Math.hypot(dx, dz);
      const k = (CLOSE - d) / 2;
      if (d > 1e-3) {
        a.px -= (dx / d) * k;
        a.pz -= (dz / d) * k;
      } else {
        a.px += (a.id < o.id ? k : -k) * fz;
        a.pz -= (a.id < o.id ? k : -k) * fx;
      }
    }
    // Waiting short of where ways join for them to come out of a narrow place the far side of it
    // (`shortFor`): till they're through the joining too, whichever of the ways they take, it's
    // theirs still. Out of the narrow place isn't clear of where the ways meet: setting off the
    // moment they were out, I'd walk into the joining as they turned across it. And it's theirs
    // whichever way I happen to face meanwhile: stood round a corner from them, a step over to my
    // own side had me facing along my own way and not at them, walking on, and waiting again a
    // frame later. (Walking this way, that is. Stood in the narrow place or at the joining, at
    // the end of a path or a kerb or for anything else, they're someone standing: whoever
    // that's waited for, it's as anyone standing is, and not here for as long as they stand.
    // Turned back in the narrow place they're someone going my way. And by me, down the way
    // I came, they're gone.)
    // Out of the narrow place they were in and not at the joining yet, it's by what's between
    // us. Another narrow place (`_beyond`: they're out into a pocket): theirs still, coming on.
    // I've the right to it by the rule for two who've neither gone in, and they, with someone
    // stood round a corner to go by and no more, would come on into it as I did. (Unless
    // they're giving way themselves: then it's mine, and one of us has to move.) Nothing but
    // room: they're someone to walk on and pass, and standing till they'd come all the way to
    // where the ways meet is standing for nothing. (Out of it where they stand, that is, and not
    // by the point they follow having turned the corner a step ahead of them, `leaving`: let go
    // of then, I set off into the mouth of it with them a metre inside.)
    if (!person && a.shortFor === o.id && this._frame - a.shortAt <= 1 && a.shortJoin >= 0 && o.speed > 0.2 && !o.waiting && !o.queued) {
      const node = this.graph.nodes[a.shortJoin];
      const nx = node.x - o.x;
      const nz = node.z - o.z;
      const on = a.on ?? a.plan[0];
      const by = (dx * on.edge.ex + dz * on.edge.ez) * on.dir < -0.5;
      const from = nx * nx + nz * nz;
      const toward = nx * Math.sin(o.heading) + nz * Math.cos(o.heading) > 0;
      if (!by && (o.tight ? toward : from < JOINING * JOINING || (toward && (o.leaving || (!o.yielding && this._beyond(a, o)))))) {
        a.top = 0;
        a.blocker = 1;
        a.yielding = true;
        this._due(a, o);
        a.waitShort = true;
        a.shift = 9;
        a.shortAt = this._frame;
        return;
      }
    }
    const f = dx * fx + dz * fz;
    if (f < -0.5) return; // behind: theirs to mind
    let side = -dx * fz + dz * fx; // how far to my right they are
    let off = Math.abs(side);
    // Which way they're going, and how fast. One of the crowd goes the way they face: where
    // they've got to since last frame has their steps aside in it, which aren't the way they're going.
    const ovx = person ? o.vx : Math.sin(o.heading) * o.speed;
    const ovz = person ? o.vz : Math.cos(o.heading) * o.speed;
    const going = ovx * fx + ovz * fz; // their speed, the way I'm going
    const across = -ovx * fz + ovz * fx; // and to my right
    const pace = Math.hypot(going, across);
    const room = person ? BERTH : ROOM;
    const gap = person ? 0.85 : 0.68;
    const who = person ? 2 : 1;
    const beside = person ? 0.62 : PASSING - 0.02; // (this far to one side of me, they're not in my way)
    // Coming the other way along my own way, with a bend in it between us. Which side of me they
    // are, and whether there's the room to pass, is by how far across the path each of us is
    // (`lane`): from where I'm facing, someone round a bend is off to one side however they're
    // walking, and each of us would be waiting for a gap that's there already, or stepping the
    // same way for one that isn't.
    const sharp = person ? -1 : this._oncoming(a, o);
    const bend = sharp >= 0;
    if (bend) {
      side = -o.lane - a.lane;
      off = Math.abs(side);
    }
    // Alongside me: how far I could step that way and still leave passing room.
    // (Or a step in front of me, nearer than that: no nearer them than that by stepping across.)
    const clear = person ? beside : PASSING;
    if (f < clear) {
      const spare = off - (f < 0.5 ? clear : Math.sqrt(clear * clear - f * f));
      if (side > 0) a.roomRight = Math.min(a.roomRight, spare);
      else a.roomLeft = Math.min(a.roomLeft, spare);
      // (Walking, they'll be by in a moment: `passer`, and which side of me it is.)
      if (pace > 0.25 && spare < 0.05) a.passer |= side > 0 ? 1 : 2;
    }

    // (Someone stood facing me is on their way toward me still: they've only stopped for something.)
    const facing = person ? 1 : fx * Math.sin(o.heading) + fz * Math.cos(o.heading);
    const still = pace <= 0.25;

    // Walking my way beside me, and our ways cross where they part: one of us goes first
    // (`_parting`). Theirs: in behind them, by how far on along the way they are, wherever they
    // are across it. (While they're walking: stood, they're someone to go round, like anyone.)
    // Mine: nothing below has me wait for them, only not walk into them.
    const first = person || f > 1.6 || f < -1.6 || off > 1.7 ? 0 : this._parting(a, o);
    if (first > 0 && !still) this._behind(a, this._lead, going, gap + this._berth, who);

    // Standing, or going my way: round them on the side there's room, behind them if there's none.
    if (!bend && (still ? facing > -0.5 : going > 0.6 * pace)) {
      // Gone on into a narrow place that goes nowhere, where I'm going too: they'll be back out
      // of it, and it's one at a time. No further than the last of the room before it, then, hard
      // over to my own side. (Which, this near the end of a path, is as far as I'm going: `ENDS`,
      // in `_step`. And the same while they're turning round in there, before they're facing me.)
      if (!person && a.toEnd < SEEN + 1 && (o.ends || (still && o.turned > 0)) && !a.tight && !a.crossing && f > 0 && f <= SEEN && off < 2.5) {
        this._narrows(a);
        if (f > a.pinchAt - 0.3) {
          a.shift = 9;
          const v = Math.max(0, (Math.min(a.lastAt, a.pinchAt - 0.6) - 0.25) * 1.5);
          if (v < a.top) {
            a.top = v;
            a.blocker = who;
          }
          return;
        }
      }
      // Single file. Walking my way, with me out on the left of them or about to go round them,
      // and someone coming the other way (`faced`): where there isn't the room beside them for
      // me and for whoever's coming both, they'd find the path full from side to side and come
      // on between the two of us, shoulder first. Back into line behind them, then, till
      // they've gone by: nobody's passed with someone coming where three can't walk abreast.
      // (It's whoever's on the left that falls in. Whoever's on the right is where they should be.)
      // (Not at the end of a path: those leaving it are given the other side of it as it is.)
      const file = !still && !a.crossing && !a.ends && !o.ends && a.faced < COMING && f <= 3.2;
      // (Back in while whoever's coming is still the far side of them. Once they're by them,
      // they're between the two of us, and across to there is across their way: it's each
      // to their right from then on, as with anyone.)
      const yet = a.faced > f + PASSING;
      if (f > 3.2 || off >= room) {
        // (Out beside them already.)
        if (file && yet && side > 0 && off < room + PASSING && (a.on === a.plan[0] ? a.own : a.at) + side - a.left < Math.max(PASSING, beside) + PASSING) this._fallIn(a, f, side, going, gap, who);
        return;
      }
      // In a queue for the same crossing: behind them, and no going round.
      const queue = !person && a.kerb && (o.waiting || o.queued) && f > 0.1 && off < beside && facing > 0.5;
      // And the same at the end of a path, behind whoever's stood there (a player too): not in
      // beside them either.
      const ended = a.ends && f > 0.1 && facing > 0.5 && (person ? still && off < BERTH : o.pause > 0 && off < ROOM);
      if (!queue && !ended) {
        // Where they are across the path, from where I am on it myself. (Not from where the point
        // I follow is, while I'm on the stretch it's on: a step across from me, as it is while I
        // cross over, it had them the other side of the path and me going round them the other way.)
        const there = (a.on === a.plan[0] ? a.own : a.at) + side;
        // The room each side of them: as far as the path is clear a step on, where they are. (And
        // held to a stand behind them, no further than it's clear where I am: that's where my
        // step out is taken. Where the edge of what's clear steps in and out, the room beside them
        // was room I couldn't get to: I'd stand a step short of it for good, held and let go by
        // turns, and never long enough at a time to give it up.)
        const next = still && f < PRESSING; // (someone standing that I'm about to stop for)
        const held = next && a.speed < 0.6 && a.on === a.plan[0];
        const right = (held ? Math.min(a.hi, a.right) : a.hi) - there;
        const left = there - (held ? Math.max(a.left, a.right - a.w) : a.left);
        // The side I'm on of them already; and dead ahead, the side with more room.
        let mine = off > 0.12 ? (side > 0 ? -1 : 1) : left > right ? -1 : 1;
        // Standing, with someone coming who'll be there before I'm by (`MEETING`), and room on the
        // left of them, which is whoever's coming's side of the path, for one of us and no more: by
        // my own side, then, if there's the room for me there. (Each of two went round by whichever
        // side they happened to be nearer, which was the same side for both as often as not.)
        const need = Math.max(PASSING, beside);
        const meeting = still && !a.crossing && f > SHORT && a.met < 2 * f + MEETING && left < need + PASSING;
        if (meeting && right >= need) mine = 1;
        // (Room to go by them in is what I'd keep clear of them going by, `beside`: more than
        // passing room, for a player. With less than that on a side, it was a side I'd set out
        // round them by and then be held at, a few centimetres in their way.)
        const way = (mine > 0 ? right : left) >= need ? mine : (mine > 0 ? left : right) >= need ? -mine : 0;
        const want = side + way * room; // from where I am, to that far clear of them
        // Whose step it is. Not theirs while someone's coming at me a step off (`pressed`): it's
        // for them I step aside first. Stood this near in front of me, it's theirs before anyone's
        // who is coming from further off (`rounding`): it's them I'm about to stop for. Of two
        // such, or of two who aren't, whoever wants the longer step. (By the longer step alone,
        // someone coming from a few metres off and someone standing took the step turn about.)
        // And where the only way round is the side whoever's coming needs: behind them, and wait
        // (`lets`), as at any gap that takes one at a time. No step out into it meanwhile.
        // (Single file: by the left it wants the room for two there. By the right, from behind
        // them, it wants room on the left of them for whoever's coming.)
        // Behind them still, that's no step out to go round them: where I walk meanwhile is for
        // whoever else is about to say. Out beside them, it's back in behind them.
        if (file && (way < 0 ? left < need + PASSING : way > 0 && off < beside && left < PASSING)) {
          if (side >= beside && yet) this._fallIn(a, f, side, going, gap, who);
        } else if (meeting && way < 0) a.lets = true;
        else if (way && !a.pressed && !a.single && (next === a.rounding ? Math.abs(want) > Math.abs(a.shift) : next)) {
          a.shift = want;
          a.rounding = next;
        }
      }
      if ((off >= beside && !ended) || f < 0 || (a.squeeze > 0 && !person)) return;
      // (Whoever's in front goes on; of two side by side, one does.)
      if (!person && f < 0.35 && a.id < o.id && dx * Math.sin(o.heading) + dz * Math.cos(o.heading) <= 0) return;
      if (this._behind(a, f, going, gap, who)) {
        if (queue) a.queued = true;
        else if (!person && o.stand > 0 && a.top < 0.3) o.inWay = this._frame; // (held up by someone stood at the side: they'll see)
        if (still) a.stander = a.top; // (it's someone standing who has me down to this: see `_others`)
      } else if (still && a.top === 0 && f <= gap) a.stander = 0; // (stopped for them as much as for anyone)
      return;
    }

    // Coming across my way: whoever has the other on their right lets them by.
    if (!bend && !still && going >= -0.6 * pace) {
      if (f > 5 || off > 5) return;
      const mine = Math.max(a.speed, 0.6);
      const closing = going - mine;
      const t = clamp(-(f * closing + side * across) / (closing * closing + across * across), 0, 2.5);
      const nearest = Math.hypot(f + closing * t, side + across * t);
      if (nearest >= 0.7) return; // (by before I'm there, or after)
      // (Someone on their way over a road is never the one to wait, whichever side they're on.
      // Nor, of two who aren't, someone in a narrow place or on their way out of one, for
      // someone who's not: stood there for whoever's coming across where it comes out, they're
      // stood in the way of them if that's where they're going. Each waited for the other, at
      // the mouth of it, till one went by shoulder first.)
      const inIt = a.tight || a.leaving;
      if (first < 0 || (!person && (a.crossing ? !o.crossing || side < 0 : !o.crossing && (inIt !== (o.tight || o.leaving) ? inIt : side < 0)))) {
        // Theirs to wait. (But not into them, if they haven't.)
        if (f > 0 && f < 0.6 && off < beside) this._behind(a, f, going, 0.55, who);
        return;
      }
      // Short of where they'll cross, as they cross it.
      const when = across * side < 0 ? Math.min(2.5, -side / across) : t;
      const v = Math.max(0, (f + going * when - 0.85) / Math.max(when, 0.35));
      if (v < a.top) {
        a.top = v;
        a.blocker = who;
        a.yielding = !person;
        if (!person) this._due(a, o);
      }
      return;
    }

    // Coming the other way. (How far off the nearest of them on my own path is, walking or stood
    // facing me: anyone beside someone going their way wants to know, next frame. See "single file".)
    if (off < 2.5 && f >= 0 && f < a.face) a.face = f;
    if (f > SEEN) return;
    // (How far off the nearest of them is: whoever's going round someone standing wants to know, next frame.)
    if (!person && !still && f >= 0 && f < a.meet) a.meet = f;
    this._narrows(a);
    // Mine to wait for them to come through a narrow place, with nowhere to do it: no place
    // short of it wide enough to be passed in (`mouthAt`), and it narrow only by its slant, with
    // passing room across it. No wait, then. Stood where I am I'd be in it, in the way of
    // whoever came through, and the two of us would stand till one went back. On, as on any path
    // with the room: each to their right, and shoulder first if it comes to that.
    const nowhere = !person && !a.tight && a.mouthAt < 0 && a.pinchW >= PASSING && (o.tight || a.id > o.id);
    if (a.pinchAt > f + 0.3 || nowhere) {
      // Room for both: each to their right, and not into them while there isn't the room yet.
      // (A little more of it at a bend, `BEND`: made for from an easy one on, held out for at a hard one.)
      const wide = bend ? BEND * clamp(sharp / EASY, 0, 1) : 0;
      const tight = bend ? BEND * clamp((sharp - HARD) / (1 - HARD), 0, 1) : 0;
      if (off >= room + wide) return;
      const want = side + (side > 0.3 ? -1 : 1) * (room + wide);
      // Right in front of me, it's for them I step aside, whoever else I'd have gone round:
      // someone a couple of metres on that I was meaning to overtake wants me the other way by as
      // much, and between the two I'd step nowhere, and neither would they.
      // (Not at the end of a path, where those leaving are given the other side of it as it is.)
      // In my way yet or not (`upon`): while it was only for someone in my way, the step was theirs
      // till I'd taken enough of it to be out of their way, then anyone else's, and theirs again a
      // centimetre back. Beside someone standing that was a stand for the two of us, for as long
      // as we cared to keep it up.
      const upon = !person && !a.ends && !o.ends && f >= 0 && f < PRESSING;
      const pressing = upon && off < beside + tight; // (and in my way with it: see below)
      // (Of two who both are, or of two who both aren't, whoever wants the longer step; and nobody
      // who isn't over someone standing in front of me that I'm about to stop for, `rounding`.)
      // (No step of mine while I'm falling into line behind someone: that's where I'm going. And
      // none to my left for someone who is: where they are across the path is where they're
      // leaving, and going round the far side of it I'd be making for the one they're falling in
      // behind. To my right is away from the both of them, as it would be from anyone.)
      const mine = !a.single && !(o.single && want < 0);
      if (mine && (upon === a.pressed ? Math.abs(want) > Math.abs(a.shift) && (upon || !a.rounding) : upon)) a.shift = want;
      if (upon) a.pressed = true;
      if (upon && !still) a.coming = true; // (and walking: if I'm stood behind someone, it's for them I'm waiting)
      // Stood face to face, the two of us, with all the room there is to be had between us and
      // not enough of it: by shoulder first, then, if there's that much, and not a stand till one
      // of us gives it up and goes back. (Both of us, or neither: each sees the other's stood.)
      if (pressing && off >= SIDLE - 0.05 && f < 1.2 && ((a.sidle > 0 && o.sidle > 0) || ((still || o.sidle > 0) && a.blocked > STOOD && (o.blocked > STOOD - 0.2 || o.sidle > 0)))) {
        a.sidle = 0.4;
        a.turnTo = side < 0 ? 1 : -1; // (toward them, as people do)
        return;
      }
      if (off < beside + tight && f >= 0 && !(a.squeeze > 0 && !person) && this._behind(a, f, 0, first < 0 ? 0.55 : gap, who) && !person && o.stand > 0 && a.top < 0.3) o.inWay = this._frame;
      return;
    }
    // A narrow place between us: one at a time. Hard over to my own side, whichever of us it is.
    // (Not for someone on some other path beside this one, 2.5 m to one side or more. Which is
    // nobody on my own way, `_onWay`, or coming round a bend in it: there's the one narrow place
    // for the two of us, however far across the path each of us is. And how far across has my
    // own step over in it. Waiting at the mouth of one for someone round the corner, the step
    // took me to 2.5 m to one side of them by that count: nobody to wait for, so no wait and no
    // step, and a centimetre back there they were again. A wait let go of and taken up every
    // frame or two, and a walk on toward the mouth all the while.)
    if (off >= 2.5 && (person || !(bend || this._onWay(a, o)))) return;
    a.shift = 9;
    // (In it: or a step from out of it with the point they follow round the corner already,
    // `leaving`, for me to wait for if I'm not in it myself. In it myself, that's not someone
    // met in the middle, for one of us to go back: they're on their way out, and it's mine to
    // come through as they do, only not into them.)
    // (While they're walking. Far off, where I wait nearer the corner, I can be what they've
    // stopped for, a step short of the end of it: and waited for there, they stood for me and I
    // for them till they gave it up and went back in. Stood, they're someone standing.)
    const theirs = person || o.tight || (o.leaving && !a.tight && o.speed > 0.2);
    // Mine to come through (I'm in it and they're not; or neither is yet, and I'm the first of us),
    // and theirs to wait. But not into them, if where they've stood is in the way.
    // Mine too, with neither of us in it, while they're stood for somebody else who's on their
    // way (`dueFor`): they aren't coming through till that's done, and it's through this narrow
    // place and my way that whoever they've stopped for is coming, if it's here they've stopped.
    // I'm one more to go before them. (Waited for, they kept me at the mouth of it, in the way
    // of the very people they were standing for: those stood behind me, went by shoulder first,
    // or turned back. And twelve seconds of them standing still was my wait given up, `WAIT`, a
    // few seconds before they came through.) In it, I'm theirs to wait for as anyone in it is.
    // (Somebody else. Stood for me and nobody more, it's theirs still by who we are, and they're
    // let go of their wait as I stop for them. Going by their stand of a frame ago I'd set off
    // as they did: out of a pocket between two narrow places, into them in the next.)
    const held = !person && still && o.yielding && o.due && o.dueFor !== -1 && o.dueFor !== a.id;
    if (a.tight ? !theirs : !theirs && (this._prior(a, o) || held)) {
      if (off < beside - 0.1 && f >= 0) this._behind(a, f, 0, 0.55, who);
      return;
    }
    if (!a.tight) {
      // Theirs to come through: wait before it, as far over as the path goes, where there's room to be passed.
      const v = Math.max(0, (a.mouthAt - 0.25) * 1.5);
      if (v < a.top) {
        a.top = v;
        a.blocker = who;
        a.yielding = !person;
      }
      // (Walking, they're on their way through: `due`, and a wait for them isn't one to give up.
      // Whether it's for them I've stopped or for someone nearer, it's them I'd stop for next.)
      if (!person && !still) this._due(a, o);
      if (a.mouthShort && !person) {
        a.waitShort = true; // (and the step over is across the stretch I'm on: see `stepOn`)
        a.shortFor = o.id;
        a.shortJoin = a.mouthJoin;
        a.shortAt = this._frame;
      }
      return;
    }
    if (a.squeeze > 0 && !person) return;
    // Each in a narrow place of our own, and room between the two: we've not met in anything yet.
    // On, to the room: whoever's out into it first waits there for the other to come through.
    if (!person && f > a.pinchTo + 0.3) return;
    // Level with me already and clear of me across the path, where I'm a step into it and
    // they're a step from out of it: we're by each other, in the room there is at the mouth of
    // it. Nobody's met in anything. (In it by the count, the two of us, for the half metre the
    // widths are read off at: and the one just in was sent back the way they'd come, by someone
    // going by beside them.)
    if (!person && f < LEVEL && off >= beside) return;
    // Met in the middle of it. Shoulder first, if there's that much room…
    if (!person && Math.min(a.pinchW, o.w) >= SIDLE) {
      a.sidle = 0.4;
      a.turnTo = side < 0 ? 1 : -1; // (toward them, as people do)
      if (off < SIDLE - 0.05 && f >= 0) this._behind(a, f, 0, 0.55, who);
      return;
    }
    // …and if there isn't, whoever's come less far into it goes back. (A player never does.)
    if (f < 3 && (person || a.inTight < o.inTight - 0.05 || (a.inTight <= o.inTight + 0.05 && a.id > o.id))) a.giveWay = true;
    if (f >= 0) this._behind(a, f, 0, gap, who);
  }

  /** Everyone near enough to matter: sets a.shift (which way to step) and returns how fast `a` may go for them. */
  _others(a, fx, fz, look = true) {
    a.top = Infinity;
    a.shift = 0;
    a.blocker = 0;
    a.px = a.pz = 0;
    a.roomRight = a.roomLeft = Infinity;
    a.queued = a.yielding = a.due = a.giveWay = a.pressed = a.coming = a.lets = a.rounding = false;
    a.stander = a.dueFor = -1;
    a.passer = 0;
    a.met = a.meet;
    a.meet = Infinity;
    a.faced = a.face;
    a.face = a.inLine = Infinity;
    a.single = a.waitShort = false;
    if (!look) return a.top; // (far off with nobody within metres of them, `_company`: there's nobody to find)
    const ci = Math.floor(a.x / 3);
    const cj = Math.floor(a.z / 3);
    for (let i = ci - 3; i <= ci + 3; i++)
      for (let j = cj - 3; j <= cj + 3; j++) {
        const list = this._hash.get(i * 65536 + j);
        if (list) for (const o of list) if (o !== a) this._mind(a, o, false, fx, fz);
      }
    for (const o of this._people) if ((o.x - a.x) ** 2 + (o.z - a.z) ** 2 < 49) this._mind(a, o, true, fx, fz);
    // Held to a stand by someone standing, with someone coming at me (`coming`), or coming for the
    // only gap beside them (`lets`), or walking by on the side I mean to step out to (`passer`):
    // I'm waiting for them, and by I go when they're through. It isn't being stuck, which a person
    // gives up on after a second or two and goes back from. (Not on a roadway: nobody waits there.)
    // (And all three are walking: `due`.)
    if ((a.coming || a.lets || (a.shift > 0 ? a.passer & 1 : a.shift < 0 ? a.passer & 2 : 0)) && a.top === a.stander && !a.crossing) a.yielding = a.due = true;
    return a.top;
  }

  // ------------------------------------------------------------------ a stand

  /**
   * Is where they are a place to stop and stand a while? Somewhere they're walking freely, wide
   * enough that two can still pass beside them, and not on a crossing or the way up to one, at a
   * corner, before a narrow place, or with anyone near (a player included): nobody stops short in
   * front of someone, or steps across them to the side.
   */
  _mayStand(a, here, along, others) {
    const { edge } = a.plan[0];
    if (!a.beside || a.w < STAND || others < Infinity || a.blocker || a.speed < 0.5) return false;
    if (a.crossing || a.pause > 0 || a.rest > 0 || a.turned > 0 || a.mid > 0 || a.squeeze > 0 || a.sidle > 0 || a.jam > 0) return false;
    if (wet(edge) || along < 3 || along > edge.len - 3) return false;
    if ((a.hold && a.hold.odo - here < 12) || (a.pending.length && a.pending[0].odo - here < 12)) return false;
    if (this._wide(a, here + 1.5) < STAND) return false;
    this._narrows(a);
    if (a.pinchAt < Infinity) return false;
    // The spot itself: clear with a little to spare (the width is measured every half metre, and a
    // post can stand between), and not roadway.
    const over = a.right - INSET - a.own;
    const { dir } = a.plan[0];
    const x = a.x - dir * edge.ez * over;
    const z = a.z + dir * edge.ex * over;
    if (this.obstacles?.blocked(x, z, BODY + 0.1) || this.graph.road?.(x, z)) return false;
    const ci = Math.floor(a.x / 3);
    const cj = Math.floor(a.z / 3);
    for (let i = ci - 1; i <= ci + 1; i++)
      for (let j = cj - 1; j <= cj + 1; j++) {
        const list = this._hash.get(i * 65536 + j);
        if (list) for (const o of list) if (o !== a && (o.x - a.x) ** 2 + (o.z - a.z) ** 2 < 12) return false;
      }
    for (const o of this._people) if ((o.x - a.x) ** 2 + (o.z - a.z) ** 2 < 12) return false;
    return true;
  }

  // ------------------------------------------------------------------ a frame

  /**
   * Everyone on by `dt` seconds.
   *
   * @param time the city's clock for its lights (s); its own count of seconds if none is given
   * @param people who else is about, to be kept clear of: [{ x, z }] (the players). Holes in the list are passed over
   * @param tierAt (x, z) → 0 near, 1, 2 far, 3 out of sight (Cells.js). Far off, people are
   *   walked as they are near, but look for each other only while there's anyone within a few
   *   metres of them: so nobody goes through anybody at any distance, and nobody far off jumps
   *   round a corner. Out of sight they stand still (whoever looks after the crowd takes them
   *   away). Without it, everyone's near.
   */
  update(dt, { time, people = null, tierAt = null } = {}) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1); // (a tab that's been away doesn't send everyone through a wall)
    this.time = time ?? this.time + dt;
    this._frame++;
    this.inRoad.length = 0;
    // The players, and how fast each is going (from where they were last frame).
    const seen = this._people;
    let n = 0;
    for (const p of people ?? []) {
      if (!p) continue;
      const o = (seen[n] ??= { x: p.x, z: p.z, vx: 0, vz: 0 });
      const near = Math.hypot(p.x - o.x, p.z - o.z) < 2; // (not a jump to somewhere else)
      o.vx = near ? (p.x - o.x) / dt : 0;
      o.vz = near ? (p.z - o.z) / dt : 0;
      o.x = p.x;
      o.z = p.z;
      n++;
    }
    seen.length = n;
    const hash = this._hash;
    for (const list of hash.values()) list.length = 0;
    for (const a of this.agents) {
      if (!a.active) continue;
      a.tier = tierAt ? tierAt(a.x, a.z) : 0;
      if (a.tier > 2) continue;
      const key = Math.floor(a.x / 3) * 65536 + Math.floor(a.z / 3);
      const list = hash.get(key);
      if (list) list.push(a);
      else hash.set(key, [a]);
    }
    for (const a of this.agents) if (a.active && a.tier < 3) this._step(a, dt);
  }

  /**
   * Has someone far off anyone near them: another of the crowd within a few metres, or a player?
   * Looked for a few times a second, and before anyone who's had company is left to themselves;
   * it lasts a second after the last of them has gone, so it isn't on and off.
   */
  _company(a, dt) {
    a.company = Math.max(0, a.company - dt);
    if ((this._frame + a.id) % 8 && !(a.cared && a.company <= 0)) return a.company > 0;
    const reach = Math.ceil(COMPANY / 3);
    const ci = Math.floor(a.x / 3);
    const cj = Math.floor(a.z / 3);
    let found = false;
    scan: for (let i = ci - reach; i <= ci + reach; i++)
      for (let j = cj - reach; j <= cj + reach; j++) {
        const list = this._hash.get(i * 65536 + j);
        if (!list) continue;
        for (const o of list)
          if (o !== a && (o.x - a.x) ** 2 + (o.z - a.z) ** 2 < COMPANY * COMPANY) {
            found = true;
            break scan;
          }
      }
    if (!found) for (const o of this._people) if ((o.x - a.x) ** 2 + (o.z - a.z) ** 2 < COMPANY * COMPANY) found = true;
    if (found) a.company = 1;
    return a.company > 0;
  }

  _step(a, dt) {
    // Everyone is walked the same way, at any distance: after the point they follow, at their own
    // pace and turning as fast as a person turns, round what stands on the path. All that's spared
    // someone far off is the looking for other people, while there are none within metres of them
    // (`cared`: whether they're looked for), and a stand at the side that nobody would see.
    const near = a.tier < 2 || this._company(a, dt);
    a.cared = near;
    const r = this.random;
    this._extend(a);
    a.latMin = -Infinity;
    a.latMax = Infinity;
    this._carrot(a);
    let dx = this._p.x - a.x;
    let dz = this._p.z - a.z;
    let gap = Math.hypot(dx, dz);
    // How far they've come themselves: short of the point they follow by as far as it's ahead of
    // them along the path. (Not by how far off it is: stood aside from it they're level with it,
    // and a narrow place ahead is as near as it is, not a step further for their being at the side.)
    // That's on a straight run, where along the path is a thing to measure: on the stretch the
    // point is on, and round the bend onto it (past the end of the stretch before, or a step and a
    // half along this one, which is past any corner). At a bend it's how far off the point is, as
    // near as makes no difference, and a sharp one would have them along the next stretch before
    // they'd come to it.
    let behind = gap;
    const { edge: on, dir: way } = a.plan[0];
    const upTo = (a.x - on.ax) * on.ex + (a.z - on.az) * on.ez;
    const sofar = way > 0 ? upTo : on.len - upTo;
    let round = false;
    if (sofar > -0.3 && sofar < on.len + 0.3) {
      const last = a.last;
      round = !last || sofar > 1.5;
      if (!round) {
        const s0 = (a.x - last.edge.ax) * last.edge.ex + (a.z - last.edge.az) * last.edge.ez;
        round = (last.dir > 0 ? s0 - last.edge.len : -s0) >= 0;
      }
      if (round) behind = Math.max(0, way * (dx * on.ex + dz * on.ez));
    }
    // (And the stretch they're on themselves, for whoever's walking beside them, `_parting`: the
    // one before, `back`, while the point they follow is round a bend from them or they're only
    // a step or two on from it; and how far along it they are, `far`.)
    const back = a.last && sofar < 2 ? a.last : null;
    a.back = back;
    if (back) {
      const s0 = (a.x - back.edge.ax) * back.edge.ex + (a.z - back.edge.az) * back.edge.ez;
      a.far = back.dir > 0 ? s0 : back.edge.len - s0;
    } else a.far = sofar;
    const here = a.odo - Math.min(behind, LEASH);
    a.here = here;
    while (a.pending.length && a.pending[0].end < here && !a.crossing) a.pending.shift(); // (behind them already)

    // The road: what's ahead to wait for, and whether it's clear.
    let limit = Infinity;
    let pace = a.pref;
    const queued = a.queued; // (as it was a frame ago: `_others` says afresh, further down)
    const held = a.blocker !== 0 && a.top < 0.3; // (and so is this: stopped by someone stood in front of them)
    a.waiting = false;
    if (a.crossing) {
      limit = this._cross(a, here, dt);
      if (a.crossing) pace = a.crossing.hurry ? JOG : a.crossing.pace;
    }
    if (!a.crossing && this.lanes) {
      if (!a.hold && a.pending.length && a.pending[0].odo - here < 30) this._hold(a, here);
      const h = a.hold;
      if (h) {
        limit = Math.min(limit, h.odo);
        const front = h.odo - here < 2.2; // (at the kerb, not in the queue behind it)
        if (front) {
          h.timer -= dt;
          if (h.timer <= 0) {
            h.timer = 0.3;
            const brisk = clamp(a.pref * 1.25, 1.35, 1.9);
            // (Not from behind someone who's stood there and hasn't: whoever's in front goes first.)
            if (h.look <= 0 && !queued && !held && this._clear(a, here, brisk)) {
              a.crossing = { group: h.group, kerb: h.odo, from: h.group[0].odo - LANE, end: h.end, island: h.island, pace: brisk, hurry: false, timer: 0.3 };
              a.pending.splice(0, h.group.length);
              a.hold = null;
              limit = Infinity;
              pace = brisk;
            }
          }
        }
        if (a.hold && a.speed < 0.15 && (front || queued)) {
          a.waiting = true;
          h.wait += dt;
          if (front) h.look -= dt;
          if (h.wait > h.patience) {
            this.events.gaveUp++;
            this._turn(a); // it's never going to clear: somewhere else, then
          }
        }
      }
    } else if (!this.lanes) a.pending.length = 0;
    // (Waiting to cross, or about to: on their own side of the path, so whoever's coming over has the other.)
    a.kerb = !!a.hold && a.hold.odo - here < 6;

    // A rest at a dead end, before going back; and after getting nowhere, before trying again.
    if (a.pause > 0) {
      limit = Math.min(limit, a.odo);
      if (a.speed < 0.1 && (a.pause -= dt) <= 0) this._back(a);
    }
    if (a.rest > 0) {
      limit = Math.min(limit, a.odo);
      if (a.speed < 0.1 && (a.rest -= dt) <= 0 && !a.crossing) this._turn(a);
    }
    // The end of the path (a dead end): the point they follow goes that far and no further. Till
    // they turn back themselves, ahead of them is still the end of it, and whoever's stood there.
    const dead = a.plan.length > 1 && a.plan[1].edge === a.plan[0].edge ? a.plan[1].start : Infinity;
    if (dead < limit) limit = dead;
    // (Coming up to it, or stood at it: on their own side of the path, as at a kerb, so whoever's
    // turned back has the other side to leave by. Not someone on their way over a road, though:
    // they've the whole width of the crossing, and don't stop in it behind anyone.)
    a.toEnd = dead - here;
    a.ends = a.toEnd < 6 && !a.crossing;

    // Each other.
    let top = pace;
    // (How far across the path they are themselves: the point they follow is a step ahead of them.)
    const { edge, dir } = a.plan[0];
    const along = (a.x - edge.ax) * edge.ex + (a.z - edge.az) * edge.ez;
    a.own = dir * ((a.z - edge.az) * edge.ex - (a.x - edge.ax) * edge.ez);
    a.beside = along > -0.3 && along < edge.len + 0.3; // (on this stretch themselves, not round a corner from it)
    a.at = Math.abs(a.own - a.lat) > 0.6 ? a.lat : a.own; // (round a corner from it: no telling)
    // (Which stretch they're on themselves, and how far to the right of its middle: this one, or
    // round a corner from the point they follow, the one before. `on`, `lane`. On this one is round
    // the bend onto it, `round`: coming up to a sharp bend they're level with the next stretch
    // before they've turned onto it.)
    const prior = a.back;
    if (a.beside && round) {
      a.on = a.plan[0];
      a.lane = a.own;
    } else if (prior && a.far > -0.3 && a.far < prior.edge.len + 0.3) {
      a.on = prior;
      a.lane = prior.dir * ((a.z - prior.edge.az) * prior.edge.ex - (a.x - prior.edge.ax) * prior.edge.ez);
    } else a.on = null;
    a.left = a.kerb || a.ends ? Math.max(a.lo, (a.lo + a.hi) / 2) : a.lo;
    a.tight = this._passable(a, here) < PASSING; // (by the room to pass in, which a slant leaves less of than the width)
    a.w = this._across;
    a.right = this._right;
    // (On their way out of a narrow place, round a corner: the point they follow has turned it,
    // and how far along their way they are goes with the point, on to where there's room. Where
    // they stand is on the stretch before, a metre short of the end of it, with no room there
    // yet. `leaving`: not in it by the count, and in it for anyone it matters to. See `_mind`.)
    a.leaving = !a.tight && prior !== null && !round && a.on === prior && this._roomOn(prior, a.far) < PASSING;
    // (No further over than is nearly clear where they are themselves: the point they follow is
    // out of a gap before they are, and making straight for it would be into the end of a wall.)
    if (a.beside) {
      a.latMin = Math.max(a.latMin, a.right - a.w - 0.15);
      a.latMax = Math.min(a.latMax, a.right + 0.15);
    }
    // (Ahead is the way the path goes, where they're on it: someone stepping aside is turned a
    // little from it, and a little is a long way off at the far end of a gap. Still on the stretch
    // before, `short` of an easy bend, it's the way they face: the next one's way is round the bend
    // from them. Short of a hard corner it's the next one's all the same: who's on it is who they
    // meet, and facing the corner they'd take them for someone off to one side.)
    const short = a.on !== null && a.on !== a.plan[0] && this._bent(a.on, a.plan[0]) < HARD;
    const others = a.beside && !short ? this._others(a, dir * edge.ex, dir * edge.ez, near) : this._others(a, Math.sin(a.heading), Math.cos(a.heading), near);
    if (others < top) top = others;
    // Met someone where there's no room at all, and it's theirs to come through: back out of it.
    if (a.giveWay && !a.crossing && a.turned <= 0 && a.pause <= 0) {
      this.events.gaveWay++;
      this._turn(a);
    }
    // Now and then, a stand at the side of the path (and the time it lasts runs once they've stopped).
    if (a.stand > 0) {
      if (a.speed < 0.1) a.stand -= dt;
      // (In someone's way after all, and they've had to stop for it: on, then.)
      if (a.inWay >= this._frame - 1 && (a.bother += dt) > 1) a.stand = 0;
    } else if (a.tier < 2 && (a.lingerIn -= dt) <= 0) {
      if (this._mayStand(a, here, along, others)) {
        a.stand = 6 + 12 * roll(a);
        a.bother = 0;
        a.lingerIn = (90 + 300 * roll(a)) / this.linger;
        this.events.lingered++;
      } else a.lingerIn = 3 + 5 * roll(a); // (not here: a little further on, then)
    }
    const standing = a.stand > 0;
    if (standing) limit = Math.min(limit, a.odo);
    // Where on the path to be: their own side of it, or far enough from whoever's in the way,
    // counted from where they are themselves (the point they follow is a step ahead of them).
    // (Or, having walked into something, the middle of what's clear: `mid`.)
    // (Or, stopping for a stand, the edge of it.)
    // (Or, stood at the end of a path, where they are, unless someone wants the room.)
    // (The edge of it both where they are and a step on, where the point they follow is: the one
    // place, so they come to a stop at it.)
    const aside = (a.beside ? Math.min(a.hi, a.right) : a.hi) - INSET;
    const goal = a.mid > 0 ? (a.lo + a.hi) / 2 : standing ? aside : a.shift ? a.at + a.shift : a.pause > 0 ? a.lat : a.side;
    let over = clamp(clamp(goal, a.mid > 0 ? a.lo : a.left, a.hi) - a.lat, -SIDESTEP * dt, SIDESTEP * dt);
    // (Not over into whoever's beside them: two drifting together is how shoulders meet.)
    if (a.beside && a.mid <= 0) over = over > 0 ? Math.min(over, Math.max(0, a.own + a.roomRight - a.lat)) : Math.max(over, -Math.max(0, a.lat - a.own + a.roomLeft));
    a.lat += over;
    // And where they'd step to if they're stood behind someone: by how wide the path is where
    // they are themselves. (The point they follow is a step on: past whoever it is, or in a gap
    // they're waiting to one side of, where the room is different.)
    if (a.waitShort && !standing && a.on !== null && a.on !== a.plan[0]) {
      // Waiting short of where ways join for someone to come out of a narrow place the far side
      // of it, with the point they follow round the corner already: over to their own side of
      // the stretch they're on, by how wide that is where they are. (Across the next one is
      // along this one. Round a corner to the left, a step to the right of the next stretch
      // was a walk on through the joining, to stand in whichever way goes straight on.)
      // (And not where the way round the corner is to the right: over to the right of this
      // stretch is then into the mouth of that one, and whoever's coming out of it. As they are.)
      const e = a.on.edge;
      const next = a.plan[0];
      const toRight = (next.edge.ez * e.ex - next.edge.ex * e.ez) * next.dir * a.on.dir > 0.3;
      const sigma = clamp(a.far, 0, e.len);
      const w = this.graph.width(e, a.on.dir > 0 ? sigma : e.len - sigma, this._w);
      const right = a.on.dir > 0 ? -w.lo : w.hi;
      const least = a.on.dir > 0 ? -w.hi : w.lo;
      a.stepTo = least <= right && !toRight ? clamp(a.lane + a.shift, least, right) : a.lane;
      a.stepOn = a.on;
    } else if (a.beside && !short) {
      const least = a.right - a.w;
      a.stepTo = standing ? aside : clamp(a.shift ? a.own + a.shift : a.lat, a.kerb || a.ends ? Math.max(least, a.right - a.w / 2) : least, a.right);
      a.stepOn = null;
    } else if (a.shift && short && Math.sin(a.heading) * a.on.edge.ex * a.on.dir + Math.cos(a.heading) * a.on.edge.ez * a.on.dir > 0.5) {
      // Short of an easy bend, with the point they follow round it, it's across the stretch they're
      // on that they step aside for someone. (Till now there was no step for them to take: two who
      // met at a bend stood there till one gave up and went back.) By how wide that stretch is
      // where they are, and no further over than is clear where they'll come onto the next: what
      // stands at the start of that is in front of them here, and a step behind it is a step into
      // a corner there's no walking out of.
      const e = a.on.edge;
      const sigma = clamp(a.far, 0, e.len);
      const w = this.graph.width(e, a.on.dir > 0 ? sigma : e.len - sigma, this._w);
      const right = Math.min(a.on.dir > 0 ? -w.lo : w.hi, a.right);
      const least = Math.max(a.on.dir > 0 ? -w.hi : w.lo, a.right - a.w);
      a.stepTo = least <= right ? clamp(a.lane + a.shift, least, right) : a.lane;
      a.stepOn = a.on;
    } else {
      a.stepTo = short ? a.lane : a.at; // (no step)
      a.stepOn = short ? a.on : null;
    }
    // Held up by someone, and not in a queue or giving way: after a while, back the way they
    // came. On a roadway there's no standing about, nor going back: through, shoulder first.
    let stood = others < 0.2 && !a.waiting && a.rest <= 0 && !standing;
    // (At the end of a path with someone stood there already, that's as far as they go: their
    // moment's stand is where they've had to stop, and back from there. Nobody crowds in after,
    // or moves up as those in front leave: the point they follow is put beside them.)
    if (stood && a.beside && !a.queued && !a.yielding && !a.crossing && dead - here < ENDS) {
      if (a.pause <= 0) a.pause = 2 + r() * 5;
      a.odo = limit = a.plan[0].start + clamp(dir > 0 ? along : edge.len - along, 0, edge.len);
      a.lat = a.own;
    }
    stood = stood && a.pause <= 0;
    // (Let go for a frame and held again the next, at a stand all the while, isn't let go: someone
    // a centimetre either side of being in the way of whoever's standing in front of them, with
    // no further over to go, would stand there for good and never be stuck for it.)
    if (stood && !a.queued && !a.yielding) {
      a.blocked += dt;
      a.heldAt = this._frame;
    } else if (stood || a.speed >= 0.2 || this._frame - a.heldAt > 3) a.blocked = Math.max(0, a.blocked - dt * 2);
    // A wait is for somebody. Kept standing by someone who's standing themselves, twelve seconds
    // is long enough (`WAIT`): back, and another way. While anyone it's for is walking (`due`)
    // the count starts again: they're coming, and so is whoever's behind them. (One count for
    // the lot was up as the last of a few came through, or as someone who'd stopped a few
    // seconds for somebody else came on at last: the one waiting turned and left with the way
    // clear a step later.) Half a minute of people coming, and it's given up all the same
    // (`WAIT_LONG`).
    if (stood && a.yielding && a.yielded === 0) this.events.waited++;
    a.yielded = stood && a.yielding ? a.yielded + dt : 0;
    a.kept = stood && a.yielding && !a.due ? a.kept + dt : 0;
    if (a.blocked > (a.crossing ? 0.8 : a.patience) || a.kept > WAIT || a.yielded > WAIT_LONG) {
      a.blocked = a.yielded = a.kept = 0;
      if (a.crossing && here < a.crossing.kerb + 0.5) {
        // Set out, and still on the kerb behind those stood at it, who haven't: not yet, then.
        // They wait there with them, as anyone does. (It's in the road that nobody stands about.)
        a.pending.unshift(...a.crossing.group);
        a.crossing = null;
      } else if (a.crossing) {
        a.squeeze = 2.5;
        this.events.squeezed++;
      } else if (a.turned <= 0) {
        this.events.wentBack++;
        this._turn(a);
      }
    }
    if (a.squeeze > 0) {
      a.squeeze -= dt;
      a.sidle = 0.3;
      top = Math.min(pace, Math.max(top, 0.7));
    }
    // Shoulder first through a gap: slowly, and turned toward whoever's being passed.
    if (a.sidle > 0) {
      if (a.sidle === 0.4 && a.turn === 0) this.events.sidled++;
      a.sidle -= dt;
      top = Math.min(top, 0.7);
    }
    // (And someone standing at the side of the path turns to face it, in their own time.)
    const face = a.sidle > 0 ? a.turnTo * 1.2 : standing && a.speed < 0.3 ? FACE : 0;
    const quick = (standing && a.sidle <= 0 ? 2.4 : 5) * dt;
    a.turn += clamp(face - a.turn, -quick, quick);
    if (a.turned > 0) a.turned -= dt;

    // The point they follow, kept a pace ahead.
    this._carrot(a); // (where it is now they've stepped aside, or been kept clear of a car's nose)
    dx = this._p.x - a.x;
    dz = this._p.z - a.z;
    gap = Math.hypot(dx, dz);
    // (No further than the way's been planned. Someone who's just turned back has only the stretch
    // they're on till next frame: near its end the point would stop there, a step from them, and the
    // count of metres run on without it, to come down ten metres off round the next corner.)
    const tail = a.plan[a.plan.length - 1];
    const reach = Math.min(limit, tail.start + tail.edge.len);
    const leash = a.mid > 0 ? 0.5 : LEASH; // (close in front of them, while they find the path again)
    for (let guard = 0; guard < 12 && gap < leash && a.odo < reach - 1e-3; guard++) {
      a.odo = Math.min(reach, a.odo + Math.max(0.12, leash - gap));
      this._carrot(a);
      dx = this._p.x - a.x;
      dz = this._p.z - a.z;
      gap = Math.hypot(dx, dz);
    }
    if (a.pause <= 0 && a.odo >= dead - 1e-3) a.pause = 2 + r() * 5; // (a dead end: stand a moment)

    // Walking.
    const x0 = a.x;
    const z0 = a.z;
    const push = Math.hypot(a.px, a.pz);
    let want = top;
    const arriving = a.odo >= limit - 1e-3;
    if (arriving) {
      // Draw up at it. (Held up by someone there, it's the step aside for them that takes a person
      // across the path, below, and to where the path is wide where they are themselves: which,
      // beside a gap, the point they follow can't be. What's left to walk is along the path. Walked
      // at the point too, they'd be going at it and stepping back from it for as long as they stood,
      // and be taken for stuck.)
      let short = gap;
      if (a.blocker && a.beside) {
        const { edge: on, dir: way } = a.plan[0];
        short = Math.max(0, way * (dx * on.ex + dz * on.ez));
      }
      want = Math.min(want, Math.max(0, short - 0.06) * 2.2);
    }
    // On the clear part of the path where they are themselves. The point they follow is a step on
    // and keeps to it; the person comes after by the short way, which round a corner into a
    // narrower place, or past the end of a wall, is across what the path goes round. So wide of
    // it, they step over as they come, and slow for it, and don't walk on into the end of the thing.
    // (Not out of anyone they're in, which comes first. Nor held to a stand by someone, nor in the
    // last step to where they're stopping: lining up is for walking on. Stood before a gap for
    // whoever's coming out of it, in line for it is in their way; and at the place they mean to
    // stand in, they'd be stepped back from it for as long as they meant to stand.)
    const astray = push > 0 || top < 0.3 || (arriving && gap < 0.5) ? 0 : this._astray(a);
    if (astray) want = Math.min(want, pace * clamp(1 - Math.abs(astray) / 0.5, 0.35, 1));
    let err = 0;
    if (gap > 0.1) {
      err = wrap(Math.atan2(dx, dz) - a.heading);
      const turn = (2.5 + 3.5 * Math.min(1, a.speed)) * dt;
      a.heading = wrap(a.heading + clamp(err, -turn, turn));
      want *= Math.max(0.2, Math.cos(err)); // slow into a sharp turn
    } else want = 0;
    a.speed += clamp(want - a.speed, -3.5 * dt, 1.8 * dt);
    if (a.speed < 0) a.speed = 0;
    a.x += Math.sin(a.heading) * a.speed * dt;
    a.z += Math.cos(a.heading) * a.speed * dt;
    // Held up by someone, a person steps sideways to where they mean to be on the path: walking
    // on, their way there is forward and across at once, and standing, there'd be no way at all.
    // (Stopping for a stand is the same step, to the edge of the path.)
    if ((a.blocker || a.stand > 0) && a.speed < 0.6) {
      const step = a.stepOn ?? a.plan[0];
      let across = clamp(a.stepTo - (a.stepOn ? a.lane : a.beside ? a.own : a.at), -SIDESTEP * dt, SIDESTEP * dt) * (1 - a.speed / 0.6);
      // (Never into whoever's beside them.)
      if (a.beside || a.stepOn) across = across > 0 ? Math.min(across, Math.max(0, a.roomRight)) : Math.max(across, -Math.max(0, a.roomLeft));
      // (Nor further from the clear part of the path, when they're wide of it as it is.)
      if (astray * across < 0) across = 0;
      a.x -= step.dir * step.edge.ez * across;
      a.z += step.dir * step.edge.ex * across;
    }
    if (astray) {
      // (As they walk, and out of their stride: someone stood where they are is left there, and
      // nobody goes faster over the ground for it than they walk.)
      const { edge: on, dir: way } = this._on;
      const nx = -way * on.ez;
      const nz = way * on.ex;
      const fx = a.x - x0;
      const fz = a.z - z0;
      const side = fx * nx + fz * nz;
      const spare = side * side + (pace * dt) ** 2 - fx * fx - fz * fz;
      const most = Math.min(SIDESTEP * dt, 1.5 * a.speed * dt, spare > 0 ? Math.sqrt(spare) - Math.sign(astray) * side : 0);
      let across = most > 0 ? clamp(astray, -most, most) : 0;
      // (Nor into whoever's beside them: people before things.)
      if (a.beside) across = across > 0 ? Math.min(across, Math.max(0, a.roomRight)) : Math.max(across, -Math.max(0, a.roomLeft));
      a.x += nx * across;
      a.z += nz * across;
    }
    // (And out of anyone they've ended up in, a little at a time.)
    if (push > 0) {
      const k = Math.min(1, (1.2 * dt) / push);
      a.x += a.px * k;
      a.z += a.pz * k;
    }
    if (this.obstacles?.resolve(a, BODY)) a.speed *= 0.9;
    const moved = Math.hypot(a.x - x0, a.z - z0);
    a.vx = (a.x - x0) / dt;
    a.vz = (a.z - z0) / dt;
    a.inTight = a.tight ? a.inTight + moved : 0;
    // Walking and getting nowhere (up against something the path's width didn't allow for): for the
    // middle of the path first; then back the way they came; and if that's no good either, a stand
    // before trying again. Never taken away for it.
    // (Getting somewhere is forward: a shuffle along whatever's in the way isn't.)
    if (a.mid > 0) a.mid -= dt;
    const forward = (a.x - x0) * Math.sin(a.heading) + (a.z - z0) * Math.cos(a.heading);
    // How fast their feet are going (`step`, which is what's drawn): as fast as they're getting
    // forward, and a sideways step is a shuffle. Pressed up against something, they're not going at all.
    const feet = (Math.abs(forward) + 0.4 * Math.sqrt(Math.max(0, moved * moved - forward * forward))) / dt;
    a.step += (feet - a.step) * Math.min(1, dt * 12);
    if (a.speed > 0.15 && forward < a.speed * dt * 0.3) {
      a.jam += dt;
      if (a.jam > 1.2 && a.jam - dt <= 1.2) {
        a.mid = 2.5;
        a.stand = 0; // (and no standing about in whatever it is)
      }
      if (a.jam > 3) {
        a.jam = 0;
        this.events.jammed++;
        if (a.turned <= 0 && !a.crossing) this._turn(a);
        else {
          a.rest = 4 + r() * 4;
          this.events.rested++;
        }
      }
    } else if (a.jam > 0) a.jam = Math.max(0, a.jam - dt);
    a.phase += (moved / (0.62 + 0.12 * a.pref)) * Math.PI; // one stride, two steps
    // Waiting at the kerb, people look up and down the road.
    // (And someone standing about looks about, more slowly.)
    const gaze = a.waiting ? Math.sin(this.time * 1.7 + a.id) * 0.95 : a.stand > 0 && a.speed < 0.1 ? Math.sin(this.time * 0.55 + a.id * 1.3) * 0.8 : 0;
    a.look += (gaze - a.look) * Math.min(1, dt * 4);

    // The ground under them. (Far off, only every few frames: it's a long question in a big city.)
    if (this.groundAt) {
      if (a.tier < 2 || (this._frame + a.id) % 8 === 0) a.ground = this.groundAt(a.x, a.z) || 0;
      a.y += ((a.ground ?? a.y) - a.y) * Math.min(1, dt * 14);
    } else {
      const step = a.plan[0];
      const sigma = clamp(a.odo - step.start, 0, step.edge.len);
      a.y = this.graph.height(step.edge, step.dir > 0 ? sigma : step.edge.len - sigma);
    }
  }
}
