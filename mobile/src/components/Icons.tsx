import React from "react";
import Svg, { Path } from "react-native-svg";
import type { IconName } from "../types";

// Stroke icons from the Repbook Figma design (24px grid, 1.7 stroke, round caps/joins).
const PATHS: Record<IconName, string> = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  dumbbell:
    "m6 5-3 3 13 13 3-3 M8 3 3 8m18 8-5 5M14 6l4 4M6 14l4 4M16 4l4 4M4 16l4 4m1-5 6-6",
  barbell: "M3 10v4m3-7v10m3-12v14m6-14v14m3-12v10m3-7v4M9 12h6",
  history: "M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l3 2",
  chart: "M3 3v18h18M8 16v-4m5 4V8m5 8V5",
  trophy:
    "M8 3h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-7 0v-3h6v3",
  flame:
    "M12 22c-4 0-7-3-7-7 0-3 2-5 4-7 0 3 1 4 2 4 2-3 2-6 1-10 4 3 7 8 7 13 0 4-3 7-7 7z",
  plus: "M12 5v14M5 12h14",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M18 6 6 18",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  chevron: "m9 6 6 6-6 6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4",
  trend: "m3 17 6-6 4 4 7-8m-6 0h6v6",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  bolt: "m13 2-9 12h7l-1 8 10-12h-7z",
  dots: "M5 12h.01m7 0h.01m7 0h.01",
  settings:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.98 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.62 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.62 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.14.62.69 1.02 1.3 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z",
  edit: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z",
  download: "M12 3v12m-7 0v4h14v-4M7 14l5 5 5-5",
  upload: "M12 17V5m-7 0v4h14V5M7 10l5-5 5 5",
  shield:
    "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z",
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, color = "#202d22", strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={PATHS[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
