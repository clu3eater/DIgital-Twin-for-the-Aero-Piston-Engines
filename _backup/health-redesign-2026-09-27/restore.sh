#!/bin/sh
# Put the Engine > Health page back exactly as it was on 27 Sep 2026,
# before the health redesign. Run from the project root (G:\ASTRA FINAL).
set -e
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../.."
cp "$here/layer5_viz/gcs_console/src/pages/detail/Health.tsx" layer5_viz/gcs_console/src/pages/detail/Health.tsx
cp "$here/layer5_viz/gcs_console/src/components/Core.tsx"      layer5_viz/gcs_console/src/components/Core.tsx
cp "$here/layer5_viz/gcs_console/src/pages/Overview.tsx"       layer5_viz/gcs_console/src/pages/Overview.tsx
cp "$here/layer4_core/twin_api.py" layer4_core/twin_api.py
rm -f layer5_viz/gcs_console/src/pages/detail/HealthIndices.tsx
echo "restored. now run: cd layer5_viz/gcs_console && npm run build"
