#!/bin/bash
# bash render.sh "renders/My episode.mp4"      full render at 1080x1920, 30 fps, in parallel pieces, with data/mix.wav
# No graphics card: SOFTWARE_GL=1 bash render.sh ...    WORKERS=2 PIECES=8 FPS=30    FRAMES=16 = quick test
set -euo pipefail; cd "$(dirname "$0")"
OUT="${1:-renders/episode.mp4}"; export FPS="${FPS:-30}" QS="${QS:-&res=1&aa=4&nob=1&shadow=1024}"; W="${WORKERS:-2}"; N="${PIECES:-8}"
T=$(node -p "Math.floor(JSON.parse(require('fs').readFileSync('data/lines.json')).duration*$FPS)"); T="${FRAMES:-$T}"; D=renders/pieces; rm -rf "$D"; mkdir -p "$D" "$(dirname "$OUT")"
piece(){ local a=$((T*$1/N)) b=$((T*($1+1)/N)); [ "$b" -gt "$a" ] || return 0; node tools/capture.mjs video "$D/$1.mp4" "$(node -p "$a/$FPS")" "$(node -p "$b/$FPS")"; }
pids=(); for ((w=0; w<W; w++)); do ( for ((i=w; i<N; i+=W)); do piece $i; done ) & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
for ((i=0; i<N; i++)); do [ -f "$D/$i.mp4" ] && echo "file '$i.mp4'"; done > "$D/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$D/list.txt" -i data/mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"; echo "done: $OUT"
