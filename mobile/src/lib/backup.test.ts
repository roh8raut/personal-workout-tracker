import assert from "node:assert/strict";
import type { Backup, Draft, Workout } from "../types";
import { LIBRARY_SIZE } from "./backup";
import {
  buildExport,
  cleanStoredBackup,
  cloneBackup,
  migrateLegacyData,
  migrateLegacyStored,
  validateImport,
} from "./backup";

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ok ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}`);
    throw err;
  }
}

const TODAY = "2026-12-28";

function sampleDraft(): Draft {
  return {
    id: "draft",
    name: "Push Day",
    day: "2026-12-28",
    exercises: [
      {
        id: "draft-e1",
        name: "Barbell Bench Press",
        group: "Chest",
        sets: [
          { id: "draft-s1", weight: "80", reps: "8", done: true },
          { id: "draft-s2", weight: "", reps: "10", done: false },
        ],
      },
    ],
  };
}

function sampleHistory(): Workout[] {
  return [
    {
      id: "w2",
      name: "Lower Body",
      day: "2026-12-27",
      exercises: [
        {
          id: "w2-e1",
          name: "Barbell Squat",
          group: "Legs",
          sets: [
            { id: "w2-s1", weight: "105", reps: "5", done: true },
            { id: "w2-s2", weight: "110", reps: "5", done: true },
          ],
        },
      ],
    },
    {
      id: "w1",
      name: "Push Day",
      day: "2026-12-20",
      exercises: [
        {
          id: "w1-e1",
          name: "Barbell Bench Press",
          group: "Chest",
          sets: [{ id: "w1-s1", weight: "80", reps: "8", done: true }],
        },
      ],
    },
  ];
}

function legacyExport() {
  return {
    schemaVersion: 1,
    settings: {
      weeklyGoal: 5,
      lastExportAt: 1798451131535,
      exercises: [
        { id: "custom-1", name: "Diamond Push-ups", kind: "reps" },
        { id: "custom-2", name: "Wall Sit", kind: "time" },
      ],
      builtinNames: { pushup: "Press-ups" },
    },
    sets: [
      { id: "l1", exerciseId: "pushup", reps: 20, date: "2026-12-10" },
      { id: "l2", exerciseId: "pushup", reps: 15, date: "2026-12-10" },
      { id: "l3", exerciseId: "plank", reps: 60, date: "2026-12-10" },
      { id: "l4", exerciseId: "custom-1", reps: 12, date: "2026-12-08" },
      { id: "l5", exerciseId: "custom-2", reps: 90, date: "2026-12-08" },
    ],
  };
}

console.log("schema v2 export / import");
test("library has the eight Repbook exercises", () => {
  assert.equal(LIBRARY_SIZE, 8);
});
test("buildExport writes a schema 2 Repbook payload and round-trips", () => {
  const draft = sampleDraft();
  const history = sampleHistory();
  const payload = buildExport({ draft, history, lastExportAt: 12345 }, 99999);
  assert.equal(payload.schemaVersion, 2);
  assert.equal(payload.app, "repbook");
  assert.equal(payload.exportedAt, 12345);
  assert.deepEqual(payload.draft, draft);
  assert.deepEqual(payload.history, history);

  const fallback = buildExport({ draft, history }, 777);
  assert.equal(fallback.exportedAt, 777);

  const result = validateImport(JSON.stringify(payload, null, 2), TODAY);
  assert.notEqual(typeof result, "string", "expected valid import");
  if (typeof result !== "string") {
    assert.equal(result.source, "repbook");
    assert.equal(result.lastExportAt, 12345);
    assert.deepEqual(result.data.draft, draft);
    assert.deepEqual(result.data.history, history);
  }
});
test("import trims names, normalizes draft done flags and accepts numeric strings", () => {
  const raw = {
    schemaVersion: 2,
    app: "repbook",
    exportedAt: 555,
    draft: {
      id: "ignored",
      name: "  Leg   Day  ",
      day: "2026-12-27",
      exercises: [
        {
          id: "e1",
          name: "  Front   Squat ",
          group: "  Legs  ",
          sets: [
            { id: "s1", weight: 100, reps: 5, done: true },
            { id: "s2", weight: "80", reps: "0", done: true },
          ],
        },
      ],
    },
    history: [
      {
        id: "w1",
        name: " ",
        day: "2026-12-20",
        exercises: [
          {
            id: "e2",
            name: "Deadlift",
            group: "",
            sets: [{ id: "s3", weight: "120.5", reps: "3", done: false }],
          },
        ],
      },
    ],
  };
  const res = validateImport(JSON.stringify(raw), TODAY);
  assert.notEqual(typeof res, "string");
  if (typeof res !== "string") {
    assert.equal(res.lastExportAt, 555);
    assert.equal(res.data.draft.id, "draft");
    assert.equal(res.data.draft.name, "Leg Day");
    assert.equal(res.data.draft.exercises[0].name, "Front Squat");
    assert.equal(res.data.draft.exercises[0].group, "Legs");
    assert.equal(res.data.draft.exercises[0].sets[0].weight, "100");
    assert.equal(res.data.draft.exercises[0].sets[0].done, true);
    assert.equal(res.data.draft.exercises[0].sets[1].done, false);
    assert.equal(res.data.history[0].name, "Untitled Workout");
    assert.equal(res.data.history[0].exercises[0].group, "Custom");
    assert.equal(res.data.history[0].exercises[0].sets[0].weight, "120.5");
    assert.equal(res.data.history[0].exercises[0].sets[0].done, true);
  }
});
test("invalid schema 2 imports are rejected with messages", () => {
  const base = () => ({
    schemaVersion: 2,
    app: "repbook",
    draft: sampleDraft(),
    history: sampleHistory(),
  });
  const bad = (mutate: (x: any) => void) => {
    const x = base();
    mutate(x);
    return validateImport(JSON.stringify(x), TODAY);
  };

  assert.equal(typeof validateImport("{not json", TODAY), "string");
  assert.equal(typeof validateImport("[]", TODAY), "string");
  assert.equal(typeof validateImport("123", TODAY), "string");
  assert.equal(validateImport("{}", TODAY), "The file is not an export from this app.");
  assert.equal(validateImport("x".repeat(2_000_001), TODAY), "The file is larger than 2 MB.");
  assert.equal(typeof bad((x) => (x.schemaVersion = 3)), "string");
  assert.equal(typeof bad((x) => (x.app = "other")), "string");
  assert.equal(typeof bad((x) => (x.history = null)), "string");
  assert.equal(typeof bad((x) => (x.draft = null)), "string");
  assert.equal(typeof bad((x) => (x.draft.exercises[0].sets[0].weight = null)), "string");
  assert.equal(typeof bad((x) => (x.history[0].id = "draft")), "string");
  assert.equal(typeof bad((x) => (x.history[1].id = x.history[0].id)), "string");
  assert.equal(typeof bad((x) => (x.history[0].day = "2026-12-29")), "string");
  assert.equal(typeof bad((x) => (x.history[0].day = "2026-02-30")), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises = [])), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises[0].sets = [])), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises[0].sets[0].weight = "-1")), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises[0].sets[0].reps = "0")), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises[0].name = "")), "string");
  assert.equal(typeof bad((x) => (x.history[0].exercises[0].sets[0].id = x.history[0].exercises[0].sets[1].id)), "string");
  assert.equal(typeof bad((x) => (x.draft.exercises[0].id = x.history[0].exercises[0].id)), "string");
  assert.equal(typeof bad((x) => (x.history = Array.from({ length: 20001 }, (_, i) => ({ ...sampleHistory()[0], id: `w${i}`, exercises: [{ ...sampleHistory()[0].exercises[0], id: `e${i}`, sets: [{ ...sampleHistory()[0].exercises[0].sets[0], id: `s${i}` }] }] })))), "string");
});
test("draft may be empty and have blank sets", () => {
  const raw = {
    schemaVersion: 2,
    app: "repbook",
    draft: {
      id: "draft",
      name: "",
      day: "not-a-day",
      exercises: [
        { id: "e1", name: "Squat", group: "Legs", sets: [{ id: "s1", weight: "", reps: "", done: false }] },
      ],
    },
    history: [],
  };
  const res = validateImport(JSON.stringify(raw), TODAY);
  assert.notEqual(typeof res, "string");
  if (typeof res !== "string") {
    assert.equal(res.lastExportAt, null);
    assert.equal(res.data.draft.name, "Untitled Workout");
    assert.equal(res.data.draft.day, TODAY);
    assert.equal(res.data.draft.exercises[0].sets[0].done, false);
  }
});

console.log("legacy migration");
test("old schema 1 export migrates to 0 kg workouts grouped by day", () => {
  const res = validateImport(JSON.stringify(legacyExport()), TODAY);
  assert.notEqual(typeof res, "string");
  if (typeof res !== "string") {
    assert.equal(res.source, "legacy");
    assert.equal(res.lastExportAt, 1798451131535);
    assert.equal(res.data.history.length, 2);
    const [first, second] = res.data.history;
    assert.equal(first.day, "2026-12-10");
    assert.equal(first.name, "Workout");
    assert.deepEqual(
      first.exercises.map((e) => [e.name, e.group, e.sets.length]),
      [
        ["Press-ups", "Chest", 2],
        ["Planks", "Core", 1],
      ],
    );
    assert.deepEqual(
      first.exercises[0].sets.map((s) => [s.weight, s.reps, s.done]),
      [
        ["0", "20", true],
        ["0", "15", true],
      ],
    );
    assert.equal(second.day, "2026-12-08");
    assert.deepEqual(
      second.exercises.map((e) => [e.name, e.group, e.sets[0].reps]),
      [
        ["Diamond Push-ups", "Custom", "12"],
        ["Wall Sit", "Custom", "90"],
      ],
    );
    assert.deepEqual(res.data.draft, {
      id: "draft",
      name: "Untitled Workout",
      day: TODAY,
      exercises: [],
    });
    const ids = new Set<string>();
    for (const w of res.data.history) {
      assert.equal(ids.has(w.id), false);
      ids.add(w.id);
      for (const e of w.exercises) {
        assert.equal(ids.has(e.id), false);
        ids.add(e.id);
        for (const s of e.sets) {
          assert.equal(ids.has(s.id), false);
          ids.add(s.id);
        }
      }
    }
  }
});
test("old schema 1 imports are validated strictly", () => {
  const mutate = (fn: (x: any) => void) => {
    const x = legacyExport();
    fn(x);
    return validateImport(JSON.stringify(x), TODAY);
  };
  assert.equal(mutate((x) => (x.settings.weeklyGoal = 0)), "The weekly goal in the file is out of range.");
  assert.equal(mutate((x) => (x.settings.weeklyGoal = 8)), "The weekly goal in the file is out of range.");
  assert.equal(mutate((x) => (x.settings.exercises.push({ id: "custom-1", name: "Dup", kind: "reps" }))), "The exercises in the file are not valid.");
  assert.equal(mutate((x) => (x.settings.exercises.push({ id: "pushup", name: "Bad", kind: "reps" }))), "The exercises in the file are not valid.");
  assert.equal(mutate((x) => (x.settings.exercises.push({ id: "custom-3", name: "Bad", kind: "other" }))), "The exercises in the file are not valid.");
  assert.equal(mutate((x) => (x.settings.exercises.push({ id: "custom-3", name: "   ", kind: "reps" }))), "The exercises in the file are not valid.");
  assert.equal(mutate((x) => (x.settings.exercises = "nope")), "The exercises in the file are not valid.");
  assert.equal(mutate((x) => x.sets.push({ id: "l1", exerciseId: "pushup", reps: 5, date: "2026-12-01" })), "A set id is missing or repeated.");
  assert.equal(mutate((x) => x.sets.push({ id: "", exerciseId: "pushup", reps: 5, date: "2026-12-01" })), "A set id is missing or repeated.");
  assert.equal(mutate((x) => x.sets.push({ id: "l9", exerciseId: "missing", reps: 5, date: "2026-12-01" })), "A set has an unknown exercise.");
  assert.equal(mutate((x) => x.sets.push({ id: "l9", exerciseId: "pushup", reps: 1.5, date: "2026-12-01" })), "A set has a value outside 1 to 9999.");
  assert.equal(mutate((x) => x.sets.push({ id: "l9", exerciseId: "pushup", reps: 0, date: "2026-12-01" })), "A set has a value outside 1 to 9999.");
  assert.equal(mutate((x) => x.sets.push({ id: "l9", exerciseId: "pushup", reps: 5, date: "2026-12-29" })), "A set has an invalid or future date.");
  assert.equal(mutate((x) => x.sets.push({ id: "l9", exerciseId: "pushup", reps: 5, date: "2026-02-30" })), "A set has an invalid or future date.");
  const x = legacyExport();
  x.sets = [];
  assert.notEqual(typeof validateImport(JSON.stringify(x), TODAY), "string");
  const missingSettings = legacyExport() as any;
  delete missingSettings.settings;
  assert.equal(validateImport(JSON.stringify(missingSettings), TODAY), "The file is not an export from this app.");
  const missingSets = legacyExport() as any;
  delete missingSets.sets;
  assert.equal(validateImport(JSON.stringify(missingSets), TODAY), "The file is not an export from this app.");
});
test("macro-style helper migration preserves built-in renames and custom groups", () => {
  const data = migrateLegacyData(
    {
      goal: 5,
      custom: [{ id: "custom-9", name: "Burpees", kind: "reps" }],
      builtinNames: { pushup: "Press-ups" },
      lastExportAt: null,
      sets: [
        { id: "a", exerciseId: "pushup", reps: 10, date: "2026-12-02" },
        { id: "b", exerciseId: "custom-9", reps: 8, date: "2026-12-01" },
        { id: "c", exerciseId: "plank", reps: 45, date: "2026-12-02" },
      ],
    },
    TODAY,
  );
  assert.deepEqual(data.history.map((w) => w.day), ["2026-12-02", "2026-12-01"]);
  assert.deepEqual(data.history[1].exercises[0], {
    ...data.history[1].exercises[0],
    name: "Burpees",
    group: "Custom",
  });
  assert.equal(data.history[0].exercises[0].name, "Press-ups");
  assert.equal(data.history[0].exercises[1].name, "Planks");
});
test("migrateLegacyStored reads old AsyncStorage shape leniently", () => {
  const raw = {
    goal: 5,
    sets: [
      { id: "s1", exerciseId: "pushup", reps: 20, date: "2026-12-10" },
      { id: "s1", exerciseId: "pushup", reps: 99, date: "2026-12-10" }, // duplicate
      { id: "s2", exerciseId: "unknown", reps: 10, date: "2026-12-10" }, // unknown exercise
      { id: "s3", exerciseId: "plank", reps: 0, date: "2026-12-10" }, // out of range
      { id: "s4", exerciseId: "plank", reps: 30, date: "2026-12-29" }, // future
      { id: "s5", exerciseId: "plank", reps: 30, date: "2026-02-30" }, // bad date
      { id: "s6", exerciseId: "plank", reps: 30, date: "2026-12-09" },
      { id: "s7", exerciseId: "c1", reps: 12, date: "2026-12-09", extra: true },
      { id: "s8", exerciseId: "c2", reps: 10, date: "2026-12-08" },
    ],
    custom: [
      { id: "c1", name: "Burpees", kind: "reps" },
      { id: "c2", name: "Bad Name", kind: "invalid" },
      { id: "pushup", name: "Blocked", kind: "reps" },
    ],
    builtinNames: { pushup: "Press-ups", plank: "  Hold  ", bad: "Ignored" },
    lastExport: 123,
    backup: { anything: true },
  };
  const migrated = migrateLegacyStored(raw, TODAY);
  assert.ok(migrated);
  if (migrated) {
    assert.equal(migrated.history.length, 2);
    assert.deepEqual(migrated.history.map((w) => w.day), ["2026-12-10", "2026-12-09"]);
    const first = migrated.history[0];
    assert.deepEqual(
      first.exercises.map((e) => [e.name, e.sets.length]),
      [["Press-ups", 1]],
    );
    const second = migrated.history[1];
    assert.deepEqual(
      second.exercises.map((e) => [e.name, e.group, e.sets[0].reps]),
      [
        ["Hold", "Core", "30"],
        ["Burpees", "Custom", "12"],
      ],
    );
  }
  assert.equal(migrateLegacyStored({ sets: [] }, TODAY)?.history.length, 0);
  assert.equal(migrateLegacyStored({ draft: sampleDraft(), history: [] }, TODAY), null);
  assert.equal(migrateLegacyStored(null, TODAY), null);
  assert.equal(migrateLegacyStored({ foo: "bar" }, TODAY), null);
});
test("migrateLegacyStored handles old users with custom exercises only and no builtin names", () => {
  const migrated = migrateLegacyStored(
    {
      goal: 3,
      sets: [{ id: "s1", exerciseId: "c1", reps: 8, date: "2026-12-01" }],
      custom: [{ id: "c1", name: "Pull-ups", kind: "reps" }],
    },
    TODAY,
  );
  assert.ok(migrated);
  assert.equal(migrated?.history[0].exercises[0].name, "Pull-ups");
});

console.log("stored backups");
test("cleanStoredBackup validates stored Repbook snapshots", () => {
  const backup: Backup = { draft: sampleDraft(), history: sampleHistory() };
  const cleaned = cleanStoredBackup(backup, TODAY);
  assert.deepEqual(cleaned, backup);
  assert.equal(cleanStoredBackup({ draft: sampleDraft(), history: null }, TODAY), null);
  assert.equal(cleanStoredBackup({ draft: sampleDraft(), history: [{ ...sampleHistory()[0], day: "2027-01-01" }] }, TODAY), null);
  assert.equal(cleanStoredBackup({ sets: [] }, TODAY), null);
});
test("cloneBackup deep-copies draft and history", () => {
  const source: Backup = { draft: sampleDraft(), history: sampleHistory() };
  const copy = cloneBackup(source);
  assert.deepEqual(copy, source);
  copy.history[0].name = "Changed";
  copy.draft.exercises[0].sets[0].weight = "1";
  assert.equal(source.history[0].name, "Lower Body");
  assert.equal(source.draft.exercises[0].sets[0].weight, "80");
});

console.log(`\n${passed} backup tests passed.`);
