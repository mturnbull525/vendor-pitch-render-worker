import React from "react";
import { Composition } from "remotion";
import { VendorPitch } from "./VendorPitch";

const FPS = 30;

/**
 * Default props used when previewing or when a render is invoked without
 * inputProps. The real app overrides everything via inputProps on /render.
 */
const DEFAULT_PROPS = {
  project: { address: "Sample Property, Suburb" },
  profile: { full_name: "Your Agent", agency_name: "Agency Name" },
  market: null,
  comps: [],
  scenes: [
    {
      id: "demo",
      kind: "title",
      title: "Sample Title",
      on_screen_text: "Sample Property\nA tailored vendor presentation",
      narration: "",
      duration_seconds: 6,
    },
  ],
} as const;

// Duration in frames = sum of scene durations * fps (min 30 frames per scene)
const calcDuration = (props: any) => {
  const total = (props?.scenes ?? []).reduce(
    (acc: number, s: any) => acc + Math.max(2, Number(s?.duration_seconds) || 6),
    0,
  );
  return Math.max(60, Math.round(total * FPS));
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="vendor-pitch-16x9"
        component={VendorPitch}
        durationInFrames={300}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={DEFAULT_PROPS}
        calculateMetadata={({ props }) => ({ durationInFrames: calcDuration(props) })}
      />
      <Composition
        id="vendor-pitch-1x1"
        component={VendorPitch}
        durationInFrames={300}
        fps={FPS}
        width={1080}
        height={1080}
        defaultProps={DEFAULT_PROPS}
        calculateMetadata={({ props }) => ({ durationInFrames: calcDuration(props) })}
      />
      <Composition
        id="vendor-pitch-9x16"
        component={VendorPitch}
        durationInFrames={300}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={DEFAULT_PROPS}
        calculateMetadata={({ props }) => ({ durationInFrames: calcDuration(props) })}
      />
    </>
  );
};
