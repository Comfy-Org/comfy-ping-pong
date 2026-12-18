# Checks

End-to-end checks that drive the real game in a real browser (Chromium, through Playwright), with
emulated fingers at phone sizes and a mouse and keys at desktop size. They need the game running
somewhere, and say where with `--url=` (or `GAME_URL`):

```sh
npm run dev -- --port 5180            # or: npm run build && npm run preview
tests/run-all.sh http://localhost:5180/        # everything, one suite after another; logs in tests/logs/
node tests/start-test.mjs --url=http://localhost:5180/ --only=desktop   # one of them
```

Playwright isn't one of the game's own packages. `tests/env.mjs` looks for it next to this folder
(`npm i --no-save playwright`), then in `PLAYWRIGHT_DIR`, then in whatever `npx playwright` has
already fetched (`~/.npm/_npx`). It needs a browser with a real graphics card behind it: the checks
time frames.

Run one suite at a time. Each prints `PASS`/`FAIL` lines and a total, and exits non-zero on a failure.
The phone layouts are the Surface Duo open (626×890 upright, 890×626 on its side) at 3 pixels a point
with a touch screen, and most suites hold the CPU back ×4 for them; desktop is 1280×800.

| Suite | What it holds the game to |
| --- | --- |
| `start-test.mjs` | The start screen has nothing behind it (no game, no picture, no world fetched). Each of the five places: a count while it loads that only goes up, no moving until it's ready, the old stand-in ping-pong room never showing, landing where you chose, only that place fetched. The elevator's first ride up after a street start (the office arrives behind its doors). Back. A room hosted and joined from its link. `--shots` saves the start screen and the loading card. |
| `ttfp.mjs` | Not a pass/fail: times page load → first playable frame, per layout and place. See below. |
| `touch-test.mjs`, `touch-extras.mjs` | The touch controls at six phone sizes: stick, look, pinch, run, the action pills, the options sheet, seats, a desk computer, the hoop; and that a desktop with a mouse and keys is as it was. |
| `quality-test.mjs` | The picture setting on a phone and a desktop, the wait before you're let in, the TV left off on a phone. |
| `hints-test.mjs` | Edge hints: where they stand, when they show, their cost. |
| `elevator-test.mjs` | The other floors are built a little a frame, and the first elevator ride doesn't stop for them. `--mode=stand\|call\|street`. |
| `scooter-test.mjs`, `scooter-remote.mjs` | The scooters with the real controls (`scooter-lib.mjs` has the route finder and autopilot the others borrow), and two players seeing each other ride. |
| `bocce-test.mjs`, `bocce-physics-test.mjs` | Bocce with the real controls, and its rules and physics without a browser. |
| `stream-test.mjs` | Stream mode (`?stream=1`) at 1920×1080: no start screen, a start in the lobby and the walk out into the street (no elevator, no office), bocce played by the computer, the before-and-after panel down the right-hand third with its dates, "Recently changed" taking the whole screen and going round the builds, the strip along the top and the round map in the corner (where it is, how big, that it's drawn, that its arrow moves and turns with the walker, its plain names, both put away during "Recently changed"), no address anywhere (the page, the loading card, the signs painted in the street, `feed.json`) and no build of the office in the feed, input ignored, nothing asked of another site, getting unstuck, carrying on from the same stop after a new build is served or the page is loaded again, the feed changing with no reload, its files missing or broken, and the game without `?stream=1` unchanged. `--shots` saves pictures of it. The panel's own parts (`[sidebar]`): `sidebar.json` read with its defaults, applied live with no reload (a notice shown and hidden, the amount raised, what's building), kept when the file is broken or gone, and not undone by a build; the support card and its QR code (made on the page, every square a whole number of pixels and read back square by square); "Building now" (chat's winner with its badge and when it was picked, the host's word over it, an old pick not shown); the waiting state with no ideas yet; and long rounds ("1h 59m left", a vote with hours to go taking turns with the other cards). The map's city (the bay and the buildings' footprints from the game's OpenStreetMap files, shapes only, with the credit; brighter, larger names) and the readout of where the walker is (where it sits, how large, that it changes as the walker goes, never a building's number). The music (that it plays, by the track's own clock; how loud; ducked in host mode and with the microphone live; off with `?music=0`, M or the control file with no reload; one track fading into the next and never the same twice running; nothing about a track on the screen; started by the first click where a browser keeps an untouched page silent). "Ideas coming in" (`--skip=ideas`): the round's three numbers, a line an idea with its count, a count going up where it is, a new idea sliding in on top one at a time, never more than eight, no address, name or typed text on it, and that with the file changing at every reading the frames come as they did and drawing a reading takes a fraction of a frame. Also the chat's cards in the panel (the vote with its live tally, the leaderboard, what chat picked, how to suggest; counts and titles only, no usernames, no address, nothing of upstairs; gone when the service stops), and host mode (H, keys and a gamepad, walking and looking only, back to the tour at the nearest stop). |
| `chat-test.mjs` | No browser. The chat service (`server/chat/`): the decision model on the labelled sample set `chat-samples.jsonl` (trolls, prompt injections, spam; accuracy printed for the half the bands were tuned on and the half held out; needs `scripts/jev-local.sh serve`, or `--skip=model`), then with a stand-in for the model: the rules, dedupe and merging, voting (one vote a person a round), the winner's four checks and the brief, the daily cap, the pause file and the log, the service end to end, that no username, address or anything of upstairs reaches the page's files, and Jev's wire format. Abilities and emotes for the avatar (`[avatar]`: what's taken as one and what isn't, chatter, spam, injections, door numbers and upstairs among the things that aren't). The Twitch reader, against a stand-in for Twitch's chat that the check starts on 127.0.0.1 (it joins as an anonymous `justinfan`, reads tagged and untagged lines, answers PING, asks after a quiet line and gives up a dead one, reconnects after a drop with a longer wait each time, and never sends a message to chat; nothing here connects to Twitch itself). Also a busy chat (`--skip=scale,load` to leave these out): like with like by what's meant, one idea a person in two minutes, rank by people with a half-life, the backlog and its expiry, the line for the model (short, in batches, the overflow let go at random), and a load test that plays a made-up chat at 20 messages a second for fifteen seconds through a stand-in as slow as the model, then 400 a second, and checks that hearing a message never waits, that everything is accounted for, and that every idea's count is the different people who asked for that thing and no other. It prints the numbers. |
| `broadcast-test.mjs` | Doesn't need the game. The broadcaster (`scripts/stream-broadcast.mjs`, which stands in for OBS: the stream page captured whole out of a headless Chrome of its own, encoded once by ffmpeg, into an mp4 or out to every streaming target at once): the command line; the targets file (what's sent to, what's refused: a target that's off, a key that's still the placeholder, an address that isn't rtmp); stream keys kept out of everything printed, ffmpeg's own messages included; the string ffmpeg's tee muxer is given, and that ffmpeg reads it as meant; the pacer that brings 60 frames a second down to an even 30 (the rule, and ffmpeg's expressions held to it frame for frame); `--dry-run`, `--check-targets`, refusing to go live with nowhere to send; `stream-stack.sh start broadcast` refusing the same. Then for real, with Chrome and an ffmpeg that has VideoToolbox (skipped without): eight seconds of a test page recorded and looked at with ffprobe (H.264 high 1920×1080 at exactly 30, AAC 48 kHz stereo, a keyframe every 2 s, the index at the front, the page's sound in it, the WebGL picture and what's laid over it both there, every frame a new one); a recording stopped by SIGINT and by SIGTERM (whole, and nothing left running); and "live" to two listeners on 127.0.0.1 it starts itself plus one that isn't there (both get the stream, the dead one is named and retried, no key in the log); and its ffmpeg killed, then its Chrome, with it carrying on by itself each time. It never sends anywhere but this machine. `--skip=config,targets,redact,tee,pacer,cli,stack,smoke,sigint,live,heal`. |

Screenshots go to `screenshots/` at the top of the repo (`--out=` or `SHOTS_DIR` to put them elsewhere).

## Time to first playable frame

```sh
node tests/ttfp.mjs --url=http://localhost:5181/ --kinds=portrait,desktop --starts=office,street,bocce,ferry,pier39 --runs=3
node tests/ttfp.mjs --url=… --net=lte        # none | wifi | lte | flight (Chrome's own throttle)
```

A new browser for every run, so nothing is cached and no shader is compiled. From inside the page, on
its own clock: the start screen's first frame; then the place and the button are pressed the frame
after they appear (no time reading the menu); then the first frame with the card gone, you standing in
the place you asked for, and nothing holding you still, plus one more frame so that one has been drawn.
It then pushes the stick (or W) to check you really can move, and reports what was fetched by then.
Measure against a production build (`npm run preview`): the dev server sends the code as hundreds of
separate files, which says little about a real load.
