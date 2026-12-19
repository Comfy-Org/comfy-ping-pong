#!/bin/sh
# The Norfolk stream's pieces on this laptop, kept running by launchd (scripts/launchd/com.mattmiller.norfolk-stream.*):
# the built game's preview on 127.0.0.1:5182 (?city=norfolk&stream=1), the chat service reading Norfolk's chat
# (STREAM_CITY=norfolk: Norfolk's places), and building-status. The decision model on 127.0.0.1:8017 is San
# Francisco's (com.mattmiller.sf-stream.jev) and is shared: it answers one question at a time and keeps nothing
# between questions, so this script never installs, stops or restarts it.
#
# Nothing here touches com.mattmiller.sf-stream.*: every label is com.mattmiller.norfolk-stream.<piece>.
# Logs: var/norfolk-log/. State: var/chat, var/norfolk-building (this folder is Norfolk's own worktree).
#
#   scripts/norfolk-stream-stack.sh install [preview|chat|building-status]
#   scripts/norfolk-stream-stack.sh status
#   scripts/norfolk-stream-stack.sh restart|stop|start [preview|chat|building-status]
#   scripts/norfolk-stream-stack.sh uninstall
#
# The broadcaster is only ever started by name, once the keys are in .env.norfolk (chmod 600):
#   scripts/norfolk-stream-stack.sh start broadcast     refused unless a Norfolk key is filled in
#   scripts/norfolk-stream-stack.sh stop broadcast
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D="$HOME/Library/LaunchAgents"
U=$(id -u)
PATH="/opt/homebrew/bin:$PATH"
pieces() { if [ -n "${1:-}" ]; then echo "$1"; else echo "preview chat building-status"; fi; }
label() { echo "com.mattmiller.norfolk-stream.$1"; }
known() { case "$1" in preview|chat|building-status) return 0 ;; *) echo "There's no piece called \"$1\" (preview, chat, building-status; broadcast only by name)." >&2; return 2 ;; esac; }
unload() {
  launchctl bootout "gui/$U/$1" 2>/dev/null || true
  n=0
  while launchctl print "gui/$U/$1" >/dev/null 2>&1 && [ "$n" -lt 40 ]; do sleep 0.5; n=$((n + 1)); done
}
state() { launchctl print "gui/$U/$1" 2>/dev/null | awk '/^\tstate = /{s=$3} /^\tpid = /{pid=$3} END{if (s) printf "%s pid %s", s, pid; else printf "not loaded"}'; }
may_broadcast() {
  node "$ROOT/scripts/norfolk-broadcast.mjs" --check && return 0
  echo "Not starting the Norfolk broadcaster: no key is filled in (.env.norfolk, see scripts/norfolk-stream.env.example)." >&2
  return 1
}
case "${1:-} ${2:-}" in
"start broadcast")
  may_broadcast || exit 1
  l=$(label broadcast)
  mkdir -p "$D" "$ROOT/var/norfolk-log"
  cp "$ROOT/scripts/launchd/$l.plist" "$D/$l.plist"
  unload "$l"
  launchctl bootstrap "gui/$U" "$D/$l.plist"
  sleep 8; "$0" status; exit 0 ;;
"stop broadcast")
  l=$(label broadcast)
  launchctl bootout "gui/$U/$l" 2>/dev/null || true
  rm -f "$D/$l.plist"
  echo "Stopped (the Norfolk broadcaster's agent is taken away with it)."; exit 0 ;;
esac
[ -z "${2:-}" ] || known "$2" || exit 2
case "${1:-}" in
install)
  mkdir -p "$D" "$ROOT/var/norfolk-log"
  for p in $(pieces "${2:-}"); do
    l=$(label "$p")
    cp "$ROOT/scripts/launchd/$l.plist" "$D/$l.plist"
    unload "$l"
    launchctl bootstrap "gui/$U" "$D/$l.plist"
  done
  sleep 8; "$0" status ;;
uninstall)
  for p in $(pieces) broadcast; do l=$(label "$p"); launchctl bootout "gui/$U/$l" 2>/dev/null || true; rm -f "$D/$l.plist"; done
  echo "Stopped and removed (Norfolk only)." ;;
start)
  for p in $(pieces "${2:-}"); do launchctl bootstrap "gui/$U" "$D/$(label "$p").plist" 2>/dev/null || launchctl kickstart "gui/$U/$(label "$p")"; done
  sleep 8; "$0" status ;;
stop)
  for p in $(pieces "${2:-}"); do launchctl bootout "gui/$U/$(label "$p")" 2>/dev/null || true; done
  echo "Stopped (Norfolk only)." ;;
restart)
  for p in $(pieces "${2:-}"); do launchctl kickstart -k "gui/$U/$(label "$p")"; done
  sleep 8; "$0" status ;;
status)
  for p in $(pieces) broadcast; do l=$(label "$p"); printf '%-48s ' "$l"; state "$l"; echo; done
  printf 'model 8017 (shared):   '; curl -fsS -m 3 http://127.0.0.1:8017/health || echo "not answering"; echo
  printf 'norfolk preview 5182:  '; curl -fsS -m 3 -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:5182/?city=norfolk&stream=1' || echo "not answering"
  printf 'norfolk targets:       '; node "$ROOT/scripts/norfolk-broadcast.mjs" --check 2>/dev/null | tail -1 || true ;;
*) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
