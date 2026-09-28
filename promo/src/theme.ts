/**
 * One source of truth for colour, lifted from scripts/gen_diagrams.py.
 *
 * The film, the deck and the drawio diagrams have to look like one thing. If
 * these drift, the video starts looking like a different project's video.
 */
export const INK = "#14212F";
export const DIM = "#44566B";
export const ACC = "#0D8B7C";
export const RED = "#C0392B";
export const AMB = "#C87E10";

export const LAYER = {
  L0: "#526076", // engine and airframe
  L1: "#1B9949", // acquisition and edge
  L2: "#286BCC", // physics model
  L3: "#773CAC", // AI and ML
  L4: "#4551C0", // twin core
  L5: "#0E9E8C", // visualization and HMI
} as const;

export const PAPER = "#F5F8FA";
export const CARD = "#FFFFFF";
export const BORDER = "#C9D6E4";

/** The dark half of the film: scenes 1, 2 and 8. */
export const NIGHT = "#0A1119";
export const NIGHT_2 = "#111C28";
export const NIGHT_INK = "#E8EEF4";
export const NIGHT_DIM = "#7B8B9C";

export const FONT =
  '"Segoe UI", -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif';
export const MONO = '"Consolas", "SF Mono", ui-monospace, monospace';

/** Frame boundaries for the eight scenes, from docs/PROMO_VIDEO_BRIEF.md. */
export const SCENES = {
  coldOpen: 240,
  problem: 360,
  title: 240,
  residual: 420,
  architecture: 420,
  product: 480,
  timeline: 300,
  close: 240,
} as const;

export const TOTAL = Object.values(SCENES).reduce((a, b) => a + b, 0); // 2700
export const FPS = 30;
