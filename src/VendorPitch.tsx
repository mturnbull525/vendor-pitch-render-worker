import React from "react";
import {
  AbsoluteFill,
  Series,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", { weights: ["400", "600", "700"] });

const FPS = 30;

type Scene = {
  id: string;
  kind: string;
  title?: string;
  on_screen_text?: string;
  narration?: string;
  duration_seconds?: number;
};

type Props = {
  project?: any;
  profile?: any;
  market?: any;
  comps?: any[];
  scenes?: Scene[];
};

/**
 * Minimal but tasteful renderer. Each scene gets:
 *  - a soft animated gradient background tinted by scene index
 *  - the title/on-screen text with a staggered fade+rise
 *  - footer with agent + agency
 *
 * Designed to look polished at all 3 aspect ratios using flex/absolute layout.
 * Replace per-kind blocks with bespoke layouts as you iterate.
 */
export const VendorPitch: React.FC<Props> = ({ project, profile, scenes = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d10", fontFamily }}>
      <Series>
        {scenes.map((scene, i) => {
          const dur = Math.max(2, Number(scene.duration_seconds) || 6);
          return (
            <Series.Sequence key={scene.id ?? i} durationInFrames={Math.round(dur * FPS)}>
              <SceneFrame scene={scene} index={i} project={project} profile={profile} />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};

const PALETTES = [
  ["#0b0d10", "#1a2233"],
  ["#0e1a1f", "#1f3d3a"],
  ["#160f1f", "#3a1f3d"],
  ["#1a120b", "#3d2a1f"],
  ["#0b1a14", "#1f3d2a"],
];

const SceneFrame: React.FC<{ scene: Scene; index: number; project?: any; profile?: any }> = ({
  scene,
  index,
  project,
  profile,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  const [a, b] = PALETTES[index % PALETTES.length];

  // Entrance: spring in over 25 frames
  const enter = spring({ frame, fps: FPS, config: { damping: 20, stiffness: 120 } });
  const titleY = interpolate(enter, [0, 1], [40, 0]);
  const titleOpacity = interpolate(enter, [0, 1], [0, 1]);

  // Subtle Ken Burns on the background
  const kb = interpolate(frame, [0, 200], [1, 1.06], { extrapolateRight: "clamp" });

  // Subtitle stagger (10 frames later)
  const sub = spring({ frame: frame - 10, fps: FPS, config: { damping: 20, stiffness: 120 } });
  const subY = interpolate(sub, [0, 1], [30, 0]);
  const subOpacity = interpolate(sub, [0, 1], [0, 1]);

  const title = scene.title || scene.kind || "";
  const body = scene.on_screen_text || "";

  return (
    <AbsoluteFill>
      {/* Background gradient */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 30% 20%, ${b} 0%, ${a} 70%)`,
          transform: `scale(${kb})`,
        }}
      />
      {/* Vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 90% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      {/* Top eyebrow */}
      <div
        style={{
          position: "absolute",
          top: isPortrait ? 80 : 60,
          left: isPortrait ? 60 : 80,
          opacity: titleOpacity,
          transform: `translateY(${titleY * 0.5}px)`,
          color: "rgba(255,255,255,0.55)",
          fontSize: isPortrait ? 28 : 22,
          letterSpacing: 4,
          textTransform: "uppercase",
          fontWeight: 600,
        }}
      >
        {project?.address ?? ""}
      </div>

      {/* Center content */}
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: isPortrait ? "0 60px" : "0 120px",
        }}
      >
        <div
          style={{
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            color: "#fff",
            fontSize: isPortrait ? 88 : 96,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -1.5,
            maxWidth: isPortrait ? "100%" : "70%",
          }}
        >
          {title}
        </div>

        {body && (
          <div
            style={{
              marginTop: 28,
              opacity: subOpacity,
              transform: `translateY(${subY}px)`,
              color: "rgba(255,255,255,0.82)",
              fontSize: isPortrait ? 36 : 34,
              lineHeight: 1.35,
              maxWidth: isPortrait ? "100%" : "65%",
              whiteSpace: "pre-wrap",
            }}
          >
            {body}
          </div>
        )}
      </AbsoluteFill>

      {/* Footer */}
      <div
        style={{
          position: "absolute",
          bottom: isPortrait ? 80 : 60,
          left: isPortrait ? 60 : 80,
          right: isPortrait ? 60 : 80,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "rgba(255,255,255,0.7)",
          fontSize: isPortrait ? 26 : 22,
          opacity: titleOpacity,
        }}
      >
        <span>{profile?.full_name ?? ""}</span>
        <span>{profile?.agency_name ?? ""}</span>
      </div>
    </AbsoluteFill>
  );
};
