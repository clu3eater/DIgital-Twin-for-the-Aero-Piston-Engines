import { useEffect, useRef, useState, type ReactNode } from "react";
import { type Board, opsGet, opsPost } from "../../lib/ops";
import { Button, Drawer, Empty, Field, Result, utc } from "../../ui/kit";
import { Status, verdictLevel, words } from "../../ui/status";
import "./mission-planning.css";

const percent = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1 ? `${Math.round(v * 100)} / 100` : "Unavailable";
const numeric = (v: unknown) => typeof v === "number" && Number.isFinite(v);

function Steps({ current }: { current: number }) {
  return <ol className="planning-steps" aria-label="Mission planning progress">
    {["Define mission", "Review profile", "Select aircraft", "Approve assignment"].map((label, i) =>
      <li key={label} aria-current={i === current ? "step" : undefined} className={i < current ? "is-complete" : ""}>
        <span>{i + 1}</span>{label}
      </li>)}
  </ol>;
}

function Profile({ m, board }: { m: any; board: Board }) {
  return <section className="planning-summary" aria-label="Mission profile summary">
    <div><span className="t-label">Task</span><b>{board.mission_types[m.type]?.label ?? words(m.type)}</b></div>
    <div><span className="t-label">Planned endurance</span><strong>{m.duration_h} h</strong></div>
    <div><span className="t-label">Cruise altitude</span><strong>{Number(m.altitude_ft).toLocaleString()} ft</strong></div>
    <div><span className="t-label">Conditions</span><b>{words(m.environment)}</b></div>
    <div><span className="t-label">Task cruise throttle</span><b>{m.throttle_pct ?? board.mission_types[m.type]?.throttle_pct ?? 70}%</b></div>
  </section>;
}

export function PlanDrawer({ board, onClose, onPlanned }: { board: Board; onClose: () => void; onPlanned: (m: any) => void }) {
  const first = Object.keys(board.mission_types)[0] ?? "";
  const defaults = board.mission_types[first] ?? {};
  const [plan, setPlan] = useState<any>({ type: first, name: "", area: "", launch_utc: "", priority: "ROUTINE", notes: "",
    duration_h: defaults.duration_h ?? "", altitude_ft: defaults.altitude_ft ?? "", environment: defaults.environment ?? "STANDARD" });
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pending = useRef(false);
  const set = (k: string, v: any) => { setPlan((p: any) => ({ ...p, [k]: v })); setErr(null); };
  const valid = first && plan.duration_h !== "" && Number.isFinite(Number(plan.duration_h)) && Number(plan.duration_h) >= .25 && Number(plan.duration_h) <= 40
    && plan.altitude_ft !== "" && Number.isFinite(Number(plan.altitude_ft)) && Number(plan.altitude_ft) >= 1000 && Number(plan.altitude_ft) <= 25000;
  const profile = { ...plan, name: plan.name.trim() || board.mission_types[plan.type]?.label, duration_h: Number(plan.duration_h), altitude_ft: Number(plan.altitude_ft) };
  const submit = async () => {
    if (!valid || pending.current) return;
    pending.current = true; setBusy(true); setErr(null);
    try { onPlanned(await opsPost("/api/ops/missions", profile)); }
    catch (e: any) { setErr(e.message); }
    finally { pending.current = false; setBusy(false); }
  };
  return <Drawer open title="Plan a mission" sub="Define the task before choosing an aircraft and its installed engine."
    onClose={() => { if (!busy) onClose(); }} footer={<>
      <Button kind="quiet" disabled={busy} onClick={() => review ? setReview(false) : onClose()}>{review ? "Edit profile" : "Cancel"}</Button>
      <Button kind="primary" disabled={!valid || busy} onClick={() => review ? submit() : setReview(true)}>
        {busy ? "Saving mission…" : review ? "Save and compare aircraft" : "Review mission"}</Button>
    </>}>
    <Steps current={review ? 1 : 0} />
    {review ? <>
      <h3 className="planning-title">{profile.name}</h3>
      <Profile m={profile} board={board} />
      <dl className="dl"><dt>Priority</dt><dd>{words(plan.priority)}</dd><dt>Area / route brief</dt><dd>{plan.area || "Not provided"}</dd>
        <dt>Launch brief (UTC)</dt><dd>{plan.launch_utc || "Not specified"}</dd><dt>Crew notes</dt><dd>{plan.notes || "None"}</dd></dl>
      <div className="planning-note">Saving creates a planned mission. Aircraft assignment and approval happen next. It does not start the engine or authorise take-off.</div>
    </> : <>
      <Field label="Mission task" hint="Task presets supply endurance, altitude and cruise throttle; you can change endurance and altitude below.">
        <select className="input" value={plan.type} onChange={e => {
          const t = board.mission_types[e.target.value];
          setPlan({ ...plan, type: e.target.value, duration_h: t.duration_h, altitude_ft: t.altitude_ft, environment: t.environment ?? "STANDARD" });
        }}>{Object.entries(board.mission_types).map(([k, t]: any) => <option value={k} key={k}>{t.label}</option>)}</select>
      </Field>
      <Field label="Mission name" hint="Leave blank to use the task name."><input className="input" value={plan.name} onChange={e => set("name", e.target.value)} /></Field>
      <div className="planning-fields">
        <Field label="Planned endurance (h)" hint="0.25–40 h. Used for aircraft suitability, not fuel planning."><input className="input" type="number" min="0.25" max="40" step="0.25" value={plan.duration_h} onChange={e => set("duration_h", e.target.value)} /></Field>
        <Field label="Cruise altitude (ft)" hint="1,000–25,000 ft."><input className="input" type="number" min="1000" max="25000" step="100" value={plan.altitude_ft} onChange={e => set("altitude_ft", e.target.value)} /></Field>
      </div>
      {!valid && <div className="planning-note" role="status">Enter an endurance of 0.25–40 h and an altitude of 1,000–25,000 ft to continue.</div>}
      <Field label="Operating conditions"><select className="input" value={plan.environment} onChange={e => set("environment", e.target.value)}>
        {board.environments.map(x => <option key={x} value={x}>{words(x)}</option>)}</select></Field>
      <Field label="Priority"><div className="segmented" role="group" aria-label="Priority">
        {["ROUTINE", "PRIORITY", "IMMEDIATE"].map(p => <button type="button" key={p} aria-pressed={plan.priority === p} onClick={() => set("priority", p)}>{words(p)}</button>)}
      </div></Field>
      <Field label="Area or route brief" hint="Briefing text only; this does not generate or validate a waypoint route."><input className="input" value={plan.area} onChange={e => set("area", e.target.value)} /></Field>
      <Field label="Planned launch brief (UTC)" hint="For crew coordination only. Launch still requires the operator's preflight checks and clearance."><input className="input" value={plan.launch_utc} placeholder="e.g. 28 Oct 0600Z" onChange={e => set("launch_utc", e.target.value)} /></Field>
      <Field label="Notes for the crew"><textarea className="input" value={plan.notes} onChange={e => set("notes", e.target.value)} /></Field>
    </>}
    <div className="planning-note"><b>Demonstration scope</b><br />Suitability uses the planned endurance. The demonstration cruise is {Math.round(board.simulated_cruise_hours * 60)} minutes of simulated engine time. Weather, fuel, payload, airspace and route feasibility are not validated by this form.</div>
    {err && <Result msg={{ ok: false, text: err }} />}
  </Drawer>;
}

export function AllotDrawer({ m, board, onClose, onDone, cancel }: { m: any; board: Board; onClose: () => void; onDone: (text: string, ok?: boolean) => void; cancel?: ReactNode }) {
  const [cands, setCands] = useState<any[] | null>(null);
  const [tail, setTail] = useState(m.tail ?? "");
  const [operator, setOperator] = useState(m.operator ?? "");
  const [note, setNote] = useState("");
  const [review, setReview] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setCands(null); setErr(null); setReview(false);
    opsGet(`/api/ops/missions/${m.id}/candidates`).then(c => { if (active) setCands(c); }).catch(e => { if (active) setErr(e.message); });
    return () => { active = false; };
  }, [m.id, refresh]);
  const selected = cands?.find(c => c.tail === tail);
  const canApprove = !!selected?.eligible && board.operators.includes(operator) && !busy;
  const approve = async () => {
    if (!canApprove || pending.current) return;
    pending.current = true; setBusy(true); setErr(null);
    try { await opsPost(`/api/ops/missions/${m.id}/approve`, { tail, operator, note }); onDone(`${m.id} approved: ${tail} allotted to ${operator}. Operator preflight and launch clearance are still required.`); }
    catch (e: any) { setErr(e.message); setReview(false); }
    finally { pending.current = false; setBusy(false); }
  };
  return <Drawer open title={`${m.status === "APPROVED" ? "Re-allot" : "Assign aircraft"} · ${m.id}`} sub={m.name}
    onClose={() => { if (!busy) onClose(); }} footer={<>
      <Button kind="quiet" disabled={busy} onClick={() => review ? setReview(false) : onClose()}>{review ? "Back to selection" : "Close"}</Button>
      <Button kind="primary" disabled={!canApprove} onClick={() => review ? approve() : setReview(true)}>{busy ? "Approving…" : review ? "Approve assignment" : "Review assignment"}</Button>
    </>}>
    <Steps current={review ? 3 : 2} />
    {!review && <Profile m={m} board={board} />}
    {review && selected ? <>
      <h3 className="planning-title">Assignment review · {tail}</h3>
      <Candidate c={selected} aircraft={board.aircraft.find(a => a.tail === tail)} />
      <dl className="dl"><dt>Operator</dt><dd>{operator}</dd><dt>Approval note</dt><dd>{note || "None"}</dd></dl>
      <Profile m={m} board={board} />
      <div className="planning-note">Approval records this aircraft and operator. The server rechecks eligibility when you approve. Maintenance release, preflight, fuel / payload checks and launch clearance remain separate.</div>
    </> : <>
      <div className="planning-section-head"><h3 className="planning-title">Compare aircraft and installed engines</h3><Button disabled={busy || !cands && !err} onClick={() => setRefresh(n => n + 1)}>Refresh assessment</Button></div>
      <p className="planning-explanation">Choose the aircraft with its installed engine. Engine changes are handled in Fleet. Ranking follows station eligibility, model verdict, then heuristic score; selection is yours.</p>
      {!cands ? <Empty>{err ? "Assessment unavailable. Refresh to try again." : "Loading mission-specific aircraft assessments…"}</Empty> : cands.length === 0 ? <Empty>No aircraft are registered.</Empty> : <>
        {!cands.some(c => c.eligible) && <div className="planning-note" role="status">No aircraft currently eligible. Resolve the listed restrictions in Fleet or close this planned mission and create a revised profile.</div>}
        <div className="planning-candidates" role="radiogroup" aria-label="Aircraft and installed engine">
          {cands.map(c => <label className={`planning-candidate ${tail === c.tail ? "is-selected" : ""}`} key={c.tail}>
            <div className="planning-candidate-choice"><input type="radio" name={`aircraft-${m.id}`} aria-label={`Select ${c.tail}`} checked={tail === c.tail} disabled={!c.eligible} onChange={() => setTail(c.tail)} />
              <b>{c.tail}</b><span className="t-dim">{c.eligible ? "Eligible under station rules" : "Unavailable"}</span></div>
            <Candidate c={c} aircraft={board.aircraft.find(a => a.tail === c.tail)} />
          </label>)}
        </div>
      </>}
      <Field label="Assign operator"><select className="input" value={operator} onChange={e => setOperator(e.target.value)}><option value="">Choose an operator</option>{board.operators.map(o => <option key={o} value={o}>{o}</option>)}</select></Field>
      {board.operators.length === 0 && <div className="planning-note">No operators available. Add an operator account in Admin before assigning this mission.</div>}
      <Field label="Approval note (optional)"><textarea className="input" value={note} onChange={e => setNote(e.target.value)} /></Field>
    </>}
    <div className="planning-note"><b>How to read the assessment</b><br />Scores are uncalibrated heuristics, not measured success probabilities. Assessments use each aircraft's last saved engine condition, planned duration, altitude and task throttle. Selected weather conditions are not an input to this ranking. “Not assessed” means unknown suitability, even if station rules allow assignment.</div>
    {err && <Result msg={{ ok: false, text: err }} />}
    {!review && cancel}
  </Drawer>;
}

function Candidate({ c, aircraft }: { c: any; aircraft?: Board["aircraft"][number] }) {
  const ass = c.assessment ?? {};
  const score = ass.success_probability;
  const scored = numeric(score) && score >= 0 && score <= 1;
  const health = c.health?.chi;
  return <div className="planning-candidate-detail">
    <div className="planning-section-head"><b>{c.engine ?? aircraft?.engine_name ?? "Engine model unavailable"}</b>
      {c.recommended && <span className="t-label">First by station ranking</span>}</div>
    <div className="t-dim">{aircraft?.twin_id ? `Engine serial ${aircraft.twin_id}` : "Engine serial unavailable"}{!c.engine_validated && " · Unvalidated engine model"}</div>
    <Status level={verdictLevel(ass.verdict ?? "NOT_ASSESSED")} text={`Model: ${words(ass.verdict ?? "NOT_ASSESSED")}`} />
    <div className="planning-score"><div className="planning-section-head"><span>Heuristic suitability score</span><b className="t-num">{percent(score)}</b></div>
      <div className="planning-score-track" role="img" aria-label={`Heuristic suitability score ${percent(score)}`}>{scored && <span style={{ width: `${score * 100}%` }} />}</div></div>
    <div className="planning-candidate-facts"><span>Saved health: {numeric(health) && health >= 0 && health <= 1 ? `${Math.round(health * 100)}%` : "Not assessed"}</span>
      <span>{ass.assessed_utc ? `Condition saved ${utc(ass.assessed_utc)}` : "No assessment time available"}</span></div>
    {c.problems?.length > 0 && <div><b>Assignment blocked</b><ul>{c.problems.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul></div>}
    {ass.reasons?.length > 0 && <div><b>Assessment reasons</b><ul>{ass.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></div>}
    {ass.recommendations?.length > 0 && <div><b>Model advice</b><ul>{ass.recommendations.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></div>}
    {ass.verdict === "NOT_ASSESSED" && <div className="planning-note">Engine suitability is unknown. A warm, loaded engine run is needed for an assessment.</div>}
  </div>;
}
