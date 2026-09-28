import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ACC, RED } from "../theme";

/**
 * A flat-four aero piston engine, drawn rather than photographed.
 *
 * The brief called for a generated engine image. Without one, a schematic is
 * the better answer anyway: it can be wireframed, lit per cylinder and heat-
 * mapped, which a stock photograph cannot, and nothing about it can be
 * mistaken for a real DRDO asset.
 *
 * Geometry is deliberate: crankcase, four opposed cylinders with cooling
 * fins, prop hub and shaft. Enough to read as an aero engine at a glance.
 */

const Cyl: React.FC<{
  x: number;
  up: boolean;
  colour: string;
  fins?: number;
  heat?: number;
}> = ({ x, up, colour, fins = 7, heat = 0 }) => {
  const dir = up ? -1 : 1;
  const base = 0;
  const h = 92;
  const w = 74;
  // Heat pushes the head toward red without touching the rest of the drawing.
  const headColour = heat > 0.02
    ? `color-mix(in srgb, ${RED} ${Math.round(heat * 100)}%, ${colour})`
    : colour;
  return (
    <g transform={`translate(${x},0)`}>
      {/* barrel */}
      <rect
        x={-w / 2}
        y={up ? base - h : base}
        width={w}
        height={h}
        rx={7}
        fill="none"
        stroke={colour}
        strokeWidth={2.4}
      />
      {/* cooling fins */}
      {new Array(fins).fill(0).map((_, i) => {
        const y = base + dir * (16 + i * 10);
        return (
          <line
            key={i}
            x1={-w / 2 - 11}
            x2={w / 2 + 11}
            y1={y}
            y2={y}
            stroke={headColour}
            strokeWidth={2}
            opacity={0.72}
          />
        );
      })}
      {/* head */}
      <rect
        x={-w / 2 - 13}
        y={up ? base - h - 30 : base + h}
        width={w + 26}
        height={30}
        rx={8}
        fill="none"
        stroke={headColour}
        strokeWidth={2.8}
      />
      {/* spark lead */}
      <circle
        cx={0}
        cy={up ? base - h - 15 : base + h + 15}
        r={5}
        fill="none"
        stroke={headColour}
        strokeWidth={2}
      />
    </g>
  );
};

export const EngineSchematic: React.FC<{
  colour?: string;
  /** 0..1, draws the outline on. */
  draw?: number;
  /** 0..1 per-cylinder heat, index 0..3 left to right. */
  heat?: number[];
  spin?: boolean;
  width?: number;
}> = ({ colour = ACC, draw = 1, heat = [0, 0, 0, 0], spin = true, width = 900 }) => {
  const frame = useCurrentFrame();
  const rot = spin ? (frame * 3.2) % 360 : 0;
  const dash = interpolate(draw, [0, 1], [1400, 0]);

  return (
    <svg
      width={width}
      height={width * 0.52}
      viewBox="-460 -240 920 470"
      style={{ overflow: "visible" }}
    >
      <g
        style={{
          strokeDasharray: 1400,
          strokeDashoffset: dash,
          transition: "none",
        }}
      >
        {/* crankcase */}
        <rect
          x={-190}
          y={-46}
          width={380}
          height={92}
          rx={22}
          fill="none"
          stroke={colour}
          strokeWidth={3}
        />
        <line x1={-190} x2={190} y1={0} y2={0} stroke={colour} strokeWidth={1.4} opacity={0.45} />

        {/* four opposed cylinders */}
        <Cyl x={-118} up colour={colour} heat={heat[0]} />
        <Cyl x={118} up colour={colour} heat={heat[1]} />
        <Cyl x={-118} up={false} colour={colour} heat={heat[2]} />
        <Cyl x={118} up={false} colour={colour} heat={heat[3]} />

        {/* accessory case and prop shaft */}
        <rect x={190} y={-30} width={62} height={60} rx={10} fill="none" stroke={colour} strokeWidth={2.4} />
        <line x1={252} x2={330} y1={0} y2={0} stroke={colour} strokeWidth={5} />

        {/* prop hub, turning */}
        <g transform={`translate(340,0) rotate(${rot})`}>
          <circle r={17} fill="none" stroke={colour} strokeWidth={3} />
          <line x1={0} x2={0} y1={-118} y2={118} stroke={colour} strokeWidth={7} opacity={0.9} />
          <line x1={0} x2={0} y1={-118} y2={118} stroke={colour} strokeWidth={7} opacity={0.28}
                transform="rotate(60)" />
          <line x1={0} x2={0} y1={-118} y2={118} stroke={colour} strokeWidth={7} opacity={0.28}
                transform="rotate(120)" />
        </g>

        {/* exhaust collector */}
        <path
          d={`M -118 118 L -118 158 L 118 158 L 118 118`}
          fill="none"
          stroke={colour}
          strokeWidth={2.2}
          opacity={0.7}
        />
        <line x1={0} x2={0} y1={158} y2={196} stroke={colour} strokeWidth={2.2} opacity={0.7} />
      </g>
    </svg>
  );
};

/** The nine monitored channels, orbiting the engine as labelled sensor taps. */
export const SensorRing: React.FC<{
  radius?: number;
  reveal?: number;
  colour?: string;
}> = ({ radius = 350, reveal = 1, colour = ACC }) => {
  const CHANNELS = [
    "RPM", "CHT", "EGT", "OIL PRESS", "OIL TEMP",
    "FUEL FLOW", "VIBRATION", "BATT / ALT", "INJ TIMING",
  ];
  return (
    <>
      {CHANNELS.map((c, i) => {
        const a = (i / CHANNELS.length) * Math.PI * 2 - Math.PI / 2;
        const on = reveal > i / CHANNELS.length;
        return (
          <div
            key={c}
            style={{
              position: "absolute",
              left: `calc(50% + ${Math.cos(a) * radius * 1.58}px)`,
              top: `calc(50% + ${Math.sin(a) * radius * 0.92}px)`,
              transform: "translate(-50%,-50%)",
              padding: "6px 14px",
              border: `1px solid ${colour}66`,
              borderRadius: 999,
              background: "#0C1620CC",
              color: colour,
              fontSize: 17,
              letterSpacing: "0.14em",
              fontFamily: "Consolas, ui-monospace, monospace",
              opacity: on ? 1 : 0,
              transition: "none",
            }}
          >
            {c}
          </div>
        );
      })}
    </>
  );
};
