import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Caption, Chip, Counter, Kicker, useEdges, useEnter, useLayout } from "../components/Kit";
import { ACC, BORDER, DIM, FONT, INK, LAYER, PAPER, SCENES } from "../theme";

/**
 * Scene 4 -- the idea. The whole film exists to land this comparison, so it
 * gets the longest run and the plainest staging.
 *
 * Laid out with absolute positions rather than centred flex. Flex re-centres
 * the whole column every time an element appears, so the panels drifted into
 * each other and the bottom row slid under the caption. Fixed rows cannot do
 * that, and the vertical budget is written down below.
 */

// 1080 tall, caption band starts around y=930. Everything lives above it.
const Y = {
  banner: 62,
  kicker: 136,
  panels: 190,
  diff: 474,
  cards: 640,
} as const;

const PANEL_H = 254;
const DIFF_H = 138;

export const Residual: React.FC = () => {
  const frame = useCurrentFrame();
  const op = useEdges(SCENES.residual);
  const { isPortrait } = useLayout();

  const diff = useEnter(196);
  // The panels do not move. They dim, so the eye goes to the difference.
  const dim = interpolate(frame, [196, 240], [1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panelW = isPortrait ? 880 : 560;
  const gapX = isPortrait ? 0 : 60;

  const Panel: React.FC<{
    tag: string;
    note: string;
    value: number;
    color: string;
    delay: number;
    left: number;
  }> = ({ tag, note, value, color, delay, left }) => {
    const e = useEnter(delay);
    return (
      <div
        style={{
          position: "absolute",
          left,
          top: Y.panels,
          width: panelW,
          height: PANEL_H,
          background: "#FFFFFF",
          border: `2px solid ${color}44`,
          borderRadius: 20,
          padding: "26px 34px",
          fontFamily: FONT,
          opacity: e * dim,
          transform: `translateY(${interpolate(e, [0, 1], [30, 0])}px)`,
          boxShadow: `0 18px 46px ${color}14`,
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: "0.18em", color, fontWeight: 700 }}>
          {tag}
        </div>
        <div style={{ fontSize: 24, color: DIM, marginTop: 8 }}>{note}</div>
        <div style={{ marginTop: 14 }}>
          <Counter to={value} suffix=" °C" delay={delay + 10} color={INK} size={86} />
        </div>
        <div style={{ fontSize: 21, color: DIM, marginTop: 2 }}>
          cylinder head temperature
        </div>
      </div>
    );
  };

  const half = 1920 / 2;
  const leftX = isPortrait ? (1080 - panelW) / 2 : half - panelW - gapX / 2;
  const rightX = isPortrait ? (1080 - panelW) / 2 : half + gapX / 2;

  return (
    <AbsoluteFill style={{ background: PAPER, opacity: op, fontFamily: FONT }}>
      {/* Both engines are judged at the same operating point. Without this the
          comparison means nothing, so it leads. */}
      <div style={{ position: "absolute", top: Y.banner, left: 0, right: 0, textAlign: "center" }}>
        <span
          style={{
            display: "inline-block",
            border: `2px solid ${BORDER}`,
            background: "#EDF2F6",
            borderRadius: 14,
            padding: "13px 34px",
            fontSize: 27,
            fontWeight: 700,
            color: DIM,
            letterSpacing: "0.1em",
            opacity: useEnter(4),
          }}
        >
          SAME FLIGHT CONDITIONS
        </span>
      </div>
      <div style={{ position: "absolute", top: Y.kicker, left: 0, right: 0, textAlign: "center" }}>
        <Kicker color={DIM} delay={12} size={19}>
          THROTTLE · ALTITUDE · AIRSPEED · OUTSIDE AIR TEMPERATURE
        </Kicker>
      </div>

      <Panel
        tag="REAL ENGINE"
        note="in service, 900 hours flown"
        value={112}
        color={LAYER.L2}
        delay={24}
        left={leftX}
      />
      <Panel
        tag="PHYSICS TWIN"
        note="as-new reference, same conditions"
        value={103}
        color={LAYER.L1}
        delay={40}
        left={rightX}
      />

      {/* Two short feeds from the panels into the difference. */}
      {!isPortrait
        ? [leftX + panelW / 2, rightX + panelW / 2].map((x, i) => {
            const e = useEnter(170 + i * 8, 160);
            const h = (Y.diff - (Y.panels + PANEL_H)) * e;
            return (
              <div
                key={x}
                style={{
                  position: "absolute",
                  left: x,
                  top: Y.panels + PANEL_H,
                  width: 3,
                  height: h,
                  background: i === 0 ? LAYER.L2 : LAYER.L1,
                  opacity: 0.5,
                }}
              />
            );
          })
        : null}

      <div
        style={{
          position: "absolute",
          top: Y.diff,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            height: DIFF_H,
            background: "#E6F4F0",
            border: `3px solid ${ACC}`,
            borderRadius: 20,
            padding: "22px 60px",
            textAlign: "center",
            opacity: diff,
            transform: `scale(${interpolate(diff, [0, 1], [0.9, 1])})`,
          }}
        >
          <div style={{ fontSize: 52, fontWeight: 800, color: ACC }}>
            THE DIFFERENCE = + 9 °C
          </div>
          <div style={{ fontSize: 24, color: DIM, marginTop: 8 }}>
            no limit is breached — this engine is simply running hotter than it should
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: Y.cards,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 26,
        }}
      >
        {([
          ["WHAT is wrong", "cooling path degradation", LAYER.L3],
          ["HOW BAD it is", "health index and trend", LAYER.L4],
          ["HOW LONG you have", "remaining useful life", LAYER.L5],
        ] as const).map(([a, b, c], i) => (
          <Chip
            key={a}
            label={a}
            sub={b}
            color={c}
            delay={252 + i * 12}
            width={isPortrait ? 300 : 400}
            height={126}
            size={29}
          />
        ))}
      </div>

      <Caption text="Every reading is compared against what an as-new engine would do at the same operating point. The difference is the health of the engine." />
    </AbsoluteFill>
  );
};
