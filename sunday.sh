#!/bin/bash
# bash sunday.sh out.mp4 a.mp4 b.mp4 ...    joins widescreen episodes into one 1920x1080 film under 95 MB and prints YouTube chapter times
set -euo pipefail; O="$1"; shift; I=(); F=""; n=0; t=0; X=0.4
for f in "$@"; do D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f"); I+=(-i "$f"); E=$(node -p "($D-$X).toFixed(3)")
  F+="[$n:v]scale=1920:1080,fps=30,setsar=1,format=yuv420p,fade=t=in:d=$X,fade=t=out:st=$E:d=$X[v$n];[$n:a]aresample=48000,afade=t=in:d=0.1,afade=t=out:st=$E:d=$X[a$n];"
  node -p "const t=$t;Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'  $(basename "$f" .mp4)'"; t=$(node -p "$t+$D"); n=$((n+1)); done
for ((i=0;i<n;i++)); do F+="[v$i][a$i]"; done; F+="concat=n=$n:v=1:a=1[v][a]"
B=$(node -p "Math.min(8000,Math.floor(88*8000/$t-170))"); mkdir -p "$(dirname "$O")"
ffmpeg -v error -y "${I[@]}" -filter_complex "$F" -map '[v]' -map '[a]' -c:v libx264 -preset medium -crf 20 -maxrate ${B}k -bufsize ${B}k -c:a aac -b:a 160k -movflags +faststart "$O"
ls -la "$O"; echo "length $t s"
