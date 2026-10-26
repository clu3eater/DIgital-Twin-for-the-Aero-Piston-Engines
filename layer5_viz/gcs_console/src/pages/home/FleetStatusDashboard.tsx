import { ArcGauge } from "../../components/Widgets";
import { type Aircraft } from "../../lib/ops";
import { Section, utc } from "../../ui/kit";
import { INK, Status, bandLevel, words } from "../../ui/status";
import "./fleet-status.css";

const number = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const hours = (v: number | null) => v == null ? "Not recorded" : `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
const fraction = (v: unknown) => {
  const n = number(v);
  return n != null && n >= 0 && n <= 1 ? n : null;
};

/** Selected-aircraft records, not the station's unrelated live telemetry.
 * Health is retained from the last assessment; no time series is fabricated. */
export function FleetStatusDashboard({ a, interval }: { a: Aircraft; interval: number }) {
  const h = a.health ?? {};
  const chi = fraction(h.chi);
  const since = number(h.hours_since_inspection);
  const period = number(interval);
  const toInspection = since != null && since >= 0 && period != null && period > 0 ? period - since : null;
  const remaining = number(h.tbo_remaining_hours);
  const total = number(h.tbo_hours);
  const tboUsed = total != null && total > 0 && remaining != null && remaining >= 0 && remaining <= total
    ? total - remaining : null;
  const sorties = number(a.sorties), runs = number(a.ground_runs);
  const activity = [
    { label: "Sorties", count: sorties != null && sorties >= 0 ? sorties : null },
    { label: "Ground runs", count: runs != null && runs >= 0 ? runs : null },
  ];
  const scale = Math.max(1, ...activity.map((x) => x.count ?? 0));
  const band = bandLevel(h.band);

  return <div className="fleet-status-dashboard" aria-label={`${a.tail} status dashboard`}>
    <div className="fleet-status-heading">
      <h2>Status dashboard</h2>
      <span className="t-mute">{h.assessed_utc ? `Health assessed ${utc(h.assessed_utc)}` : "Health assessment time unavailable"}</span>
    </div>
    <div className="fleet-status-grid">
      <Section title="Engine condition">
        <div className="fleet-condition">
          <ArcGauge value={chi} label="health / 100" colour={chi == null ? "var(--ink-mute)" : INK[band]} size={180} />
          <div className="fleet-condition-facts">
            <Status level={chi == null ? "standby" : band} text={chi == null ? "Not assessed" : words(h.band) || "Assessed"} />
            <span className="t-dim">{chi == null ? "Run the engine to assess condition." : `Last assessed health ${(chi * 100).toFixed(1)}%`}</span>
            <span className="t-label">Engine hours</span>
            <strong className="t-num">{hours(number(h.engine_hours))}</strong>
          </div>
        </div>
        <p className="fleet-chart-note">Saved engine assessment. Flight release is shown under Airworthiness.</p>
      </Section>
      <Section title="Subsystem condition" right={<span className="t-mute">Health / 100</span>}>
        <div className="fleet-subsystems">
          {[["thermal", "Thermal"], ["mechanical", "Mechanical"], ["combustion", "Combustion"], ["electrical", "Electrical"]].map(([key, label]) => {
            const value = fraction(h.subsystems?.[key]);
            return <div key={key} className="fleet-subsystem">
              <div className="fleet-chart-label"><span>{label}</span><b className="t-num">{value == null ? "Not assessed" : `${(value * 100).toFixed(1)}%`}</b></div>
              <div className="fleet-meter" role="img" aria-label={`${label} health ${value == null ? "not assessed" : `${(value * 100).toFixed(1)} percent`}`}>
                {value != null && <span style={{ width: `${value * 100}%` }} />}
              </div>
            </div>;
          })}
        </div>
        <p className="fleet-chart-note">Each bar is an independent health index. These are not shares of a total.</p>
      </Section>
      <Section title="Maintenance outlook">
        <MaintenanceBar label="Next inspection" remaining={toInspection} total={period}
          used={since != null && since >= 0 && toInspection != null ? since : null} />
        <MaintenanceBar label="Before overhaul" remaining={remaining} total={total} used={tboUsed} allowance />
        <p className="fleet-chart-note">Bars show the recorded allowance consumed. Overhaul may also become due at its calendar limit.</p>
      </Section>
      <Section title="Recorded activity" right={<span className="t-mute">Completed runs</span>}>
        <div className="fleet-activity" role="img" aria-label={activity.map((x) => `${x.label}: ${x.count ?? "not recorded"}`).join(", ")}>
          {activity.map((x, i) => <div className="fleet-activity-column" key={x.label}>
            <b className="t-num">{x.count ?? "—"}</b>
            <div className="fleet-activity-track"><div style={{ height: `${(x.count ?? 0) / scale * 100}%`, background: i ? "var(--phys)" : "var(--data)" }} /></div>
            <span>{x.label}</span>
          </div>)}
        </div>
        <p className="fleet-chart-note">Aircraft log totals. Bar height compares counts, not flight duration.</p>
      </Section>
    </div>
  </div>;
}

function MaintenanceBar({ label, remaining, total, used, allowance = false }: {
  label: string; remaining: number | null; total: number | null; used: number | null; allowance?: boolean;
}) {
  const due = remaining != null && remaining <= 0;
  const near = remaining != null && remaining > 0 && remaining < 10;
  const chartable = used != null && total != null && total > 0;
  const width = chartable ? Math.max(0, Math.min(100, used / total * 100)) : null;
  const text = remaining == null ? "Not recorded" : due
    ? remaining < 0 ? `${hours(Math.abs(remaining))} overdue` : "Due now"
    : `${hours(remaining)} remaining`;
  return <div className="fleet-maintenance">
    <div className="fleet-chart-label"><span>{label}</span>
      <Status level={remaining == null ? "standby" : due || near ? "caution" : "normal"} text={text} bold={false} />
    </div>
    <div className="fleet-meter" role="img" aria-label={`${label}: ${text}${chartable ? `, ${hours(used)} used of ${hours(total)}` : ", progress unavailable"}`}>
      {width != null && <span style={{ width: `${width}%`, background: due || near ? "var(--alert-caut)" : "var(--data)" }} />}
    </div>
    <div className="fleet-chart-label t-mute"><span>{chartable ? `${hours(used)} ${allowance ? "allowance consumed" : "used"}` : "Progress unavailable"}</span><span>{total != null && total > 0 ? `${hours(total)} interval` : "Interval unknown"}</span></div>
  </div>;
}
