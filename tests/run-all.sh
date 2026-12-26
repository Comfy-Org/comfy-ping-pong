#!/bin/sh
# Every check, one after another (never two at once: they time frames), against a running game.
#
#   tests/run-all.sh [url] [quick]
#
# url: where the game is (default: $GAME_URL, or http://127.0.0.1:5173/). Logs go to tests/logs/, one a suite;
# a line for each is printed as it finishes. `quick` leaves out the long ones (the whole game of bocce, the
# scooter's ride to the Ferry Building on a phone).
cd "$(dirname "$0")/.." || exit 1
case "$1" in http*) export GAME_URL="$1"; shift ;; esac
QUICK=$1
L=tests/logs
mkdir -p "$L"
bad=0
run() {
  name=$1; shift
  node "$@" > "$L/$name.log" 2>&1
  code=$?
  fails=$(grep -c '^FAIL' "$L/$name.log")
  [ "$code" -ne 0 ] || [ "$fails" -ne 0 ] && bad=$((bad + 1))
  echo "$name: $(grep -E '[0-9]+(/[0-9]+)? passed' "$L/$name.log" | tail -1) ($fails FAIL lines, exit $code)"
}
run bocce-physics   tests/bocce-physics-test.mjs
run start-portrait  tests/start-test.mjs --only=portrait
run start-landscape tests/start-test.mjs --only=landscape
run start-desktop   tests/start-test.mjs --only=desktop
run touch           tests/touch-test.mjs
run touch-extras    tests/touch-extras.mjs
run quality         tests/quality-test.mjs
run hints           tests/hints-test.mjs
run elevator-portrait  tests/elevator-test.mjs --only=portrait
run elevator-landscape tests/elevator-test.mjs --only=landscape
run elevator-desktop   tests/elevator-test.mjs --only=desktop --cpu=1
run elevator-call      tests/elevator-test.mjs --only=portrait --mode=call
run elevator-street    tests/elevator-test.mjs --only=portrait --mode=street
run elevator-street-desktop tests/elevator-test.mjs --only=desktop --mode=street --cpu=1
run scooter-desktop   tests/scooter-test.mjs --only=desktop
if [ "$QUICK" != quick ]; then
  run scooter-portrait  tests/scooter-test.mjs --only=portrait
  run scooter-landscape tests/scooter-test.mjs --only=landscape
fi
run scooter-remote    tests/scooter-remote.mjs
run bocce-portrait  tests/bocce-test.mjs --only=portrait
run bocce-landscape tests/bocce-test.mjs --only=landscape
run bocce-desktop   tests/bocce-test.mjs --only=desktop
[ "$QUICK" != quick ] && run bocce-whole-game tests/bocce-test.mjs --only=desktop --only-full
run tour            tests/tour-test.mjs
run norfolk         tests/norfolk-test.mjs
run interiors       tests/interiors-test.mjs
run stream          tests/stream-test.mjs
run broadcast       tests/broadcast-test.mjs
run building-status tests/building-status-test.mjs
echo "$bad suites with failures"
[ "$bad" -eq 0 ]
