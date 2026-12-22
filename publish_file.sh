#!/bin/bash
# bash publish_file.sh "/path/episode.mp4"   puts ONE video on the throwaway branch "publish" (no history) and prints a direct link for Zapier
set -euo pipefail; R="$(cd "$(dirname "$0")" && pwd)"; F="$1"; T=$(mktemp -d); U=$(git -C "$R" remote get-url origin)
S=$(stat -c %s "$F"); [ "$S" -lt 95000000 ] || { echo "over 95 MB: re-encode with -crf 21 first"; exit 1; }
git -C "$T" init -q -b publish; cp "$F" "$T/video.mp4"; git -C "$T" add video.mp4
git -C "$T" -c user.name="Pemba Bot" -c user.email="309339037+atreyabikalpa-max@users.noreply.github.com" commit -qm "video to publish"
git -C "$T" push -qf "$U" publish:publish; H=$(git -C "$T" rev-parse HEAD); O=$(echo "$U" | sed -E 's#(https://github.com/)?(.*github.com[:/])?##; s#\.git$##; s#^/##'); O=${O#https://github.com/}
L="https://raw.githubusercontent.com/$O/$H/video.mp4"; curl -sSIL "$L" | grep -i '^content-length' ; echo "$L"; rm -rf "$T"
