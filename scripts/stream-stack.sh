#!/bin/sh
# The stream's pieces on this laptop, kept running by launchd (scripts/launchd/): the decision model
# on 127.0.0.1:8017, the chat service, and the built game's preview on port 5181. They start at login
# and are started again if they stop. The dev server on 5180 isn't one of them.
#
#   scripts/stream-stack.sh install     copy the agents into ~/Library/LaunchAgents and start them
#   scripts/stream-stack.sh status      are they running, and is each answering?
#   scripts/stream-stack.sh restart [jev|chat|preview]
#   scripts/stream-stack.sh stop [jev|chat|preview]      stop until the next login (or start)
#   scripts/stream-stack.sh start [jev|chat|preview]
#   scripts/stream-stack.sh uninstall   stop them and take the agents away
#
# Logs: var/log/com.mattmiller.sf-stream.<piece>.log
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D="$HOME/Library/LaunchAgents"
U=$(id -u)
pieces() { if [ -n "${1:-}" ]; then echo "$1"; else echo "jev chat preview"; fi; }
label() { echo "com.mattmiller.sf-stream.$1"; }
case "${1:-}" in
install)
  mkdir -p "$D" "$ROOT/var/log"
  for p in $(pieces); do
    l=$(label "$p")
    cp "$ROOT/scripts/launchd/$l.plist" "$D/$l.plist"
    launchctl bootout "gui/$U/$l" 2>/dev/null || true
    launchctl bootstrap "gui/$U" "$D/$l.plist"
  done
  sleep 8; "$0" status ;;
uninstall)
  for p in $(pieces); do l=$(label "$p"); launchctl bootout "gui/$U/$l" 2>/dev/null || true; rm -f "$D/$l.plist"; done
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
  for p in $(pieces); do l=$(label "$p"); printf '%-32s ' "$l"; launchctl print "gui/$U/$l" 2>/dev/null | awk '/^\tstate = /{s=$3} /^\tpid = /{pid=$3} END{if (s) printf "%s pid %s", s, pid; else printf "not loaded"}'; echo; done
  printf 'model 8017:   '; curl -fsS -m 3 http://127.0.0.1:8017/health || echo "not answering"; echo
  printf 'preview 5181: '; curl -fsS -m 3 -o /dev/null -w '%{http_code}\n' http://100.91.164.68:5181/ || echo "not answering"
  printf 'chat:         '; ls -l "$ROOT/dist/stream/ideas.json" 2>/dev/null || echo "no ideas.json yet" ;;
*) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
