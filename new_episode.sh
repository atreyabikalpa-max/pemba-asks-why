#!/bin/bash
# bash new_episode.sh ep3-sun        creates a clean working folder ../ep3-sun with the shared engine, ready for script.json and src/shots.js
set -euo pipefail; R="$(cd "$(dirname "$0")" && pwd)"; D="$(dirname "$R")/$1"; [ -e "$D" ] && { echo "$D exists"; exit 1; }
mkdir -p "$D/data/takes" "$D/renders" "$D/review"; cp -r "$R"/{fonts,index.html,render.sh,requirements.txt,src,tools,vendor,voices} "$D/"; echo "$D"
