# ROTAX 915 iS Digital Twin — fault integration package

Hand-off for the web-integration team. Start with `digital_twin_visualization_api.md`.

| Path | What it is |
|---|---|
| `digital_twin_visualization_api.md` | The contract: identifiers, state model, resolution rules, API calls, event payloads (real captured examples), camera convention, performance rules, Blender validation scene, precision caveats. |
| `fault_registry.json` | 8 injectable faults from the ASTRA Hardware Fault Register + alert levels, value states, render states, animation types, telemetry channels. |
| `component_registry.json` | 73 components (72 meshes + crankcase group) with the actual GLB node names and metadata. |
| `fault_component_matrix.json` | Fault → `directComponents[]` / `contextComponents[]` per cylinder / channel / engine, telemetry, camera hints. |
| `wear_registry.json` | 8 slow wear pathways (UI data, not fault states). |
| `unsupported_faults.json` | Hardware faults the simulator does not model — never show as detected faults. |
| `reference/digital_twin_fault_layer.js` | three.js reference implementation of the whole API (ES module). |
| `validation/blender_validation_sheet_1.png`, `_2.png` | Contact sheets of the 32 Blender validation states. |
| `validation/blender_validation_states.json` | Marker / frame / camera / expected per-object state for each of the 32 states. |
| `validation/browser_contract_test_sheet.png` | Screenshots from the headless-Chrome contract test on the FAULT_READY GLB. |
| `validation/browser_contract_test.json` | Contract test result: 33/33 checks, timings, performance counters, last event payloads. |

Model files (Desktop):

* `ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.glb` (19,297,256 B) — use this one.
* `ROTAX_915IS_DIGITAL_TWIN_FAULT_READY_DRACO.glb` (6,008,316 B) — same model, Draco-compressed (needs the Draco decoder, see `ROTAX_915IS_WEB_EMBED/vendor/draco/`).
* `ROTAX_915IS_DIGITAL_TWIN_FAULT_READY.blend` — production scene `ROTAX_915IS_WEB` + validation scene `ROTAX_915IS_FAULT_VALIDATION`.

The FAULT_READY GLBs are byte-identical in geometry/animation to `ROTAX_915IS_DIGITAL_TWIN_WEB_OPTIMIZED*.glb`; only glTF `extras` were added. Master (`v03/v04/v05/FINAL_2K`) and WEB_OPTIMIZED files were not modified.
