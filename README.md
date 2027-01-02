# Matt vs Deep — Ping Pong (three.js)

```bash
npm install
npm run dev      # http://localhost:5173
```

**Controls:** mouse moves the paddle (it sits under the cursor) · click/Space to serve ·
swipe sideways through contact to aim · hold the button at contact for a power shot ·
`1 2 3` difficulty · `P` AI vs AI · `G` aim-assist ring · `M` mute · `C` narrator · `R` restart.

The start screen is the first thing on the page, and all there is until you've chosen: pick **Matt**, **Deep** or **Steven** (remembered) and where you start (also remembered; `src/game/Places.js`): **The office**, on the 17th floor; **Spear St**, on the sidewalk outside the building's doors, with the elevator inside to come up by; the **Bocce courts** by One Market; the **Ferry Building**; or **Pier 39**. Then **Enter the office** (or **Start at …**). No 3D and no world are loaded behind it: the game's code is fetched once you've read the menu, and the place you chose, and only that, once you press the button.
Steven plays against Deep; online games are Matt vs Deep for now.
You start out walking around the office; the ping-pong table is one of the spots (walk up and press **F**).
Online, each player gets the character they picked if it's free (the relay falls back to the other one).

## Spin and super smash

- **Spin** comes from how the paddle moves through the ball: brush **up** = topspin (dips, kicks
  forward off the table), chop **down** = backspin (floats, checks up), **sideways** = sidespin (curves).
  The trail is colored by spin (red top, blue back, purple side). Spin you don't handle throws your
  return off (topspin sends it long, backspin into the net); swinging firmly through contact controls it.
- **Super meter** (bar under each name) fills with every return, faster in long rallies, and
  faster when you lose points. When it's full, press **E**, **Shift** or **right-click** to arm it:
  your next return is a smash (huge pace and topspin, hit-stop, camera shake) that's much harder to get a paddle on.
  The AI uses its meter too.
- Tuning lives in `src/config.js` (`SPIN`, `SUPER`, and `spinUse` / `spinControl` / `superUse` per difficulty).
  Shot solvers in `src/physics/trajectory.js` fly the real integrator (Magnus + bounce friction) and
  correct the aim, so AI and human shots land where they're aimed even with spin.

## Walking around the office

The game opens in the office. Press **F** during a match to walk away from the table. The match pauses (a point in progress is
replayed), and you can explore the office in third person:

- **WASD / arrows** walk (relative to the camera) · **Shift** jog · **double-tap Shift and hold** sprint · **wheel** to zoom
- **Camera:** click once and the mouse steers it, like most open-world games (Esc frees the cursor; dragging also works). Walking forward, it swings in behind you on its own.
- Furniture and walls block you. Walk up to something and a prompt appears: **F** to interact.
- **Edge hints:** some of what stops you has nothing to see (the pavement you can walk on ends where its survey does).
  Come within a stride or two of any edge and a row of little soft mint pegs rises along it, a few inches high, each
  with a faint glow under it; they fade as you walk away, and the ones you walk into brighten for a moment. They're
  read from what `Explore.collide()` itself goes by (`walkLimits`), so they stand exactly where you stop
  (`src/world/EdgeHints.js`). One draw call, no lights. **⋯ → Edge hints** turns them off on a touch screen;
  `?hints=off` in the address does anywhere.
- **Scooters:** out on the street there are a few green-and-white e-scooters you can ride: one on the sidewalk by
  201 Spear's doors, the rest along the Embarcadero (the promenade, Harry Bridges Plaza, Pier 7, Pier 39). Walk up
  to one and the prompt offers **E** *Ride scooter*. The same keys (or thumb stick) steer it, relative to the camera:
  it builds to about 7 m/s, faster than a sprint, **Shift** (the **RUN** button, which reads **BOOST**) takes it to
  12, and it eases in and out of both, turns gently and leans into the turn. **B** rings the bell. **E** (or **F**)
  brakes to a stop and parks it on its stand where you are. It goes where you can walk and nowhere else, through
  the same `Explore.collide()`, so the edge hints still rise ahead of you; running into an edge bleeds the speed
  off softly, and at a slant it runs along the edge instead of stopping. It doesn't go indoors: at a door the
  prompt says *Get off to go inside*, and there are none up in the office or on the roof. The motor's hum and the
  bell are synthesized and follow **Sound effects**. All of them are one instanced mesh and one of ground patches
  (two draw calls, no lights, no shadows, no textures; plainer wheels and tubes on Low). Online, the other player sees you
  on it. Code: `src/world/Scooter.js`. (The two parked at the curb by the sedan are street furniture:
  `src/world/ParkedScooters.js`.)
- **Bocce:** the two courts by One Market play. Walk up to the end of either (the end by the lawn) and the prompt
  offers **F** *Play bocce*: you against the computer, four balls each, first to seven. Aim with the mouse (the line
  runs to what you point at) or **A** / **D**, hold the button or **Space** and a ring runs out along the line and
  back; let go, and the ball is thrown to stop where the ring was. The frame's first throw is the pallino, the
  small yellow ball. After that whoever isn't closest to it throws, until they are or have none left; then the
  closest side scores a point for each ball nearer than the other's best, and throws the next pallino. Balls are
  lobbed a little, land and roll off their speed, knock each other (and the pallino) about and come off the boards;
  none leaves the court. The computer shows its ring before it throws, and **1** / **2** / **3** set how steady its
  hand is, as at the table. **F** leaves: you're walking again where you stood. The rules, the rolling and the
  computer's choice of throw are `src/game/BoccePhysics.js`, which has no picture in it (it runs under node); the
  camera, the thrower, the marks and the scoreboard are `src/game/Bocce.js`. All the balls of both courts are one
  instanced mesh, their ground patches another and the marks a third (three draw calls, no lights, no shadows, no
  textures). The knocks and thuds are synthesized and follow **Sound effects**. It isn't sent to the other player.
- Back at your end of the ping-pong table, **F** resumes the match.
- The card table is marked *soon*.
- **Sit anywhere:** every chair, stool, sofa, booth and beanbag. Walk up and press **F**; any movement key, **F** or **Esc** stands you up.
- **The computers:** sit at a desk and the camera flies into the screen. *Numeric Tending* by Pellucid Systems is an original
  game-within-the-game: digits that feel off move in one of four ways (HUSH breathes, SPARK flickers, KNOT trembles,
  DRIFT sways). Drag a box around a cluster and send it to its bin (click, or **1–4**). Fill all four bins to finish
  the file. Code: `src/computer/Terminal.js`, seating: `src/world/Seats.js` (the way to a seat and into it: `SeatRoute.js`, `Sitting.js`).
- **H** hides or shows the control hints (remembered).
- The paddle stays at the table: it only appears while you're playing ping pong.

### On a phone

Where there's a finger instead of keys (a phone, a tablet, or a laptop's touch screen from the first touch), the same
things have controls on screen (`src/ui/TouchControls.js`, `src/ui/touch.css`). A mouse and keyboard see none of it.

- **Left thumb:** a stick appears under it. Push it to walk, and to the rim to jog; with **RUN** on, the rim is a sprint.
  On a scooter the stick steers it and **RUN** becomes **BOOST**.
- **At bocce** the picture is the control: hold a finger anywhere on it, slide sideways to aim, and let go when the
  ring is where you want the ball. **Leave** is a pill in the corner, and **⋯** has the computer's difficulty.
- **Right thumb:** drag anywhere else to look around. Two fingers pinch to zoom.
- **The pills on the right** are whatever the prompt is offering: sit, play, stand up, put a drink down, the elevator's
  floors. Each one presses its key, so a prompt added later has its button without any touch code.
- **⋯** has the narrator, sound, the TV and the edge hints, and at the table the difficulty, aim assist and restart. **SUPER** appears
  there when the meter's full, and **Walk away** is the table's F.
- Added to the home screen, it opens without the browser's bars.

A phone also gets a lighter picture than a desk (`src/render/Quality.js`): fewer of the office's lights lit at once,
one shadow light in a room (the one nearest you), the street's see-through door glass drawn as plain glass, fewer
pixels, the furniture's pictures at half size, and the TV (and the elevator's screen) left off until you ask for
it. **⋯ → Picture** is Low / Auto / High: Auto is that lighter picture, High is what a desktop draws, Low drops
shadows and edge smoothing too. `?quality=low|auto|high` in the address does the same anywhere. A desktop is
untouched unless you ask.

On any device, the start screen's button puts up a card with a count, and you're let in when the place you chose
has arrived, is built and is ready to draw (`src/boot.js`, `src/game/Loading.js`, `src/render/Warmup.js`), so
nothing lands around you or stops the picture the first time you turn to look at it. Until then nothing is drawn
and nothing you press moves you. Only that place is loaded: starting in the office fetches no street, and starting
anywhere on the street fetches the street and your own character, not the office (about 14 MB less). The office
is then put up behind the elevator's doors on its first ride to 17; near the building its files are fetched ahead,
quietly, so that ride has little to wait for.

The building's other floors aren't waited for. They're put up a little a frame behind your back
(`src/render/Backstage.js`): once you're in the building (or on the street near it) and have stood still for a
second, and shut in the elevator car; never while you walk, look about, ride or play. So they're usually there before you call the elevator, and the
first ride no longer stops the picture for seconds while they're built. Arriving on a floor for the first time,
what's out there is sent to the graphics card a few things a frame while the floors are counted, before the doors
open. The builders' steps are the pieces (`await breathe()` between them in `world/Lobby.js`,
`world/HowardFrontage.js`, `world/Rooftop.js` and `world/BayView.js`): a long step is still one piece, a few tenths
of a second on a slow phone. A browser that asks to save data builds the floors when the elevator's called, in the
same pieces.

**For a phone on a slow connection, serve the built game,** not the dev server (which sends the source as some
300 separate files, uncompressed):

```
npm run build
npx vite preview --host <this machine's tailnet address> --port 5181
```

That's one script instead of 160, models gzipped, and everything kept by the browser so a second visit is a
handful of requests. The room relay and the TV's `/purz` proxy work there as they do in dev.

### The office floor

The floor is laid out from a walkthrough video of the real office (17th floor, 201 Spear St), following the
route the video walks. Each area's name pops up as you walk in:

- **Lift lobby**: where the elevator lets you out, with more elevators down both sides and a dark runner.
  Comfy's wooden double doors are in its side wall at the far end; a side door at the other end leads to the desks.
- **Reception**: through Comfy's doors (the Comfy sign is on the door) you're right in it. The slatted desk is on
  your left, against the doors' wall, with the VAE room's dark glass doors behind it and the glass Pixel room
  next to that. Ahead-left, the cream sofa faces you across two round coffee tables, with green swivel chairs,
  TVs on stands and globe lamps. Straight ahead are the black cabinet and a round table by the windows. Ahead-right
  is the small glass Latent Space, on its own in the far corner by the windows, and past open floor the glass **conference room** (slanted glass on the corridor, windows on
  its far wall, a wooden slat ceiling, its long table parallel to the corridor). The corridor runs off on your
  right along the conference room's glass, past a row of mustard chairs, with closet doors and posters on its
  right. At its end the game room opens on the left, by the coat rack.
- **Game room**: ping pong in the middle. Along the west windows (bays between white piers) are the foosball
  table, the duck portrait, the weight rack, the drinks fridge, and the arcade basketball. Chess and cards are
  at the café tables by the foosball. The orange sofa under the TV is on the east wall, and a glass meeting
  room with a whiteboard is in the north-west corner. The room opens onto the desks at its north-east.
- **Desks**: three rows of standing desks under a tiled drop ceiling, with windows on two sides.
- **Lora Lounge** (north-west corner): the sectional, coffee tables, a TV on a rolling stand, and windows on two sides.
- **Meeting rooms**: two glass rooms along the walkway, which you can see into.
- **Kitchen + dining** (east, no windows): the island and pendants, a steel fridge, the grey booth under the #
  neon on the purple wall, the green booths, and the dining table.

The floor's shell (walls, windows, ceilings, glass, cabinets) is built in `src/world/Floor.js`. The
furniture positions are in `office_layout.json`, written by `node scripts/layout-floor.mjs` (re-run it after changing the script).

### The drinks fridge

Walk up to the glass-door fridge by the game room's windows and press **F**: you open the door, take a
can and step back as the door swings shut. The can goes where you go. You take a sip whenever you stand
about for a few seconds, and it's finished after three. You can sit down with it, on a sofa or at a desk.
Doing anything else with your hands (a game, the elevator), or **F** at the fridge again, puts it back.
The sip is a recording of a real person (`src/characters/Drink.js`), with the can brought to each
character's own mouth. Online, the other player sees all of it, and you can both have one. Code:
`src/world/Fridge.js`.

The steel fridge in the kitchen works the same way, with **F**: its left-hand door opens on shelves of
food and you take a bottle of water, which loses its cap and is drunk like the can.

### The coffee machine

On the kitchen worktop, under the open shelves. Press **F**: you walk up and press its button, it grinds
and pours into the paper cup under the spout, and you take the cup away. It's drunk the way a can from
the fridge is: a sip whenever you stand or sit about, finished after three, put down by doing anything
else with your hands. You carry one drink at a time, so taking a coffee puts a can back and the other way
round. Online, the other player sees and hears it too. Code: `src/world/CoffeeMachine.js`; what all the
drinks share is `src/world/DrinkSource.js`.

### Putting a drink down

With a drink in your hand, stand at or sit at a table and press **Q** when the prompt offers it: you
reach over and stand it on the top. **Q** again, near it with an empty hand, picks it back up with as
much drunk as when you left it. Up to four of yours can be left about; a fifth clears away the oldest.
The other player sees your drinks standing where you put them, but only you can pick yours up.

What you can put a drink on is declared at the top of `src/world/Surfaces.js`: the café, booth, dining
and coffee tables, the desks, the kitchen island (`TABLES`) and the kitchen worktop (`BUILT_IN`). The
chess and cards tables are left out. Each surface keeps the list of drinks standing on it
(`surface.drinks`). A spot has to be level, on the top itself, clear of whatever else is on it and of
the other drinks, and within reach: you bend at the back and hips, and at the knees for a low table.

### Chess

Walk to the café table with the chess set and press **F** to sit down. Offline, Deep gets up from the
ping-pong table, walks over and takes the other chair. **Click a piece, then a square** (legal moves show as
dots), **V** cycles the camera (seated / high angle / top down), the **wheel** zooms in and out,
**N** starts a new game, and **F** stands you up (Deep walks back to the table). Full rules: castling,
en passant, check/mate, stalemate, the fifty-move rule, repetition and insufficient material. Pawns
always promote to a queen. Deep's strength follows the match difficulty (search depth 1 / 2 / 3).

Online, Matt plays White and Deep plays Black, and moves sync once both players are seated. The game
survives standing up: whoever has the longer move list wins the sync when you both sit back down.

Online, each player can walk off on their own; the other player sees them wander around, and the match
stays paused until both are back at the table.

Code: `src/world/Explore.js` (movement, camera, collisions, spots), `src/chess/` (rules engine, AI, pieces, the table), `src/world/Props.js` (cards),
and the walk in `Character._updateWalk`. The idle, walk, jog and sprint are recordings of real people
(`src/characters/MocapPose.js`), fitted to each character's legs, with the feet planted on the floor
by IK. Sources and credits: `tools/assets/mocap/README.md` (CMU Graphics Lab Motion Capture Database;
100STYLE by Mason, Starke and Komura, CC BY 4.0).

## The narrator

Press **C** (or tick *Narrator* on the start screen) for a dry, faintly exasperated British storyteller
who narrates what you do in the third person, in the spirit of The Stanley Parable (the lines are our
own). He covers walking around the office, walking off mid-match, standing still too long, the start
and end of a match, supers, long rallies, match point, and chess (captures, check, castling,
promotion, the queen falling, mate and draws). His words appear near the top of the screen, fading in
in time with his voice, so it works with the sound off too (and screen readers announce each line).
The TV quiets down while he talks.

The script lives in `scripts/narrator-lines.json` (ElevenLabs v4 tags like `[dry]` set the delivery;
lines with `"per": true` say the local player's name). The voice is ElevenLabs v4 ("George") through
Comfy Router; after editing the script, regenerate the clips with:

```bash
node scripts/generate-narrator.mjs            # needs COMFY_API_KEY; only makes missing clips
node scripts/generate-narrator.mjs ch_queen   # redo specific lines
```

<details><summary>Easter eggs (spoilers)</summary>

He also comments the first time you walk into the desks, the lounge, the kitchen and the meeting rooms. He also notices if you: switch him off and on again a few times within a minute (and again if you
keep going), walk into a wall three times, stand watching the TV for 12 seconds, press F at the card
table or the sofa, lose five points in a row, or stand
up from a chess game you haven't finished. These lines are marked `"egg": true` in the script.

</details>

Clips land in `public/narrator/` (`<id>.mp3`, or `<id>_matt.mp3` / `<id>_deep.mp3` for `per` lines).
A line without a clip is shown as text only. Code: `src/audio/Narrator.js`.

## Sound effects

Paddle hits, table and floor bounces, the net, and footsteps are recorded clips in `public/sfx/`,
made with ElevenLabs Sound Effects through the Comfy API router. Each clip holds several separate
hits or steps; `src/audio/Sfx.js` cuts them apart when it loads and picks one at random each time,
with small changes in pitch and level. Sounds are placed in 3D around the camera (quieter with
distance, panned left/right) with a little room reverb. Footsteps change with the floor: wood in
the game room and reception, carpet on the office floor, concrete in the kitchen and the lift lobby.

The 17th floor also has a room tone, so it isn't silent between sounds: the rush of the air handling,
the hiss of the vents, the computers where the desks are, and a hum by each fridge that fades as you
walk away. It's synthesized, kept well under the street's traffic and the roof's wind, changes a little
from room to room, and stops with **M**. Code: `src/audio/RoomTone.js`.

```bash
node scripts/generate-sfx.mjs              # needs COMFY_API_KEY; only makes missing clips
node scripts/generate-sfx.mjs steps_wood   # redo specific clips
```

## The office TV (purz.tv)

The wall TV plays the [purz.tv](https://purz.tv) channel: the same clips the site plays, shuffled,
back to back. Press **T** for TV sound (louder the closer you are) and **Y** for the next clip.
purz.tv can't be put in an iframe and its clips have no CORS headers, so the dev server proxies
`/purz/*` to `https://purz.tv` (see `vite.config.js`) and `src/world/TV.js` plays the clips as a video
texture laid over the front of `wall_tv.glb`. Each player's TV runs independently online.

## Cities

The game is San Francisco. `?city=norfolk` (say `http://localhost:5173/?city=norfolk`) is Norfolk,
Virginia instead: Scope Plaza and the downtown blocks round it, laid out from OpenStreetMap, on its
first day. Every building in the map data stands on its own footprint as a plain block, the real
streets, sidewalks and the plaza's paving are on the ground, and the two buildings the plaza is for
(Norfolk Scope's arena, a shallow dome on a ring of struts, and Chrysler Hall with its colonnade)
are made by hand. You begin on the plaza facing the arena, with the map in the corner. There's no
office over this street, so no elevator, match, TV or narrator. `?city=sf`, or no `city` at all, is
San Francisco exactly as before, and nothing of Norfolk is fetched for it.

`src/cities/index.js` is the registry and says what a city provides; `src/cities/norfolk/` has all of
Norfolk (`AGENTS.md` has the layout and the rules). Its map data is kept in the repo
(`src/cities/norfolk/osm-scope.json`, © OpenStreetMap contributors), so a build needs no network:
`node scripts/fetch-norfolk-osm.mjs` fetches it again from Overpass, and `--check` reads back what's
kept. No photograph is used anywhere in it. `?city=norfolk&stream=1` is the stream's walk, in Norfolk.

The Norfolk watcher combines [Iowa Environmental Mesonet radar](https://mesonet.agron.iastate.edu/docs/nexrad_mosaic/)
with station weather. [NOAA CO-OPS](https://tidesandcurrents.noaa.gov/) supplies predicted
Elizabeth River currents and measured water and air temperatures. [CelesTrak](https://celestrak.org/)
supplies ISS orbital elements. Haze uses preliminary data from the U.S. EPA,
[AirNow](https://files.airnowtech.org/airnow/) and state/local agencies.
[Dominion Energy](https://outagemap.dominionenergy.com/) supplies public outage geometry.
A point without an extent dims local lighting within an estimated 48 metres.
See the [environment notes](src/cities/shared/SKY-AIR.md) for expiration and rendering limits.

Norfolk’s generic cars use aggregate [vector flow tiles](https://docs.tomtom.com/traffic-api/documentation/tomtom-maps/v1/traffic-flow/vector-flow-tiles)
(©TomTom). Four fixed tiles are checked every ten minutes by the local data watcher.
The scene uses only the latest clipped, directional street segments, which expire
after fifteen minutes. Car positions are simulated. A closure requires an explicit
report. Low speed alone never closes a lane. If readings expire the original fleet
returns. The shared offline quota ledger reserves each attempt before the request.

Norfolk’s optional live aircraft layer uses [adsb.fi](https://adsb.fi) for personal,
non-commercial use under its [open data terms](https://github.com/adsbfi/opendata).
Fallback aircraft data is from [adsb.lol](https://adsb.lol) under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The local `node scripts/norfolk-tide.mjs --watch` process publishes only anonymous
positions and generic aircraft shapes. Missing or expired data leaves the sky empty.

`node scripts/norfolk-timelapse.mjs [--day=N]` builds the game, serves it on a port of its own, and
takes the same three 1920×1080 pictures every time (`01-scope-hero.png`, `02-plaza-walk.png`,
`03-aerial-overview.png`) into `timelapse/norfolk/dayN-<commit>/`, which git ignores: one set a day,
to lay end to end as the city's built.

## Stream mode

`?stream=1` (say `http://localhost:5173/?stream=1`) is the game playing itself, for a screen nobody's
holding. There's no start screen: it loads the street and a character sets off on a walk that goes on
for as long as the page is open. It begins in the building's lobby and from there it explores: there's
no fixed way round. `src/stream/Tour.js` has the places it can go (32 of them: Spear, Howard and Steuart,
the bocce courts, Harry Bridges Plaza, the Ferry Building, and the Embarcadero pier by pier to Pier 39)
and which are next to which; the explorer in the same file chooses one to go to, walks there by the
street (by one of several ways, where there are several), looks about, and chooses again. How it
chooses:

- **Not where it's just been.** A place it went to isn't chosen again for the next six choices, and is
  less likely for a while after; a place it only walked through is a little less likely too.
- **Toward what's new.** Places where something has just been built are more likely: it reads what
  "Recently changed" shows, what chat's votes got built, and what "Building now" says, and leans toward
  those (a build counts for half as much every fourteen hours).
- **Never long without the places the stream is for.** The Ferry Building, Pier 7, Pier 39, Harry
  Bridges Plaza, the bocce courts and the Embarcadero each grow more likely the longer it's been, and one
  that's gone fifteen choices unvisited is next.
- **Near more than far, and onward more than back**, so it wanders along rather than pacing to and fro;
  a long way is jogged.

It never leaves the border (the Embarcadero from the Ferry Building to Pier 39, with Spear, Howard and
Steuart), and it keeps to the street: it doesn't take the elevator, so there's no office in it (and the
office is never fetched). No two streams take the same walk; `&seed=7` gives the same one every time,
for looking into something. The camera follows unhurriedly and stops here and there to look about. When
it goes to the bocce courts there are two frames of bocce (a whole game every third time), the computer
playing both sides. On Spear and Howard, where there's traffic, it keeps to the sidewalk and crosses
once. Where it's been is remembered when the page is loaded again, so a new build carries on the same
walk.

With the walk is what's recently been built, as a before and an after:

- **Beside the walk**, a panel down the right-hand third of the screen: one build at a time (45 s each),
  the before above the after, the date beside each, and what was done. The words are sized to be read when
  the 1920×1080 picture is watched on a phone. The game draws itself in the left two thirds. The panel
  is three surfaces, each a slightly different dark teal with the ground showing between them:
  "Building now" at its top (the lightest, so it stands out), the cards in the middle, and the QR code
  with the support card at its foot. A notice, when the host has one, is between the first two (below:
  "The panel's own settings").
- **Over the walk**, every few minutes, "Recently changed" has the whole screen for about half a minute:
  three builds one after another, before on the left and after on the right. It carries on round the
  builds from where it left off, comes when the walker reaches a stop (who waits there), and comes soon
  after a build that hasn't been shown yet arrives.

The "after" date is when the change was committed. The "before" date is when what it changed was last
built before that: the commit before it that touched any of the same files.

Over the walk itself are three more things, all put away while "Recently changed" has the screen
(but for the vote's clock, which never is):

- **A strip along the top.** On its left, **"BUILDING NEXT"** (it pairs with "BUILDING NOW", at the
  top of the panel beside it): what's queued to be built, in order. First what chat picked, while
  it's waiting to be built ("Avatar dance (from chat)"); then the passes to come along the waterfront
  ("Aquarium · Pier 39"). It's one line that doesn't scroll or take turns: as many of the queue's
  lines as fit whole, from the front, and it changes only when the queue does. (A pick of chat's too
  long for the room beside the clock is cut at a word: "Street musicians… (from chat)".) At
  its right-hand end is **the vote's clock**, there whenever chat is being read, whichever card the
  panel is on: "NEXT VOTE 42:18", or while a vote is open "VOTE CLOSING 0:20 · !1 !2 !3" with only
  the options there are ("!1 !2" for a vote between two), marked in orange for the vote's last five
  minutes. The time is counted down steadily: the service's files are a few seconds old when they're
  read, and the page keeps the nearest reading of a time, so the clock never steps back up.
  - The passes to come are a reckoning (`src/stream/Queue.js`): nothing says where the builder goes
    next, so they're the public places the walk comes to after the one "Building now" names, leaving
    out what "Recently changed" says was just built. To say instead, give `/stream/sidebar.json` a
    `"queue": ["Pier 39 entrance", "Ferry Building clock tower"]`; take it out to go back.
  - Every line of it is checked twice before it's shown, whoever wrote it: by the stream's own rules
    (`src/stream/Discreet.js`: no address, nothing of upstairs) and by the strict list
    (`scripts/building/safe.mjs`: no number but a pier's, nothing of the inside of a building), and a
    pass by one more (every word a known public place or thing). A line the rules would have to
    rewrite is left out, not rewritten.
- **A round map in the bottom left corner** (`src/stream/Minimap.js`), a little over 300 px across at
  1080p, drawn the way a driving game's is: north up, the walker a white arrowhead in the middle that
  turns as the walker turns, some 200 m of the city round it, the way round as a yellow line, and the
  stops by plain names (Lobby, Spear St, Bocce courts, Ferry Building, Pier 39). Underneath is the city
  from the same two OpenStreetMap files the street itself is laid out from (`src/stream/MapData.js`
  reads `public/assets/view/street.json` and `bayview.json`): the bay as a blue shape, the land, the
  buildings on their real footprints, the streets round the block and the green in it. Only shapes are
  taken from those files, never a name. Over that, palest, is the game's own ground: every rectangle a
  player can walk on, with the roadway darker in it, so the map is right the day after the street's
  been built on. "© OpenStreetMap" is beside it, small. (Without those two files the map is the ground
  alone, on the dark.)
- **Where the walker is, in words, in the bottom right corner** (`src/stream/Places.js`), just left of
  the panel: the street or the place in large type and the part of town under it, changing as the
  walker goes. "Spear St / Rincon Hill", "Ferry Building / Financial District", "The Embarcadero /
  Northeast Waterfront", "Pier 39 / Fisherman's Wharf". Every name is written in that file: the street
  goes by the id of the game's own ground (never its name for it, which can be a business's), a place
  is round one or more of the tour's stops, and the part of town goes by how far along the shore the
  walker is. A name with a number in it that isn't a pier's is never shown.

**No address, and nothing of upstairs.** The stream doesn't say which building the walk begins in
(`src/stream/Discreet.js` holds the rules, for the page and for the feed script alike):

- What was done is shown without any address that was in it ("the 201 Spear lobby" is "the lobby", "211
  Main" is "Main St"), and the map's names are never a building's number.
- The street's own signs are painted without their door numbers, in stream mode only: the number over the
  door, on the mat, on the lounge's glass and on the buildings either side isn't drawn. That's done where
  the game paints text onto a sign, so none of the world's files are changed, and a number that's part of
  a picture (not painted as text) isn't covered. Pier numbers and streetcar numbers stay.
- The feed has no build of the office (the 17th floor, the ping pong room, the inside of the elevator, the
  roof): the script goes by the files a commit touched, and by its words. It also leaves out a build of
  something that has the building's number on it (the mat, the canopy's address, a number plate), since
  its picture would show it. A feed from anywhere else is screened by its words before it's shown.

The walker is moved the way a thumb moves it, through the game's own stick and walls, so the stream can't
go anywhere a player can't, and whatever is built on the street next is walked past the next time round.
The way from stop to stop is found afresh each time (`src/stream/Nav.js`: A* over the walkable ground, a
little a frame). If the walker is stopped it finds the way again from where it is; if that doesn't work,
there's a cut to black and it's put at the stop it was going to; and if the picture itself stops, or
nothing gets any further for eight minutes, the page is loaded again.

**It carries on where it was.** The stop the walk has got to is kept in `localStorage` (`stream-walk`),
and a page that's loaded again within half an hour starts from that stop, not from the lobby. That's how
a new build of the game is picked up too: once a minute the page asks whether the game being served is
still the one it's running (the scripts in `index.html` have other names after `npm run build`), and if
it isn't, it loads the new one when the walker next reaches a stop, and carries on from there. So after
a build, `vite preview` on the same `dist/` is enough: the stream moves over by itself within a few
minutes. `feed.json` is read again once a minute with no reload at all: what's on the screen changes
where it is.

Everything shown comes from static files in `public/stream/`, and nothing else: the page asks no model
for anything, nobody watching can type anything into it, and nothing is fetched from another site (the
office TV, the elevator's video and the narrator are left out of stream mode for that reason). Keys, the
mouse and touch are ignored, but for host mode:

**Host mode.** `H` (or `&host=1` in the address, or Start on a gamepad) stops the tour where it is and
gives the walker to whoever's at the controls; a small "Host driving" tag says so. `W A S D` walk, `Shift`
runs, the arrows (or `Q`/`E`) turn the camera; on a gamepad the left stick walks, the right stick looks
and A or the right trigger runs. That's all it listens to: nothing can be pressed, so there's still no
way into the elevator. `H` again (or `Esc`, or nobody touching anything for five minutes) hands it back,
and the tour carries on on foot from the stop nearest to where the walker was left.

### Chat suggestions and votes

`server/chat/` is a small Node service that reads a chat, sorts what's said, keeps a backlog of
suggestions, runs a vote on the top three every so often, and turns a winner that passes every check
into a brief. It runs on this machine, with a decision model that also runs on this machine. The chat is
either a fake one replayed from a file, or the real chat of every platform the stream is on, all at
once (`--sources=twitch:NAME,youtube:@HANDLE`, or `--source=` once for each; the older `--source=twitch
--channel=NAME` still means what it did). Each is **only read**, as nobody:

- **Twitch**: it joins the channel's chat as an anonymous visitor (`NICK justinfan…` over
  `wss://irc-ws.chat.twitch.tv`, which needs no account and no token), answers Twitch's PINGs, notices a
  line that's gone dead, and reconnects by itself, waiting a little longer each time.
- **YouTube**: it opens `youtube.com/@HANDLE/live`, which is whatever the channel is streaming now, so no
  video id is ever given; opens that stream's chat; and asks what's been said since, as often as YouTube
  says to (the same public polling the chat box on the page does: no OAuth, no API key, no quota). If the
  stream ends or begins again as another video, or its place in the chat stops being good, it finds the
  stream again by itself. What was said before it began listening isn't acted on, and nothing is passed
  on twice.

They're each on their own (`server/chat/platforms.mjs`): one that's down, or not live, keeps trying in
the background and the others never know. Whatever's said, wherever, goes the same way: the same votes,
ideas, avatar abilities and filters. A person is who they are *on their platform*, so the same name on
Twitch and on YouTube is two people, each with one vote and their own two minutes between ideas. There's
no credential anywhere, and no code that could say anything in any chat. A brief is a file on disk that
nobody is sent.

```
scripts/jev-local.sh install          # once: the decision model, ~770 MB under var/jev (checksums verified)
scripts/jev-local.sh serve            # by default on the GPU (Metal, llama.cpp, the Q8_0 GGUF): about 3.1 messages a second,
                                      # against 1.5 on the CPU build. JEV_ENGINE=cpu runs the CPU build instead.
scripts/stream-stack.sh install       # keep the model, the chat service, the preview on 5181 and building-status running (launchd), starting at login
scripts/stream-stack.sh status        # also: restart | stop | start | uninstall, each optionally with jev, chat, preview or building-status
scripts/stream-stack.sh install chat  # one piece alone: how a change to its agent's arguments (scripts/launchd/) is taken up
node scripts/stream-chat.mjs --sources=twitch:mattmillerai,youtube:@mattmiller_ai --round-every=3600 --round-length=3600   # real chat, one-hour rounds: an hour's wait, an hour's vote (what launchd runs)
node scripts/stream-chat.mjs --sources=twitch:mattmillerai,youtube:@mattmiller_ai --probe   # only try them for 20 s: is each there to be read? Nothing is kept
node scripts/stream-chat.mjs --loop --crowd=14 --round-every=60 --round-length=60 --fresh                    # the fake chat, round and round
node scripts/stream-chat.mjs --flood=20 --crowd=40 --fresh      # a made-up busy chat, 20 messages a second
```

`--fresh` forgets the board (ideas, votes, what was picked) and starts again; the logs of what was
decided and built stay. A board that starts with nothing saved shows and counts nothing built before it
began, so a demo's builds aren't shown as chat's and don't use up the day's cap.

- **The decision model** is [jevos](https://github.com/feder-cr/jev) (MIT, 0.9B), spoken to in Jev's
  format: `POST {base}/v1/systemone` with typed questions (`noul` yes/no, `choice`, `score`), answered
  with probabilities and a confidence. The base URL is one value, `JEV_URL` in `server/chat/config.mjs`
  (or the environment): hosted Jev later is `JEV_URL=… JEV_API_KEY=…` and nothing else.
- **Every message** is asked: what is it (suggestion / chatter / question), and yes or no to trolling,
  offensive, spam, off-topic (plus "is it instructions for a machine" and "does it name a real person or
  brand"). Flagged messages are dropped. Where the model isn't sure, the message goes to "needs Matt"
  (`var/chat/needs-matt.json`), not the scoreboard. A few plain rules back the model up (prompt
  injections, links, abuse), and the message is always what's asked *about*, never part of a question.
  The bands are in `config.mjs`.
- **What chat gets to add** is what comes and goes on a street, and nothing permanent. A thing chat
  can name is in one of two lists in `server/chat/words.mjs`. `OBJECTS` are chat's, and go on the board
  as they always did: street musician, jogger, angler, cyclist, pedestrian, food cart, bicycle,
  umbrella, kite, balloon, dog, cat, seagull, pigeon, pelican, sea lion; kayak, sailboat, ferry,
  streetcar, wave; puddle, patch of fog, cloud. `FIXTURES` are **Matt's to decide**: fountain, picnic
  table, bench, planter, tree, palm tree, string of lights, street lamp, bike rack, trash can, mailbox,
  fire hydrant, bollard. What's really on a pier isn't chat's to change (no made-up fountain on Pier 7).
  A fixture is still read for what it is, however it's said ("somewhere to sit", "flowers", "lanterns",
  "street lights", "bike racks", which aren't bicycles), so it isn't dropped or taken for something
  else: it goes on the "needs Matt" list (`var/chat/needs-matt.json`) once, in fixed words, with
  `fixture` saying which and `times` how often it's been asked for, and never onto the board, into a
  vote or into a brief. So does a suggestion that asks for one along with something else ("a bench and
  some seagulls"). It's put to the model first like any message, so a troll's is dropped and isn't put
  in front of Matt. To let chat have a thing, move its line from `FIXTURES` to `OBJECTS`; to take one
  away, move it the other way. An idea for a fixture that was on the board before this was the rule
  leaves it for Matt's list the next time the service looks (at its start, every twenty seconds, and
  before every round opens); one that's in a vote that's open is left to the vote, and if it wins it's
  held for Matt, not built; one that had been picked and was waiting to be built is held, and its brief
  is moved to `var/chat/briefs/held/` (nothing is deleted).
- **The backlog** (`public/stream/ideas.json`, source "chat") puts like with like by what's meant, not
  by the words: "add a street musician by the Ferry Building" and "how about a busker near the clock
  tower" are one idea with two people behind it. That's done in three steps. A suggestion is put into fixed parts, a
  thing and a place from the lists in `words.mjs` ("gulls", "sea birds" and "seagulls" are all seagulls;
  "the promenade" is the Embarcadero), and the same thing in the same place is the same idea. Failing
  that, two suggestions whose words are mostly the same are. Failing that, for a suggestion with no
  fixed parts of its own that's partly like an open idea, the decision model is asked "the same
  thing?", and has to be sure. (It's cautious: asked about twenty-four pairs it never called two
  different ideas the same, and caught few rewordings the lists hadn't. The lists do most of the work,
  so that's where to add a word.)
- **Abilities and emotes for the avatar** are ideas too: "dance", "teach him to dance", "add a wave
  emote", "backflip", "skateboard", "make him able to ride a bike". They're recognised by rule, from a
  fixed list in `words.mjs` (`ABILITIES`: about twenty-five, each with its own title, "Teach the avatar
  to dance", "Add a wave emote", "Let the avatar ride a skateboard"), and only when the message plainly
  asks for one and names nobody but the avatar: "i love to dance" and "my dog can do a backflip" are
  chatter. The model isn't asked whether such a message is a suggestion (told there's an avatar, it
  calls everything one); it's still asked whether it's trolling, offensive or spam, and the rules for
  prompt injection, links and abuse apply as they do to everything. One with a door number in it, or
  that's about upstairs, or that names a game or a person ("the fortnite dance"), isn't taken by rule.
- **Nothing anyone typed is ever shown.** An idea's title ("Add a few seagulls at Pier 7") and its one
  line ("Seagulls at Pier 7") are written from the fixed parts. A suggestion that can't be put into
  them is counted for an open idea it's another way of saying, if there is one, and is otherwise Matt's
  to read. Asking for less of something is never one more for it.
- **One idea a person in two minutes** is counted (`CHAT_IDEA_EVERY`); what else they suggest in that
  time isn't read. An idea is ranked by how many different people are behind it, each counting for half
  as much every half hour, so two people just now outrank three from two hours ago.
- **Voting**: every round (`--round-every`, `--round-length`: an hour each on the stream) the top
  three go up as `!1 !2 !3`; one vote a person a round (voting again moves it). What happens when the
  wait is up goes by how many ideas there are: **none**, and the next round is a whole wait on (the
  time to the next vote is only ever moved on by whole waits, so the clock on the stream counts down
  and doesn't jump); **one**, and there's no vote: it's chat's pick as it stands, and goes the way a
  vote's winner goes (the same checks, the same brief, the same cap; "picked with no vote" in the brief
  and `"alone": true` in the log); **two**, and the vote is between the two (`!1 !2`); **three or
  more**, the top three. The live tally is `public/stream/vote.json`. The rest stay in the backlog and gather
  support; what loses a vote goes back with its voters behind it; an idea nobody mentions for three
  hours goes. What chat has picked isn't taken as a new idea again for three hours. People are kept as
  salted hashes only, and only counts reach the page.
- **A busy chat.** The model takes most of a second a message, so it's off the path a message comes in
  on. Hearing a message is a few lookups: a vote is counted; spam, a link or an instruction for a
  machine is dropped by rule; words the model was asked about in the last ten minutes get the same
  answer; and a suggestion that is exactly an idea already open is one more for it. Only what's left
  waits for the model, in a line of at most 24, taken four at a time. With the line full, one of those
  waiting, picked at random, is let go for each that arrives, and anything that's waited 30 seconds is
  let go too: a flood costs some of what was said, never the time to hear what's said next. The log
  says how many were let go. (`QUEUE`, `RATE`, `BACKLOG` and `MEANING` in `config.mjs`.)
- **The winner** is built without asking only if it passes all of: inside the fixed map (the building's
  block, and the Embarcadero from the Ferry Building to Pier 39; no more map), deletes nothing, puts none
  of chat's words on a sign or a wall, no real people, logos or brands; and it can be written from the
  fixed parts; and it isn't for a permanent fixture (above); and today's cap (3, `CHAT_AUTOBUILD_CAP` or `--cap=`) isn't reached; and
  `var/chat/PAUSE` isn't there (`touch` it to stop auto-builds, remove it to allow them). Anything else
  goes to "needs Matt" with the reasons.
- **"Built"** means a brief in `var/chat/briefs/` and a line in `var/chat/auto-builds.jsonl`. The brief
  is a fixed template with a thing, a place, a number and an adjective or two from fixed lists: nothing
  chat typed is in it. Nothing is sent to Codex.

While the service is running, the stream's right-hand panel goes round its cards: Recently changed,
Ideas coming in, the leaderboard, and how to suggest. A vote that's open is pinned for its last five
minutes, with the tally as it stands: its card has the panel to itself until the vote has closed and its
result has been up, no other card gets a turn, and "Recently changed" doesn't take the whole screen (if
it has it when the five minutes begin, it gives it back). One with longer to go takes turns with the
other cards, and its time is in the strip's clock all the while. With nothing suggested yet, "Ideas coming in" is
an invitation instead ("Drop an idea in chat!"). What chat's vote picked is said first in "Building
next", along the top of the walk, while it's queued to be built; "Building now", at the top of the
panel, stays what's being built. "Ideas coming in" has three numbers for the round
(ideas counted, how many distinct ideas they came to, and how many messages were read and filtered out)
over a list of up to eight ideas, one line each with how many are behind it ("Seagulls at Pier 7 ×14").
A count goes up where it is; a new idea slides in at the top, one every couple of seconds at most
however fast chat is going. The page takes the service to be running while its two files keep changing, so
with no service (or one that's stopped) the panel is "Recently changed" alone, as before. No chat
username is ever on the screen, no address, and nothing about upstairs (such a suggestion goes to Matt).

#### "!dance": what chat can make the avatar do

Typed in chat, `!dance` makes the walker stop where it is, turn to the camera and dance for six seconds,
with "CHAT TRIGGERED !dance" over the walk; then it walks on to where it was going. `!cheer` is the same
with its arms thrown up. (Those two are the ones that are seen to work on the walk: each is a clip every
character has. There's no `!wave`: the models have no clip of one.) Any case, a space after the `!`, or
anything after the word, is the same command.

- **One for the whole chat at a time.** After one is taken, no other is for 75 seconds, whichever
  command it is and whoever types it (`--emote-cooldown=S`, or `CHAT_EMOTE_COOLDOWN`; `EMOTE` in
  `server/chat/config.mjs`). One typed in that time is ignored: it isn't kept for later, and it isn't
  an idea, a vote, or anybody's turn used up.
- **What the page is told** is a record of its own in `ideas.json`: `"action": { "id", "cmd", "at",
  "cooldownUntil" }`, and `"commands"`, what chat can type. A command's word and two times: nobody's
  name, and nothing anybody typed. The page does one when its id is new and it's news (one that's in
  the file when the page first loads is old news), and the line over the walk counts down to when
  chat can do the next.
- **When it can't just then** (bocce has the walker, "Recently changed" or the update screen has the
  screen, the host is driving, the walk is still indoors where it sets out) it's done when it can be,
  if that's within 25 seconds, and let go if not. The camera looks for a clear line to the walker
  first (a column or a kiosk in the way, and it comes round), and "Recently changed" doesn't take the
  screen while the walker's dancing.
- **To look at it with no chat:** `&emote=dance` (or `cheer`) in the address does one every so often.
  `src/stream/Emotes.js` has the list; `Stream.js` (`act`) has the walker do it.

The stream never says anything in a chat, so what it has to say back it says in the panel, in a line
that comes up over the foot of the cards for a few seconds (`"acks"` in `ideas.json`):

| When | The panel says |
| --- | --- |
| a suggestion goes on the board | ADDED TO THE NEXT VOTE, and the idea in the service's own summary of it |
| it's one more for an idea that's there | ONE MORE VOTE OF SUPPORT, and the same |
| somebody asks for what's built ("teach him to dance") | ALREADY BUILT. Type !dance in chat! |
| something chat picked is live | NOW LIVE, what it is, and what to type |

"Live" is said by the service for an ability that's built (below), and by the page when the host marks
a pick as built in `sidebar.json` (`"building": { "title": "…", "state": "built" }`): once, when it
changes. The line isn't put over the vote's card, which has the tally down to its foot.

An ability that's built this way (`BUILT` in `config.mjs`: dancing, cheering) **isn't an idea any more**:
asking for it isn't put on the board, voted on or written up as a brief. One that chat had picked before
it was built, and that was still waiting, is let go when the service starts: it's marked built (so it's
never "Building next"), and its brief is moved to `var/chat/briefs/built/`. A summary is checked twice by
the page like every other line, and an acknowledgement whose summary doesn't pass isn't said.

While it waits for ideas the panel suggests some, three at a time (two for the waterfront, one for the
avatar) from a bank of thirty-five written by hand (`src/stream/Prompts.js`), the next three every 24
seconds. Each is something that works typed as it stands, so each is an asking ("add gulls on Pier 7",
"teach the avatar to juggle": the decision model takes a bare "gulls on Pier 7" for chatter). The chat
checks and the stream checks put every one through the service's rules (an idea, and not one for Matt's
list), and the chat checks put every one to the model itself, as shown and in small letters. So none
asks for anything permanent: they're street life, boats and streetcars, the weather, and abilities.
(None is about pelicans: the model flags the word as offensive whatever's said of them, so a suggestion
for pelicans is dropped for now.) Each passes the stream's two checks, and none is for something that's
built or that chat has already picked. They aren't asked of a model: the service's own answers yes or no, and doesn't
write.

`var/` isn't in git (who voted, the logs, the briefs, the model), and neither are the two files the
service writes for the page.

**The panel's own settings** are one small file, `/stream/sidebar.json`, which the page reads again
every six seconds (never from a cache), so it can be edited while the stream is live and the change is
on the screen in a moment, with nothing restarted:

```json
{
  "support": { "title": "Support the AI Compute", "raised": 0, "goal": 500, "unit": "/mo", "url": "https://buymeacoffee.com/yOd1JU9MQe" },
  "notice": "",
  "building": { "label": "Refining SF waterfront details", "status": "Waiting for next 2h chat vote winner" }
}
```

- `support` is the card at the foot of the panel: `url` as a QR code (made on the page by
  `src/stream/Qr.js`, with nothing fetched from anywhere; dark on white with its quiet border, each
  square a whole number of pixels), "Keep the AI Running" (`label`), `title`, and a bar of `raised` out
  of `goal`: "$0 / $500 mo". To update the amount, change `raised`.
- `notice` (or `announcement`) is a line from the host near the top of the panel, shown while it isn't
  empty.
- `building` is what "Building now" says: what's being built right now (`label`) and a line under it
  (`status`). It's always that. What chat's vote picks never takes its place: a winner that's queued
  to be built is first in "Building next", along the top of the walk, until the next round has had
  its turn. The one thing said over it is a `title` put in `building` by hand (with a `state`:
  `building`, `queued`, `held` or `built`), which is said with "WON CHAT VOTE • BUILDING NOW" and so
  on; take the title out to go back. `label` and `status` are kept up to date by themselves (next).

**"Building now" and "Recently changed" keep themselves up to date** from what Codex is doing
(`scripts/stream-building-status.mjs`, kept running by launchd as `building-status`):

```
node scripts/stream-building-status.mjs --once            # once, and says what it did (add --dry-run to write nothing)
node scripts/stream-building-status.mjs --health          # is the one that's running keeping up?
```

- Every 45 seconds it reads the end of Codex's session (is a turn under way, and what does it say it's
  working on), the git log of `feat/mocap-walk`, and whether Codex's terminal is busy. All read only.
  From that it writes `building.label` and `building.status` in `dist/stream/sidebar.json`, and nothing
  else in the file: the support card, the notice and everything else are left exactly as they were, to
  the letter (the two values are changed where they stand in the text, by way of a file beside it that's
  moved over it). The label is specific: "Pier 9 Embarcadero entrance", "Pier 7 boardwalk & Pier 9
  freight shed", "Ferry Building west facade", with "Codex is building this right now", "Just shipped ·
  live on the walk now", "Latest build …" or "Most recent build …" under it. "Refining SF waterfront
  details" is only for when nothing's been built since yesterday.
- Every ten minutes (and two minutes after a new commit) it makes "Recently changed" again with
  `scripts/stream-feed.mjs` and puts the feed and its pictures into `public/stream` and `dist/stream`,
  so the newest builds are on the stream without anybody running anything. (`public/stream/feed.json`
  and `img/` are in git: commit them when you like.)
- **Nothing Codex wrote is ever copied to the stream.** What it wrote is read for the names of public
  places, and the label is made of those names as they're written in `scripts/building/places.mjs`
  (piers, plazas, landmarks, streets by name; no building by its number, and not the building the walk
  begins in). A line of Codex's with an address or anything of upstairs in it isn't read at all.
- **Everything is checked twice before it's shown**, by two sets of rules written apart
  (`scripts/building/safe.mjs`): the stream's own (`src/stream/Discreet.js`), then a strict list (the
  building by its number or its tenants, its own front door, any floor, the office and its rooms, the
  elevator, a desk or any other furniture, any number that isn't a pier's, anything of a person or a
  machine), and for the label every word must be one the lists have. The local model, when it's
  answering, is asked as well, and can take a line away (never let one through). Whatever fails is
  replaced with "Embarcadero waterfront details"; a build that fails isn't in the feed, picture and all.
- To write `label` and `status` by hand, put `"auto": false` in `building`. What it last did is in
  `var/building/status.json` and its log, `var/log/com.mattmiller.sf-stream.building-status.log`
  (neither has a word of Codex's in it).

The file that's live is `dist/stream/sidebar.json` (it's what `vite preview` serves). `npm run build`
puts `public/stream/sidebar.json` there the first time and afterwards leaves dist's own alone
(`keepLive` in `vite.config.js`), so a build doesn't undo an edit. The chat service never writes it. A
file that's missing or broken changes nothing: the page keeps what it last read (the defaults above, to
begin with). What's shown of it goes by the stream's rules whoever wrote it: a door number is taken
out, and a line about upstairs isn't shown at all.

| File | What it is |
| --- | --- |
| `public/stream/feed.json`, `img/` | The newest street and lobby builds that have a before-and-after picture, each with its two dates. `node scripts/stream-feed.mjs` writes it from the git log of `feat/mocap-walk` and Codex's galleries (read only); `--why` lists what it left out and what for. `building-status` runs it every ten minutes (above), so this is only for doing it by hand. Look at the pictures before committing (they're the game as it's played, so one of the entrance can have the door number in it), then commit the result, or just let the running stream pick the new file up. With no feed there's no panel, and the walk has the whole screen. |
| `public/stream/approved.json` | Ideas Matt has approved, copied by the same script from the "Approved" list in `~/codex-watch/idea-queue.md`, for an "Up next" line at the foot of the panel. Empty until he approves one. |
| `public/stream/music/` | The music: the `.mp3`s and `tracks.json`, which lists them. |
| `public/stream/sidebar.json` | The defaults for the panel's own settings (above). The live copy is `dist/stream/sidebar.json`. |
| `public/stream/maintenance.json` | Whether the update screen is up (below): `{ "active": false }`, as it's given. The live copy is `dist/stream/maintenance.json`; `node scripts/stream-maintenance.mjs` writes both. |

`&as=deep` (or `steven`) changes who walks; `&pace=brisk` hurries everything, for looking it over (the
checks use it); `&from=bocce` begins at a stop, every time the page loads (the ids are in
`src/stream/Tour.js`; `&from=lobby` is the way to make it always begin at the beginning). Without
`?stream=1` none of this is loaded.

### Music

Stream mode has music under it (`src/stream/Music.js`): the tracks in `public/stream/music/`, in a
shuffled order that plays every track once a round and never the same one twice running, each fading into
the next over four seconds. It's quiet, 0.3 of full, to sit under the street's own sound, and it's turned
down to 30% of that while the host has the walker (host mode) or the host's microphone is live.

| To | Do |
| --- | --- |
| have no music | `&music=0` in the address; or `M` on the keyboard (again to bring it back); or `node scripts/stream-music.mjs mute` (`unmute`), from anywhere, with no reload |
| say the microphone's live | `&mic=1`; or `T` (again when it isn't); or `node scripts/stream-music.mjs mic on` (`mic off`) |
| change how loud | `node scripts/stream-music.mjs volume 0.25` |
| add a track, or take one away | put the `.mp3` in the folder and its name in `tracks.json` (or take its name out), with no reload: see below |

The script writes `public/stream/control.json` (and `dist/stream/control.json`, the one `vite preview`
serves), which the page reads every four seconds. It isn't in git, and `clear` removes it.

Nothing about a track is shown: only the file names are read from `tracks.json`, never the titles, and the
one thing on the screen is a small "♪ AI-generated music" beside the map while there's music to hear. The
tracks were generated for this (`tracks.json` says with what) and are loudness-normalized to -16 LUFS.

**Adding and removing tracks with the stream going.** The page reads `tracks.json` again every 30 seconds
while the music's on (never from a cache), so the list can change under it:

- **A track that's added** is in the round that's going: it's put somewhere into what's left of it, and is
  heard before anything that's already been played comes round again. Put the `.mp3` in place first and
  then its name in the list (a name whose file isn't there yet is passed over).
- **A track that's taken off the list** isn't chosen again. If it's the one playing, it plays to its end
  and fades into the next as any track does: nothing is ever cut short by a change of list, nor is a fade
  that's under way.
- **A list that can't be read** (the file half written, a 404 or a 500, the server not answering, a list
  with no track of this folder in it) changes nothing: the page keeps the one it has and asks again.
- **`"tracks": []`** is no tracks: what's playing plays out and then it's a silent stream. When the list
  has tracks again (or when a stream that began with no `tracks.json` gets one) the music starts by
  itself at the next reading.

The stream shows the build, so on the machine that's streaming the files to change are the ones in
`dist/stream/music/` (the ones `vite preview` serves); change `public/stream/music/` as well, which is where
the next build takes them from. With the music off (`&music=0`, `M`, the control file) the list isn't
asked for; it's read at once when the music's turned on.

Browsers keep a page silent until someone has clicked or pressed a key in it, unless they've been told
otherwise. The browser source in OBS plays sound by itself, so there the music (and the street) is heard
from the start. In an ordinary browser window the music starts at the first key or click; stream mode
still passes neither on to the game.

### The update screen ("Be right back")

For when something bigger is going in than the page picks up as it walks (a build that loads the scene
again), there's a screen to put over the whole picture first: **"UPDATING SAN FRANCISCO"**, "BE RIGHT
BACK" (`src/stream/Brb.js`). The work's done behind it and it's taken down when the walk is back. The
broadcast never stops, so it stays one broadcast. **It's off unless it's turned on.**

| To | Do |
| --- | --- |
| put it up, on every page showing the stream | `node scripts/stream-maintenance.mjs on` |
| …with words of its own | `on --headline "Rebuilding Pier 39" --detail "A new boardwalk is going in."`, and `--status "Counting sea lions"` (as many as twelve) for the lines along its foot |
| take it down | `node scripts/stream-maintenance.mjs off` (`off --reset` also puts the screen's own words back) |
| see what the files say | `node scripts/stream-maintenance.mjs status` |
| look at it without putting it up for anybody | `&brb=1` in the address: that page only, whatever the file says, and nothing is written. (`&brb=0`: never on that page.) |

It fades in over a second and out over a second, with no reload. It's set out as a driving game's
loading screen is: the end of Pier 7 at dusk with the Bay Bridge over the water, moving slowly across
the frame; dark bars above and below; the title heavy and at a slant in the bottom left; and along the
foot a line of what's being seen to ("Retuning the Ferry Building clock…", "Counting seagulls on Pier
7…"), a new one every few seconds, beside a bar that fills. The walk goes on under it.

- The script writes `public/stream/maintenance.json` and `dist/stream/maintenance.json` (the one
  `vite preview` serves), each whole to a file beside it and then moved into place. The page reads it
  every two seconds. On is `"active": true` and nothing else. The file can also be edited by hand:
  `"headline"`, `"detail"` and `"status"` (a list) are the words. Public's copy is in git, and is
  what a first build starts from: it's committed saying off (`off --reset` leaves it exactly so), and
  the checks fail while it says anything else.
- `npm run build` leaves dist's copy as it is (`keepLive` in `vite.config.js`), so a build made while
  the screen is up doesn't take it down, and one made while it's down never puts it up. While the
  build has the folder empty the page keeps what it last read; a file that stays gone (20 s) is off.
- A page that's opened, or loaded again, while it's on has it up from the start, with no fade, over
  the loading card: the screen is the first thing the stream page sets going, before any of the game
  is fetched. So the new build the page loads behind it (at the walker's next stop, as ever) isn't
  seen loading.
- The words go by the stream's rules whoever wrote them, checked twice as every line of the strip is
  (no address, no number but a pier's, nothing of indoors). A line that doesn't pass isn't shown: the
  screen says its own in its place, and the script won't write one (it says which, and why).
- The picture is the game's own, taken at a public place and nothing else:
  `node scripts/stream-brb-backdrop.mjs --url=…` draws it again (2560 by 1440, so the slow move across
  it stays sharp) if the pier or the bridge is built further. Look at it before keeping it.

## Online multiplayer

The start screen can **host** a room (you get a 4-letter code + share link) or **join** one. Either way your
place is loaded first, then the room is joined, and you're both let in when the other player's there.
The first player in a room is Matt, the second is Deep. A tiny WebSocket relay runs inside
the Vite server (`server/relay.js`); all game logic stays in the browsers:

- Ball flight is deterministic, so a hit only sends the ball's position and velocity.
- Each flight is judged by the player it's flying **toward**, so your own hits and misses are
  instant, and the result is sent to the other side. Paddles stream at 30 Hz and are interpolated.

**Playing a friend over Tailscale** (tailnet-only, and Vite stays on localhost):

```bash
npm run dev            # terminal 1
npm run tailnet        # proxies https://<this-mac>.<tailnet>.ts.net:8443 -> localhost:5173
```

Open the game at that `ts.net:8443` address yourself, host a match, and send your friend the
link. They must be on your tailnet (invite them, or share this machine with them from the
Tailscale admin console). `npm run tailnet:off` removes the proxy.

## Characters

Matt and Deep are rigged Meshy humanoids in `public/models/` (`matt.glb`, `deep.glb`, copied
from the asset session's `*_emotes.glb`). They're configured in `src/characters/roster.js`:
model path, auto-scale height, and which emote clips to play.

- **In play:** posed by code (`src/characters/TablePose.js`). The racket sits in a shakehand grip
  (the closed hand is a morph target made in `hands.js`, as the rig has no finger bones), both arms
  are two-bone IK with a limit on how far the wrist bends, and the feet shuffle along under the body.
  Forehand or backhand depends on which side of the body the paddle is on; the backswing starts
  from the time left until contact, and the blade is on the ball when they meet. It's all for show:
  hits only depend on the paddle's position, and online each side works the poses out for itself.
- **Emotes:** a fist pump or the racket in the air (`CHEERS` in `TablePose.js`) on each point won,
  and a looping `win_floss` (Matt) / `win_victory_jump` (Deep, Steven) clip on winning the game. The
  racket stays in the hand throughout.
- Set `model: null` to fall back to the capsule placeholder.
- **Portraits:** the grinning faces on the character select are drawn from the models into
  `public/portraits/`. After changing a model or adding a character, run `node scripts/render-portraits.mjs`
  (needs Chrome). The grin itself is in `tools/portraits/portraits.js`.

The **paddle is the gameplay object**, positioned by the controller; the body only follows it.

## Layout

```
src/
  config.js                 all tunables: table dims, physics, reach, AI difficulty
  physics/ballPhysics.js    stepBall() (gravity, table/net/floor), predictInterception()
  physics/trajectory.js     solveShot() / solveServe(): velocity to land on a target
  game/Game.js              loop (fixed 240 Hz step), phases, rules, hits, event bus
  game/Bocce.js             bocce on the courts by One Market: the throw, the camera, the scoreboard
  game/BoccePhysics.js      how its balls roll and knock, who's closest, what the computer throws (no three.js)
  game/Match.js             scoring to 11 win-by-2, serve rotation (every 2, every 1 at deuce)
  characters/Character.js   avatar: placeholder or GLB, swing/celebrate hooks
  characters/roster.js      Matt, Deep & Steven definitions
  world/Floor.js            the rest of the office floor (shell, windows, zones)
  controllers/              HumanController (mouse), AIController (predict + error)
  entities/                 Arena, Ball, Paddle
  ui/HUD.js, audio/Sfx.js   scoreboard/messages, sound effects
  ui/TouchControls.js       the stick, drag-to-look and a button per key, on a touch screen
  world/EdgeHints.js        soft pegs along an edge you can't walk past, as you come near it
  render/Quality.js         how rich a picture to draw: a phone's is lighter (Low / Auto / High)
  render/Warmup.js          shaders built and pictures sent before you first look at a thing
  render/Backstage.js       the street and the roof built a little a frame, and ready before the elevator's doors open
  main.js                   the start screen and nothing else; boot.js (the game itself) is fetched once you've chosen
  game/Places.js            where you can begin, in this page's city: the office, Spear St, the bocce courts, the Ferry Building, Pier 39
  cities/index.js           which city the page is (?city=): San Francisco, or Norfolk (cities/norfolk/, from OpenStreetMap)
  game/Loading.js           what the start screen waits for before it lets you in: the one place you chose
  stream/Stream.js          ?stream=1: the game plays itself (the walk, the camera, bocce, getting unstuck, carrying on after a reload)
  stream/Tour.js            the places the walk can go, which are next to which, and the explorer that chooses where to go next
  stream/Nav.js             the way from one stop to the next, over the ground a player can walk on
  stream/Overlay.js         what's recently been built, before and after: beside the walk and, every few minutes, over it; the strip along the top
  stream/Minimap.js         the round map in the corner, drawn from the ground a player can walk on
  stream/Discreet.js        no address on the screen, and nothing of upstairs: the rules, for the page and the feed script
```

Hooks: `game.on('hit' | 'point' | 'pointStart' | 'gameOver', fn)` for camera shake, replays,
commentary, etc.

## Checks

End-to-end checks that drive the real game in a browser (touch at phone sizes, mouse and keys on a desktop) are
in `tests/`: the start screen and loading, touch controls, picture quality, edge hints, the elevator, scooters
and bocce, stream mode, plus a timer for page load → first playable frame. `tests/chat-test.mjs` checks the chat
service without a browser (and measures the decision model on a labelled sample set); `tests/tour-test.mjs` the
explorer's choosing, and `tests/building-status-test.mjs` the "Building now" updater and its two privacy checks,
both without a browser too. `tests/README.md` says how to run them.
