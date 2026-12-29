#!/bin/sh
# The stream's pieces on this laptop, kept running by launchd (scripts/launchd/): the decision model
# on 127.0.0.1:8017, the chat service, the built game's preview on port 5181, and building-status
# (scripts/stream-building-status.mjs: it keeps "Building now" and "Recently changed" up to date from
# what Codex is doing). Since Dec 28, 2026 they are system LaunchDaemons in /Library/LaunchDaemons
# (running as mattmiller), so they keep running if the login session ends, and are started again if they
# stop. Changing them (install, start, stop, restart, uninstall) needs sudo; status doesn't. The dev
# server on 5180 isn't one of them.
#
#   scripts/stream-stack.sh install [jev|chat|preview|building-status]
#                                       copy the daemons (or the one named) into /Library/LaunchDaemons and start
#                                       them (needs sudo). It's how a change to a daemon's arguments is taken up: restart only
#                                       starts it again as it was
#   scripts/stream-stack.sh status      are they running, and is each answering?
#   scripts/stream-stack.sh restart [jev|chat|preview|building-status]
#   scripts/stream-stack.sh stop [jev|chat|preview|building-status]      stop until the next login (or start)
#   scripts/stream-stack.sh start [jev|chat|preview|building-status]
#   scripts/stream-stack.sh uninstall   stop them and take the daemons away (needs sudo)
#
# One more piece is only ever started by name: the broadcaster, which sends the stream page out live
# (scripts/stream-broadcast.mjs --live). install, start, stop and restart with no name leave it alone.
#
#   scripts/stream-stack.sh start broadcast     go live: refused unless var/stream-targets.json has a target enabled
#   scripts/stream-stack.sh stop broadcast      stop, and take its daemon away (so it isn't back at the next boot)
#   scripts/stream-stack.sh restart broadcast
#
# Logs: var/log/com.mattmiller.sf-stream.<piece>.log
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D="/Library/LaunchDaemons"
AGENT_USER="${SUDO_USER:-$(id -un)}"
if [ "$AGENT_USER" = root ]; then AGENT_USER=mattmiller; fi
U=$(id -u "$AGENT_USER")
PATH="/opt/homebrew/bin:$PATH"
pieces() { if [ -n "${1:-}" ]; then echo "$1"; else echo "jev chat preview building-status"; fi; }
label() { echo "com.mattmiller.sf-stream.$1"; }
# Unloads an agent and waits until it's gone: launchd takes a moment to let go of one that was running, and
# loading it again before then fails ("Bootstrap failed: 5").
need_root() {
  if [ "$(id -u)" -ne 0 ]; then
    echo "These are system LaunchDaemons in $D: run this with sudo, e.g.  sudo $0 $*" >&2
    exit 1
  fi
}
unload() {
  launchctl bootout "system/$1" 2>/dev/null || true
  # A leftover copy in the old login-session location would start a second one at login.
  launchctl bootout "gui/$U/$1" 2>/dev/null || true
  n=0
  while launchctl print "system/$1" >/dev/null 2>&1 && [ "$n" -lt 120 ]; do sleep 0.5; n=$((n + 1)); done
}
state() {
  launchctl print "system/$1" 2>/dev/null | awk '/^\tstate = /{s=$3} /^\tpid = /{pid=$3} END{if (s) printf "%s pid %s", s, pid; else printf "not loaded"}'
  if launchctl print "gui/$U/$1" >/dev/null 2>&1; then printf '  (also loaded as a LaunchAgent in gui/%s)' "$U"; fi
}
# Copies a plist from scripts/launchd/ into /Library/LaunchDaemons as a daemon that runs as the user,
# root:wheel 0644, with HOME set (daemons don't get it from a login session).
install_plist() {
  tmp=$(mktemp /tmp/stream-daemon.XXXXXX)
  cp "$ROOT/scripts/launchd/$1.plist" "$tmp"
  plutil -insert UserName -string "$AGENT_USER" "$tmp" 2>/dev/null || plutil -replace UserName -string "$AGENT_USER" "$tmp"
  plutil -insert GroupName -string staff "$tmp" 2>/dev/null || plutil -replace GroupName -string staff "$tmp"
  plutil -extract EnvironmentVariables xml1 -o /dev/null "$tmp" 2>/dev/null || plutil -insert EnvironmentVariables -xml '<dict/>' "$tmp"
  plutil -insert EnvironmentVariables.HOME -string "/Users/$AGENT_USER" "$tmp" 2>/dev/null || plutil -replace EnvironmentVariables.HOME -string "/Users/$AGENT_USER" "$tmp"
  plutil -lint "$tmp" >/dev/null
  install -o root -g wheel -m 644 "$tmp" "$D/$1.plist"
  rm -f "$tmp"
}
load() { launchctl bootstrap system "$D/$1.plist"; }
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
  need_root "$@"
  may_broadcast || exit 1
  l=$(label broadcast)
  mkdir -p "$ROOT/var/log"
  install_plist "$l"
  unload "$l"
  load "$l"
  sleep 8; "$0" status; exit 0 ;;
"restart broadcast")
  need_root "$@"
  may_broadcast || exit 1
  l=$(label broadcast)
  [ -f "$D/$l.plist" ] || { echo "The broadcaster isn't started (scripts/stream-stack.sh start broadcast)." >&2; exit 1; }
  launchctl kickstart -k "system/$l" 2>/dev/null || load "$l"
  sleep 8; "$0" status; exit 0 ;;
"stop broadcast")
  need_root "$@"
  l=$(label broadcast)
  unload "$l"
  rm -f "$D/$l.plist"
  echo "Stopped (the broadcaster's agent is taken away with it)."; exit 0 ;;
"install broadcast")
  echo "The broadcaster isn't installed ahead of time: scripts/stream-stack.sh start broadcast" >&2; exit 2 ;;
esac
case "${1:-}" in
install)
  case "${2:-}" in "" | jev | chat | preview | building-status) ;; *) echo "There's no piece called \"$2\" to install (jev, chat, preview, building-status)." >&2; exit 2 ;; esac
  need_root "$@"
  mkdir -p "$ROOT/var/log"
  for p in $(pieces "${2:-}"); do
    l=$(label "$p")
    install_plist "$l"
    unload "$l"
    load "$l"
  done
  sleep 8; "$0" status ;;
uninstall)
  need_root "$@"
  for p in $(pieces) broadcast; do l=$(label "$p"); unload "$l"; rm -f "$D/$l.plist"; done
  echo "Stopped and removed." ;;
start)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl bootstrap system "$D/$(label "$p").plist" 2>/dev/null || launchctl kickstart "system/$(label "$p")"; done
  sleep 8; "$0" status ;;
stop)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl bootout "system/$(label "$p")" 2>/dev/null || true; done
  echo "Stopped." ;;
restart)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl kickstart -k "system/$(label "$p")"; done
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
