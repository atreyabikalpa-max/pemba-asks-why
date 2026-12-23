#!/bin/bash
# bash wide_store.sh put "renders/wide.mp4" 07        keep episode 7's widescreen film on the branch "wide" (one commit, no history)
# bash wide_store.sh get /tmp/wide                     download every stored widescreen film
# bash wide_store.sh drop 01 02 ...                    remove films already used in a Sunday video
set -euo pipefail; R="$(cd "$(dirname "$0")" && pwd)"; U=$(git -C "$R" remote get-url origin); C="$1"; shift
if [ "$C" = get ]; then rm -rf "$1"; git clone -q --depth 1 -b wide "$U" "$1"; ls -la "$1"/*.mp4; exit; fi
T=$(mktemp -d); git clone -q --depth 1 -b wide "$U" "$T" 2>/dev/null || { git -C "$T" init -q -b wide; git -C "$T" remote add origin "$U"; }
if [ "$C" = put ]; then [ "$(stat -c %s "$1")" -lt 60000000 ] || { echo "over 60 MB: re-encode first"; exit 1; }; cp "$1" "$T/$2.mp4"; else for n in "$@"; do rm -f "$T/$n.mp4"; done; echo "used films removed" > "$T/README"; fi
cd "$T"; git checkout -q --orphan fresh; git add -A; git -c user.name="Pemba Bot" -c user.email="309339037+atreyabikalpa-max@users.noreply.github.com" commit -qm "widescreen films"
git push -qf origin fresh:wide; ls -la *.mp4 2>/dev/null || true; rm -rf "$T"
