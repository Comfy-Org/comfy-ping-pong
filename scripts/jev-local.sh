#!/bin/sh
# The decision model for the chat service (server/chat/), on this machine: jevos, from
# https://github.com/feder-cr/jev (MIT). Under var/jev, which git ignores.
#
#   scripts/jev-local.sh install    download the macOS arm64 binary and the model, and check their sums;
#                                   and, for the GPU, llama.cpp and the same model's GGUF
#   scripts/jev-local.sh serve      answer at http://127.0.0.1:8017 (what JEV_URL points at by default)
#   scripts/jev-local.sh health     is it answering?
#
# By default it runs on the GPU (Apple Metal) through llama.cpp: scripts/jev-metal.py with the
# jevos-v5 Q8_0 GGUF, which answers about twice as fast as the CPU build with the same accuracy
# counts (see "Chat suggestions and votes" in the README). JEV_ENGINE=cpu runs the original
# OpenVINO CPU build instead (JEV_THREADS, default 6).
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
GGUF=$RELEASE-q8_0.gguf
GGUF_SUM=f20f77d2d49c8863fe23a04c1bd237139182bdc97bd2dfc2275f48ad5e4091fa
LLAMA_TAG=${LLAMA_TAG:-b13417}
LLAMA_TGZ=llama-$LLAMA_TAG-bin-macos-arm64.tar.gz
PORT=${JEV_PORT:-8017}
ENGINE=${JEV_ENGINE:-metal}
PY=${JEV_PYTHON:-/usr/bin/python3}

sandbox() {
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
(allow file-read-data (subpath "$ROOT/scripts"))
SB
}

case "${1:-}" in
install)
  [ "$(uname -sm)" = "Darwin arm64" ] || { echo "This fetches the Apple-silicon build; see the project's page for others." >&2; exit 1; }
  mkdir -p "$J/dl" "$J/jev" "$J/gguf" "$J/llama/latest"
  ( cd "$J/dl"
    for f in SHA256SUMS.txt "$BIN" "$MODEL"; do [ -s "$f" ] || curl -fL --retry 3 -o "$f" "$BASE/$f"; done
    grep -E " ($BIN|$MODEL)\$" SHA256SUMS.txt | shasum -a 256 -c - )
  tar -xzf "$J/dl/$BIN" -C "$J/jev" --strip-components=1
  mkdir -p "$J/jev/model" && unzip -oq "$J/dl/$MODEL" -d "$J/jev/model"
  rm -f "$J/dl/$BIN" "$J/dl/$MODEL"
  if [ ! -s "$J/gguf/$GGUF" ]; then
    curl -fL --retry 3 -o "$J/gguf/$GGUF" "$BASE/$GGUF"
  fi
  echo "$GGUF_SUM  $J/gguf/$GGUF" | shasum -a 256 -c -
  if [ ! -f "$J/llama/latest/llama-$LLAMA_TAG/libllama.dylib" ]; then
    curl -fL --retry 3 -o "$J/dl/$LLAMA_TGZ" "https://github.com/ggml-org/llama.cpp/releases/download/$LLAMA_TAG/$LLAMA_TGZ"
    tar -xzf "$J/dl/$LLAMA_TGZ" -C "$J/llama/latest"
    rm -f "$J/dl/$LLAMA_TGZ"
  fi
  echo "Installed in $J. Now: scripts/jev-local.sh serve"
  ;;
serve)
  sandbox
  if [ "$ENGINE" = cpu ]; then
    [ -x "$J/jev/jev" ] || { echo "Not installed: scripts/jev-local.sh install" >&2; exit 1; }
    cd "$J/jev" && exec sandbox-exec -f "$J/jev.sb" ./jev serve --host 127.0.0.1 --port "$PORT" --threads "${JEV_THREADS:-6}"
  fi
  [ -s "$J/gguf/$GGUF" ] && [ -f "$J/llama/latest/llama-$LLAMA_TAG/libllama.dylib" ] || { echo "Not installed: scripts/jev-local.sh install" >&2; exit 1; }
  cd "$ROOT/scripts" && exec sandbox-exec -f "$J/jev.sb" "$PY" "$ROOT/scripts/jev-metal.py" --host 127.0.0.1 --port "$PORT" --model "$J/gguf/$GGUF" --parallel "${JEV_PARALLEL:-8}"
  ;;
health)
  curl -fsS "http://127.0.0.1:$PORT/health" && echo
  ;;
*)
  sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
  ;;
esac
