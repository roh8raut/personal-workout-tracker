// Preset exercise library from the Repbook design: [name, muscle group, default weight kg, default reps].
export type LibraryItem = readonly [name: string, group: string, weight: number, reps: number];

export const LIBRARY: readonly LibraryItem[] = [
  ["Barbell Bench Press", "Chest", 80, 8],
  ["Incline Dumbbell Press", "Chest", 26, 10],
  ["Cable Triceps Pushdown", "Triceps", 25, 12],
  ["Barbell Squat", "Legs", 105, 5],
  ["Deadlift", "Back", 130, 5],
  ["Lat Pulldown", "Back", 55, 10],
  ["Shoulder Press", "Shoulders", 35, 8],
  ["Dumbbell Curl", "Biceps", 14, 12],
] as const;

export const DEFAULT_DRAFT_NAME = "Untitled Workout";
export const CUSTOM_GROUP = "Custom";
export const NAME_MAX = 60;
export const GROUP_MAX = 40;
