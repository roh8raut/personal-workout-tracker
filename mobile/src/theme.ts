// Repbook design tokens taken from the Figma Make design.
export const colors = {
  bg: "#f7f8f4",
  bgOuter: "#eef0ea",
  card: "#ffffff",
  footer: "#fcfcf9",
  ink: "#202d22",
  inkPressed: "#354632",
  muted: "#536052",
  line: "#e5e8e0",
  lime: "#e5f29e",
  limeText: "#557a40",
  hero: "#e8f0be",
  heroBorder: "#dbe6b3",
  heroEyebrow: "#405732",
  heroDot: "#54793f",
  heroSub: "#35492b",
  iconTile: "#edf1e8",
  iconTileInk: "#425c3d",
  navActiveBg: "#e8efdf",
  navActiveInk: "#283f26",
  navPressed: "#f0f2ec",
  ghostPressed: "#eef0eb",
  primaryDisabledBg: "#e7eae3",
  inputBg: "#f3f4f1",
  inputDoneBg: "#eef4e8",
  doneBg: "#dcebcf",
  doneInk: "#35572c",
  addSetBg: "#f4f6f1",
  addSetInk: "#3c5738",
  addExBg: "#f0f4eb",
  addExBorder: "#d2ddcd",
  addExInk: "#375733",
  noticeBg: "#edf4e7",
  noticeBorder: "#d8e5cf",
  noticeInk: "#35552e",
  streakBg: "#f0f4e9",
  streakInk: "#3b5534",
  trophyBg: "#fbf2dc",
  trophyInk: "#825919",
  danger: "#9b3434",
  dangerBg: "#fbece9",
  linkInk: "#405d3b",
  sheetHandle: "#d8dfd3",
  scrim: "#1c291c",
  white: "#ffffff",
  transparent: "transparent",
  // Charts
  heatmap: ["#edf0ea", "#dceac8", "#b5d591", "#7ba85e", "#466e3e"] as const,
  chartTrack: "#edf0ea",
  chartFill: "#719762",
  // Metric icon tiles
  metricSageBg: "#eaf0e4",
  metricSageInk: "#41613b",
  metricAmberBg: "#faf0db",
  metricAmberInk: "#855922",
  metricStoneBg: "#efece7",
  metricStoneInk: "#695640",
} as const;

export const fonts = {
  sans: "DMSans-Regular",
  sansMedium: "DMSans-Medium",
  sansSemibold: "DMSans-SemiBold",
  sansBold: "DMSans-Bold",
  display: "Manrope-SemiBold",
  displayBold: "Manrope-Bold",
  displayExtraBold: "Manrope-ExtraBold",
} as const;

export const radius = {
  panel: 20,
  hero: 22,
  sheetTop: 26,
  control: 12,
  input: 8,
  iconTile: 12,
  smallTile: 10,
  tiny: 3,
  pill: 999,
} as const;

export const APP_MAX_WIDTH = 460;
export const TAB_BAR_BASE_HEIGHT = 64; // 6 top + 52 tab + 6 bottom, plus safe-area inset
export const TRAIN_ACTION_BAR_HEIGHT = 60; // 8 top + 44 button + 8 bottom, above the tab bar

export const absoluteFill = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
} as const;

export const shadowDropdown = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.15,
  shadowRadius: 15,
  elevation: 8,
} as const;
