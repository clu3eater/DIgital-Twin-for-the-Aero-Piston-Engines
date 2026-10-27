import { AssessmentNote } from "../../components/Core";
import { ArcGauge } from "../../components/Widgets";
import { Section } from "../../ui/kit";
import { INK, Status, bandLevel, healthLevel, words } from "../../ui/status";
import "./health-summary.css";

const systems = [
  { key: "thermal", label: "Thermal", note: "Temperature condition", path: "M10 5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0V5M12 8v9" },
  { key: "mechanical", label: "Mechanical", note: "Lubrication and vibration", path: "M3 12h3l2-6 4 12 3-12 2 6h4" },
  { key: "combustion", label: "Combustion", note: "Combustion condition", path: "M13 3c1 5-5 6-4 10 1-1 3-2 3-4 5 3 6 6 4 9-3 5-11 2-10-3 0-5 5-6 7-12Z" },
  { key: "electrical", label: "Electrical", note: "Electrical system condition", path: "m14 2-9 12h6l-1 8 9-12h-6l1-8Z" },
];
const fraction = (v: unknown): number | null => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null;

export function HealthSummary({ chi, h, instruction }: { chi: number | null; h: any; instruction: string }) {
  const value = fraction(chi);
  const level = value == null ? "standby" : bandLevel(h.band);
  return <div className="health-visual-summary">
    <Section title="Engine condition">
      <div className="health-visual-headline">
        <ArcGauge value={value} label="health / 100" size={200} colour={INK[level]} />
        <div className="health-visual-verdict">
          <Status level={level} size={22} text={value == null ? "Not assessed yet" : words(h.band) || "Assessed"} />
          <p>{value == null ? "Condition is assessed when the engine is warm, loaded and steady." : instruction || "Review the system condition below."}</p>
          <AssessmentNote a={h.assessment} />
          <span className="t-mute">Engine condition index; not a mission success probability or flight release.</span>
        </div>
      </div>
    </Section>
    <div className="health-system-cards" aria-label="Health by system">
      {systems.map(system => {
        // Withhold stale subsystem figures until an overall assessment exists.
        const score = value == null ? null : fraction(h[system.key]);
        const status = score == null ? "standby" : healthLevel(score) ?? "normal";
        return <section className="card health-system-card" key={system.key} aria-label={`${system.label} condition`}>
          <div className="health-system-title"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d={system.path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg><b>{system.label}</b></div>
          <div className="health-system-value t-num">{score == null ? "—" : (score * 100).toFixed(1)}{score != null && <span>%</span>}</div>
          <div className="health-system-track" role="img" aria-label={`${system.label} health ${score == null ? "not assessed" : `${(score * 100).toFixed(1)} percent`}`}>
            {score != null && <span style={{ width: `${score * 100}%`, background: INK[status] }} />}
          </div>
          <Status level={status} text={score == null ? "Not assessed" : status === "normal" ? "Within health band" : status === "caution" ? "Needs attention" : "Low health"} bold={false} />
          <span className="t-mute">{system.note}</span>
        </section>;
      })}
    </div>
  </div>;
}
