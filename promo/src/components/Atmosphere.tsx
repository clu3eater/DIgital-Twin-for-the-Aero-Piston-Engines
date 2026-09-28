import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { ACC, LAYER } from "../theme";

/**
 * The depth layer.
 *
 * The first cut put flat cards on flat colour, which is why it read as
 * animated slides rather than film. Nothing here is decoration for its own
 * sake: a vignette gives the frame a centre, a drifting grid gives it
 * parallax, and grain stops large flat areas from banding on a projector.
 */

/** A slow technical grid with perspective, receding toward the horizon. */
export const Grid: React.FC<{
  dark?: boolean;
  opacity?: number;
  speed?: number;
}> = ({ dark = true, opacity = 0.5, speed = 1 }) => {
  const frame = useCurrentFrame();
  const drift = (frame * 0.28 * speed) % 90;
  const line = dark ? "#7FA8C4" : "#4E6B85";
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: "-30%",
          right: "-30%",
          top: "38%",
          bottom: "-25%",
          backgroundImage: `linear-gradient(${line}22 1px, transparent 1px), linear-gradient(90deg, ${line}22 1px, transparent 1px)`,
          backgroundSize: `90px 90px`,
          backgroundPosition: `0 ${drift}px`,
          transform: "perspective(700px) rotateX(64deg)",
          transformOrigin: "50% 0%",
          maskImage: "linear-gradient(to bottom, #000 0%, transparent 78%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, #000 0%, transparent 78%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** Static-seeded motes. Deterministic, so every render is identical. */
export const Motes: React.FC<{ count?: number; tint?: string }> = ({
  count = 46,
  tint = "#9FD8CE",
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {new Array(count).fill(0).map((_, i) => {
        const x = random(`x${i}`) * 100;
        const y0 = random(`y${i}`) * 100;
        const sp = 0.006 + random(`s${i}`) * 0.02;
        const size = 1.4 + random(`r${i}`) * 3.2;
        const y = (y0 - frame * sp * 6 + 200) % 110;
        const a = 0.12 + random(`a${i}`) * 0.3;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: tint,
              opacity: a,
              filter: "blur(0.4px)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Film grain. Cheap, and it stops flat gradients banding. */
export const Grain: React.FC<{ amount?: number }> = ({ amount = 0.05 }) => {
  const frame = useCurrentFrame();
  const shift = Math.floor(frame / 2) % 4;
  return (
    <AbsoluteFill
      style={{
        opacity: amount,
        pointerEvents: "none",
        mixBlendMode: "overlay",
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/></filter><rect width='180' height='180' filter='url(%23n)' opacity='0.55'/></svg>\")",
        backgroundPosition: `${shift * 37}px ${shift * 23}px`,
      }}
    />
  );
};

/** A soft coloured light, used to push a scene's mood. */
export const Glow: React.FC<{
  x: string;
  y: string;
  size: number;
  colour: string;
  strength?: number;
}> = ({ x, y, size, colour, strength = 0.5 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: size,
      height: size,
      marginLeft: -size / 2,
      marginTop: -size / 2,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${colour} 0%, transparent 68%)`,
      opacity: strength,
      filter: "blur(28px)",
      pointerEvents: "none",
    }}
  />
);

/** Vignette. Gives the frame a centre so the eye knows where to sit. */
export const Vignette: React.FC<{ strength?: number }> = ({
  strength = 0.55,
}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at 50% 45%, transparent 38%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** The dark stage: scenes 1, 2, 6 and 8. */
export const NightStage: React.FC<{
  children?: React.ReactNode;
  accent?: string;
  grid?: boolean;
}> = ({ children, accent = ACC, grid = true }) => {
  const frame = useCurrentFrame();
  const breathe = interpolate(Math.sin(frame / 70), [-1, 1], [0.34, 0.5]);
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 30%, #16232F 0%, #0B131C 55%, #060A0F 100%)",
      }}
    >
      <Glow x="50%" y="34%" size={1500} colour={`${accent}22`} strength={breathe} />
      {grid ? <Grid dark opacity={0.55} /> : null}
      <Motes count={40} tint={accent} />
      {children}
      <Vignette strength={0.62} />
      <Grain amount={0.055} />
    </AbsoluteFill>
  );
};

/** The light stage: scenes 3, 4, 5 and 7. */
export const DayStage: React.FC<{
  children?: React.ReactNode;
  accent?: string;
}> = ({ children, accent = LAYER.L4 }) => (
  <AbsoluteFill
    style={{
      background:
        "linear-gradient(168deg, #FBFDFE 0%, #EEF3F8 46%, #E3EBF3 100%)",
    }}
  >
    <Glow x="18%" y="12%" size={1100} colour={`${accent}18`} strength={0.7} />
    <Glow x="86%" y="88%" size={1200} colour={`${ACC}16`} strength={0.6} />
    <Grid dark={false} opacity={0.28} speed={0.5} />
    {children}
    <Vignette strength={0.16} />
    <Grain amount={0.035} />
  </AbsoluteFill>
);
