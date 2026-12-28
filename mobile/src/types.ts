export type Page = "home" | "history" | "train" | "progress" | "records";

export interface WorkoutSet {
  id: string;
  weight: string;
  reps: string;
  done: boolean;
}

export interface ExerciseLog {
  id: string;
  name: string;
  group: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  day: string;
  exercises: ExerciseLog[];
}

export interface Draft {
  id: "draft";
  name: string;
  day: string;
  exercises: ExerciseLog[];
}

// Everything a backup/restore moves: the active draft and all saved workouts.
export interface Backup {
  draft: Draft;
  history: Workout[];
}

export interface AppState extends Backup {
  backup: Backup | null;
  lastExportAt: number | null;
}

export type Snapshot = Backup & {
  backup: Backup | null;
  lastExportAt: number | null;
};

export interface BestRecord {
  name: string;
  weight: number;
  reps: number;
  day: string;
}

export interface HeatDay {
  day: string;
  sets: number;
  level: number;
  future: boolean;
}

export interface HeatmapData {
  weeks: number;
  days: HeatDay[];
  months: { label: string; index: number; alignEnd: boolean }[];
  trainingDays: number;
}

export interface WeekVolume {
  from: string;
  value: number;
}

export type IconName =
  | "grid"
  | "dumbbell"
  | "barbell"
  | "history"
  | "chart"
  | "trophy"
  | "flame"
  | "plus"
  | "check"
  | "close"
  | "arrow"
  | "chevron"
  | "clock"
  | "calendar"
  | "trend"
  | "trash"
  | "bolt"
  | "dots"
  | "settings"
  | "edit"
  | "download"
  | "upload"
  | "shield";
