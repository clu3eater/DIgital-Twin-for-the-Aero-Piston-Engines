/* WHAT SETS THE HEALTH SCORE.
 *
 * This replaces two things that were saying the same thing without admitting
 * it: a row of four subsystem percentages, and a nine-row table of sub-indices
 * underneath. They overlapped completely, because of how the score is built.
 *
 * layer3_ai/health.py:491 -- a subsystem is the MINIMUM of its contributors:
 *
 *     thermal    = min(thi, oti)
 *     mechanical = min(mhi, lhi, rsi)
 *     electrical = ehi
 *     combustion = min(comb_hi, fshi, csi)
 *
 * so every headline percentage WAS one of the nine below it, to the decimal,
 * shown twice with nothing to say they were the same fact. Meanwhile the
 * figure that actually set each subsystem was somewhere in an unranked table
 * of nine, and at a healthy 97 % nothing carried a symbol at all, because
 * healthLevel only marks below 0.90. An engineer could read the whole page and
 * still not know which measurement was holding the engine back.
 *
 * So the duplication becomes the explanation. Each subsystem states its score,
 * the weight it carries into the composite, and WHICH index set it; its
 * contributors sit underneath, worst first, with the limiting one marked. The
 * arithmetic of the score -- minimum, then weighted sum -- is on the page
 * instead of behind it.
 *
 * The grouping is not invented here. layer3_ai/explain.py:91 keeps
 * SUBSYSTEM_INPUTS beside the estimator with a comment saying it is held there
 * "so the explanation cannot drift away from the computation it claims to
 * explain"; this mirrors it, and the weights come from health.composite_weights
 * in configs/thresholds.yaml, served on /api/engine.
 */
import type { CSSProperties } from "react";
import { StatusSymbol, healthLevel, words } from "../../ui/status";
import {
  AgainstBands, AxisBars, CylinderBalance, Deviation, Figure, NoTrace, nz, readVal,
} from "./HealthFigures";

const NUM: CSSProperties = { fontFamily: "var(--font-num)" };
const LABEL: CSSProperties = { fontSize: "var(--size-label)", color: "var(--ink-dim)" };

/* Each subsystem is handed the figure its own data supports -- see
 * subsystemFigure() below. There is deliberately no generic "every index gets
 * a sparkline" path any more: three of the four it produced were unreadable,
 * because a line with no baseline, no band and no reference answers nothing.
 */
type Hist = Record<string, (number | null)[] | undefined>;

/** The nine, with what each one actually measures. */
const WHAT: Record<string, string> = {
  thi: "Head and coolant temperature against the as-new model",
  oti: "Oil temperature against the as-new model",
  mhi: "Vibration level and impulsiveness",
  lhi: "Lubrication: oil pressure for the engine speed",
  rsi: "Engine speed stability",
  ehi: "Bus voltage and alternator output",
  comb_hi: "Exhaust temperature spread (combustion evenness)",
  fshi: "Fuel system: rail pressure and flow",
  csi: "Spread of head temperature across the four cylinders",
};

const SHORT: Record<string, string> = {
  thi: "THI", oti: "OTI", mhi: "MHI", lhi: "LHI", rsi: "RSI",
  ehi: "EHI", comb_hi: "CombHI", fshi: "FSHI", csi: "CSI",
};

/* Mirrors layer3_ai/explain.py:91 SUBSYSTEM_INPUTS. */
const GROUPS: [key: string, name: string, inputs: string[]][] = [
  ["thermal", "Thermal", ["thi", "oti"]],
  ["mechanical", "Mechanical", ["mhi", "lhi", "rsi"]],
  ["electrical", "Electrical", ["ehi"]],
  ["combustion", "Combustion", ["comb_hi", "fshi", "csi"]],
];

const num = (v: unknown): number | null => (typeof v === "number" ? v : null);

/* The bar runs the band that matters, not 0-100 %.
 *
 * A health index spends its whole working life between about 0.7 and 1.0, so a
 * bar drawn from zero puts every reading in the last third and shows nothing.
 * Anchored at 0.5 instead, the part of the scale an engineer actually
 * distinguishes gets the whole track. Below 0.5 the engine is being grounded
 * and the exact figure has stopped mattering. */
const FLOOR = 0.5;

function Bar({ v }: { v: number | null }) {
  const lvl = healthLevel(v);
  const pct = v == null ? 0 : Math.max(0, Math.min(1, (v - FLOOR) / (1 - FLOOR))) * 100;
  return (
    <div style={{ position: "relative", height: 8, background: "var(--bg-raised)",
                  border: "1px solid var(--line)", borderRadius: 2, minWidth: 80 }}>
      {v != null && (
        <div className="bar-fill"
             style={{ position: "absolute", top: 1, bottom: 1, left: 1,
                      width: `calc(${pct}% - 2px)`,
                      background: lvl === "warning" ? "var(--alert-warn)"
                                : lvl === "caution" ? "var(--alert-caut)"
                                : "var(--ink)" }} />
      )}
    </div>
  );
}

/* ONE SUBSYSTEM, AS AN INSTRUMENT.
 *
 * Four of these sit side by side. The frame is identical across all four --
 * name, score, what set it, its indices -- so they read as one system; the
 * FIGURE at the bottom is whatever that subsystem's data can actually support,
 * because forcing the same chart on all four is how the page ended up with
 * three meaningless traces.
 */
function Subsystem({ name, inputs, score, weight, h, figure }: {
  name: string; inputs: string[]; score: number | null;
  weight: number | null; h: Record<string, unknown>; figure: React.ReactNode;
}) {
  const rows = inputs
    .map((k) => ({ k, v: num(h[k]) }))
    .sort((a, b) => (a.v ?? 2) - (b.v ?? 2));
  // The subsystem IS its worst contributor, so the first row after the sort is
  // the one that set it -- named rather than left to be found.
  const limiter = rows.find((r) => r.v != null) ?? null;
  const lvl = healthLevel(score);

  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: "var(--radius-lg)",
                  padding: "var(--space-3) var(--space-4)", minWidth: 0,
                  display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
      <div style={{ display: "flex", alignItems: "baseline",
                    justifyContent: "space-between", gap: "var(--space-2)" }}>
        <span style={{ fontWeight: 700, fontSize: 20 }}>{name}</span>
        <span style={{ ...NUM, fontSize: 28, display: "inline-flex",
                       alignItems: "center", gap: 6,
                       color: lvl === "warning" ? "var(--alert-warn)"
                            : lvl === "caution" ? "var(--alert-caut)" : "var(--ink)" }}>
          {lvl && <StatusSymbol level={lvl} size={14} />}
          {score == null ? "—" : (score * 100).toFixed(1)}
          <span style={{ fontSize: 16, color: "var(--ink-dim)" }}>%</span>
        </span>
      </div>

      <Bar v={score} />

      <div style={{ display: "flex", justifyContent: "space-between",
                    gap: "var(--space-2)", ...LABEL }}>
        <span>
          {limiter && inputs.length > 1 ? `set by ${SHORT[limiter.k]}` : "single measurement"}
        </span>
        {weight != null && <span style={NUM}>weight {weight.toFixed(2)}</span>}
      </div>

      {/* The contributors, worst first. Only the one that set the subsystem is
          marked; the rest are context, and dimming them is how the page says
          so. A rule rather than another box -- the panel already has a border. */}
      <div style={{ borderTop: "1px solid var(--line)", paddingTop: "var(--space-2)",
                    display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto",
                    columnGap: "var(--space-3)", rowGap: 3, alignItems: "baseline" }}>
        {rows.map(({ k, v }) => {
          const sets = limiter != null && k === limiter.k && inputs.length > 1;
          return [
            <span key={`n${k}`} style={{ fontSize: 16, fontWeight: sets ? 700 : 400,
                                         color: sets ? "var(--ink)" : "var(--ink-dim)" }}>
              {SHORT[k]}
            </span>,
            <span key={`w${k}`} title={WHAT[k]}
                  style={{ fontSize: 16, color: "var(--ink-dim)", overflow: "hidden",
                           textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {WHAT[k]}
            </span>,
            <span key={`v${k}`} style={{ ...NUM, fontSize: 16, textAlign: "right",
                                         color: sets ? "var(--ink)" : "var(--ink-dim)" }}>
              {v == null ? "—" : `${(v * 100).toFixed(1)} %`}
            </span>,
          ];
        })}
      </div>

      {/* Flowing straight on from the indices, not pushed to the foot of the
          card. Pinned to the bottom, a subsystem with less to say -- thermal
          has two indices where mechanical has three -- opened a hole in the
          middle of its card. Slack at the bottom edge of a bordered panel
          reads as spacing; slack in the middle reads as something missing. */}
      <div style={{ paddingTop: "var(--space-3)",
                    display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
        {figure}
      </div>
    </div>
  );
}

/* WHICH FIGURE EACH SUBSYSTEM GETS, AND WHY.
 *
 * Decided by what the snapshot actually carries, not by a wish to fill the
 * card. Where a subsystem has no plottable history, it gets its measurements
 * on their certified scales instead -- which answers a real question -- and
 * says plainly that there is no session trace.
 */
function subsystemFigure(key: string, snap: any, limits: any): React.ReactNode {
  const r = snap?.twin?.reported ?? {};
  const hist: Hist = snap?.history ?? {};
  const par = limits?.parameters ?? {};

  /* A COMPARISON AGAINST THE MODEL IS ONLY A COMPARISON WHILE IT IS RUNNING.
   *
   * The as-new shadow model describes a warm, loaded engine. Subtract it from
   * a cold one and the answer is -85 degC, which is not a fault, it is the
   * engine being switched off -- and shown as a deviation chart it reads as a
   * catastrophe. The condition is not invented here: the estimator publishes
   * `health.assessment.state`, which is "live" only when its own gate is met
   * ("the oil at or above 50 degC and the engine above 2300 rpm"), and it
   * carries the reason with it. Direct readings -- vibration, the bus, the
   * cylinders -- are true whatever the engine is doing and stay. */
  const assess = snap?.health?.assessment ?? null;
  const modelLive = assess == null || assess.state === "live";

  if (key === "thermal") {
    // THI and OTI are both scored AGAINST THE AS-NEW MODEL, so the deviation
    // from that model is the quantity, not the raw temperature.
    const dev = (
      <Figure name="Head temperature vs as-new model" >
        <Deviation measured={hist.cht} model={hist.cht_pred} running={hist.rpm}
                   unit="°C" height={92} />
      </Figure>
    );
    // A sample counts only if the measurement, the model AND a turning engine
    // are all present for it -- the same mask the chart applies.
    const haveDev = (hist.cht ?? []).some((v, i) =>
      v != null && (hist.cht_pred ?? [])[i] != null && ((hist.rpm ?? [])[i] ?? 0) > 100);
    if (!haveDev && !modelLive) {
      return (
        <NoTrace what="Comparison against the as-new model is not being made."
                 why={assess?.reason
                   ? String(assess.reason).replace(/^engine not warm and loaded: /, "")
                   : "The model describes a warm, loaded engine."} />
      );
    }
    return haveDev ? dev : (
      <NoTrace what="No session trace for head temperature."
               why="The as-new comparison needs both the measurement and the model." />
    );
  }

  if (key === "mechanical") {
    const vb = r.vibration ?? {};
    const axes = [
      { name: "X", v: readVal(vb.rms_x) },
      { name: "Y", v: readVal(vb.rms_y) },
      { name: "Z", v: readVal(vb.rms_z) },
    ];
    const total = readVal(vb.rms_total);
    const kurt = readVal(vb.kurtosis);
    const domHz = readVal(vb.dominant_frequency_hz);
    const oilP = readVal(r.oil_pressure);
    return (
      <>
        {axes.some((a) => a.v != null) ? (
          <Figure name="Vibration" value={total == null ? "—" : total.toFixed(2)} unit="m/s²"
                  note={kurt == null && domHz == null ? undefined : (
                    <>
                      {kurt != null && <>impulsiveness (kurtosis) <b style={NUM}>{kurt.toFixed(2)}</b></>}
                      {kurt != null && domHz != null && " · "}
                      {domHz != null && <>dominant <b style={NUM}>{domHz.toFixed(0)}</b> Hz</>}
                    </>
                  )}>
            <AxisBars axes={axes} unit="m/s²" />
          </Figure>
        ) : (
          <NoTrace what="No vibration breakdown reported." />
        )}
        {oilP != null && par.oil_pressure && (
          <Figure name="Oil pressure" value={oilP.toFixed(1)} unit="psi">
            <AgainstBands value={oilP} lim={par.oil_pressure} unit="psi" />
          </Figure>
        )}
      </>
    );
  }

  if (key === "electrical") {
    // EHI is scored from the bus, and the bus is not kept in session history.
    // So: the two measurements on their own certified scales, which is the
    // question anyone would ask of them, and no chart frame standing empty.
    const el = r.electrical ?? {};
    const bus = readVal(el.bus_voltage);
    const alt = readVal(el.alternator_current);
    // The engine definition publishes alternator_current, and publishes
    // battery_voltage -- which is NOT the same node as the reported bus
    // voltage. Mapping one onto the other would be asserting an equivalence
    // nothing here establishes, so the bus reading is shown without a band
    // rather than against a scale that may not be its own.
    const busLim = par["electrical.bus_voltage"] ?? par.bus_voltage ?? null;
    const altLim = par["electrical.alternator_current"] ?? par.alternator_current ?? null;
    return (
      <>
        {bus != null && (
          <Figure name="Bus voltage" value={bus.toFixed(2)} unit="V">
            {busLim ? <AgainstBands value={bus} lim={busLim} unit="V" /> : undefined}
          </Figure>
        )}
        {alt != null && (
          <Figure name="Alternator current" value={alt.toFixed(1)} unit="A">
            {altLim ? <AgainstBands value={alt} lim={altLim} unit="A" /> : undefined}
          </Figure>
        )}
        <NoTrace what="No session trace for the electrical bus."
                 why="Bus voltage and alternator current are reported live, not recorded this session." />
      </>
    );
  }

  if (key === "combustion") {
    // CSI is the SPREAD across the cylinders, so the cylinders against each
    // other is the picture -- a time series of one aggregate cannot show
    // imbalance at all.
    const cylinders = (grp: string) => {
      const node = r[grp] ?? {};
      return Object.keys(node)
        .filter((k) => /^cyl_\d+$/.test(k))
        .sort()
        .map((k) => ({ n: Number(k.slice(4)), v: readVal(node[k]) }));
    };
    const out: React.ReactNode[] = [];
    for (const [grp, label, unit, digits] of
         [["cht", "Head temperature by cylinder", "°C", 1],
          ["egt", "Exhaust temperature by cylinder", "°C", 0]] as const) {
      const cyls = cylinders(grp);
      if (!cyls.length || !cyls.some((c) => c.v != null)) continue;
      const vals = cyls.map((c) => c.v).filter((v): v is number => v != null);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const node = r[grp] ?? {};
      // Bank order: 1 and 3, then 2 and 4 -- the same order the numbers are
      // drawn on the 3D model, so the two can be read against each other.
      const order = [...cyls].sort((a, b) => (b.n % 2) - (a.n % 2) || a.n - b.n);
      out.push(
        <Figure key={grp} name={label}
                value={vals.length ? mean.toFixed(digits) : "—"} unit={`${unit} mean`}>
          <CylinderBalance values={order} mean={mean}
                           spread={nz(node.spread)}
                           spreadAlert={nz(par[grp]?.spread_alert)}
                           unit={unit} digits={digits} />
        </Figure>,
      );
    }
    return out.length ? <>{out}</> : <NoTrace what="No per-cylinder temperatures reported." />;
  }

  return null;
}

export function HealthIndices({ h, snap, limits }: {
  h: Record<string, unknown>;
  snap: any;
  limits: any;
}) {
  const weights: Record<string, number> | null = limits?.composite_weights ?? null;
  return (
    <div className="hx-drivers">
      {GROUPS.map(([key, name, inputs]) => (
        <Subsystem key={key} name={name} inputs={inputs} score={num(h[key])}
                   weight={weights ? weights[key] ?? null : null}
                   h={h} figure={subsystemFigure(key, snap, limits)} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ scale */
/* WHERE THE SCORE SITS, AND HOW MUCH ROOM IS LEFT.
 *
 * "93.6 %, Excellent" is two facts and neither is the one an engineer acts on.
 * What matters is the distance to the next band down -- the point at which the
 * instruction changes from "no action required" to "monitor", and then to a
 * maintenance interval. A bare percentage hides that entirely; a scale with the
 * band boundaries on it cannot.
 *
 * The bands are the seven in configs/thresholds.yaml (health.chi_bands), served
 * on /api/engine, drawn at their own boundaries rather than at pretty round
 * numbers chosen here. The fill takes the level of the band it lands in, so it
 * agrees with the word beside it and with the alert engine.
 */
export function BandScale({ chi, bands, level }: {
  chi: number;
  bands: { min: number; label: string }[] | null;
  level: "normal" | "caution" | "warning";
}) {
  const sorted = (bands ?? []).slice().sort((a, b) => b.min - a.min);
  const edges = sorted.map((b) => b.min).filter((m) => m > 0 && m < 1).sort((a, b) => a - b);
  const colour = level === "warning" ? "var(--alert-warn)"
               : level === "caution" ? "var(--alert-caut)" : "var(--ink)";

  /* HOW FAR IT CAN FALL BEFORE THE ORDERS CHANGE.
   *
   * The band a score sits in decides the instruction -- "no action required"
   * becomes "monitor", then a maintenance interval. So the number worth
   * printing beside the scale is not the score again, it is the DISTANCE to
   * the edge below it, because that is the point at which somebody has to do
   * something. It is the one figure here that answers "how much room do I
   * have", and nothing on the page carried it before. */
  const cur = sorted.findIndex((b) => chi >= b.min);
  const current = cur >= 0 ? sorted[cur] : null;
  const next = cur >= 0 && cur + 1 < sorted.length ? sorted[cur + 1] : null;
  // The room is to the floor of the CURRENT band; the band named is the one it
  // would fall into on the way through. "3.6 above Excellent" was the first
  // attempt and it says the wrong thing -- 93.6 is not above Excellent, it IS
  // Excellent, with 3.6 to give before it is Good.
  const room = current ? (chi - current.min) * 100 : null;

  return (
    <div>
      <div style={{ position: "relative", height: 18, background: "var(--bg-raised)",
                    border: "1px solid var(--line)", borderRadius: 2 }}>
        <div className="bar-fill"
             style={{ position: "absolute", top: 1, bottom: 1, left: 1,
                      width: `calc(${Math.max(0, Math.min(1, chi)) * 100}% - 2px)`,
                      background: colour }} />
        {/* Every band edge, cut THROUGH the fill in the panel colour so it
            reads as a gap on the dark side and as a rule on the light side.
            Drawn in --line, the edges vanished into the fill exactly where the
            score was, which is the half of the scale that matters. */}
        {edges.map((m) => (
          <div key={m} style={{ position: "absolute", top: 0, bottom: 0,
                                left: `${m * 100}%`, width: 2, marginLeft: -1,
                                background: "var(--bg-panel)" }} />
        ))}
      </div>
      <div style={{ position: "relative", height: 20, marginTop: 2 }}>
        {edges.map((m) => (
          <span key={m} style={{ ...NUM, position: "absolute", left: `${m * 100}%`,
                                 transform: "translateX(-50%)", fontSize: 16,
                                 color: "var(--ink-mute)" }}>
            {Math.round(m * 100)}
          </span>
        ))}
      </div>
      {room != null && next && (
        <div style={{ fontSize: 16, color: "var(--ink-dim)", marginTop: 2 }}>
          <span style={NUM}>{room.toFixed(1)}</span> to give before {words(next.label)}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- contribution */
/* THE COMPOSITE, DRAWN RATHER THAN ASSERTED.
 *
 * chi is a weighted sum over four subsystems (health.composite_weights:
 * thermal 0.30, mechanical 0.25, electrical 0.20, combustion 0.25). Written as
 * a line of arithmetic it is true and nobody reads it.
 *
 * So the bar IS the sum. Its full width is 100 points of health. Each
 * subsystem owns a slice as wide as its weight, and fills that slice as far as
 * its own score -- so the filled length across the whole bar is exactly chi,
 * and the GAP at the end of each slice is precisely the number of points that
 * subsystem is costing the engine. The gaps add up to 100 - chi.
 *
 * That turns the question from "which subsystem has the lowest percentage",
 * which is not the same thing, into "which one is taking the most off the
 * total" -- a 0.20-weighted electrical fault and a 0.30-weighted thermal one
 * do not cost the same, and on a row of four percentages they look as though
 * they do.
 */
export function Contribution({ h, weights }:
  { h: Record<string, unknown>; weights: Record<string, number> | null }) {
  if (!weights) return null;
  const parts = GROUPS
    .map(([key, name]) => ({ key, name, w: weights[key], v: num(h[key]) }))
    .filter((p) => typeof p.w === "number" && p.w > 0);
  if (!parts.length) return null;

  return (
    <div>
      <div style={{ display: "flex", height: 26, gap: 2 }}>
        {parts.map((p) => {
          const lvl = healthLevel(p.v);
          const lost = p.v == null ? 0 : p.w * (1 - p.v) * 100;
          return (
            <div key={p.key}
                 title={`${p.name}: costs ${lost.toFixed(1)} of 100`}
                 style={{ flex: `${p.w} 0 0`, position: "relative",
                          background: "var(--bg-raised)",
                          border: "1px solid var(--line)", borderRadius: 2 }}>
              <div className="bar-fill"
                   style={{ position: "absolute", top: 1, bottom: 1, left: 1,
                            width: `calc(${(p.v ?? 0) * 100}% - 2px)`,
                            background: lvl === "warning" ? "var(--alert-warn)"
                                      : lvl === "caution" ? "var(--alert-caut)"
                                      : "var(--ink)" }} />
            </div>
          );
        })}
      </div>
      {/* Each slice named under itself, with what it is costing the total. */}
      <div style={{ display: "flex", gap: 2, marginTop: 4 }}>
        {parts.map((p) => {
          const lost = p.v == null ? null : p.w * (1 - p.v) * 100;
          return (
            <div key={p.key} style={{ flex: `${p.w} 0 0`, minWidth: 0 }}>
              <div style={{ fontSize: 16, color: "var(--ink-dim)", overflow: "hidden",
                            textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {p.name}
              </div>
              <div style={{ ...NUM, fontSize: 16,
                            color: lost != null && lost >= 1 ? "var(--ink)" : "var(--ink-mute)" }}>
                {lost == null ? "—" : `−${lost.toFixed(1)}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
