import React from "react";
import { Audio, Composition, Series, staticFile } from "remotion";
import { LayoutProvider } from "./components/Kit";
import { ColdOpen, Problem } from "./scenes/Opening";
import { Residual } from "./scenes/Residual";
import { Architecture, Close, Product, Timeline, Title } from "./scenes/Rest";
import { FPS, SCENES, TOTAL } from "./theme";

/**
 * Series, not TransitionSeries, on purpose.
 *
 * TransitionSeries overlaps clips, so the effective duration stops matching
 * the frame plan in docs/PROMO_VIDEO_BRIEF.md and every timing in the
 * voiceover has to be recomputed. Each scene fades at its own edges instead,
 * which costs a few frames of crossfade and keeps the arithmetic honest.
 */
const Film: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => (
  <>
    {withAudio ? <Audio src={staticFile("audio/mix.mp3")} /> : null}
    <Series>
      <Series.Sequence durationInFrames={SCENES.coldOpen}>
        <ColdOpen />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.problem}>
        <Problem />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.title}>
        <Title />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.residual}>
        <Residual />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.architecture}>
        <Architecture />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.product}>
        <Product />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.timeline}>
        <Timeline />
      </Series.Sequence>
      <Series.Sequence durationInFrames={SCENES.close}>
        <Close />
      </Series.Sequence>
    </Series>
  </>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Promo-Landscape"
      component={() => (
        <LayoutProvider width={1920} height={1080}>
          <Film withAudio />
        </LayoutProvider>
      )}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="Promo-Portrait"
      component={() => (
        <LayoutProvider width={1080} height={1920}>
          <Film withAudio />
        </LayoutProvider>
      )}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
