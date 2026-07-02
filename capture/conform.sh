#!/usr/bin/env bash
# Assemble each section's PNG frame sequence into a 30fps H.264 MP4 for Remotion.
set -euo pipefail
cd "$(dirname "$0")/.."

FRAMES="public/capture/_frames"
OUT="public/capture"

for d in "$FRAMES"/*/; do
  id="$(basename "$d")"
  count=$(ls "$d"/f*.png 2>/dev/null | wc -l | tr -d ' ')
  if [ "$count" = "0" ]; then echo "skip $id (no frames)"; continue; fi
  ffmpeg -y -loglevel error -framerate 30 -i "$d/f%04d.png" \
    -c:v libx264 -pix_fmt yuv420p -r 30 "$OUT/$id.mp4"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$id.mp4")
  echo "ok: $id.mp4  (${count} frames, ${dur}s)"
done
