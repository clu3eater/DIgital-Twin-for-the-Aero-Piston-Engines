# ROTAX 915 iS Digital Twin — Fault Visualization API (contract)

Version 1.0.0 · generated 2026-09-16 · model `ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.glb`

This document is the interface contract between the 3D Digital Twin and the web application that
will drive it. It is **conceptual** (framework-agnostic). A working three.js implementation of every
call and event below is in `reference/digital_twin_fault_layer.js`; the integrating team may use it
as-is, port it, or treat it as executable documentation.

Source of truth for the fault taxonomy is the *ASTRA Hardware Fault Register* (DRDO / iDEX PS 26054),
cross-checked against `layer2_physics/degradation.py`, `layer2_physics/engine_sim.py`,
`layer1_edge/can_ingest.py` and `layer1_edge/edge_rules.py`. Nothing in this package invents a fault
the simulator cannot inject.

---

## 1. Package contents

| File | Role |
|---|---|
| `fault_registry.json` | The 8 injectable fault modes (register wording verbatim), alert levels, value states, fault visual states, component render states, render modifiers, animation types, telemetry channels, driftable instruments, edge-rule tags. |
| `component_registry.json` | 73 registry entries (72 mesh nodes + 1 group) with the **actual GLB node names**, hierarchy path, subsystem, cylinder association, precision, selectability, materials, triangle count, fault roles, instrument channels. |
| `fault_component_matrix.json` | Fault → component resolution: `directComponents[]` / `contextComponents[]` per cylinder / channel / engine, telemetry channels, camera hint, precision notes. **The web app only ever needs to look up this file; it never needs to reason about geometry.** |
| `wear_registry.json` | The 8 slow wear pathways. Wear is *not* a fault state; it is UI data (health bars / trend). |
| `unsupported_faults.json` | Real-world hardware faults the simulator does not model. Must never be shown as detected faults. |
| `digital_twin_visualization_api.md` | This contract. |
| `reference/digital_twin_fault_layer.js` | three.js (r150+) reference implementation, ES module, no UI, no network, no render loop of its own. |
| `../ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.glb` (19.3 MB) / `_DRACO.glb` (6.0 MB) | Web model. Identical geometry/animation to `ROTAX_915IS_DIGITAL_TWIN_WEB_OPTIMIZED.glb`; only glTF `extras` were added (see §2). |
| `../ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.blend` | Production scene `ROTAX_915IS_WEB` (export source) + validation scene `ROTAX_915IS_FAULT_VALIDATION` (§11). |

---

## 2. Identifiers and what the GLB carries

* **`componentId` == GLB node name** (e.g. `ROTAX_915IS_CYLINDER_HEAD_03`). No renaming, no lookup tables.
* Every registered node has these glTF `extras` (`node.userData` in three.js):

  | extra | type | meaning |
  |---|---|---|
  | `registry_id` | string | the componentId (same as node name) |
  | `component_type` | string | e.g. `CYLINDER_HEAD`, `SPARK_PLUG_PAIR`, `SENSOR` |
  | `cylinder_scope` | `NONE` / `SINGLE` / `BANK` / `ALL` | which cylinders the mesh serves |
  | `cylinders` | int[] | `[3]`, `[1,3]`, `[1,2,3,4]` or `[]` |
  | `cylinder_specific` | bool | true only when the mesh is exactly one cylinder's part |
  | `selectable`, `highlightable`, `independently_highlightable` | bool | |
  | `selection_resolves_to` | string | id to report on pick (crankcase halves → `ROTAX_915IS_CRANKCASE`) |
  | `multi_part_mesh` | bool | one mesh holds several physical parts |
  | `fault_relevant` | bool | appears in at least one mapping |
  | `fault_roles` | object | `{ "MISFIRE": ["context"], ... }` |
  | `instrument_channels` | string[] | bus channels this sensor body carries (instruments only) |

  The root node `ROTAX_915IS_DIGITAL_TWIN` carries `fault_contract` (version + file names) so a
  viewer can assert it loaded the matching registry version.

* **Group component.** `ROTAX_915IS_CRANKCASE` is a group node whose two mesh children
  `ROTAX_915IS_CRANKCASE_HALF_CYL_1_3` / `_CYL_2_4` are animated separately. Setting a state on the
  group applies it to both halves; picking either half reports `ROTAX_915IS_CRANKCASE`.
* **Hierarchy** (all group nodes have identity transforms):
  `ROTAX_915IS_DIGITAL_TWIN / <subsystem> / [group] / <component>` with subsystems
  `01_ENGINE_CORE … 11_INTERNAL_ENGINE` as listed in `component_registry.json.hierarchy`.
* **Animations.** Clips `EXPLODE` and `REPACK` (12 s each, 72 tracks). Fault states are material
  states, so they persist through both clips (verified).
* Units metres, glTF +Y up. Blender → glTF axis mapping: `(x, y, z)_blender → (x, z, −y)_gltf`.

### Fault identifiers

`faultId` ∈ `MISFIRE`, `INJECTOR_ABNORMAL`, `COOLING_DEGRADATION`, `LUBRICATION_ISSUE`,
`SENSOR_DRIFT`, `COMBUSTION_INSTABILITY`, `OVERHEATING_TREND`, `ABNORMAL_VIBRATION`
(= `FaultMode` in `degradation.py`). Scope per fault:

| faultId | scope | matrix keys | default level | animation |
|---|---|---|---|---|
| MISFIRE | PER_CYLINDER | `1 2 3 4` (null → `1`) | ORANGE | PULSE_INTERMITTENT |
| INJECTOR_ABNORMAL | PER_CYLINDER | `1 2 3 4 ALL` (null → `ALL`) | YELLOW | PULSE_STEADY |
| COMBUSTION_INSTABILITY | PER_CYLINDER | `1 2 3 4 ALL` (null → `ALL`) | YELLOW | PULSE_IRREGULAR |
| COOLING_DEGRADATION | ENGINE | `ENGINE` | YELLOW | NONE |
| LUBRICATION_ISSUE | ENGINE | `ENGINE` | YELLOW | PULSE_STEADY |
| OVERHEATING_TREND | ENGINE | `ENGINE` | YELLOW | NONE |
| ABNORMAL_VIBRATION | ENGINE | `ENGINE` | YELLOW | MICRO_JITTER_LOCAL (off by default → PULSE_STEADY) |
| SENSOR_DRIFT | INSTRUMENT | `oil_temperature coolant_temperature oil_pressure manifold_pressure egt cht fuel_flow rpm` | YELLOW | PULSE_STEADY |

Telemetry channel names are the exact `can_ingest.py` names (`egt_3`, `cht_max`, `oil_pressure`,
`injection_timing_2`, `vibration_rms_x`, …) plus the derived quantities `egt_spread`, `cht_spread`,
`injection_timing_deviation_max`, `ignition_timing_deviation_max`, `vibration_rms_total`.

---

## 3. State model

### 3.1 Fault visual states (per active fault)

| faultState | meaning | direct components get | context components get |
|---|---|---|---|
| `HEALTHY` | no active fault | NORMAL | NORMAL |
| `WARNING` | annunciated YELLOW or ORANGE | HIGHLIGHT_WARNING | HIGHLIGHT_CONTEXT |
| `CRITICAL` | annunciated RED | HIGHLIGHT_CRITICAL | HIGHLIGHT_CONTEXT |
| `RECOVERING` | just cleared, transient fade | HIGHLIGHT_RECOVERING (3 s) | NORMAL |
| `SUSPECT` | SENSOR_DRIFT: lane disagreement / residual | HIGHLIGHT_SUSPECT (instrument only) | — |
| `INVALID` | SENSOR_DRIFT: plausibility failure | HIGHLIGHT_INVALID (instrument only) | — |
| `STALE` | data-path state | **no hardware highlight** (UI badge only) | — |

`alertLevel → faultState`: `GREEN→HEALTHY`, `BLUE→WARNING`, `YELLOW→WARNING`, `ORANGE→WARNING`,
`RED→CRITICAL` (`fault_registry.json.alertLevelToFaultVisualState`, from `edge_rules.py`
AlertLevel / MIL-STD-411F). Within WARNING, YELLOW and ORANGE differ only in emissive intensity.

### 3.2 Component render states (per component, what the material shows)

| state | prec. | colour | emissive | base-colour tint | pulse |
|---|---|---|---|---|---|
| `NORMAL` | 0 | original | 0 | 0 | — |
| `HIGHLIGHT_CONTEXT` | 1 | `#C9D6E6` | 0.25 | 0.35 | — |
| `HIGHLIGHT_RECOVERING` | 2 | `#34C759` | 0.45 | 0.50 | — (decays after 3 s) |
| `HIGHLIGHT_INVALID` | 3 | `#D9DEE5` | 0.45 | 0.55 | — |
| `HIGHLIGHT_SUSPECT` | 4 | `#B57CFF` | 0.70 | 0.60 | 0.5 Hz ± 0.20 |
| `HIGHLIGHT_WARNING` | 5 | `#FFB000` | YELLOW 0.55 / ORANGE 0.85 | 0.65 | 0.8 Hz ± 0.25 |
| `HIGHLIGHT_CRITICAL` | 6 | `#FF3B30` | 1.10 | 0.70 | 1.6 Hz ± 0.35 |

*Highlight recipe* (must be followed so colours match the validation scene):
`baseColor = lerp(originalBaseColor, stateColour, baseColorTint)`; `emissive = stateColour × emissiveIntensity`;
roughness/metalness/textures unchanged. Emission alone washes out on the Rotax-blue covers, hence the tint.

**Stacking rule.** A component may be addressed by several sources (several faults, a manual state,
telemetry). Render the source with the highest precedence; a context role never overrides a direct
role. Removing one source re-evaluates the rest (verified: MISFIRE cyl 3 + COMBUSTION_INSTABILITY
cyl 3 → head 03 shows WARNING; clearing COMBUSTION leaves head 03 as CONTEXT of MISFIRE).

### 3.3 Render modifiers (not states; combinable with any state)

| modifier | opacity | applies to | purpose |
|---|---|---|---|
| `GHOSTED` | 0.12, no depth write | components *not* involved in the focused fault | reveals internals (pistons, crankshaft) during `focusFault` |
| `XRAY` | 0.35, no depth write | involved *host* components enclosing an involved internal part | keeps the host's state colour while the internal direct part shows through |

Ghosting is a focus aid only; it is never applied to an involved component and is removed by `clearFocus()`.

### 3.4 Animation types

`NONE`, `PULSE_STEADY` (sinusoidal emissive), `PULSE_INTERMITTENT` (beats dropped with p = 0.3 —
misfire), `PULSE_IRREGULAR` (per-beat amplitude jitter ± 40 % — combustion instability),
`MICRO_JITTER_LOCAL` (≤ 0.4 mm positional jitter of the direct component; **conceptual, off by
default** because it fights the EXPLODE/REPACK tracks; falls back to PULSE_STEADY). No geometric
damage, no particles, no sparks — the render state carries the information.

### 3.5 Value states (per telemetry channel)

`VALID`, `STALE`, `INVALID`, `MISSING`, `SUSPECT` (`can_ingest.py ValueState`). Only `SUSPECT` and
`INVALID` touch geometry, and only the instrument body that carries the channel. `STALE`/`MISSING`
are console states ("———") and never highlight hardware.

---

## 4. Fault resolution semantics

`resolve(faultId, cylinder, channel, magnitude)` → one entry of `fault_component_matrix.json.faults[faultId].resolved`:

1. **PER_CYLINDER** faults use key `String(cylinder)`. `cylinder == null` uses
   `nullCylinder.resolvesTo`: **`1` for MISFIRE** (`degradation.misfire_cylinder_rates`: `f.cylinder if f.cylinder else 1`),
   **`ALL` for INJECTOR_ABNORMAL and COMBUSTION_INSTABILITY** (`InjectedFault.cylinder: None = affects all cylinders`).
2. **MISFIRE progression.** When `magnitude > 0.5` the partner cylinder of the same ignition-coil
   group also misfires (`1↔3`, `2↔4`, from `_MISFIRE_COIL_GROUP`). The resolved set is the union;
   `key` becomes e.g. `MISFIRE#cylinder=1+3`, `resolvedCylinders = [1, 3]`, `progressedTo = 3`.
   Not applied to key `ALL`.
3. **ENGINE** faults use key `ENGINE`.
4. **INSTRUMENT** (SENSOR_DRIFT) uses `channel` as key. Three channels (`cht`, `fuel_flow`, `rpm`)
   have **no geometry** in the model: `directComponents` is `[]`, the event is still emitted and the
   HMI should show the drift on the gauge only.
5. `directComponents[]` receive the fault render state; `contextComponents[]` receive
   `HIGHLIGHT_CONTEXT` only. Both are arrays of real componentIds and are never empty for the 23
   geometry-backed mappings.
6. `SENSOR_DRIFT` never highlights engine hardware — the engine is healthy; the reading is wrong.
7. Do not confuse the two cooling faults: `COOLING_DEGRADATION` (coolant loop: heads + water pump
   direct) vs `OVERHEATING_TREND` (air side: baffles + cylinder barrels direct, heads context).

Full mapping table (direct → context):

| mapping | directComponents | contextComponents |
|---|---|---|
| MISFIRE cyl 1 | SPARK_PLUGS_CYL_1_3 | CYLINDER_HEAD_01, CYLINDER_01, VALVE_COVER_01, IGNITION_COILS, IGNITION_LEADS |
| MISFIRE cyl 2 | SPARK_PLUGS_CYL_2_4 | CYLINDER_HEAD_02, CYLINDER_02, VALVE_COVER_02, IGNITION_COILS, IGNITION_LEADS |
| MISFIRE cyl 3 | SPARK_PLUGS_CYL_1_3 | CYLINDER_HEAD_03, CYLINDER_03, VALVE_COVER_03, IGNITION_COILS, IGNITION_LEADS |
| MISFIRE cyl 4 | SPARK_PLUGS_CYL_2_4 | CYLINDER_HEAD_04, CYLINDER_04, VALVE_COVER_04, IGNITION_COILS, IGNITION_LEADS |
| INJECTOR_ABNORMAL cyl N | FUEL_INJECTORS_CYL_{bank} | FUEL_RAIL_CYL_{bank}, CYLINDER_HEAD_0N, VALVE_COVER_0N |
| INJECTOR_ABNORMAL ALL | both FUEL_INJECTORS_CYL_* | both FUEL_RAIL_CYL_*, all 4 heads, all 4 valve covers |
| COMBUSTION_INSTABILITY cyl N | CYLINDER_HEAD_0N, CYLINDER_0N, PISTON_0N (xray on head/cylinder) | SPARK_PLUGS_CYL_{bank}, FUEL_INJECTORS_CYL_{bank}, VALVE_COVER_0N |
| COMBUSTION_INSTABILITY ALL | all 4 heads, cylinders, pistons | both plug pairs, both injector pairs, all 4 valve covers |
| COOLING_DEGRADATION | CYLINDER_HEAD_01..04, WATER_PUMP | COOLANT_HOSES, COOLANT_EXPANSION_TANK, SENSOR_COOLANT_TEMP |
| OVERHEATING_TREND | AIR_BAFFLES, CYLINDER_01..04 | CYLINDER_HEAD_01..04, COOLANT_HOSES, COOLANT_EXPANSION_TANK, SENSOR_COOLANT_TEMP |
| LUBRICATION_ISSUE | OIL_TANK, OIL_PUMP, OIL_FILTER, OIL_LINES_TURBO, TURBO_OIL_SUMP | CRANKSHAFT, CRANKCASE_HALF_CYL_1_3, CRANKCASE_HALF_CYL_2_4, SENSOR_OIL_PRESSURE, SENSOR_OIL_TEMP |
| ABNORMAL_VIBRATION | CRANKSHAFT (approximate locus; xray on crankcase halves) | CRANKCASE_HALF_CYL_1_3, CRANKCASE_HALF_CYL_2_4, GEARBOX |
| SENSOR_DRIFT oil_temperature | SENSOR_OIL_TEMP | — |
| SENSOR_DRIFT coolant_temperature | SENSOR_COOLANT_TEMP | — |
| SENSOR_DRIFT oil_pressure | SENSOR_OIL_PRESSURE | — |
| SENSOR_DRIFT manifold_pressure | SENSORS_MAP_MAT | — |
| SENSOR_DRIFT egt | EGT_SENSORS | — |
| SENSOR_DRIFT cht / fuel_flow / rpm | *(no geometry)* | — |

(All ids carry the `ROTAX_915IS_` prefix; `{bank}` is `1_3` for cylinders 1/3 and `2_4` for 2/4.)
Precision per component (`EXACT`, `BANK_SHARED`, `ENGINE_SHARED`, `HOST`, `GROUP_AGGREGATE`,
`APPROXIMATE`, `INSTRUMENT`) is in each `componentDetails[]` entry of the matrix — see §12 for the
implications.

---

## 5. API

All calls are synchronous, idempotent and event-driven (nothing is polled). Ids are strings exactly
as in the registries; unknown `faultId`, `componentId` or render state throws.

### `setFault(fault) → FaultEvent`
```js
layer.setFault({
  faultId: 'MISFIRE',          // required
  cylinder: 3,                 // PER_CYLINDER only; null → nullCylinder rule (§4)
  channel: null,               // INSTRUMENT only (SENSOR_DRIFT): 'oil_pressure', 'egt', …
  magnitude: 0.7,              // optional 0..1 severity from the simulator; drives MISFIRE progression
  alertLevel: 'ORANGE',        // optional; default = fault's defaultAlertLevel. RED → CRITICAL
  valueState: 'SUSPECT',       // SENSOR_DRIFT only: 'SUSPECT' | 'INVALID' (default SUSPECT)
  ruleId: 'EGT_SPREAD',        // optional edge_rules id, passed through to the event
  timestamp: 1789577745.83     // optional, seconds
});
```
Resolves the mapping, applies the fault render state to `directComponents`, `HIGHLIGHT_CONTEXT` to
`contextComponents`, sets the fault's telemetry value states (SENSOR_DRIFT only), stores the fault
under its resolved `key`, emits `FAULT_ACTIVATED`. Calling again with the same key replaces it
(e.g. escalate ORANGE → RED).

### `clearFault(faultId, { cylinder = null, channel = null, recover = true }) → FaultEvent[]`
Clears every active fault whose key matches (`cylinder`/`channel` narrow it; omit both to clear all
cylinders/channels of that fault). With `recover: true` the direct components go to
`HIGHLIGHT_RECOVERING` for `decaySeconds` (3 s) then NORMAL. Emits one `FAULT_CLEARED` per cleared key
with `faultState` `RECOVERING` (or `HEALTHY` when `recover: false`).

### `clearAll()`
Clears every fault (no recovery), every manual component state, telemetry states and focus. After
this every mesh uses its original, unmodified material (verified).

### `setComponentState(componentId, renderState, { level = null, xray = false, source = 'manual', animation = 'PULSE_STEADY' })`
Direct control for UI needs (hover-in-tree, "show me this part", maintenance procedures).
`renderState` is one of §3.2; `level` `'YELLOW' | 'ORANGE'` selects the WARNING intensity. A group id
(`ROTAX_915IS_CRANKCASE`) propagates to its parts. States from different `source`s stack by precedence.
Emits `COMPONENT_STATE_CHANGED` when the effective state changes.

### `clearComponentState(componentId, { source = 'manual', all = false })`
Removes that source (or every source with `all: true`); the component re-evaluates to the next
highest source or NORMAL.

### `getComponentState(componentId) → renderState`

### `setTelemetryState(channel, valueState)`
`valueState` ∈ `VALID | STALE | INVALID | MISSING | SUSPECT`. `SUSPECT` → the carrying instrument
body gets `HIGHLIGHT_SUSPECT`; `INVALID` → `HIGHLIGHT_INVALID`; anything else removes the telemetry
source. Never touches engine hardware. Emits `TELEMETRY_STATE_CHANGED` when the state changes.

### `selectAt(ndcX, ndcY) → componentId | null`
Raycast on an explicit user gesture (click/tap), **never per frame on hover**. Walks up to the nearest
node with `registry_id`, applies `selection_resolves_to`, emits `COMPONENT_SELECTED`. The host can
equally select from a parts tree by calling `focusComponent`/`setComponentState` directly.

### `focusComponent(componentId, { direction = null, distanceFactor = 3.2, minDistance = 0.45, ghost = false })`
Tweens the camera (0.8 s smooth-step) to frame the component's **live** world bounds (it may be
exploded). Optional ghosting of everything else.

### `focusFault(faultId, { cylinder, channel, magnitude, ghost = null })`
Uses the matrix camera hint: `viewDirectionGltf`, `distanceFactor`, `minDistanceM`,
`frameComponents`, `ghostNonInvolved`, `xray[]`. `ghost` overrides `ghostNonInvolved`. Camera
convention (§7). For a progressed misfire it frames both heads.

### `clearFocus()`
Removes GHOSTED / XRAY modifiers; does not touch fault states.

### `update(dtSeconds)`
Call once per rendered frame. Advances recovery timers, updates only the materials currently in a
pulsing state, advances the focus tween. Measured 0.0012 ms average with 4 faults active.

### `dispose()`
Restores original materials and disposes variant materials.

---

## 6. Events

The layer is an `EventTarget`; `event.detail` is the payload. All payloads carry `event` and
`timestamp` (seconds). The examples below are **real payloads captured from the contract test**
against the FAULT_READY GLB.

### `FAULT_ACTIVATED` — `setFault({ faultId: 'MISFIRE', cylinder: 3 })`
```json
{
  "event": "FAULT_ACTIVATED",
  "faultId": "MISFIRE",
  "key": "MISFIRE#cylinder=3",
  "scope": "PER_CYLINDER",
  "cylinder": 3,
  "resolvedCylinders": [3],
  "magnitude": null,
  "channel": null,
  "severity": "ORANGE",
  "faultState": "WARNING",
  "ruleId": null,
  "directComponents": ["ROTAX_915IS_SPARK_PLUGS_CYL_1_3"],
  "contextComponents": [
    "ROTAX_915IS_CYLINDER_HEAD_03", "ROTAX_915IS_CYLINDER_03", "ROTAX_915IS_VALVE_COVER_03",
    "ROTAX_915IS_IGNITION_COILS", "ROTAX_915IS_IGNITION_LEADS"
  ],
  "telemetry": ["egt_3", "egt_spread", "rpm", "egt_1", "egt_2", "egt_4"],
  "telemetryStates": {},
  "animation": "PULSE_INTERMITTENT",
  "camera": {
    "primaryTarget": "ROTAX_915IS_CYLINDER_HEAD_03",
    "frameComponents": ["ROTAX_915IS_SPARK_PLUGS_CYL_1_3", "ROTAX_915IS_CYLINDER_HEAD_03"],
    "view": "BANK_SIDE_-Y (cylinders 1/3)",
    "ghostNonInvolved": false,
    "xray": [],
    "viewDirectionGltf": [0.1354, -0.1979, 0.9708],
    "viewDirectionBlender": [0.1354, -0.9708, -0.1979],
    "distanceFactor": 4.085,
    "minDistanceM": 0.45,
    "validatedVisibleFraction": 0.531,
    "note": "Frame the live world-space bounds of frameComponents (they move during EXPLODE/REPACK).",
    "directionSource": "occlusion-scored in Blender against the assembled model (camera_hints.py); unit vector from target centre to camera"
  },
  "timestamp": 1789577745.831
}
```
With `magnitude: 0.7` the same call yields `key: "MISFIRE#cylinder=3+1"`, `resolvedCylinders: [3, 1]`
and the context list gains `CYLINDER_HEAD_01`, `CYLINDER_01`, `VALVE_COVER_01`.

For `SENSOR_DRIFT` the payload additionally has `telemetryStates`, e.g.
`{ "oil_pressure": "SUSPECT" }`, and `faultState` is the value state (`SUSPECT` / `INVALID`).

### `FAULT_CLEARED` — `clearFault('ABNORMAL_VIBRATION', { recover: false })`
```json
{
  "event": "FAULT_CLEARED",
  "faultId": "ABNORMAL_VIBRATION",
  "key": "ABNORMAL_VIBRATION",
  "scope": "ENGINE",
  "cylinder": null,
  "resolvedCylinders": [],
  "magnitude": null,
  "channel": null,
  "severity": "YELLOW",
  "faultState": "HEALTHY",
  "ruleId": null,
  "directComponents": ["ROTAX_915IS_CRANKSHAFT"],
  "contextComponents": ["ROTAX_915IS_CRANKCASE_HALF_CYL_1_3", "ROTAX_915IS_CRANKCASE_HALF_CYL_2_4", "ROTAX_915IS_GEARBOX"],
  "telemetry": ["vibration_rms_total", "vibration_kurtosis", "vibration_rms_x", "vibration_rms_y", "vibration_rms_z"],
  "telemetryStates": {},
  "animation": "MICRO_JITTER_LOCAL",
  "camera": {
    "primaryTarget": "ROTAX_915IS_CRANKSHAFT",
    "frameComponents": ["ROTAX_915IS_CRANKSHAFT"],
    "view": "SIDE",
    "ghostNonInvolved": true,
    "xray": ["ROTAX_915IS_CRANKCASE_HALF_CYL_1_3", "ROTAX_915IS_CRANKCASE_HALF_CYL_2_4"],
    "viewDirectionGltf": [-0.2474, 0.8438, 0.4763],
    "viewDirectionBlender": [-0.2474, -0.4763, 0.8438],
    "distanceFactor": 4.085,
    "minDistanceM": 0.45,
    "validatedVisibleFraction": 1
  },
  "timestamp": 1789577745.831
}
```
(`faultState` is `"RECOVERING"` when cleared with the default `recover: true`.)

### `COMPONENT_SELECTED` — `selectAt(0, 0)` with the exhaust manifold under the screen centre
```json
{
  "event": "COMPONENT_SELECTED",
  "componentId": "ROTAX_915IS_EXHAUST_MANIFOLD",
  "pickedObject": "ROTAX_915IS_EXHAUST_MANIFOLD",
  "displayName": "Exhaust manifold",
  "subsystem": "03_EXHAUST",
  "renderState": "NORMAL",
  "activeFaults": [],
  "timestamp": 1789577723.884
}
```
`pickedObject` is the mesh actually hit; `componentId` is after `selection_resolves_to` (picking a
crankcase half gives `componentId: "ROTAX_915IS_CRANKCASE"`, `pickedObject: "ROTAX_915IS_CRANKCASE_HALF_CYL_2_4"`).
`activeFaults` lists the matrix keys currently addressing the component. Empty space → `componentId: null`.

### `COMPONENT_STATE_CHANGED` — emitted per component whose *effective* state changed
```json
{
  "event": "COMPONENT_STATE_CHANGED",
  "componentId": "ROTAX_915IS_SPARK_PLUGS_CYL_1_3",
  "previous": "NORMAL",
  "state": "HIGHLIGHT_WARNING",
  "level": "ORANGE",
  "xray": false,
  "ghosted": false,
  "timestamp": 1789577745.831
}
```
A single `setFault` emits one of these per direct and context component (6 for MISFIRE cyl 3).

### `TELEMETRY_STATE_CHANGED`
```json
{
  "event": "TELEMETRY_STATE_CHANGED",
  "channel": "oil_pressure",
  "previous": "SUSPECT",
  "state": "VALID",
  "timestamp": 1789577742.29
}
```

---

## 7. Camera convention

For every geometry-backed mapping the matrix carries a camera hint produced by occlusion scoring in
Blender (96 candidate directions, BVH visibility of the target against the assembled model):

```
centre  = centre of the live world-space bounds of camera.frameComponents
radius  = half-diagonal of those bounds
camera.position = centre + viewDirectionGltf * max(radius * distanceFactor, minDistanceM)
camera.lookAt(centre)        // vertical FOV ≈ 23° (50 mm on 36 mm, 16:9)
```
`viewDirectionGltf` is a unit vector in glTF/three.js world space (+Y up), pointing from the target
towards the camera. `viewDirectionBlender` is the same vector in Blender space. `view` is a
human-readable label (`BANK_SIDE_-Y (cylinders 1/3)`, `TOP_FRONT`, `REAR`, `SIDE`, `AUTO`).
Always frame the *live* bounds — components move during EXPLODE/REPACK.

---

## 8. Performance rules (measured on the FAULT_READY GLB, 1600×900, Chrome/ANGLE-D3D11)

* Node and mesh references are resolved **once** at construction (0.5 ms); no `getObjectByName` in
  the hot path.
* Highlighting swaps a cached per-(material, state, level) variant — 101 variants for the full test
  suite; original materials are never mutated.
* `setFault` p50 0.1 ms, max 1.4 ms; `clearFault` p50 0.0 ms.
* `update()` touches only pulsing materials (15 with 4 faults active): 0.0012 ms average.
* CPU frame cost 1.2 ms → 1.3 ms with 4 faults; draw calls unchanged (237 in the test view; 240
  primitives / 612,787 triangles for the whole model).
* **No hover-picking per frame.** Raycast only on click/tap; hover feedback should come from a
  parts tree or from a screen-space HTML overlay.
* No post-processing (no bloom, no outline pass) is required; the tint + emissive recipe is
  designed to read on plain PBR rendering with an environment map.

---

## 9. Integration walkthrough (three.js)

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { DigitalTwinFaultLayer } from './reference/digital_twin_fault_layer.js';

const [faultRegistry, componentRegistry, matrix] = await Promise.all(
  ['fault_registry.json', 'component_registry.json', 'fault_component_matrix.json'].map(u => fetch(u).then(r => r.json())));

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('vendor/draco/'));
const gltf = await loader.loadAsync('ROTAX_915IS_DIGITAL_TWIN_FAULT_READY_DRACO.glb');
scene.add(gltf.scene);
const mixer = new THREE.AnimationMixer(gltf.scene);       // clips: EXPLODE, REPACK (LoopOnce, clampWhenFinished)

const layer = new DigitalTwinFaultLayer({ root: gltf.scene, camera, controls, faultRegistry, componentRegistry, matrix });
console.assert(layer.missingComponents.length === 0);

layer.addEventListener('FAULT_ACTIVATED', e => hmi.showFault(e.detail));
layer.addEventListener('COMPONENT_SELECTED', e => hmi.showPart(e.detail));

// from the ASTRA alert stream:
layer.setFault({ faultId: 'MISFIRE', cylinder: 3, magnitude: 0.4, alertLevel: 'ORANGE', ruleId: 'EGT_SPREAD' });
layer.setFault({ faultId: 'SENSOR_DRIFT', channel: 'oil_pressure', valueState: 'SUSPECT' });
layer.focusFault('MISFIRE', { cylinder: 3 });
// later:
layer.clearFault('MISFIRE', { cylinder: 3 });             // → RECOVERING for 3 s, then NORMAL

renderer.setAnimationLoop(() => {
  const dt = timer.getDelta();
  mixer.update(dt);
  layer.update(dt);
  controls.update();
  renderer.render(scene, camera);
});

canvas.addEventListener('click', ev => {                   // explicit gesture only
  const r = canvas.getBoundingClientRect();
  layer.selectAt(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
});
```
The existing embed in `ROTAX_915IS_WEB_EMBED/` (importmap, RoomEnvironment, AgX tone mapping) is the
rendering setup the highlight colours were tuned against.

---

## 10. Wear pathways and unsupported faults (UI-only data)

* `wear_registry.json` — 8 pathways (`degradation.Pathway`), each with the components it lives on,
  the acceleration by injected fault, and the telemetry that reveals it. Show as health bars /
  remaining-life trend on the parts panel. **Do not** render wear as a fault highlight; it is
  present on every engine from hour one.
* `unsupported_faults.json` — real Rotax 915 iS hardware faults the simulator does not model.
  They may appear in a maintenance reference, never as an AI-detected fault.

---

## 11. Blender validation scene

`ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.blend` → scene **`ROTAX_915IS_FAULT_VALIDATION`**
(production scene `ROTAX_915IS_WEB` is the export source and is untouched: same meshes, same
materials, same object names).

* Collections `FV_ENGINE` (linked duplicates `FV_<componentId>` sharing production meshes but with
  object-linked `FV__*` material copies), `FV_CAMERAS`, `FV_LIGHTS`.
* 32 timeline markers, one 40-frame block each, each bound to its own camera:
  `00 HEALTHY · 01–04 MISFIRE cyl 1–4 · 05 MISFIRE cyl 1 magnitude>0.5 → +cyl 3 · 06–09 INJECTOR_ABNORMAL cyl 1–4 · 10 INJECTOR_ABNORMAL all · 11 COOLING_DEGRADATION · 12 LUBRICATION_ISSUE · 13–17 SENSOR_DRIFT oil_temperature / coolant_temperature / oil_pressure / manifold_pressure / egt · 18–20 SENSOR_DRIFT cht / fuel_flow / rpm (telemetry-only, nothing lights) · 21–24 COMBUSTION_INSTABILITY cyl 1–4 · 25 COMBUSTION_INSTABILITY all · 26 OVERHEATING_TREND · 27 ABNORMAL_VIBRATION · 28 palette (all render states side by side) · 29 MISFIRE cyl 3 RED → CRITICAL · 30 MISFIRE cyl 3 cleared → RECOVERING · 31 HEALTHY`.
* Per-object custom properties `fv_state` (0 NORMAL, 1 CONTEXT, 2 WARNING-ORANGE, 3 CRITICAL,
  4 SUSPECT, 5 INVALID, 6 RECOVERING, 7 GHOSTED, 8 WARNING-YELLOW) and `fv_xray` (0/1), keyed per
  block from `fault_component_matrix.json` and read by the shared node group `FV_STATE_FX`.
* Text datablocks: `FV_README` (usage) and `FV_controls.py` (run it for a sidebar panel with one
  button per state). Use Material Preview or Rendered shading; play a block to see the pulse.
* Blender emission strengths are the contract values × 1.5 (EEVEE exposure); colours identical.

---

## 12. Precision caveats the UI must respect

| situation | what the model can show | what the UI should say |
|---|---|---|
| Spark plugs / injectors / fuel rails / intake & exhaust runners are **one mesh per bank** | highlighting cylinder 3's plug also lights cylinder 1's plug | label the cylinder in text ("Misfire — cylinder 3"); the head/cylinder/valve-cover context is cylinder-exact |
| Ignition coils, leads, EGT sensor set, MAP+MAT sensor block are **one mesh for the engine** | engine-level highlight | rely on the `cylinder` field |
| CHT sensors, fuel-flow meter, rpm pickup, accelerometer, thermostat, radiator, bearings have **no geometry** | nothing lights | gauge-only indication (`directComponents: []`) |
| ABNORMAL_VIBRATION | crankshaft as an *approximate* locus, crankcase x-ray | present as "engine-level vibration", not "crankshaft failed" |
| LUBRICATION_ISSUE | oil circuit components | the register's signature is oil pressure/temperature; no bearing geometry |
| INJECTOR_ABNORMAL / COMBUSTION_INSTABILITY `cylinder` | the physics model applies these engine-wide; the cylinder index is a declared localisation | fine to show, but do not claim per-cylinder physics |
| `UNKNOWN_COMPONENT_001..003` | excluded from every mapping | selectable, never highlighted |
| MICRO_JITTER_LOCAL | conceptual, off by default | — |

---

## 13. Versioning

All three registries and the GLB root `fault_contract` carry `version: "1.0.0"` and `generated`.
A viewer should assert `gltf.scene.userData.fault_contract.version === faultRegistry.version` at load.
Regenerate the registries (not the GLB) when the fault register changes; regenerate the GLB only when
the web model changes.
