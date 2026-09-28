#!/bin/sh
# Undo the data-visualisation redesign (order spectrum, power flow, damping,
# health-by-system, bandOf fix). Earlier rollback points sit beside this one.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; cd "$here/../.."
for f in layer5_viz/gcs_console/src/pages/detail/Health.tsx \
         layer5_viz/gcs_console/src/pages/detail/HealthIndices.tsx \
         layer5_viz/gcs_console/src/pages/detail/HealthFigures.tsx \
         layer5_viz/gcs_console/src/theme/tokens.css \
         layer5_viz/gcs_console/src/App.tsx; do
  cp "$here/$f" "$f"; echo "  restored $f"
done
rm -f layer5_viz/gcs_console/src/pages/detail/OrderSpectrum.tsx \
      layer5_viz/gcs_console/src/pages/detail/PowerFlow.tsx \
      layer5_viz/gcs_console/src/pages/detail/SohScale.tsx \
      layer5_viz/gcs_console/src/lib/damp.ts
echo "restored. rebuild: cd layer5_viz/gcs_console && npm run build"
