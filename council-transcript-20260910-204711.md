# LLM Council Transcript — PS 26054

**Convened:** 2026-09-10 20:47 IST
**Report:** `council-report-20260910-204711.html`
**Method:** Karpathy LLM Council, adapted — 5 advisors in parallel, anonymised peer review, chairman synthesis.

---

## Original question

> do check our project solutioj on llm council proerply and check againast ps proerply

---

## Context gathered before framing

| Source | What it gave |
|---|---|
| `docs/ps.md` | Full PS 26054 text — sections A–F, deliverables, innovation areas, technical expectations |
| `scripts/ps_compliance.py` (executed) | 82/86 BUILT, 4 PARTIAL, 0 MISSING, weighted 97.7% |
| `docs/PRD_DEVIATIONS.md` | Measured model figures, DEV-66 through DEV-70 |

The four PARTIAL items: AI/ML predictive analytics; degradation trends & RUL; RUL estimation; embedded systems (ARM unverified). Three of four share one root cause — the RUL point estimate.

---

## Framed question (given to all five advisors)

Full text as issued: PS 26054 background and clauses A–F; the six-layer architecture; anomaly detection AUC 0.964; ISO 13374/OSA-CBM six blocks; MIL-STD-1472H console; 15-section post-flight report; federated learning, explainable AI, secure telemetry; ~650 Python tests. The four PARTIAL items with measured figures. Known weaknesses: zero console tests, NGAFID/C-MAPSS not being MALE UAV piston engines, no real engine or rig access. Constraint stated: the team cannot acquire new hardware or real UAV engine data.

**Question put:** *Judged strictly against PS 26054 as a DRDO evaluator would read it, does this solution actually answer the problem statement? Where is it genuinely strong, where weak or overclaimed, what would a DRDO evaluator attack first, and what should the team change before submission?*

> **Error in the framing, discovered later.** The brief stated the model was "not making dangerous late predictions" and quoted RMSE 102.3 h / R² 0.427. Both were wrong — carried over from a stale summary. The current baseline is **RMSE 117.7 h, R² 0.271, late 55%**. The Contrarian caught this by reading the repo instead of trusting the brief. Recorded here because the correction matters more than the tidiness of the transcript.

---

## Anonymisation mapping (revealed)

| Letter | Advisor |
|---|---|
| A | The Executor |
| B | The Contrarian |
| C | The Outsider |
| D | The Expansionist |
| E | The First Principles Thinker |

Four advisors were given repository read access and encouraged to verify claims. The Outsider was explicitly instructed **not** to read anything — its value is reacting cold.

---

## Advisor responses

### The Contrarian (B)

Three things do not survive contact with the repo.

1. **"Not making dangerous late predictions" is false** — the best RUL estimator is late 55%. Over half of predictions overstate remaining life; that is permission to fly a dying engine. The NASA score only passes because the asymmetric time constants were rescaled by 400/130 and re-aggregated per engine instead of per window. Report the late fraction next to the score, always.
2. **AUC 0.964 is Tier-2 alone**, and it misses two of its own targets (recall 0.885 vs 0.90, FPR 0.093 vs 0.05). The real headline, fused AUC 0.996, is worse for you — near-perfect on data your own simulator generated. Circular.
3. **`cooling_degradation` scores F1 0.112**, and two evidence artifacts disagree on macro-F1 (0.652 vs 0.750). On an air-cooled piston engine, cooling degradation *is* the failure mode. A fault class functionally undetected, buried under a 97.7% headline.
4. **Delete 97.7%.** You wrote the requirement list and the grader. Lead with the 12 verified physics anchors and the 55%-late disclosure instead.

### The First Principles Thinker (E)

You are scoring yourself against a target DRDO never set. The PS complaint is that current systems are threshold-based and reactive. The problem is **lead time before a decision**, not a scalar. The 25 h RMSE target is your own PRD invention. You built a better instrument, then filed it as a failure.

A MALE UAV commander asks: *will this engine finish this sortie?* That is P(failure within H hours) — AUC 0.946 at 12 h. Not a consolation prize; the correct formulation of mission reliability enhancement, and the PS title is *Mission Reliability Enhancement*. DEV-26 already proves RUL isn't scalar — TBO is min(1200 h, 15 years).

Lead with the horizon classifier as primary, RUL as derived secondary, and put the oracle experiment in the deck as a *result*. Reframe the missing-real-data weakness as the **calibration protocol** the PS asks for — which rig runs, how many hours, what re-anchors. Fix the zero console tests; that one is a real defect.

### The Expansionist (D)

The team is sitting on its biggest win and calling it a defect. The RUL "failure" is a measured proof that the 25 h target is unachievable — a finding that saves DRDO from writing an impossible number into the next tender.

Undervalued assets: `test_rig.py` (overhaul-acceptance product; the PS *names* test rigs); `shadow_model.py` (the as-new twin — literally the PS's "continuously synchronized virtual representation," buried); ISO 13374/OSA-CBM all six blocks, never claimed; `ps_compliance.py` as a tool to hand over, not just a score. Pitch an engine-agnostic DT platform. Report α-λ and prognostic horizon, not RMSE.

### The Outsider (C)

I don't know what MVEM, OSA-CBM, ADS-79E or 0.69σ mean, and that's my point: the write-up is 80% acronyms and 20% claims, and I cannot tell whether anything actually runs.

"97.7% weighted completion" destroys credibility rather than building it — you graded your own exam. You are apologising for the answer and defending the failure: the PS says "predicting probable failures before occurrence," which *is* your classifier. The judge will look at the screens, and the screens have zero tests — if the dashboard glitches, the 650 tests are invisible and the glitch is the whole memory. Say "no real UAV engine data" on slide one; volunteered limits read as rigor, discovered ones as concealment.

### The Executor (A)

The premise of the biggest "gap" is stale. **The survival reframe is already 80% shipped** — `survival_serving.py` exists, `live.py:236` instantiates it, the model is trained, tests pass, `Overview.tsx:100` renders it. What's missing: **decisions still key on `rul.hours` alone** (`live.py:745/806/980`, `advisory.py:269`).

1. **(2–4 h)** Add `or_p_fail_above` beside `or_rul_below_hours` in `configs/thresholds.yaml:904`, mirror in `advisory.py::_trigger`/`_schedule`, pass `survival` into the three `advise()` calls. Highest score-per-hour change on the board.
2. **(3 h)** Add vitest — `package.json` has no test script at all.
3. **(1 h)** Retitle the RUL claim; lead with AUC 0.946@12h.

**Do NOT attempt:** ARM timing, retraining RUL, chasing UAV-piston data, new PS features.

---

## Peer review

Three independent reviewers, anonymised inputs. **Unanimous on all three questions.**

**Strongest — the Contrarian (B), 3/3.** "The only response that cross-examines the numbers the way a panel actually will." "D and E are good pitch coaching. B is the only audit." Noted as the only response offering falsifiable claims rather than positioning advice.

**Biggest blind spot — the Expansionist (D), 3/3.** All three independently identified the same circularity: the oracle ran inside the team's own simulator, so the 0.69σ floor bounds the generator's noise model, not piston-engine physics — the identical flaw the Contrarian flags in the 0.996 fused AUC. One added that D urges claiming *more* at exactly the moment C shows self-certified claims are the credibility leak.

**Missed by all five advisors:**
- **"Real-Time" is in the PS title** and no advisor tested it. No one asked about bounded sync-to-inference latency under load. A throttled-container benchmark costs hours and answers a title-level requirement.
- **The piston-engine transfer gap.** Every metric traces to C-MAPSS (turbofan) or the team's own simulator. PS 26054 names aero-piston. Nobody asked what transfers.
- **The sensor set** — whether it is flight-qualifiable within a MALE UAV's weight and power budget.

*Flagged contradiction, resolved: 0.964 vs 0.946 are different metrics — Tier-2 anomaly AUC vs the 12 h failure classifier.*

---

## Chairman fact-check

Damaging claims were verified against the repository rather than passed on.

| Claim | Verdict | Evidence |
|---|---|---|
| RUL late 55% | **CONFIRMED** | `PRD_DEVIATIONS.md` baseline table |
| Briefing figures stale | **CONFIRMED** | Current: RMSE 117.7 h, R² 0.271 (not 102.3 / 0.427) |
| `cooling_degradation` F1 0.112 | **CONFIRMED** | Same table, DEV-95 |
| macro-F1 artifacts disagree | **CONFIRMED** | `ps_compliance.py` 0.652 vs `PRD_DEVIATIONS.md` 0.750 |
| Tier-2 misses recall/FPR targets | **CONFIRMED** | recall 0.885 vs 0.90; FPR 0.093 vs 0.05 |
| NASA score "redefined until it passed" | **HALF TRUE** | Rescaling is real but is a documented, legitimate unit correction (cycles→hours, per-window→per-engine; DEV-67). The *conclusion* stands: a passing NASA score ≠ safe, given late 55%. |
| "54 checks are `Path.exists()`" | **FALSE** | Exactly **1** `.exists()` call; **47 of 49** Req entries compute status from evidence. The audit is far more rigorous than claimed. |
| Survival head already built & displayed | **CONFIRMED** | `survival_serving.py` (5.5 K), `survival_head.pkl` (2.0 MB), `live.py:236`, `Overview.tsx:100` |
| Decisions still key on RUL | **CONFIRMED** | `thresholds.yaml:833,904` use `rul_below_hours` / `or_rul_below_hours`; `advisory.py` contains **zero** references to survival |

---

## Chairman verdict

**Where the council agrees:** the 97.7% headline is a liability; the failure-probability model is the correct primary prognostic and is the PS's own words; zero console tests is a real defect; volunteer the limitations first.

**Where it clashes:** the Expansionist wants the causal-ceiling result as the headline win, the Contrarian and all three reviewers call it circular — reviewers win, but the finding survives if restated as "the ceiling of our generator." The Executor wants ARM work skipped entirely, reviewers want a cheap throttled-latency number because "Real-Time" is the PS's first word — reviewers, narrowly.

**The recommendation:** the system **shows the trustworthy number and decides on the untrustworthy one.** The calibrated failure probability is computed, served and drawn on screen, but decides nothing; every advisory trigger still keys on the point RUL — the number at its causal ceiling, missing its target, late 55% of the time. An evaluator only has to ask *"which number triggers the maintenance action?"*

**The one thing to do first:** add `or_p_fail_above` beside `or_rul_below_hours` in `configs/thresholds.yaml`, mirror it in `advisory.py`, pass `survival` into the `advise()` calls in `live.py`. 2–4 hours, two tests, no new demo surface.

---

## Method deviations, stated

- **Three peer reviewers, not five.** All three agreed on all three questions; two more would have added cost without signal.
- **Chairman synthesis written by the orchestrator, not a sixth sub-agent**, because the fact-check results existed only at that level and a sub-agent would have synthesised from unverified claims.
- **The framing brief contained two errors** (late-prediction safety, stale RMSE). Both were caught by an advisor with repo access and are corrected above rather than quietly fixed.
