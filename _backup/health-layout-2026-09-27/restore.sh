#!/bin/sh
# Back to the Health page as it was BEFORE the 80%-zoom layout pass
# (information redesign kept). Run from anywhere.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../.."
cp "$here/layer5_viz/gcs_console/src/pages/detail/Health.tsx"       layer5_viz/gcs_console/src/pages/detail/Health.tsx
cp "$here/layer5_viz/gcs_console/src/pages/detail/HealthIndices.tsx" layer5_viz/gcs_console/src/pages/detail/HealthIndices.tsx
echo "restored. now run: cd layer5_viz/gcs_console && npm run build"
