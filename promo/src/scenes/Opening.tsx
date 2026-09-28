import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Glow, NightStage } from "../components/Atmosphere";
import { EngineSchematic, SensorRing } from "../components/Engine";
import { Caption, Kicker, useEdges, useEnter, useLayout } from "../components/Kit";
import { ACC, FONT, MONO, NIGHT_DIM, NIGHT_INK, RED, SCENES } from "../theme";

/* ------------------------------------------------------- 1. cold open ---- */

/**
 * The engine draws itself, the sensors light up around it, and then one
 * cylinder starts running hot while the vibration trace below develops a
 * defect. Two things are established in eight seconds: what is being watched,
 * and that it is already going wrong.
 */

const Trace: React.FC<{ progress: number; fault: number; w: number; h: number }> =
  ({ progress, fault, w, h }) => {
    const pts: string[] = [];
    const N = 460;
    for (let i = 0; i <= N * progress; i++) {
      const t = i / N;
      const carrier = Math.sin(t * 58) * 0.5 + Math.sin(t * 23 + 1) * 0.28;
      // The defect rings once per revolution and grows after 60 % of the run.
      const grow = Math.max(0, (t - 0.6) / 0.4) * fault;
      const impulse = Math.sin(t * 340) * Math.exp(-((t * 11) % 1) * 5) * grow * 2.6;
      pts.push(`${(t * w).toFixed(1)},${(h / 2 - (carrier + impulse) * h * 0.34).toFixed(1)}`);
    }
    const colour = fault > 0.5 ? RED : fault > 0.15 ? "#C08A4A" : "#4E8FA8";
    return (
      <svg width={w} height={h} style={{ overflow: "visible" }}>
        <polyline points={pts.join(" ")} fill="none" stroke={colour} strokeWidth={2.6} />
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke={colour}
          strokeWidth={9}
          opacity={0.16}
          style={{ filter: "blur(7px)" }}
        />
      </svg>
    );
  };

export const ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.coldOpen, 10, 16);
  const { isPortrait } = useLayout();

  const drawEngine = interpolate(frame, [6, 74], [0, 1], { extrapolateRight: "clamp", extrapolateLeft: "clamp" });
  const sensors = interpolate(frame, [70, 130], [0, 1.05], { extrapolateRight: "clamp", extrapolateLeft: "clamp" });
  const heat = interpolate(frame, [140, 210], [0, 1], { extrapolateRight: "clamp", extrapolateLeft: "clamp" });
  const traceIn = interpolate(frame, [120, 196], [0, 1], { extrapolateRight: "clamp", extrapolateLeft: "clamp" });
  const flash = interpolate(frame, [206, 213, 234], [0, 0.42, 0], { extrapolateRight: "clamp", extrapolateLeft: "clamp" });

  // A slow push in: the camera closing on the engine.
  const push = interpolate(frame, [0, SCENES.coldOpen], [1.0, 1.09]);
  const line = useEnter(150);

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <NightStage accent={ACC}>
        <AbsoluteFill style={{ transform: `scale(${push})` }}>
          {/* the engine, up top */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: isPortrait ? "13%" : "12%",
              display: "flex",
              justifyContent: "center",
            }}
          >
            {/* Engine and sensor ring share one centre, or the labels land on
                the drawing instead of orbiting it. */}
            <div
              style={{
                position: "relative",
                width: isPortrait ? 780 : 900,
                height: isPortrait ? 406 : 468,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EngineSchematic
                colour="#7FD8C8"
                draw={drawEngine}
                heat={[heat, heat * 0.15, heat * 0.35, 0]}
                width={isPortrait ? 620 : 760}
              />
              {heat > 0.25 ? (
                <Glow x="30%" y="30%" size={400} colour={`${RED}55`} strength={heat * 0.8} />
              ) : null}
              <SensorRing reveal={sensors} radius={isPortrait ? 250 : 300} colour="#63C8B6" />
            </div>
          </div>
        </AbsoluteFill>

        {/* the trace, below */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: isPortrait ? "68%" : "68%",
            display: "flex",
            justifyContent: "center",
            opacity: traceIn,
          }}
        >
          <div>
            <div style={{ fontFamily: MONO, fontSize: 16, letterSpacing: "0.22em", color: NIGHT_DIM, marginBottom: 8 }}>
              VIBRATION SIGNATURE · BEARING RACE
            </div>
            <Trace progress={traceIn} fault={heat} w={isPortrait ? 880 : 1180} h={120} />
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: isPortrait ? "12%" : "9%",
            textAlign: "center",
            fontFamily: FONT,
            opacity: line,
            transform: `translateY(${interpolate(line, [0, 1], [18, 0])}px)`,
          }}
        >
          <div style={{ fontSize: isPortrait ? 42 : 52, fontWeight: 300, color: NIGHT_INK, lineHeight: 1.25 }}>
            An aero piston engine, six thousand metres up, is beginning to fail.
          </div>
          <div style={{ fontSize: isPortrait ? 38 : 46, fontWeight: 700, color: RED, marginTop: 18 }}>
            Nothing on board knows it yet.
          </div>
        </div>

        <AbsoluteFill style={{ background: RED, opacity: flash, mixBlendMode: "screen" }} />
      </NightStage>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------- 2. problem ---- */

export const Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.problem, 12, 12);
  const { isPortrait } = useLayout();

  const stamp = useEnter(252, 120);
  const cards: [string, string][] = [
    ["Engine operates", "wear accumulates"],
    ["Sensor reading", "RPM · CHT · EGT · oil"],
    ["Fixed threshold", "value against limit"],
    ["Alarm raised", "after damage occurs"],
  ];

  // A needle crossing a red line: the mechanism the whole film argues against.
  const needle = interpolate(frame, [40, 250], [-52, 46], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const over = needle > 30;

  return (
    <AbsoluteFill style={{ opacity: op }}>
      <NightStage accent={RED} grid={false}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
          <Kicker color={NIGHT_DIM} delay={6}>
            HOW ENGINE MONITORING WORKS TODAY
          </Kicker>

          {/* the dial */}
          <div style={{ marginTop: 34, opacity: useEnter(14) }}>
            <svg width={isPortrait ? 300 : 340} height={isPortrait ? 178 : 200} viewBox="-110 -104 220 122">
              <path d="M -92 0 A 92 92 0 0 1 92 0" fill="none" stroke="#31414F" strokeWidth={13} strokeLinecap="round" />
              <path d="M 46 -80 A 92 92 0 0 1 92 0" fill="none" stroke={RED} strokeWidth={13} strokeLinecap="round" />
              <g transform={`rotate(${needle})`}>
                <line x1={0} y1={6} x2={0} y2={-78} stroke={over ? RED : "#CBD8E4"} strokeWidth={5} strokeLinecap="round" />
              </g>
              <circle r={9} fill={over ? RED : "#CBD8E4"} />
            </svg>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: isPortrait ? "column" : "row",
              gap: 22,
              marginTop: 26,
              position: "relative",
              perspective: 1400,
            }}
          >
            {cards.map(([a, b], i) => {
              const e = useEnter(30 + i * 24);
              const last = i === 3;
              return (
                <div
                  key={a}
                  style={{
                    width: isPortrait ? 700 : 330,
                    padding: "26px 24px",
                    borderRadius: 16,
                    background: last
                      ? "linear-gradient(160deg,#2E1417,#1B0D10)"
                      : "linear-gradient(160deg,#16222E,#101923)",
                    border: `1px solid ${last ? RED + "88" : "#2B3B4A"}`,
                    fontFamily: FONT,
                    textAlign: "center",
                    opacity: e,
                    transform: `translateY(${interpolate(e, [0, 1], [40, 0])}px) rotateY(${interpolate(e, [0, 1], [14, 0])}deg)`,
                    boxShadow: last
                      ? `0 24px 60px ${RED}30`
                      : "0 20px 44px #0008",
                  }}
                >
                  <div style={{ fontSize: 29, fontWeight: 700, color: last ? RED : "#D5E1EC" }}>{a}</div>
                  <div style={{ fontSize: 20, color: NIGHT_DIM, marginTop: 8 }}>{b}</div>
                </div>
              );
            })}

            <div
              style={{
                position: "absolute",
                right: isPortrait ? "auto" : -26,
                bottom: isPortrait ? -40 : -50,
                transform: `rotate(-7deg) scale(${interpolate(stamp, [0, 1], [1.6, 1])})`,
                opacity: stamp,
                border: `4px solid ${RED}`,
                color: RED,
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 42,
                letterSpacing: "0.14em",
                padding: "8px 26px",
                borderRadius: 8,
                background: "#1A0E10F2",
                boxShadow: `0 0 40px ${RED}55`,
              }}
            >
              TOO LATE
            </div>
          </div>

          <div
            style={{
              marginTop: 82,
              fontFamily: FONT,
              fontSize: isPortrait ? 32 : 38,
              color: NIGHT_INK,
              maxWidth: "66%",
              textAlign: "center",
              lineHeight: 1.4,
              opacity: useEnter(150),
            }}
          >
            The limit is crossed <em>after</em> the damage. Rate of change is never
            watched, so degradation stays invisible until it is a fault.
          </div>
        </AbsoluteFill>
        <Caption dark text="Mission aborts, unplanned maintenance, and in the worst case the loss of the aircraft." />
      </NightStage>
    </AbsoluteFill>
  );
};
