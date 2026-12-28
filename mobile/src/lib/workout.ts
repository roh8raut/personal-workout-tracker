// Pure workout logic, shared by the app and the tests.
import type {
  BestRecord,
  Draft,
  ExerciseLog,
  HeatDay,
  HeatmapData,
  WeekVolume,
  Workout,
  WorkoutSet,
} from "../types";
import { dateKey, fmtDay, isRealDay, mondayOf, parseDay, shift, todayKey } from "./dates";

let idCounter = 0;

export function newId(prefix: string): string {
  idCounter = (idCounter + 1) % 1679616;
  return `${prefix}${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function blankSet(): WorkoutSet {
  return { id: newId("s"), weight: "", reps: "", done: false };
}

export function blankDraft(today: string, name = "Untitled Workout"): Draft {
  return { id: "draft", name, day: today, exercises: [] };
}

export function isValidSet(s: Pick<WorkoutSet, "weight" | "reps">): boolean {
  if (typeof s.weight !== "string" || s.weight.trim() === "") return false;
  const weight = Number(s.weight);
  if (!Number.isFinite(weight) || weight < 0) return false;
  if (typeof s.reps !== "string" || s.reps.trim() === "") return false;
  const reps = Number(s.reps);
  return Number.isInteger(reps) && reps > 0;
}

export function savedSets(w: Workout): WorkoutSet[] {
  return w.exercises.flatMap((e) => e.sets);
}

export function volume(sets: WorkoutSet[]): number {
  return sets.reduce((sum, s) => sum + Number(s.weight) * Number(s.reps), 0);
}

export function doneSets(draft: Draft): WorkoutSet[] {
  return draft.exercises.flatMap((e) => e.sets).filter((s) => s.done && isValidSet(s));
}

// "50,264.5": thousand separators, at most 2 decimal places.
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 100) / 100;
  const s = String(rounded);
  const [intPart, decPart] = s.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decPart ? `${grouped}.${decPart}` : grouped;
}

// Consecutive training days ending today, or yesterday if nothing is logged yet today.
export function streak(history: Workout[], today: Date = new Date()): number {
  const dates = new Set(history.map((w) => w.day));
  let cursor = dates.has(dateKey(today)) ? today : shift(today, -1);
  let count = 0;
  while (dates.has(dateKey(cursor))) {
    count++;
    cursor = shift(cursor, -1);
  }
  return count;
}

export function sortedHistory(history: Workout[]): Workout[] {
  return [...history].sort((a, b) => b.day.localeCompare(a.day));
}

// Heaviest completed set per exercise; ties go to more reps. Sorted newest first, then heaviest.
export function bestRecords(history: Workout[]): BestRecord[] {
  const map = new Map<string, BestRecord>();
  for (const w of sortedHistory(history)) {
    for (const e of w.exercises) {
      for (const s of e.sets) {
        if (!isValidSet(s)) continue;
        const weight = Number(s.weight);
        const reps = Number(s.reps);
        const id = e.name.trim().toLowerCase();
        if (!id) continue;
        const best = map.get(id);
        if (!best || weight > best.weight || (weight === best.weight && reps > best.reps)) {
          map.set(id, { name: e.name, weight, reps, day: w.day });
        }
      }
    }
  }
  return [...map.values()].sort((a, b) => b.day.localeCompare(a.day) || b.weight - a.weight);
}

// Most recent saved exercise with the same name, used for the Previous column.
export function previousExercise(history: Workout[], name: string): ExerciseLog | undefined {
  const target = name.trim().toLowerCase();
  for (const w of sortedHistory(history)) {
    for (const e of w.exercises) {
      if (e.name.trim().toLowerCase() === target) return e;
    }
  }
  return undefined;
}

const weekStart = (d: Date): Date => mondayOf(d);

export const HEATMAP_WEEKS = 14;
const LEVEL_THRESHOLDS = [4, 7, 10] as const;

export function setLevel(sets: number): number {
  if (sets <= 0) return 0;
  if (sets <= LEVEL_THRESHOLDS[0]) return 1;
  if (sets <= LEVEL_THRESHOLDS[1]) return 2;
  if (sets <= LEVEL_THRESHOLDS[2]) return 3;
  return 4;
}

export function heatmapData(history: Workout[], today: Date = new Date()): HeatmapData {
  const weeks = HEATMAP_WEEKS;
  const start = shift(today, -((today.getDay() + 6) % 7) - (weeks - 1) * 7);
  const counts = new Map<string, number>();
  for (const w of history) {
    const n = savedSets(w).length;
    if (n > 0) counts.set(w.day, (counts.get(w.day) || 0) + n);
  }
  const todayStr = dateKey(today);
  const startKey = dateKey(start);
  const days: HeatDay[] = [];
  const monthStarts: Date[] = [];
  const rangeDays = new Set<string>();
  for (const w of history) {
    if (w.day >= startKey && w.day <= todayStr) rangeDays.add(w.day);
  }
  for (let i = 0; i < weeks * 7; i++) {
    const d = shift(start, i);
    const day = dateKey(d);
    const sets = counts.get(day) || 0;
    days.push({ day, sets, level: setLevel(sets), future: day > todayStr });
    if (i % 7 === 0) monthStarts.push(d);
  }
  const months = monthStarts.map((d, i) => {
    const prev = i > 0 ? monthStarts[i - 1] : null;
    const next = i === 0 ? monthStarts[1] : null;
    const show =
      (i === 0 && next && next.getMonth() === d.getMonth()) ||
      (i > 0 && prev !== null && d.getMonth() !== prev.getMonth());
    return {
      label: show ? d.toLocaleDateString("en-US", { month: "short" }) : "",
      index: i,
      alignEnd: i > weeks - 3,
    };
  });
  return { weeks, days, months, trainingDays: rangeDays.size };
}

// Total kg lifted for the previous five full weeks and the current week, Monday to Sunday.
export function weeklyVolume(history: Workout[], today: Date = new Date()): WeekVolume[] {
  const now = weekStart(today);
  const out: WeekVolume[] = [];
  for (let i = 0; i < 6; i++) {
    const from = dateKey(shift(now, -7 * (5 - i)));
    const to = dateKey(shift(now, -7 * (4 - i)));
    const value = history
      .filter((w) => w.day >= from && w.day < to)
      .flatMap(savedSets)
      .reduce((sum, s) => sum + (isValidSet(s) ? volume([s]) : 0), 0);
    out.push({ from, value });
  }
  return out;
}

export function recentWorkouts(history: Workout[], today: Date = new Date()): Workout[] {
  const from = dateKey(shift(today, -29));
  const to = dateKey(today);
  return history.filter((w) => w.day >= from && w.day <= to);
}

export function recentVolume(history: Workout[], today: Date = new Date()): number {
  return volume(recentWorkouts(history, today).flatMap(savedSets));
}

// Valid date string not in the future (today is YYYY-MM-DD).
export function validDay(day: unknown, today: string): day is string {
  return typeof day === "string" && isRealDay(day) && day <= today;
}

export function dayLabel(day: string): string {
  return fmtDay(day);
}

export function dayFromDate(d: Date): string {
  return parseDay(dateKey(d)) ? dateKey(d) : todayKey();
}
