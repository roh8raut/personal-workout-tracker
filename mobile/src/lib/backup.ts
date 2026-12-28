// Backup export/import. New backups use schemaVersion 2 (Repbook). Old schemaVersion 1 backups
// from the push-ups/planks app are still accepted and migrated into workouts.
import type { Backup, Draft, ExerciseLog, Workout, WorkoutSet } from "../types";
import { CUSTOM_GROUP, DEFAULT_DRAFT_NAME, GROUP_MAX, LIBRARY, NAME_MAX } from "../data/library";
import { isRealDay, todayKey } from "./dates";
import { blankDraft, isValidSet, newId } from "./workout";

export interface ExportData {
  schemaVersion: 2;
  app: "repbook";
  exportedAt: number;
  draft: Draft;
  history: Workout[];
}

export interface ImportResult {
  data: Backup;
  lastExportAt: number | null;
  source: "repbook" | "legacy";
}

export function buildExport(
  state: { draft: Draft; history: Workout[]; lastExportAt?: number | null },
  fallbackNow: number,
): ExportData {
  return {
    schemaVersion: 2,
    app: "repbook",
    exportedAt: state.lastExportAt ?? fallbackNow,
    draft: state.draft,
    history: state.history,
  };
}

export function cloneBackup(state: Backup): Backup {
  return JSON.parse(JSON.stringify({ draft: state.draft, history: state.history })) as Backup;
}

// ---------------------------------------------------------------------------
// Legacy schemaVersion 1 (push-ups / planks) validation and migration
// ---------------------------------------------------------------------------

interface LegacyDef {
  id: string;
  name: string;
  kind: "reps" | "time";
}

interface LegacySet {
  id: string;
  exerciseId: string;
  reps: number;
  date: string;
}

interface LegacyData {
  goal: number;
  custom: LegacyDef[];
  builtinNames: Record<string, string>;
  lastExportAt: number | null;
  sets: LegacySet[];
}

const LEGACY_BUILTIN: { id: string; name: string; group: string }[] = [
  { id: "pushup", name: "Push-ups", group: "Chest" },
  { id: "plank", name: "Planks", group: "Core" },
];

const LEGACY_NAME_MAX = 24;

function cleanLegacyNames(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const b of LEGACY_BUILTIN) {
    const v = (raw as Record<string, unknown>)[b.id];
    if (typeof v === "string") {
      const name = v.trim().replace(/\s+/g, " ");
      if (name && name.length <= LEGACY_NAME_MAX && name !== b.name) out[b.id] = name;
    }
  }
  return out;
}

function validLegacyDef(d: unknown): d is LegacyDef {
  if (!d || typeof d !== "object") return false;
  const x = d as Partial<LegacyDef>;
  return (
    typeof x.id === "string" &&
    /^[a-z0-9-]{1,40}$/.test(x.id) &&
    !LEGACY_BUILTIN.some((b) => b.id === x.id) &&
    typeof x.name === "string" &&
    x.name.trim().length > 0 &&
    x.name.length <= LEGACY_NAME_MAX &&
    (x.kind === "reps" || x.kind === "time")
  );
}

function legacyDayValid(day: string): boolean {
  return isRealDay(day);
}

// Convert flat old sets (date + exerciseId + reps) into Repbook workouts grouped by day.
// Old sets had no weight, so each becomes 0 kg × old value.
export function migrateLegacyData(legacy: LegacyData, today: string): Backup {
  const names = new Map<string, { name: string; group: string }>();
  for (const b of LEGACY_BUILTIN) {
    names.set(b.id, { name: legacy.builtinNames[b.id] ?? b.name, group: b.group });
  }
  for (const c of legacy.custom) names.set(c.id, { name: c.name.trim(), group: CUSTOM_GROUP });

  const byDay = new Map<string, LegacySet[]>();
  for (const s of legacy.sets) {
    if (!names.has(s.exerciseId)) continue;
    const list = byDay.get(s.date);
    if (list) list.push(s);
    else byDay.set(s.date, [s]);
  }

  const history: Workout[] = [];
  for (const [day, sets] of byDay.entries()) {
    const order: string[] = [];
    const grouped = new Map<string, LegacySet[]>();
    for (const s of sets) {
      if (!grouped.has(s.exerciseId)) {
        grouped.set(s.exerciseId, []);
        order.push(s.exerciseId);
      }
      const list = grouped.get(s.exerciseId);
      if (list) list.push(s);
    }
    const exercises: ExerciseLog[] = order.map((exId) => {
      const meta = names.get(exId) ?? { name: exId, group: CUSTOM_GROUP };
      return {
        id: newId("e"),
        name: meta.name,
        group: meta.group,
        sets: (grouped.get(exId) ?? []).map((s) => ({
          id: newId("s"),
          weight: "0",
          reps: String(s.reps),
          done: true,
        })),
      };
    });
    history.push({ id: newId("w"), name: "Workout", day, exercises });
  }
  history.sort((a, b) => b.day.localeCompare(a.day));
  return { draft: blankDraft(today), history };
}

export function cleanStoredBackup(raw: unknown, today: string): Backup | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const res = validateV2({ app: "repbook", history: r.history, draft: r.draft }, today);
  return typeof res === "string" ? null : res.data;
}

// Lenient migration of the state stored by the old mobile app. Returns null when it isn't old state.
export function migrateLegacyStored(raw: unknown, today: string): Backup | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (!Array.isArray(s.sets)) return null;
  // Must look like the old shape, not a Repbook backup.
  if (s.draft !== undefined || s.history !== undefined) return null;
  const custom: LegacyDef[] = Array.isArray(s.custom)
    ? (s.custom as unknown[]).filter(validLegacyDef).map((d) => ({ id: d.id, name: d.name.trim(), kind: d.kind }))
    : [];
  const known = new Set([...LEGACY_BUILTIN.map((b) => b.id), ...custom.map((c) => c.id)]);
  const ids = new Set<string>();
  const sets: LegacySet[] = [];
  for (const rawSet of s.sets as unknown[]) {
    if (!rawSet || typeof rawSet !== "object") continue;
    const x = rawSet as Partial<LegacySet>;
    if (typeof x.id !== "string" || ids.has(x.id)) continue;
    if (typeof x.exerciseId !== "string" || !known.has(x.exerciseId)) continue;
    if (typeof x.reps !== "number" || !Number.isInteger(x.reps) || x.reps < 1 || x.reps > 9999) continue;
    if (typeof x.date !== "string" || !legacyDayValid(x.date) || x.date > today) continue;
    ids.add(x.id);
    sets.push({ id: x.id, exerciseId: x.exerciseId, reps: x.reps, date: x.date });
  }
  return migrateLegacyData(
    {
      goal: 5,
      custom,
      builtinNames: cleanLegacyNames(s.builtinNames),
      lastExportAt: typeof s.lastExport === "number" ? s.lastExport : null,
      sets,
    },
    today,
  );
}

function validateLegacyExport(
  x: Record<string, unknown>,
  today: string,
): { data: Backup; lastExportAt: number | null } | string {
  const settings = x.settings;
  if (!Array.isArray(x.sets) || !settings || typeof settings !== "object") {
    return "The file is not an export from this app.";
  }
  if (x.sets.length > 20000) return "The file has more than 20,000 sets.";
  const st = settings as Record<string, unknown>;
  const goal = st.weeklyGoal;
  if (typeof goal !== "number" || !Number.isInteger(goal) || goal < 1 || goal > 7) {
    return "The weekly goal in the file is out of range.";
  }
  const rawDefs: unknown = st.exercises === undefined ? [] : st.exercises;
  if (
    !Array.isArray(rawDefs) ||
    !rawDefs.every(validLegacyDef) ||
    new Set(rawDefs.map((v) => (v as LegacyDef).id)).size !== rawDefs.length
  ) {
    return "The exercises in the file are not valid.";
  }
  const defs = (rawDefs as LegacyDef[]).map((d) => ({ id: d.id, name: d.name.trim(), kind: d.kind }));
  const known = new Set([...LEGACY_BUILTIN.map((b) => b.id), ...defs.map((d) => d.id)]);
  const ids = new Set<string>();
  const sets: LegacySet[] = [];
  for (const raw of x.sets as unknown[]) {
    if (!raw || typeof raw !== "object") return "A set id is missing or repeated.";
    const s = raw as Record<string, unknown>;
    if (typeof s.id !== "string" || !s.id || s.id.length > 80 || ids.has(s.id)) {
      return "A set id is missing or repeated.";
    }
    ids.add(s.id);
    if (typeof s.exerciseId !== "string" || !known.has(s.exerciseId)) return "A set has an unknown exercise.";
    if (typeof s.reps !== "number" || !Number.isInteger(s.reps) || s.reps < 1 || s.reps > 9999) {
      return "A set has a value outside 1 to 9999.";
    }
    if (typeof s.date !== "string" || !legacyDayValid(s.date) || s.date > today) {
      return "A set has an invalid or future date.";
    }
    sets.push({ id: s.id, exerciseId: s.exerciseId, reps: s.reps, date: s.date });
  }
  return {
    data: migrateLegacyData(
      {
        goal,
        custom: defs,
        builtinNames: cleanLegacyNames(st.builtinNames),
        lastExportAt: typeof st.lastExportAt === "number" ? st.lastExportAt : null,
        sets,
      },
      today,
    ),
    lastExportAt: typeof st.lastExportAt === "number" ? st.lastExportAt : null,
  };
}

// ---------------------------------------------------------------------------
// SchemaVersion 2 validation
// ---------------------------------------------------------------------------

function cleanName(raw: unknown, max: number, fallback: string): string {
  const s = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
  return (s || fallback).slice(0, max);
}

function asText(raw: unknown): string | null {
  if (typeof raw === "string") return raw.trim().slice(0, 24);
  if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
  return null;
}

function parseSets(
  raw: unknown,
  seenSetIds: Set<string>,
  requireValid: boolean,
): WorkoutSet[] | null {
  if (!Array.isArray(raw)) return null;
  if (requireValid && raw.length === 0) return null;
  if (raw.length > 1000) return null;
  const sets: WorkoutSet[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== "string" || !s.id || s.id.length > 80 || seenSetIds.has(s.id)) return null;
    const weight = asText(s.weight);
    const reps = asText(s.reps);
    if (weight === null || reps === null) return null;
    const set: WorkoutSet = { id: s.id, weight, reps, done: s.done === true && isValidSet({ weight, reps }) };
    if (requireValid) {
      if (!isValidSet(set)) return null;
      set.done = true;
    }
    seenSetIds.add(s.id);
    sets.push(set);
  }
  return sets;
}

function parseExercises(
  raw: unknown,
  seenExerciseIds: Set<string>,
  seenSetIds: Set<string>,
  requireValid: boolean,
): ExerciseLog[] | null {
  if (!Array.isArray(raw)) return null;
  if (requireValid && raw.length === 0) return null;
  if (raw.length > 200) return null;
  const exercises: ExerciseLog[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const e = item as Record<string, unknown>;
    if (typeof e.id !== "string" || !e.id || e.id.length > 80 || seenExerciseIds.has(e.id)) return null;
    const name = typeof e.name === "string" ? e.name.trim().replace(/\s+/g, " ") : "";
    if (!name || name.length > NAME_MAX) return null;
    const group = cleanName(e.group, GROUP_MAX, CUSTOM_GROUP);
    const sets = parseSets(e.sets, seenSetIds, requireValid);
    if (!sets) return null;
    seenExerciseIds.add(e.id);
    exercises.push({ id: e.id, name, group, sets });
  }
  return exercises;
}

function validateV2(x: Record<string, unknown>, today: string): ImportResult | string {
  if (x.app !== "repbook" || !Array.isArray(x.history)) return "The file is not an export from this app.";
  if (x.history.length > 20000) return "The file has more than 20,000 workouts.";

  const seenWorkoutIds = new Set<string>();
  const seenExerciseIds = new Set<string>();
  const seenSetIds = new Set<string>();

  const draftRaw = x.draft;
  let draft: Draft;
  if (!draftRaw || typeof draftRaw !== "object") return "The draft workout in the file is not valid.";
  {
    const d = draftRaw as Record<string, unknown>;
    const day = typeof d.day === "string" && isRealDay(d.day) && d.day <= today ? d.day : today;
    const exercises = parseExercises(d.exercises, seenExerciseIds, seenSetIds, false);
    if (!exercises) return "The draft workout in the file is not valid.";
    draft = {
      id: "draft",
      name: cleanName(d.name, NAME_MAX, DEFAULT_DRAFT_NAME),
      day,
      exercises,
    };
  }

  const history: Workout[] = [];
  for (const item of x.history as unknown[]) {
    if (!item || typeof item !== "object") return "A workout in the file is not valid.";
    const w = item as Record<string, unknown>;
    if (
      typeof w.id !== "string" ||
      !w.id ||
      w.id.length > 80 ||
      w.id === "draft" ||
      seenWorkoutIds.has(w.id)
    ) {
      return "A workout in the file is not valid.";
    }
    if (typeof w.day !== "string" || !isRealDay(w.day)) return "A date in the file is invalid or in the future.";
    if (w.day > today) return "A date in the file is invalid or in the future.";
    const exercises = parseExercises(w.exercises, seenExerciseIds, seenSetIds, true);
    if (!exercises) return "A workout in the file is not valid.";
    seenWorkoutIds.add(w.id);
    history.push({
      id: w.id,
      name: cleanName(w.name, NAME_MAX, DEFAULT_DRAFT_NAME),
      day: w.day,
      exercises,
    });
  }

  return {
    data: { draft, history },
    lastExportAt: typeof x.exportedAt === "number" && Number.isFinite(x.exportedAt) ? x.exportedAt : null,
    source: "repbook",
  };
}

// Validate everything before anything is replaced. Returns cleaned data or a human-readable error.
export function validateImport(text: string, today: string = todayKey()): ImportResult | string {
  if (text.length > 2000000) return "The file is larger than 2 MB.";
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return "The file is not valid JSON.";
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return "The file is not an export from this app.";
  }
  const x = parsed as Record<string, unknown>;
  if (x.schemaVersion === 1) {
    if (x.sets === undefined && x.settings === undefined) return "The file is not an export from this app.";
    const res = validateLegacyExport(x, today);
    if (typeof res === "string") return res;
    return { data: res.data, lastExportAt: res.lastExportAt, source: "legacy" };
  }
  if (x.schemaVersion === 2) return validateV2(x, today);
  return "The file is not an export from this app.";
}

// Random names used by the library filter in tests/UI; kept here so test files can import LIBRARY too.
export const LIBRARY_SIZE = LIBRARY.length;
