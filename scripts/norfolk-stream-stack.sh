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
# Since Dec 28, 2026 these are system LaunchDaemons in /Library/LaunchDaemons (running as mattmiller), so they
# keep running if the login session ends. Changing them (install, start, stop, restart, uninstall) needs sudo;
# status doesn't.
#
# The broadcaster is only ever started by name, once the keys are in .env.norfolk (chmod 600):
#   scripts/norfolk-stream-stack.sh start broadcast     refused unless a Norfolk key is filled in
#   scripts/norfolk-stream-stack.sh stop broadcast
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D="/Library/LaunchDaemons"
AGENT_USER="${SUDO_USER:-$(id -un)}"
if [ "$AGENT_USER" = root ]; then AGENT_USER=mattmiller; fi
U=$(id -u "$AGENT_USER")
PATH="/opt/homebrew/bin:$PATH"
pieces() { if [ -n "${1:-}" ]; then echo "$1"; else echo "preview chat building-status"; fi; }
label() { echo "com.mattmiller.norfolk-stream.$1"; }
known() { case "$1" in preview|chat|building-status) return 0 ;; *) echo "There's no piece called \"$1\" (preview, chat, building-status; broadcast only by name)." >&2; return 2 ;; esac; }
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
may_broadcast() {
  node "$ROOT/scripts/norfolk-broadcast.mjs" --check && return 0
  echo "Not starting the Norfolk broadcaster: no key is filled in (.env.norfolk, see scripts/norfolk-stream.env.example)." >&2
  return 1
}
case "${1:-} ${2:-}" in
"start broadcast")
  need_root "$@"
  may_broadcast || exit 1
  l=$(label broadcast)
  mkdir -p "$ROOT/var/norfolk-log"
  install_plist "$l"
  unload "$l"
  load "$l"
  sleep 8; "$0" status; exit 0 ;;
"stop broadcast")
  need_root "$@"
  l=$(label broadcast)
  unload "$l"
  rm -f "$D/$l.plist"
  echo "Stopped (the Norfolk broadcaster's agent is taken away with it)."; exit 0 ;;
esac
[ -z "${2:-}" ] || known "$2" || exit 2
case "${1:-}" in
install)
  need_root "$@"
  mkdir -p "$ROOT/var/norfolk-log"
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
  echo "Stopped and removed (Norfolk only)." ;;
start)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl bootstrap system "$D/$(label "$p").plist" 2>/dev/null || launchctl kickstart "system/$(label "$p")"; done
  sleep 8; "$0" status ;;
stop)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl bootout "system/$(label "$p")" 2>/dev/null || true; done
  echo "Stopped (Norfolk only)." ;;
restart)
  need_root "$@"
  for p in $(pieces "${2:-}"); do launchctl kickstart -k "system/$(label "$p")"; done
  sleep 8; "$0" status ;;
status)
  for p in $(pieces) broadcast; do l=$(label "$p"); printf '%-48s ' "$l"; state "$l"; echo; done
  printf 'model 8017 (shared):   '; curl -fsS -m 3 http://127.0.0.1:8017/health || echo "not answering"; echo
  printf 'norfolk preview 5182:  '; curl -fsS -m 3 -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:5182/?city=norfolk&stream=1' || echo "not answering"
  printf 'norfolk targets:       '; node "$ROOT/scripts/norfolk-broadcast.mjs" --check 2>/dev/null | tail -1 || true ;;
*) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
