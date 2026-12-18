#!/bin/sh
# The stream's pieces on this laptop, kept running by launchd (scripts/launchd/): the decision model
# on 127.0.0.1:8017, the chat service, the built game's preview on port 5181, and building-status
# (scripts/stream-building-status.mjs: it keeps "Building now" and "Recently changed" up to date from
# what Codex is doing). They start at login and are started again if they stop. The dev server on 5180
# isn't one of them.
#
#   scripts/stream-stack.sh install [jev|chat|preview|building-status]
#                                       copy the agents (or the one named) into ~/Library/LaunchAgents and start
#                                       them. It's how a change to an agent's arguments is taken up: restart only
#                                       starts it again as it was
#   scripts/stream-stack.sh status      are they running, and is each answering?
#   scripts/stream-stack.sh restart [jev|chat|preview|building-status]
#   scripts/stream-stack.sh stop [jev|chat|preview|building-status]      stop until the next login (or start)
#   scripts/stream-stack.sh start [jev|chat|preview|building-status]
#   scripts/stream-stack.sh uninstall   stop them and take the agents away
#
# One more piece is only ever started by name: the broadcaster, which sends the stream page out live
# (scripts/stream-broadcast.mjs --live). install, start, stop and restart with no name leave it alone.
#
#   scripts/stream-stack.sh start broadcast     go live: refused unless var/stream-targets.json has a target enabled
#   scripts/stream-stack.sh stop broadcast      stop, and take its agent away (so it isn't back at the next login)
#   scripts/stream-stack.sh restart broadcast
#
# Logs: var/log/com.mattmiller.sf-stream.<piece>.log
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D="$HOME/Library/LaunchAgents"
U=$(id -u)
PATH="/opt/homebrew/bin:$PATH"
pieces() { if [ -n "${1:-}" ]; then echo "$1"; else echo "jev chat preview building-status"; fi; }
label() { echo "com.mattmiller.sf-stream.$1"; }
# Unloads an agent and waits until it's gone: launchd takes a moment to let go of one that was running, and
# loading it again before then fails ("Bootstrap failed: 5").
unload() {
  launchctl bootout "gui/$U/$1" 2>/dev/null || true
  n=0
  while launchctl print "gui/$U/$1" >/dev/null 2>&1 && [ "$n" -lt 40 ]; do sleep 0.5; n=$((n + 1)); done
}
state() { launchctl print "gui/$U/$1" 2>/dev/null | awk '/^\tstate = /{s=$3} /^\tpid = /{pid=$3} END{if (s) printf "%s pid %s", s, pid; else printf "not loaded"}'; }
# The broadcaster goes nowhere without somewhere to send to: a target that's enabled, with its key filled in.
# (Only the file counts: the agent isn't given this shell's STREAM_RTMP.)
may_broadcast() {
  STREAM_RTMP='' node "$ROOT/scripts/stream-broadcast.mjs" --check-targets && return 0
  echo "Not starting the broadcaster: no target is enabled and ready in var/stream-targets.json" >&2
  echo "(copy scripts/stream-targets.example.json there, put a key in, and set \"enabled\": true)." >&2
  return 1
}
case "${1:-} ${2:-}" in
"start broadcast")
  may_broadcast || exit 1
  l=$(label broadcast)
  mkdir -p "$D" "$ROOT/var/log"
  cp "$ROOT/scripts/launchd/$l.plist" "$D/$l.plist"
  unload "$l"
  launchctl bootstrap "gui/$U" "$D/$l.plist"
  sleep 8; "$0" status; exit 0 ;;
"restart broadcast")
  may_broadcast || exit 1
  l=$(label broadcast)
  [ -f "$D/$l.plist" ] || { echo "The broadcaster isn't started (scripts/stream-stack.sh start broadcast)." >&2; exit 1; }
  launchctl kickstart -k "gui/$U/$l" 2>/dev/null || launchctl bootstrap "gui/$U" "$D/$l.plist"
  sleep 8; "$0" status; exit 0 ;;
"stop broadcast")
  l=$(label broadcast)
  launchctl bootout "gui/$U/$l" 2>/dev/null || true
  rm -f "$D/$l.plist"
  echo "Stopped (the broadcaster's agent is taken away with it)."; exit 0 ;;
"install broadcast")
  echo "The broadcaster isn't installed ahead of time: scripts/stream-stack.sh start broadcast" >&2; exit 2 ;;
esac
case "${1:-}" in
install)
  case "${2:-}" in "" | jev | chat | preview | building-status) ;; *) echo "There's no piece called \"$2\" to install (jev, chat, preview, building-status)." >&2; exit 2 ;; esac
  mkdir -p "$D" "$ROOT/var/log"
  for p in $(pieces "${2:-}"); do
    l=$(label "$p")
    cp "$ROOT/scripts/launchd/$l.plist" "$D/$l.plist"
    unload "$l"
    launchctl bootstrap "gui/$U" "$D/$l.plist"
  done
  sleep 8; "$0" status ;;
uninstall)
  for p in $(pieces) broadcast; do l=$(label "$p"); launchctl bootout "gui/$U/$l" 2>/dev/null || true; rm -f "$D/$l.plist"; done
  echo "Stopped and removed." ;;
start)
  for p in $(pieces "${2:-}"); do launchctl bootstrap "gui/$U" "$D/$(label "$p").plist" 2>/dev/null || launchctl kickstart "gui/$U/$(label "$p")"; done
  sleep 8; "$0" status ;;
stop)
  for p in $(pieces "${2:-}"); do launchctl bootout "gui/$U/$(label "$p")" 2>/dev/null || true; done
  echo "Stopped." ;;
restart)
  for p in $(pieces "${2:-}"); do launchctl kickstart -k "gui/$U/$(label "$p")"; done
  sleep 8; "$0" status ;;
status)
  for p in $(pieces); do l=$(label "$p"); printf '%-40s ' "$l"; state "$l"; echo; done
  l=$(label broadcast); printf '%-40s ' "$l"
  if [ -f "$D/$l.plist" ]; then state "$l"; echo; else echo "not started (only by name: start broadcast)"; fi
  printf 'model 8017:   '; curl -fsS -m 3 http://127.0.0.1:8017/health || echo "not answering"; echo
  printf 'preview 5181: '; curl -fsS -m 3 -o /dev/null -w '%{http_code}\n' http://100.91.164.68:5181/ || echo "not answering"
  printf 'chat:         '; ls -l "$ROOT/dist/stream/ideas.json" 2>/dev/null || echo "no ideas.json yet"
  printf 'building:     '; node "$ROOT/scripts/stream-building-status.mjs" --health || true ;;
*) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
