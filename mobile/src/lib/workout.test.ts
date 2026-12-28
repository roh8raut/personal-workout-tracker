import assert from "node:assert/strict";
import type { BestRecord, Workout } from "../types";
import {
  dateKey,
  exportDate,
  fmtDay,
  headerDate,
  isRealDay,
  mondayOf,
  parseDay,
  shift,
  todayKey,
} from "./dates";
import {
  HEATMAP_WEEKS,
  bestRecords,
  blankDraft,
  blankSet,
  doneSets,
  formatNumber,
  heatmapData,
  isValidSet,
  newId,
  previousExercise,
  recentVolume,
  recentWorkouts,
  savedSets,
  setLevel,
  sortedHistory,
  streak,
  validDay,
  volume,
  weeklyVolume,
} from "./workout";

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

function set(weight: string, reps: string, done = true) {
  return { id: newId("s"), weight, reps, done };
}

function workout(id: string, day: string, exercises: Workout["exercises"]): Workout {
  return { id, name: "Test Workout", day, exercises };
}

console.log("dates");
test("date keys and day formats", () => {
  const d = new Date(2026, 11, 28, 15, 30);
  assert.equal(dateKey(d), "2026-12-28");
  assert.equal(todayKey(d), "2026-12-28");
  assert.equal(shift(d, 4).getDate(), 1);
  assert.equal(parseDay("2026-12-27").getDate(), 27);
  assert.equal(parseDay("2026-12-27").getHours(), 12);
  assert.equal(fmtDay("2026-12-27"), "Dec 27");
  assert.equal(headerDate(d), "Mon, Dec 28");
  assert.equal(mondayOf(new Date(2026, 11, 30, 12)).getDate(), 28);
  assert.equal(mondayOf(new Date(2026, 11, 28, 12)).getDate(), 28);
  assert.equal(exportDate(new Date(2026, 11, 28, 12).getTime()), "Dec 28, 2026");
});
test("isRealDay rejects impossible dates", () => {
  assert.equal(isRealDay("2026-12-28"), true);
  assert.equal(isRealDay("2026-02-29"), false);
  assert.equal(isRealDay("2024-02-29"), true);
  assert.equal(isRealDay("2026-13-01"), false);
  assert.equal(isRealDay("12-28-2026"), false);
});

console.log("sets and drafts");
test("valid set rules match the Repbook logger", () => {
  assert.equal(isValidSet({ weight: "0", reps: "12" }), true);
  assert.equal(isValidSet({ weight: "80", reps: "8" }), true);
  assert.equal(isValidSet({ weight: "82.5", reps: "1" }), true);
  assert.equal(isValidSet({ weight: "", reps: "8" }), false);
  assert.equal(isValidSet({ weight: "  ", reps: "8" }), false);
  assert.equal(isValidSet({ weight: "-1", reps: "8" }), false);
  assert.equal(isValidSet({ weight: "abc", reps: "8" }), false);
  assert.equal(isValidSet({ weight: "Infinity", reps: "8" }), false);
  assert.equal(isValidSet({ weight: "80", reps: "" }), false);
  assert.equal(isValidSet({ weight: "80", reps: "0" }), false);
  assert.equal(isValidSet({ weight: "80", reps: "-2" }), false);
  assert.equal(isValidSet({ weight: "80", reps: "2.5" }), false);
});
test("blank set, blank draft and unique ids", () => {
  const s = blankSet();
  assert.deepEqual(Object.keys(s).sort(), ["done", "id", "reps", "weight"]);
  assert.equal(s.weight, "");
  assert.equal(s.reps, "");
  assert.equal(s.done, false);
  const d = blankDraft("2026-12-28");
  assert.equal(d.id, "draft");
  assert.equal(d.name, "Untitled Workout");
  assert.equal(d.day, "2026-12-28");
  assert.deepEqual(d.exercises, []);
  const ids = new Set(Array.from({ length: 100 }, () => newId("x")));
  assert.equal(ids.size, 100);
});
test("doneSets keeps only done valid sets and volume sums weight x reps", () => {
  const draft = {
    ...blankDraft("2026-12-28"),
    exercises: [
      {
        id: "e1",
        name: "Bench",
        group: "Chest",
        sets: [
          set("80", "8", true),
          set("", "8", true),
          set("90", "5", false),
          set("0", "12", true),
        ],
      },
    ],
  };
  assert.equal(doneSets(draft).length, 2);
  assert.equal(volume(doneSets(draft)), 640);
  assert.equal(volume([set("2.5", "4")]), 10);
  assert.equal(volume([]), 0);
});
test("number formatting adds separators and trims to 2 decimals", () => {
  assert.equal(formatNumber(0), "0");
  assert.equal(formatNumber(1234), "1,234");
  assert.equal(formatNumber(1234567.891), "1,234,567.89");
  assert.equal(formatNumber(80.5), "80.5");
  assert.equal(formatNumber(1000.005), "1,000.01");
  assert.equal(formatNumber(Number.NaN), "0");
});
test("savedSets flattens all exercises", () => {
  const w = workout("w1", "2026-12-28", [
    { id: "e1", name: "Bench", group: "Chest", sets: [set("80", "8"), set("85", "6")] },
    { id: "e2", name: "Row", group: "Back", sets: [set("50", "10")] },
  ]);
  assert.equal(savedSets(w).length, 3);
});

console.log("derived stats");
test("streak counts consecutive days ending today or yesterday", () => {
  const today = new Date(2026, 11, 28, 12);
  const days = (...list: string[]) =>
    list.map((day, i) =>
      workout(`w${i}`, day, [{ id: `e${i}`, name: "Bench", group: "Chest", sets: [set("80", "8")] }]),
    );
  assert.equal(streak([], today), 0);
  assert.equal(streak(days("2026-12-26", "2026-12-27", "2026-12-28"), today), 3);
  assert.equal(streak(days("2026-12-25", "2026-12-26", "2026-12-27"), today), 3);
  assert.equal(streak(days("2026-12-24", "2026-12-26", "2026-12-27"), today), 2);
  assert.equal(streak(days("2026-12-28", "2026-12-28"), today), 1);
  assert.equal(streak(days("2026-12-26"), today), 0);
});
test("best records use heaviest set, ties to more reps, grouped case-insensitively", () => {
  const history: Workout[] = [
    workout("w1", "2026-12-20", [
      {
        id: "e1",
        name: "Bench Press",
        group: "Chest",
        sets: [set("80", "8"), set("90", "5"), set("90", "6"), set("-5", "20")],
      },
    ]),
    workout("w2", "2026-12-25", [
      { id: "e2", name: "bench press", group: "Chest", sets: [set("95", "3")] },
    ]),
    workout("w3", "2026-12-25", [
      { id: "e3", name: "Squat", group: "Legs", sets: [set("100", "5")] },
    ]),
    workout("w4", "2026-12-22", [
      { id: "e4", name: "Squat", group: "Legs", sets: [set("110", "3")] },
    ]),
    workout("w5", "2026-12-24", [
      { id: "e5", name: "Push-up", group: "Chest", sets: [set("0", "20")] },
    ]),
  ];
  const bests = bestRecords(history);
  assert.deepEqual(
    bests.map((b) => [b.name, b.weight, b.reps, b.day]),
    [
      ["bench press", 95, 3, "2026-12-25"],
      ["Push-up", 0, 20, "2026-12-24"],
      ["Squat", 110, 3, "2026-12-22"],
    ] satisfies [string, number, number, string][],
  );
  const tie = bestRecords([
    workout("t1", "2026-12-01", [
      { id: "e1", name: "Row", group: "Back", sets: [set("60", "8"), set("60", "10")] },
    ]),
  ]);
  assert.equal(tie[0].reps, 10);
});
test("previousExercise finds the latest saved matching exercise by name", () => {
  const history: Workout[] = [
    workout("w1", "2026-12-20", [
      { id: "e1", name: "Bench Press", group: "Chest", sets: [set("80", "8")] },
    ]),
    workout("w2", "2026-12-25", [
      { id: "e2", name: "bench press", group: "Chest", sets: [set("85", "7")] },
    ]),
  ];
  assert.equal(previousExercise(history, "Bench Press")?.sets[0].weight, "85");
  assert.equal(previousExercise(history, "  BENCH PRESS ")?.sets[0].weight, "85");
  assert.equal(previousExercise(history, "Deadlift"), undefined);
});
test("sortedHistory orders newest day first without mutating input", () => {
  const history: Workout[] = [
    workout("a", "2026-12-01", []),
    workout("b", "2026-12-28", []),
    workout("c", "2026-12-15", []),
  ];
  const copy = [...history];
  assert.deepEqual(sortedHistory(history).map((w) => w.id), ["b", "c", "a"]);
  assert.deepEqual(history, copy);
});

console.log("heatmap and volume windows");
test("setLevel thresholds", () => {
  assert.deepEqual([0, 1, 4, 5, 7, 8, 10, 11, 50].map(setLevel), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});
test("heatmap covers 14 Monday-start weeks ending this week", () => {
  const today = new Date(2026, 11, 28, 12); // Monday
  const mk = (day: string, sets: number) =>
    workout(`w-${day}`, day, [
      {
        id: `e-${day}`,
        name: "Bench",
        group: "Chest",
        sets: Array.from({ length: sets }, (_, i) => set("50", "5")),
      },
    ]);
  const history = [
    mk("2026-12-28", 2),
    mk("2026-12-27", 5),
    mk("2026-12-26", 10),
    mk("2026-12-25", 11),
    mk("2026-09-27", 3),
    mk("2027-01-04", 3),
  ];
  const data = heatmapData(history, today);
  assert.equal(data.weeks, HEATMAP_WEEKS);
  assert.equal(data.days.length, 98);
  assert.equal(data.days[0].day, "2026-09-28");
  assert.equal(data.days[97].day, "2027-01-03");
  assert.equal(data.days[97].future, true);
  assert.equal(data.days[0].future, false);
  const cell = (day: string) => data.days.find((d) => d.day === day)!;
  assert.equal(cell("2026-12-28").sets, 2);
  assert.equal(cell("2026-12-28").level, 1);
  assert.equal(cell("2026-12-27").level, 2);
  assert.equal(cell("2026-12-26").level, 3);
  assert.equal(cell("2026-12-25").level, 4);
  assert.equal(cell("2026-12-29").future, true);
  assert.equal(data.trainingDays, 4);
  assert.deepEqual(
    data.months.filter((m) => m.label).map((m) => [m.index, m.label, m.alignEnd]),
    [
      [1, "Oct", false],
      [5, "Nov", false],
      [10, "Dec", false],
    ],
  );
  assert.equal(data.months[12].alignEnd, true);
  assert.equal(data.months[11].alignEnd, false);
});
test("heatmap starts on the Monday before a mid-week today", () => {
  const wed = new Date(2026, 11, 30, 12);
  const data = heatmapData([], wed);
  assert.equal(data.days[0].day, "2026-09-28");
  assert.equal(data.days[97].day, "2027-01-03");
});
test("weeklyVolume buckets Monday-Sunday for six weeks", () => {
  const today = new Date(2026, 11, 30, 12); // Wednesday
  const mk = (day: string, weight: string, reps: string) =>
    workout(day, day, [{ id: `e-${day}`, name: "Lift", group: "Other", sets: [set(weight, reps)] }]);
  const history = [
    mk("2026-11-23", "10", "5"), // 50 week 0
    mk("2026-11-29", "20", "5"), // 100 week 0
    mk("2026-11-30", "5", "5"), // 25 week 1
    mk("2026-12-27", "30", "5"), // 150 week 4 (Dec 21-27)
    mk("2026-12-28", "80", "8"), // 640 week 5
    mk("2026-12-30", "100", "2"), // 200 week 5
    mk("2027-01-03", "10", "10"), // 100 week 5 (last day)
  ];
  const weeks = weeklyVolume(history, today);
  assert.deepEqual(
    weeks.map((w) => w.from),
    ["2026-11-23", "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"],
  );
  assert.deepEqual(
    weeks.map((w) => w.value),
    [150, 25, 0, 0, 150, 940],
  );
});
test("recentWorkouts and recentVolume cover the last 30 days inclusive", () => {
  const today = new Date(2026, 11, 30, 12);
  const mk = (day: string, weight: string, reps: string) =>
    workout(day, day, [{ id: `e-${day}`, name: "Lift", group: "Other", sets: [set(weight, reps)] }]);
  const history = [
    mk("2026-11-30", "10", "5"), // outside (31 days ago)
    mk("2026-12-01", "10", "5"), // inside (29 days ago)
    mk("2026-12-30", "20", "4"), // inside
    mk("2027-01-01", "99", "9"), // future, excluded
  ];
  assert.deepEqual(recentWorkouts(history, today).map((w) => w.day), ["2026-12-01", "2026-12-30"]);
  assert.equal(recentVolume(history, today), 130);
});
test("validDay accepts real dates up to today only", () => {
  assert.equal(validDay("2026-12-28", "2026-12-28"), true);
  assert.equal(validDay("2026-12-27", "2026-12-28"), true);
  assert.equal(validDay("2026-12-29", "2026-12-28"), false);
  assert.equal(validDay("2026-02-30", "2026-12-28"), false);
  assert.equal(validDay(20261228, "2026-12-28"), false);
});

console.log(`\n${passed} workout tests passed.`);
