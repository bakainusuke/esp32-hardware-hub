#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <input.glb> <output.glb>"
  exit 1
fi

INPUT="$1"
OUTPUT="$2"

mkdir -p "$(dirname "$OUTPUT")"

npx -y @gltf-transform/cli optimize "$INPUT" "$OUTPUT" \
  --compress draco \
  --texture-compress webp

SIZE_BYTES=$(wc -c < "$OUTPUT" | tr -d ' ')
MAX_BYTES=$((350 * 1024))

echo "Optimized model written to $OUTPUT ($SIZE_BYTES bytes)"
if [ "$SIZE_BYTES" -gt "$MAX_BYTES" ]; then
  echo "[WARN] Model exceeds 350 KB budget ($SIZE_BYTES > $MAX_BYTES). Consider decimating meshes in Blender."
fi
