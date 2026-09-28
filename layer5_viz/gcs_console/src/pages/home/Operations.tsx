/* OPERATIONS -- the commander's home (docs/UX_REDESIGN.md section 6).
 *
 * A commander answers three questions: what can fly, what must be flown, and
 * who flies it on which aircraft. The page is those three in that order.
 *
 *   Readiness    one tile per aircraft: its status, the longest mission it
 *                may take, its health, and what it is doing.
 *   Mission board one column per stage, the way Maven lays out a targeting
 *                workflow: Planned, Approved, In progress, Debrief, Done. A
 *                mission is where its column says it is; nothing else to read.
 *   Drawers      planning and allotment open beside the board, never over the
 *                engine strip. Allotment ranks every aircraft by the twin's
 *                predicted success FOR THIS MISSION and says why any aircraft
 *                may not be chosen, so a refusal is never a surprise.
 *
 * The rules (serviceable, released, not already allotted, inside its
 * limitations, not NO-GO) are the API's; this page shows them.
 */

import { useEffect, useState } from "react";

import { type Aircraft, type Board, type Focus, opsGet, opsPost, useOpsBoard } from "../../lib/ops";
import {
  Button, ConfirmButton, Drawer, Empty, Field, Result, Workspace, utc,
} from "../../ui/kit";
import {
  Status, aircraftLevel, bandLevel, missionLevel, verdictLevel, words,
} from "../../ui/status";

const COLUMNS: { id: string; label: string; has: string[] }[] = [
  { id: "planned", label: "Planned", has: ["PLANNED"] },
  { id: "approved", label: "Approved", has: ["APPROVED"] },
  { id: "flying", label: "In progress", has: ["PREFLIGHT", "ENGINE_RUNNING", "AIRBORNE", "RTB", "ABORTING"] },
  { id: "debrief", label: "Debrief", has: ["AWAITING_DEBRIEF"] },
  { id: "done", label: "Done", has: ["COMPLETED", "ABORTED", "CANCELLED"] },
];
const CANCELLABLE = ["PLANNED", "APPROVED", "PREFLIGHT"];
const pct0 = (v: number | null | undefined) => (v == null ? "—" : `${(v * 100).toFixed(0)} %`);

type DrawerState = null | { kind: "plan" } | { kind: "allot"; id: string } | { kind: "mission"; id: string };

export function OperationsHome(props: { go: (ws: string) => void; focus?: Focus | null }) {
  const { board, error, reload } = useOpsBoard();
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // A task in "Waiting on you" opens the mission it is about.
  useEffect(() => {
    if (!props.focus?.mission || !board) return;
    const m = board.missions.find((x) => x.id === props.focus?.mission);
    if (m) setDrawer({ kind: m.status === "PLANNED" ? "allot" : "mission", id: m.id });
  }, [props.focus?.n, board === null]);

  if (!board) return <Workspace title="Operations"><Empty>{error ?? "Loading the squadron board…"}</Empty></Workspace>;

  const ready = board.aircraft.filter((a) => a.status === "SERVICEABLE").length;
  const open = board.missions.filter((m) => !["COMPLETED", "CANCELLED", "ABORTED"].includes(m.status));
  const byId = (id: string) => board.missions.find((m) => m.id === id);
  const done = (text: string, ok = true, next: DrawerState = null) => {
    setMsg({ ok, text }); if (ok) setDrawer(next); reload();
  };

  return (
    <Workspace title="Operations"
               sub={`${board.unit} · ${ready} of ${board.aircraft.length} aircraft ready · ${open.length} mission${open.length === 1 ? "" : "s"} open`}
               actions={<Button kind="primary" onClick={() => { setMsg(null); setDrawer({ kind: "plan" }); }}>
                 Plan mission</Button>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Result msg={msg} />

        <div>
          <div className="t-section" style={{ marginBottom: 10 }}>Readiness</div>
          <div style={{ display: "grid", gap: 12,
                        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {board.aircraft.map((a) => <ReadinessTile key={a.tail} a={a} />)}
          </div>
        </div>

        <div>
          <div className="t-section" style={{ marginBottom: 10 }}>Missions</div>
          <div className="board">
            {COLUMNS.map((c) => {
              const all = board.missions.filter((m) => c.has.includes(m.status));
              const items = c.id === "done" ? all.slice(0, 6) : all;
              const more = all.length - items.length;
              return (
                <div key={c.id} className="board-col">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span className="t-label">{c.label}</span>
                    <span className="t-num t-dim">{all.length}</span>
                  </div>
                  {items.length === 0 && <span className="t-mute">None</span>}
                  {items.map((m) => (
                    <MissionCard key={m.id} m={m} board={board}
                                 onOpen={() => { setMsg(null);
                                   setDrawer({ kind: m.status === "PLANNED" ? "allot" : "mission", id: m.id }); }} />
                  ))}
                  {more > 0 && <span className="t-mute">and {more} earlier</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {drawer?.kind === "plan" && (
        <PlanDrawer board={board} onClose={() => setDrawer(null)}
                    onPlanned={(m) => done(`${m.id} planned. Allot an aircraft and operator.`, true,
                                           { kind: "allot", id: m.id })} />
      )}
      {drawer?.kind === "allot" && byId(drawer.id) && (
        <AllotDrawer m={byId(drawer.id)} board={board} onClose={() => setDrawer(null)} onDone={done} />
      )}
      {drawer?.kind === "mission" && byId(drawer.id) && (
        <MissionDrawer m={byId(drawer.id)} board={board} onClose={() => setDrawer(null)} onDone={done}
                       onReallot={() => setDrawer({ kind: "allot", id: drawer.id })}
                       onLive={() => { setDrawer(null); props.go("live"); }} />
      )}
    </Workspace>
  );
}

// ------------------------------------------------------------------ pieces

function ReadinessTile({ a }: { a: Aircraft }) {
  const h = a.health ?? {};
  const lim = a.limitations ?? {};
  const doing = a.mission ? `${a.mission.id} · ${words(a.mission.status)}`
    : a.grounding.length ? a.grounding[0]
    : a.status === "SERVICEABLE" ? (a.released ? "Released, ready" : "Awaiting release")
    : words(a.status_detail);
  return (
    <div className="card" style={{ padding: "14px 16px" }}>
      <b style={{ fontSize: 20, whiteSpace: "nowrap" }}>{a.tail}</b>
      <div style={{ marginTop: 4 }}><Status level={aircraftLevel(a.status)} text={words(a.status)} /></div>
      <div className="t-dim" style={{ marginTop: 6, minHeight: 22, overflow: "hidden",
                                       textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={doing}>
        {doing}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 8, flexWrap: "wrap" }}>
        <span>
          <span className="t-mute">Health </span>
          {h.chi == null ? <span className="t-mute">not assessed</span>
            : bandLevel(h.band) === "normal" ? pct0(h.chi)
            : <Status level={bandLevel(h.band)} text={pct0(h.chi)} bold={false} />}
        </span>
        <span>
          <span className="t-mute">Longest </span>
          {lim.max_mission_hours != null ? `${lim.max_mission_hours} h` : "no limit"}
        </span>
      </div>
    </div>
  );
}

function MissionCard(props: { m: any; board: Board; onOpen: () => void }) {
  const { m, board } = props;
  const v = m.assessment?.verdict;
  return (
    <button className="board-card" onClick={props.onOpen}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
        <b>{m.id}</b>
        {m.priority && m.priority !== "ROUTINE" && <span className="t-label">{words(m.priority)}</span>}
      </div>
      <div style={{ marginTop: 2 }}>{m.name}</div>
      <div className="t-dim" style={{ marginTop: 4 }}>
        {m.duration_h} h · {Number(m.altitude_ft).toLocaleString()} ft
        {m.status === "PLANNED" ? ` · ${board.mission_types[m.type]?.label ?? words(m.type)}` : ""}
      </div>
      {m.tail && <div style={{ marginTop: 4 }}>{m.tail} · {m.operator}</div>}
      {["PREFLIGHT", "ENGINE_RUNNING", "AIRBORNE", "RTB", "ABORTING"].includes(m.status) && (
        <div style={{ marginTop: 6 }}><Status level="advisory" text={words(m.status)} bold={false} /></div>
      )}
      {m.status === "APPROVED" && v && (
        <div style={{ marginTop: 6 }}>
          <Status level={verdictLevel(v)} bold={false}
                  text={`Twin ${words(v).toLowerCase()}${m.assessment?.success_probability != null
                    ? ` ${pct0(m.assessment.success_probability)}` : ""}`} />
        </div>
      )}
      {["COMPLETED", "ABORTED", "CANCELLED"].includes(m.status) && (
        <div className="t-mute" style={{ marginTop: 4 }}>{words(m.outcome ?? m.status)}</div>
      )}
    </button>
  );
}

// ------------------------------------------------------------------ drawers

function PlanDrawer(props: { board: Board; onClose: () => void; onPlanned: (m: any) => void }) {
  const { board } = props;
  const first = Object.keys(board.mission_types)[0] ?? "";
  const [plan, setPlan] = useState<any>({ type: first, name: "", area: "", launch_utc: "",
                                          priority: "ROUTINE", notes: "" });
  const [err, setErr] = useState<string | null>(null);
  const t = board.mission_types[plan.type] ?? {};
  const set = (k: string, v: any) => setPlan({ ...plan, [k]: v });

  const submit = async () => {
    setErr(null);
    try { props.onPlanned(await opsPost("/api/ops/missions", plan)); }
    catch (e: any) { setErr(e.message); }
  };

  return (
    <Drawer open title="Plan a mission" onClose={props.onClose}
            sub={`Reliability is assessed for the planned endurance; the demonstration flies a ${Math.round(board.simulated_cruise_hours * 60)}-minute cruise.`}
            footer={<>
              <Button kind="quiet" onClick={props.onClose}>Cancel</Button>
              <Button kind="primary" onClick={submit}>Plan mission</Button>
            </>}>
      <Field label="Task">
        <select className="input" value={plan.type}
                onChange={(e) => setPlan({ ...plan, type: e.target.value, duration_h: undefined,
                                           altitude_ft: undefined, environment: undefined })}>
          {Object.entries(board.mission_types).map(([k, v]: any) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </Field>
      <Field label="Name">
        <input className="input" value={plan.name} placeholder={t.label} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Endurance (h)">
          <input className="input" type="number" min={0.25} max={40} step={0.5}
                 value={plan.duration_h ?? t.duration_h ?? ""} onChange={(e) => set("duration_h", Number(e.target.value))} />
        </Field>
        <Field label="Altitude (ft)">
          <input className="input" type="number" min={1000} max={25000} step={500}
                 value={plan.altitude_ft ?? t.altitude_ft ?? ""} onChange={(e) => set("altitude_ft", Number(e.target.value))} />
        </Field>
        <Field label="Conditions">
          <select className="input" value={plan.environment ?? t.environment ?? "STANDARD"}
                  onChange={(e) => set("environment", e.target.value)}>
            {board.environments.map((x) => <option key={x} value={x}>{words(x)}</option>)}
          </select>
        </Field>
        {/* Its own full row: three choices do not fit half the drawer, and the
            third was cut to "Immedi". */}
        <div style={{ gridColumn: "1 / -1" }}>
        <Field label="Priority">
          <div className="segmented" role="group" aria-label="Priority">
            {["ROUTINE", "PRIORITY", "IMMEDIATE"].map((p) => (
              <button key={p} type="button" aria-pressed={plan.priority === p}
                      onClick={() => set("priority", p)}>{words(p)}</button>
            ))}
          </div>
        </Field>
        </div>
      </div>
      <Field label="Area or route">
        <input className="input" value={plan.area} placeholder="e.g. northern border sector, 120 km"
               onChange={(e) => set("area", e.target.value)} />
      </Field>
      <Field label="Planned launch (UTC)">
        <input className="input" value={plan.launch_utc} placeholder="0600Z" style={{ maxWidth: 200 }}
               onChange={(e) => set("launch_utc", e.target.value)} />
      </Field>
      <Field label="Notes for the crew">
        <textarea className="input" value={plan.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      {err && <Result msg={{ ok: false, text: err }} />}
    </Drawer>
  );
}

function AllotDrawer(props: { m: any; board: Board; onClose: () => void;
                              onDone: (t: string, ok?: boolean) => void }) {
  const { m, board } = props;
  const [cands, setCands] = useState<any[] | null>(null);
  const [tail, setTail] = useState(m.tail ?? "");
  const [operator, setOperator] = useState(m.operator ?? board.operators[0] ?? "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    opsGet(`/api/ops/missions/${m.id}/candidates`)
      .then((c) => {
        setCands(c);
        if (!m.tail) {
          const rec = c.find((x: any) => x.recommended) ?? c.find((x: any) => x.eligible);
          if (rec) setTail(rec.tail);
        }
      })
      .catch((e) => setErr(e.message));
  }, [m.id]);

  const approve = async () => {
    setErr(null);
    try {
      await opsPost(`/api/ops/missions/${m.id}/approve`, { tail, operator, note });
      props.onDone(`${m.id} approved: ${tail} allotted to ${operator}.`);
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <Drawer open title={`${m.status === "APPROVED" ? "Re-allot" : "Allot"} ${m.id}`}
            sub={`${m.name} · ${m.duration_h} h at ${Number(m.altitude_ft).toLocaleString()} ft · ${words(m.environment)}`}
            onClose={props.onClose}
            footer={<>
              <Button kind="quiet" onClick={props.onClose}>Close</Button>
              <Button kind="primary" disabled={!tail || !operator} onClick={approve}>
                {tail ? `Approve and allot ${tail}` : "Choose an aircraft"}</Button>
            </>}>
      <div>
        <div className="t-section" style={{ marginBottom: 8 }}>Aircraft, best first</div>
        {!cands ? <Empty>The twin is assessing each aircraft for this mission…</Empty> : (
          <div role="radiogroup" aria-label="Aircraft">
            {cands.map((c) => (
              <label key={c.tail} className="check" style={{ opacity: c.eligible ? 1 : 0.6,
                                                             cursor: c.eligible ? "pointer" : "not-allowed" }}>
                <input type="radio" name={`allot-${m.id}`} disabled={!c.eligible}
                       checked={tail === c.tail} onChange={() => setTail(c.tail)} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                    <b>{c.tail}</b>
                    {c.recommended && <span className="t-label">Recommended</span>}
                    <span style={{ marginLeft: "auto" }}>
                      <Status level={verdictLevel(c.assessment.verdict)} bold={false}
                              text={`${words(c.assessment.verdict)}${c.assessment.success_probability != null
                                ? ` · ${pct0(c.assessment.success_probability)}` : ""}`} />
                    </span>
                  </span>
                  <span className="t-dim" style={{ display: "block", marginTop: 2 }}>
                    {c.problems.length ? c.problems.join("; ")
                      : `health ${pct0(c.health?.chi)}${c.assessment.verdict === "NOT_ASSESSED" ? " · not yet assessed by the twin" : ""}`}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
      <Field label="Operator">
        <select className="input" value={operator} onChange={(e) => setOperator(e.target.value)}>
          {board.operators.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Approval note (optional)">
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {err && <Result msg={{ ok: false, text: err }} />}
      {CANCELLABLE.includes(m.status) && <CancelMission m={m} onDone={props.onDone} />}
    </Drawer>
  );
}

function MissionDrawer(props: { m: any; board: Board; onClose: () => void;
                                onDone: (t: string, ok?: boolean) => void;
                                onReallot: () => void; onLive: () => void }) {
  const { m, board } = props;
  const flying = ["PREFLIGHT", "ENGINE_RUNNING", "AIRBORNE", "RTB", "ABORTING"].includes(m.status);
  const v = m.assessment?.verdict;
  const t = utc;
  return (
    <Drawer open title={`${m.id} · ${m.name}`}
            sub={<Status level={missionLevel(m.status)} text={words(m.status)} />}
            onClose={props.onClose}
            footer={<>
              <Button kind="quiet" onClick={props.onClose}>Close</Button>
              {m.status === "APPROVED" && <Button onClick={props.onReallot}>Re-allot</Button>}
              {flying && <Button kind="primary" onClick={props.onLive}>Watch live</Button>}
            </>}>
      <dl className="dl">
        <dt>Task</dt><dd>{board.mission_types[m.type]?.label ?? words(m.type)}</dd>
        <dt>Endurance</dt><dd>{m.duration_h} h at {Number(m.altitude_ft).toLocaleString()} ft · {words(m.environment)}</dd>
        <dt>Priority</dt><dd>{words(m.priority)}</dd>
        {m.area && <><dt>Area</dt><dd>{m.area}</dd></>}
        {m.launch_utc && <><dt>Launch</dt><dd>{m.launch_utc}</dd></>}
        <dt>Planned</dt><dd>{m.created_by} · {t(m.created_utc)}</dd>
        {m.tail && <><dt>Aircraft</dt><dd>{m.tail}</dd></>}
        {m.operator && <><dt>Operator</dt><dd>{m.operator}</dd></>}
        {m.approved_by && <><dt>Approved</dt><dd>{m.approved_by} · {t(m.approved_utc)}</dd></>}
        {v && <><dt>Twin verdict</dt>
          <dd><Status level={verdictLevel(v)} text={`${words(v)}${m.assessment?.success_probability != null
            ? ` · ${pct0(m.assessment.success_probability)} predicted success` : ""}`} /></dd></>}
        {m.launched_utc && <><dt>Launched</dt><dd>{t(m.launched_utc)}</dd></>}
        {m.landed_utc && <><dt>Landed</dt><dd>{t(m.landed_utc)}</dd></>}
        {m.engine_hours != null && <><dt>Engine hours</dt><dd>{Number(m.engine_hours).toFixed(2)} h</dd></>}
        {m.outcome && <><dt>Outcome</dt><dd>{words(m.outcome)}</dd></>}
        {m.debrief?.remarks && <><dt>Debrief</dt><dd>{m.debrief.remarks}</dd></>}
        {m.cancel_reason && <><dt>Cancelled</dt><dd>{m.cancelled_by}: {m.cancel_reason}</dd></>}
        {m.notes && <><dt>Notes</dt><dd>{m.notes}</dd></>}
      </dl>
      {CANCELLABLE.includes(m.status) && <CancelMission m={m} onDone={props.onDone} />}
    </Drawer>
  );
}

/** Cancelling needs a reason, and it is two presses, not a browser pop-up. */
function CancelMission({ m, onDone }: { m: any; onDone: (t: string, ok?: boolean) => void }) {
  const [reason, setReason] = useState("");
  return (
    <div style={{ marginTop: 8, paddingTop: 16, borderTop: "1px solid var(--line)",
                  display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="t-section">Cancel this mission</div>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 220px" }}>
          <Field label="Reason">
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </div>
        <ConfirmButton label="Cancel mission" confirmLabel="Confirm cancel" disabled={!reason.trim()}
                       onConfirm={async () => {
                         try {
                           await opsPost(`/api/ops/missions/${m.id}/cancel`, { reason });
                           onDone(`${m.id} cancelled.`);
                         } catch (e: any) { onDone(e.message, false); }
                       }} />
      </div>
    </div>
  );
}

