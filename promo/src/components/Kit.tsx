import React, { createContext, useContext } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BORDER, CARD, DIM, FONT, INK, MONO, NIGHT_DIM } from "../theme";

/* ------------------------------------------------------------------ layout */

type Layout = { width: number; height: number; isPortrait: boolean };
const LayoutCtx = createContext<Layout>({
  width: 1920,
  height: 1080,
  isPortrait: false,
});

export const LayoutProvider: React.FC<{
  width: number;
  height: number;
  children: React.ReactNode;
}> = ({ width, height, children }) => (
  <LayoutCtx.Provider value={{ width, height, isPortrait: height > width }}>
    {children}
  </LayoutCtx.Provider>
);

export const useLayout = () => useContext(LayoutCtx);

/** Scale a landscape-designed size for the portrait cut. */
export const useScale = () => {
  const { isPortrait } = useLayout();
  return (n: number) => (isPortrait ? n * 0.72 : n);
};

/* --------------------------------------------------------------- animation */

/** Spring in the range 0..1, the workhorse for every entrance. */
export const useEnter = (delay = 0, damping = 200) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.6 } });
};

/**
 * Fade a scene at its own edges.
 *
 * Series does not overlap clips, so each scene handles its own hand-off. That
 * keeps the frame arithmetic in the brief exactly true, which matters more
 * here than the few frames a cross-dissolve would buy.
 */
export const useEdges = (total: number, inF = 14, outF = 14) => {
  const frame = useCurrentFrame();
  return interpolate(
    frame,
    [0, inF, total - outF, total],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
};

/* --------------------------------------------------------------- primitives */

export const Stack: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: FONT,
      ...style,
    }}
  >
    {children}
  </div>
);

/** A titled chip. Enters with a spring and a short rise, never a bare fade. */
export const Chip: React.FC<{
  label: string;
  sub?: string;
  color: string;
  fill?: string;
  delay?: number;
  width?: number;
  height?: number;
  size?: number;
}> = ({ label, sub, color, fill = CARD, delay = 0, width, height, size = 30 }) => {
  const e = useEnter(delay);
  return (
    <div
      style={{
        width,
        height,
        // Set explicitly: a Chip used outside a Stack inherits the browser
        // default, and the headings came out in a serif that belongs to no
        // other part of this project.
        fontFamily: FONT,
        background: fill,
        border: `2px solid ${color}55`,
        borderRadius: 14,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px 18px",
        opacity: e,
        transform: `translateY(${interpolate(e, [0, 1], [26, 0])}px) scale(${interpolate(e, [0, 1], [0.94, 1])})`,
        boxShadow: `0 10px 30px ${color}12`,
      }}
    >
      <div
        style={{
          color,
          fontSize: size,
          fontWeight: 700,
          textAlign: "center",
          lineHeight: 1.15,
        }}
      >
        {label}
      </div>
      {sub ? (
        <div
          style={{
            color: DIM,
            fontSize: size * 0.62,
            marginTop: 8,
            textAlign: "center",
            lineHeight: 1.25,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};

/** A number that counts to its value, for the two temperatures. */
export const Counter: React.FC<{
  to: number;
  suffix?: string;
  delay?: number;
  color: string;
  size?: number;
}> = ({ to, suffix = "", delay = 0, color, size = 96 }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame - delay, [0, 40], [0, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <span style={{ color, fontSize: size, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
      {Math.round(v)}
      {suffix}
    </span>
  );
};

/** Small monospace kicker, the same device the diagrams use. */
export const Kicker: React.FC<{
  children: React.ReactNode;
  color?: string;
  delay?: number;
  size?: number;
}> = ({ children, color = NIGHT_DIM, delay = 0, size = 22 }) => {
  const e = useEnter(delay);
  return (
    <div
      style={{
        fontFamily: MONO,
        fontSize: size,
        letterSpacing: "0.22em",
        color,
        opacity: e,
        transform: `translateY(${interpolate(e, [0, 1], [10, 0])}px)`,
      }}
    >
      {children}
    </div>
  );
};

/** Burned-in caption band. Most people watch muted. */
export const Caption: React.FC<{ text: string; dark?: boolean }> = ({
  text,
  dark = false,
}) => {
  const { height } = useLayout();
  const e = useEnter(6);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: height * 0.055,
        display: "flex",
        justifyContent: "center",
        opacity: e,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontSize: 30,
          lineHeight: 1.35,
          maxWidth: "72%",
          textAlign: "center",
          color: dark ? "#DCE6EF" : INK,
          background: dark ? "#00000066" : "#FFFFFFAA",
          border: `1px solid ${dark ? "#FFFFFF18" : BORDER}`,
          borderRadius: 10,
          padding: "12px 22px",
          backdropFilter: "blur(2px)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** A connector arrow that draws itself left to right. */
export const Arrow: React.FC<{
  x: number;
  y: number;
  len: number;
  color: string;
  delay?: number;
}> = ({ x, y, len, color, delay = 0 }) => {
  const e = useEnter(delay, 160);
  const w = len * e;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: e }}>
      <div style={{ width: w, height: 3, background: color, borderRadius: 2 }} />
      <div
        style={{
          position: "absolute",
          left: w - 8,
          top: -5,
          width: 0,
          height: 0,
          borderTop: "6.5px solid transparent",
          borderBottom: "6.5px solid transparent",
          borderLeft: `11px solid ${color}`,
        }}
      />
    </div>
  );
};
