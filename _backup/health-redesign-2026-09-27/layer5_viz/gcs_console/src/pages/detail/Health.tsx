/* HEALTH -- the engine's condition, ISA-101 Level 2 for the engine.
 *
 * One answer at the top (how healthy is it, and what should be done), the
 * four subsystems beside it, then the evidence in the order an engineer
 * checks it: the nine sub-indices, the trend, fuel efficiency, the battery.
 *
 * Quiet when normal: every figure is ink; a symbol appears only on a figure
 * that needs looking at. The page scrolls as one document instead of nine
 * boxes each clipping its own content behind "more below".
 *
 * The condition is judged only warm, loaded and steady (thresholds.yaml
 * health.assessment). Before the first such judgement there is no condition
 * to show and none is invented; after it, a stopped engine shows the last
 * judgement, said to be held.
 */

import { AssessmentNote, Trend } from "../../components/Core";
import { type Snapshot } from "../../lib/api";
import { Empty, Section, Stat } from "../../ui/kit";
import { Pct, Status, bandLevel, words } from "../../ui/status";

const SUBSYSTEMS = [["thermal", "Thermal"], ["mechanical", "Mechanical"],
                    ["electrical", "Electrical"], ["combustion", "Combustion"]] as const;

const INDICES: [key: string, name: string, what: string][] = [
  ["thi", "THI", "Head and coolant temperature against the as-new model"],
  ["csi", "CSI", "Spread of head temperature across the four cylinders"],
  ["comb_hi", "CombHI", "Exhaust temperature spread (combustion evenness)"],
  ["lhi", "LHI", "Lubrication: oil pressure for the engine speed"],
  ["oti", "OTI", "Oil temperature against the as-new model"],
  ["fshi", "FSHI", "Fuel system: rail pressure and flow"],
  ["mhi", "MHI", "Vibration level and impulsiveness"],
  ["ehi", "EHI", "Bus voltage and alternator output"],
  ["rsi", "RSI", "Engine speed stability"],
];

export function HealthPage({ snap, limits }: { snap: Snapshot; limits: any }) {
  const h = snap.health as any;
  const chi = typeof h.chi === "number" ? (h.chi as number) : null;
  const band = chi == null ? undefined : limits?.chi_bands?.find((b: any) => chi >= b.min);
  const action = band?.action?.replace(/_/g, " ") ?? h.action ?? "";

  return (
    <div style={{ height: "100%", overflow: "auto", paddingRight: 4 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: "var(--content-max)" }}>
        <Section>
          {chi == null ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Status level="standby" text="Not assessed yet" size={18} />
              <div className="t-dim">
                The engine's condition is judged only when it is warm, loaded and steady.
                It has not been since this station started.
              </div>
              <AssessmentNote a={h.assessment} />
            </div>
          ) : (
            <div style={{ display: "flex", gap: 40, flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ minWidth: 220 }}>
                <div className="t-label">Engine health</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 4 }}>
                  <span style={{ fontFamily: "var(--font-num)", fontSize: 48, fontWeight: 600,
                                 lineHeight: 1 }}>{(chi * 100).toFixed(1)}</span>
                  <span className="t-dim">%</span>
                </div>
                <div style={{ marginTop: 8 }}>
                  <Status level={bandLevel(h.band) === "normal" ? "normal" : bandLevel(h.band)}
                          text={words(h.band)} />
                </div>
                {action && <div className="t-dim" style={{ marginTop: 4 }}>{words(action)}</div>}
                <div style={{ marginTop: 4 }}><AssessmentNote a={h.assessment} /></div>
              </div>
              <div style={{ display: "grid", gap: 24, flex: 1, minWidth: 320,
                            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                {SUBSYSTEMS.map(([k, label]) => (
                  <Stat key={k} label={label} value={<Pct v={h[k]} />} />
                ))}
              </div>
            </div>
          )}
          {chi != null && (
            <div style={{ marginTop: 16 }}>
              <Trend series={snap.history.chi} label="Health, this session" height={64}
                     colour="var(--ink-dim)" />
            </div>
          )}
        </Section>

        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))",
                      alignItems: "start" }}>
          <Section title="Sub-indices">
            {chi == null ? <Empty>Shown once the engine has been assessed.</Empty> : (
              <table className="table">
                <tbody>
                  {INDICES.map(([k, name, what]) => (
                    <tr key={k}>
                      <td style={{ width: 80 }}><b>{name}</b></td>
                      <td className="t-dim">{what}</td>
                      <td className="num"><Pct v={typeof h[k] === "number" ? h[k] : null} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Section title="Trend">
              <dl className="dl">
                <dt>Degradation onset</dt>
                <dd className="t-num">{snap.trend.onset_hours != null
                  ? `${(snap.trend.onset_hours as number).toFixed(2)} engine h` : "Not detected"}</dd>
                <dt>CUSUM</dt>
                <dd className="t-num">{(snap.trend.cusum as number)?.toFixed(3) ?? "—"}</dd>
                <dt>Health, smoothed</dt>
                <dd className="t-num">{typeof snap.trend.chi_ema === "number" && chi != null
                  ? `${((snap.trend.chi_ema as number) * 100).toFixed(1)} %` : "—"}</dd>
              </dl>
            </Section>
            <Efficiency snap={snap} />
            <Battery snap={snap} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* Fuel efficiency against the as-new engine at the same operating point
 * (PS section F). The deterioration, not the absolute figure: climb and
 * loiter differ by more than a worn engine differs from a new one. Fuel flow
 * is measured; shaft power is the twin's estimate, since the aircraft has no
 * torque sensor. */
function Efficiency({ snap }: { snap: Snapshot }) {
  const e: any = (snap as any).efficiency ?? {};
  const det: number | null = e.bsfc_deterioration_pct ?? null;
  return (
    <Section title="Fuel efficiency" right={<span className="t-mute">fuel flow measured, power estimated</span>}>
      {e.bsfc_g_per_kwh == null ? <Empty>{e.reason ?? "Not available at this operating point."}</Empty> : (
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
          <Stat label="Fuel burn vs as-new"
                value={det == null ? "—" : det > 10
                  ? <Status level="caution" text={`+${det.toFixed(1)} %`} size={20} />
                  : `${det > 0 ? "+" : ""}${det.toFixed(1)} %`}
                sub={e.excess_fuel_lph != null
                  ? `${e.excess_fuel_lph > 0 ? "+" : ""}${e.excess_fuel_lph.toFixed(2)} L/h at this power` : undefined} />
          <dl className="dl" style={{ flex: 1, minWidth: 240 }}>
            <dt>Specific fuel use</dt><dd className="t-num">{e.bsfc_g_per_kwh.toFixed(1)} g/kWh</dd>
            <dt>As-new here</dt><dd className="t-num">{e.bsfc_as_new_g_per_kwh != null
              ? `${e.bsfc_as_new_g_per_kwh.toFixed(1)} g/kWh` : "—"}</dd>
            <dt>Thermal efficiency</dt><dd className="t-num">{e.thermal_efficiency != null
              ? `${(100 * e.thermal_efficiency).toFixed(1)} %` : "—"}</dd>
          </dl>
        </div>
      )}
    </Section>
  );
}

/* Battery state of health. Pack resistance is only visible while the battery
 * is supplying current; at cruise the alternator carries the bus and a new
 * pack and a dying one read the same. So the last real measurement is shown
 * with its age, and the panel says when the pack is not observable. */
function Battery({ snap }: { snap: Snapshot }) {
  const b: any = (snap as any).battery ?? {};
  const soh: number | null = b.soh ?? null;
  const age: number | null = b.hours_since_measured ?? null;
  const level = soh == null ? null : soh < 0.3 ? "warning" : soh < 0.6 ? "caution" : null;
  return (
    <Section title="Battery"
             right={<span className="t-mute">{b.observable_now ? "measuring now" : "not observable at this power"}</span>}>
      {soh == null ? <Empty>{b.reason ?? "No measurement yet."}</Empty> : (
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
          <Stat label="State of health"
                value={level ? <Status level={level} text={`${(soh * 100).toFixed(0)} %`} size={20} />
                  : `${(soh * 100).toFixed(0)} %`}
                sub={age != null ? `measured ${age.toFixed(1)} h ago${age > 50 ? ", dated" : ""}` : undefined} />
          <dl className="dl" style={{ flex: 1, minWidth: 240 }}>
            <dt>Internal resistance</dt><dd className="t-num">{b.internal_resistance_mohm != null
              ? `${b.internal_resistance_mohm.toFixed(1)} mΩ` : "—"}</dd>
            <dt>Open-circuit voltage</dt><dd className="t-num">{b.open_circuit_v != null
              ? `${b.open_circuit_v.toFixed(2)} V` : "—"}</dd>
            <dt>Confidence</dt><dd className="t-num">{b.confidence != null ? b.confidence.toFixed(2) : "—"}</dd>
          </dl>
        </div>
      )}
    </Section>
  );
}
