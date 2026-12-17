#!/bin/sh
# The decision model for the chat service (server/chat/), on this machine: jevos, from
# https://github.com/feder-cr/jev (MIT). About 770 MB under var/jev, which git ignores.
#
#   scripts/jev-local.sh install    download the macOS arm64 binary and the model, and check their sums
#   scripts/jev-local.sh serve      answer at http://127.0.0.1:8017 (what JEV_URL points at by default)
#   scripts/jev-local.sh health     is it answering?
#
# It's run in a sandbox: it can talk to this machine only, read nothing of yours and write nothing
# outside its own folder. To use a hosted one instead, set JEV_URL and JEV_API_KEY and don't run this.
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
J="$ROOT/var/jev"
RELEASE=${JEV_RELEASE:-jevos-v5}
BASE="https://github.com/feder-cr/jev/releases/download/$RELEASE"
BIN=jev-macos-arm64.tar.gz
MODEL=$RELEASE-openvino-int8.zip
PORT=${JEV_PORT:-8017}

case "${1:-}" in
install)
  [ "$(uname -sm)" = "Darwin arm64" ] || { echo "This fetches the Apple-silicon build; see the project's page for others." >&2; exit 1; }
  mkdir -p "$J/dl" "$J/jev"
  ( cd "$J/dl"
    for f in SHA256SUMS.txt "$BIN" "$MODEL"; do [ -s "$f" ] || curl -fL --retry 3 -o "$f" "$BASE/$f"; done
    grep -E " ($BIN|$MODEL)\$" SHA256SUMS.txt | shasum -a 256 -c - )
  tar -xzf "$J/dl/$BIN" -C "$J/jev" --strip-components=1
  mkdir -p "$J/jev/model" && unzip -oq "$J/dl/$MODEL" -d "$J/jev/model"
  rm -f "$J/dl/$BIN" "$J/dl/$MODEL"
  echo "Installed in $J/jev. Now: scripts/jev-local.sh serve"
  ;;
serve)
  [ -x "$J/jev/jev" ] || { echo "Not installed: scripts/jev-local.sh install" >&2; exit 1; }
  cat > "$J/jev.sb" <<SB
(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote ip "localhost:*"))
(deny network-inbound)
(allow network-inbound (local ip "localhost:*"))
(deny file-write* (subpath "/Users"))
(allow file-write* (subpath "$J"))
(deny file-read-data (subpath "$HOME"))
(allow file-read-data (subpath "$J"))
SB
  cd "$J/jev" && exec sandbox-exec -f "$J/jev.sb" ./jev serve --host 127.0.0.1 --port "$PORT" --threads "${JEV_THREADS:-6}"
  ;;
health)
  curl -fsS "http://127.0.0.1:$PORT/health" && echo
  ;;
*)
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
  ;;
esac
