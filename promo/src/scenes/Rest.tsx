import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  Caption,
  Chip,
  Kicker,
  useEdges,
  useEnter,
  useLayout,
} from "../components/Kit";
import { DayStage, Glow, NightStage } from "../components/Atmosphere";
import {
  ACC,
  AMB,
  BORDER,
  DIM,
  FONT,
  INK,
  LAYER,
  NIGHT,
  NIGHT_DIM,
  NIGHT_INK,
  PAPER,
  RED,
  SCENES,
} from "../theme";

/* ----------------------------------------------------------- 3. title ---- */

export const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.title, 2, 14);
  const { isPortrait } = useLayout();

  // One frame of white: the turn from problem to solution happens exactly once.
  const flash = interpolate(frame, [0, 3, 22], [1, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const t = useEnter(14);
  const s = useEnter(34);

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <DayStage>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          overflow: "hidden",
          height: isPortrait ? 300 : 210,
          display: "flex",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontSize: isPortrait ? 64 : 92,
            fontWeight: 800,
            color: INK,
            textAlign: "center",
            lineHeight: 1.1,
            letterSpacing: "-0.015em",
            transform: `translateY(${interpolate(t, [0, 1], [200, 0])}px)`,
          }}
        >
          AI-Enabled Real-Time
          <br />
          <span style={{ color: ACC }}>Digital Twin</span>
        </div>
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontSize: isPortrait ? 32 : 40,
          color: DIM,
          marginTop: 18,
          textAlign: "center",
          opacity: s,
          transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
        }}
      >
        Health monitoring, fault prediction and mission reliability
        <br />
        for aero piston engines in MALE UAVs
      </div>
      <div style={{ height: 40 }} />
      <Kicker color={ACC} delay={54} size={22}>
        SMART INDIA HACKATHON 2026 · PS 26054 · DRDO
      </Kicker>
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: flash }} />
      </AbsoluteFill>
      </DayStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------- 5. architecture ---- */

const LAYERS: [string, string, string, string][] = [
  ["L0", "Engine and airframe", "FADEC · nine sensor channels · MALE UAV", LAYER.L0],
  ["L1", "Acquisition and edge", "CAN bus · sensor fusion · vibration order analysis", LAYER.L1],
  ["L2", "Physics informed modelling", "mean-value model · combustion · performance maps", LAYER.L2],
  ["L3", "AI and ML layer", "anomaly detection · RUL · failure probability", LAYER.L3],
  ["L4", "Digital twin core", "virtual engine model · real-time data ingestion", LAYER.L4],
  ["L5", "Visualization and HMI", "console · alerts · mission replay · reports", LAYER.L5],
];

export const Architecture: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.architecture);
  const { isPortrait } = useLayout();

  // A pulse travels bottom to top once the stack is built: data moving up.
  const pulse = interpolate(frame, [250, 390], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rowH = isPortrait ? 112 : 94;
  const w = isPortrait ? 940 : 1480;

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <DayStage>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 110 }}>
        <Kicker color={DIM} delay={4} size={21}>
          A SCALABLE, MODULAR DIGITAL TWIN ARCHITECTURE
        </Kicker>
        <div style={{ height: 34 }} />
        <div style={{ position: "relative" }}>
          {/* Bottom row enters first: the stack is read from L0 upward. */}
          {[...LAYERS].reverse().map(([tag, name, sub, colour], ri) => {
            const idx = LAYERS.length - 1 - ri; // 5..0 top to bottom
            const e = useEnter(18 + (LAYERS.length - 1 - idx) * 26);
            // Pulse position runs 0 (L0) to 1 (L5).
            const at = idx / (LAYERS.length - 1);
            const lit = Math.max(0, 1 - Math.abs(pulse - at) * 5);
            return (
              <div
                key={tag}
                style={{
                  width: w,
                  height: rowH,
                  marginBottom: 10,
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  background: "#FFFFFF",
                  border: `2px solid ${colour}${lit > 0.05 ? "AA" : "40"}`,
                  borderRadius: 16,
                  padding: "0 26px",
                  opacity: e,
                  transform: `translateY(${interpolate(e, [0, 1], [34, 0])}px)`,
                  boxShadow: `0 ${8 + lit * 22}px ${26 + lit * 30}px ${colour}${lit > 0.05 ? "33" : "12"}`,
                }}
              >
                <div
                  style={{
                    width: 66,
                    height: 52,
                    borderRadius: 10,
                    background: colour,
                    color: "#fff",
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: 26,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {tag}
                </div>
                <div style={{ minWidth: isPortrait ? 300 : 380 }}>
                  <div style={{ fontFamily: FONT, fontSize: 30, fontWeight: 700, color: colour }}>
                    {name}
                  </div>
                </div>
                <div style={{ fontFamily: FONT, fontSize: 23, color: DIM }}>{sub}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <Caption text="Six layers. Data enters at the engine and moves upward — acquisition, physics, AI, the twin, the operator." />
      </DayStage>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------- 6. product ---- */

/** The real drawings from docs/diagrams, pushed into slowly. */
const DIAGRAMS: [string, string][] = [
  ["architecture", "The full system, end to end"],
  ["flow", "A CAN frame becomes a maintenance action"],
  ["stack", "Every framework, protocol and standard"],
  ["problem", "Nine parameters, eight fault modes"],
];

export const Product: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.product);
  const { isPortrait } = useLayout();
  const per = Math.floor(SCENES.product / DIAGRAMS.length); // 120f each
  const idx = Math.min(DIAGRAMS.length - 1, Math.floor(frame / per));
  const local = frame - idx * per;
  const [name, label] = DIAGRAMS[idx];

  // Cross-fade at the seam, and a slow push in across each hold.
  const fade = interpolate(local, [0, 12, per - 12, per], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const zoom = interpolate(local, [0, per], [1.0, 1.05]);

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <NightStage accent={LAYER.L4} grid={false}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: isPortrait ? "94%" : "82%",
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid #2A3A4A",
            boxShadow: "0 40px 120px #0006",
            opacity: fade,
            transform: `scale(${zoom})`,
            background: "#fff",
          }}
        >
          <Img src={staticFile(`diagrams/${name}.png`)} style={{ width: "100%", display: "block" }} />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: isPortrait ? 180 : 92,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 34,
          fontWeight: 700,
          color: NIGHT_INK,
          opacity: fade,
        }}
      >
        {label}
      </div>
      <Caption dark text="Which fault. How severe. How long you have. And whether it survives the next sortie." />
      </NightStage>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- 7. timeline ---- */

const STAGES: [string, string, string][] = [
  ["Engine as-new", "no measurable residual", LAYER.L1],
  ["Wear accumulates", "residuals begin to drift", LAYER.L1],
  ["Health index falls", "trend detected, still serviceable", LAYER.L2],
  ["Fault begins", "identified by class and severity", AMB],
  ["Advisory issued", "action, deadline, evidence", LAYER.L3],
  ["Failure avoided", "serviced on the ground", ACC],
];

export const Timeline: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.timeline);
  const { isPortrait } = useLayout();

  // The marker runs the timeline, then stops dead on the advisory.
  const run = interpolate(frame, [40, 190], [0, 4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const freeze = useEnter(200);
  const cw = isPortrait ? 300 : 268;
  const gap = 18;

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <DayStage accent={ACC}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 90 }}>
        <Kicker color={DIM} delay={4} size={21}>
          WEAR RAISES RISK — SO THE FAILURE IS PREDICTABLE
        </Kicker>
        <div style={{ height: 44 }} />
        <div style={{ display: "flex", gap, position: "relative" }}>
          {STAGES.map(([a, b, c], i) => {
            const on = run >= i - 0.15;
            const isAdvisory = i === 4;
            return (
              <div
                key={a}
                style={{
                  width: cw,
                  opacity: on ? 1 : 0.24,
                  filter:
                    freeze > 0.4 && !isAdvisory ? "grayscale(0.85)" : "none",
                  transform: `scale(${isAdvisory && freeze > 0.4 ? 1 + freeze * 0.06 : 1})`,
                }}
              >
                <Chip
                  label={a}
                  sub={b}
                  color={c}
                  delay={30 + i * 26}
                  height={150}
                  size={27}
                />
              </div>
            );
          })}
          {/* The axis under the whole run. */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: -30,
              height: 5,
              background: "#C3D0DC",
              borderRadius: 3,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: -30,
              height: 5,
              width: `${Math.min(1, run / 5) * 100}%`,
              background: ACC,
              borderRadius: 3,
            }}
          />
        </div>

        <div
          style={{
            marginTop: 96,
            opacity: freeze,
            transform: `scale(${interpolate(freeze, [0, 1], [0.92, 1])})`,
            fontFamily: FONT,
            fontSize: isPortrait ? 48 : 62,
            fontWeight: 800,
            color: ACC,
            textAlign: "center",
          }}
        >
          Hours of warning, not seconds.
        </div>
      </AbsoluteFill>
      <Caption text="The advisory arrives while the engine is still serviceable and the aircraft is still on the ground." />
      </DayStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- 8. close ---- */

export const Close: React.FC = () => {
  const op = useEdges(SCENES.close, 14, 30);
  const { isPortrait } = useLayout();
  const a = useEnter(10);
  const b = useEnter(70);
  const c = useEnter(120);

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <NightStage accent={ACC}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: isPortrait ? 62 : 88,
          fontWeight: 800,
          color: NIGHT_INK,
          textAlign: "center",
          lineHeight: 1.15,
          opacity: a,
          transform: `translateY(${interpolate(a, [0, 1], [26, 0])}px)`,
        }}
      >
        Predict the failure.
        <br />
        <span style={{ color: ACC }}>Save the mission.</span>
      </div>
      <div
        style={{
          marginTop: 44,
          display: "flex",
          gap: 18,
          opacity: b,
          transform: `translateY(${interpolate(b, [0, 1], [16, 0])}px)`,
          flexDirection: isPortrait ? "column" : "row",
          alignItems: "center",
        }}
      >
        {["Indigenous", "Open source", "Engine-agnostic"].map((t) => (
          <div
            key={t}
            style={{
              border: `2px solid ${ACC}66`,
              color: ACC,
              borderRadius: 999,
              padding: "10px 28px",
              fontFamily: FONT,
              fontSize: 27,
              fontWeight: 600,
            }}
          >
            {t}
          </div>
        ))}
      </div>
      <div style={{ height: 56 }} />
      <div style={{ opacity: c }}>
        <Kicker color={NIGHT_DIM} delay={120} size={22}>
          SIH 2026 · PS 26054 · DRDO, MINISTRY OF DEFENCE
        </Kicker>
      </div>
      </AbsoluteFill>
      </NightStage>
    </AbsoluteFill>
  );
};
