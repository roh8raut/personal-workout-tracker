import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import type { Backup, ExerciseLog, Page, Workout, WorkoutSet } from "../types";
import { CUSTOM_GROUP, DEFAULT_DRAFT_NAME, GROUP_MAX, NAME_MAX } from "../data/library";
import { parseDay, todayKey } from "../lib/dates";
import {
  bestRecords,
  blankDraft,
  blankSet,
  doneSets,
  isValidSet,
  newId,
  streak,
} from "../lib/workout";
import { buildExport, cloneBackup, validateImport, type ImportResult } from "../lib/backup";
import { emptyState, loadState, saveSnapshot } from "../lib/storage";
import { pickBackupText, saveBackupFile } from "../lib/files";
import { haptic } from "../lib/haptics";

export type SheetKind = "add" | "new" | "workout" | "data" | "rename";

export interface ConfirmRequest {
  title: string;
  body: string;
  okLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export interface DataFeedback {
  text: string;
  error: boolean;
}

function cleanExerciseName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, NAME_MAX);
}

export function useWorkoutStore() {
  const [state, setState] = useState(() => emptyState(todayKey()));
  const [loaded, setLoaded] = useState(false);
  const [page, setPageState] = useState<Page>("home");
  const [today, setToday] = useState(() => todayKey());
  const [notice, setNotice] = useState("");
  const [sheet, setSheetState] = useState<SheetKind | null>(null);
  const [query, setQuery] = useState("");
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [renameTarget, setRenameTarget] = useState<ExerciseLog | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [dataFeedback, setDataFeedback] = useState<DataFeedback | null>(null);
  const [busy, setBusy] = useState<"export" | "import" | null>(null);

  // Load once, migrating data saved by the old push-ups/planks app if needed.
  useEffect(() => {
    let alive = true;
    void (async () => {
      const loadedState = await loadState(todayKey());
      if (!alive) return;
      if (loadedState) setState(loadedState);
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Persist locally. A short debounce avoids a write on every keystroke while still saving quickly.
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      void saveSnapshot(state);
    }, 100);
    return () => clearTimeout(timer);
  }, [state, loaded]);

  // Keep "today" current if the app stays open past midnight.
  useEffect(() => {
    const refresh = () => setToday(todayKey());
    const sub = AppState.addEventListener("change", (status) => {
      if (status === "active") refresh();
    });
    const timer = setInterval(refresh, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  const todayDate = useMemo(() => parseDay(today), [today]);
  const done = useMemo(() => doneSets(state.draft), [state.draft]);
  const bests = useMemo(() => bestRecords(state.history), [state.history]);
  const streakCount = useMemo(
    () => streak(state.history, todayDate),
    [state.history, todayDate],
  );

  const setPage = useCallback(
    (next: Page) => {
      setPageState((current) => {
        if (current !== next) haptic("tap");
        return next;
      });
    },
    [],
  );

  const updateDraft = useCallback((change: Partial<Pick<typeof state.draft, "name" | "exercises" | "day">>) => {
    setState((s) => ({ ...s, draft: { ...s.draft, ...change } }));
  }, []);

  const setDraftName = useCallback((name: string) => {
    setState((s) => ({ ...s, draft: { ...s.draft, name } }));
  }, []);

  const setExerciseSets = useCallback((exerciseId: string, sets: WorkoutSet[]) => {
    setState((s) => ({
      ...s,
      draft: {
        ...s.draft,
        exercises: s.draft.exercises.map((e) => (e.id === exerciseId ? { ...e, sets } : e)),
      },
    }));
  }, []);

  const resumeWorkout = useCallback(() => {
    setPageState("train");
    setQuery("");
    if (state.draft.exercises.length === 0) {
      setSheetState("add");
    }
    haptic("tap");
  }, [state.draft.exercises.length]);

  const openAddExercise = useCallback(() => {
    setQuery("");
    setSheetState("add");
  }, []);

  const openNewWorkout = useCallback(() => {
    setSheetState("new");
  }, []);

  const keepLogging = useCallback(() => {
    setSheetState(null);
    setPageState("train");
  }, []);

  const discardAndStartNew = useCallback(() => {
    setState((s) => ({ ...s, draft: blankDraft(today) }));
    setQuery("");
    setNotice("");
    setPageState("train");
    setSheetState("add");
    haptic("warn");
  }, [today]);

  const addExercise = useCallback(
    (rawName: string, group: string) => {
      const name = cleanExerciseName(rawName);
      if (!name) return;
      const exercise: ExerciseLog = {
        id: newId("e"),
        name,
        group: group.trim().slice(0, GROUP_MAX) || CUSTOM_GROUP,
        sets: [blankSet()],
      };
      setState((s) => ({
        ...s,
        draft: { ...s.draft, exercises: [...s.draft.exercises, exercise] },
      }));
      setSheetState(null);
      setQuery("");
      setNotice(`${name} added.`);
      haptic("tap");
    },
    [],
  );

  const removeExercise = useCallback((exerciseId: string) => {
    setState((s) => ({
      ...s,
      draft: {
        ...s.draft,
        exercises: s.draft.exercises.filter((e) => e.id !== exerciseId),
      },
    }));
    haptic("tap");
  }, []);

  const openRenameExercise = useCallback((exercise: ExerciseLog) => {
    setRenameTarget(exercise);
    setSheetState("rename");
  }, []);

  const saveRenameExercise = useCallback((exerciseId: string, rawName: string) => {
    const name = cleanExerciseName(rawName);
    if (!name) return;
    setState((s) => ({
      ...s,
      draft: {
        ...s.draft,
        exercises: s.draft.exercises.map((e) => (e.id === exerciseId ? { ...e, name } : e)),
      },
    }));
    setRenameTarget(null);
    setSheetState(null);
    setNotice(`Exercise renamed to ${name}.`);
    haptic("tap");
  }, []);

  const finishWorkout = useCallback(() => {
    if (!done.length) return;
    const exercises = state.draft.exercises
      .map((e) => ({
        ...e,
        sets: e.sets.filter((s) => s.done && isValidSet(s)),
      }))
      .filter((e) => e.sets.length > 0);
    const name = state.draft.name.trim() || DEFAULT_DRAFT_NAME;
    const workout: Workout = {
      id: newId("w"),
      name,
      day: today,
      exercises,
    };
    setState((s) => ({
      ...s,
      draft: blankDraft(today),
      history: [workout, ...s.history],
    }));
    setNotice(
      `${name} saved with ${done.length} completed ${done.length === 1 ? "set" : "sets"}.`,
    );
    setSelectedWorkout(null);
    setSheetState(null);
    setPageState("history");
    haptic("success");
  }, [done.length, state.draft, today]);

  const openWorkout = useCallback((workout: Workout) => {
    setSelectedWorkout(workout);
  }, []);

  const closeWorkout = useCallback(() => {
    setSelectedWorkout(null);
  }, []);

  const openData = useCallback(() => {
    setDataFeedback(null);
    setSheetState("data");
  }, []);

  const closeSheet = useCallback(() => {
    setSheetState(null);
    setRenameTarget(null);
  }, []);

  const confirmOk = useCallback(() => {
    const current = confirm;
    setConfirm(null);
    current?.onConfirm();
  }, [confirm]);

  const closeConfirm = useCallback(() => {
    const current = confirm;
    setConfirm(null);
    current?.onCancel?.();
  }, [confirm]);

  const applyImport = useCallback((result: ImportResult) => {
    const count = result.data.history.length;
    setState((s) => ({
      draft: result.data.draft,
      history: result.data.history,
      backup: cloneBackup(s),
      lastExportAt: result.lastExportAt ?? s.lastExportAt,
    }));
    setNotice(`Backup imported: ${count} saved ${count === 1 ? "workout" : "workouts"}.`);
    setDataFeedback(null);
    setSheetState(null);
    setPageState("history");
    haptic("success");
  }, []);

  const exportBackup = useCallback(async () => {
    if (busy) return;
    setBusy("export");
    setDataFeedback(null);
    try {
      const now = Date.now();
      const payload = buildExport(state, now);
      const filename = `repbook-backup-${today}.json`;
      const outcome = await saveBackupFile(JSON.stringify(payload, null, 2), filename);
      setState((s) => ({ ...s, lastExportAt: now }));
      setDataFeedback({
        text: outcome === "downloaded" ? "Backup downloaded." : "Backup ready to share.",
        error: false,
      });
      haptic("success");
    } catch {
      setDataFeedback({
        text: "Could not export the backup. Please try again.",
        error: true,
      });
    } finally {
      setBusy(null);
    }
  }, [busy, state, today]);

  const importBackup = useCallback(async () => {
    if (busy) return;
    setBusy("import");
    setDataFeedback(null);
    try {
      const text = await pickBackupText();
      if (text === null) return;
      const result = validateImport(text, today);
      if (typeof result === "string") {
        setDataFeedback({ text: result, error: true });
        return;
      }
      const workouts = result.data.history.length;
      const sets = result.data.history.reduce(
        (total, w) => total + w.exercises.reduce((n, e) => n + e.sets.length, 0),
        0,
      );
      const summary =
        result.source === "legacy"
          ? `This old Workout Tracker backup has ${sets} ${sets === 1 ? "set" : "sets"} across ${workouts} ${workouts === 1 ? "workout" : "workouts"}. Old entries are imported as 0 kg × reps.`
          : `This backup has ${workouts} saved ${workouts === 1 ? "workout" : "workouts"}.`;
      setSheetState(null);
      setConfirm({
        title: "Import backup?",
        body: `${summary} Importing replaces your current draft and history. Your current data is kept as a snapshot so you can restore it.`,
        okLabel: "Import backup",
        onConfirm: () => applyImport(result),
        onCancel: () => setSheetState("data"),
      });
    } catch {
      setDataFeedback({
        text: "Could not read that file. Please try another JSON backup.",
        error: true,
      });
    } finally {
      setBusy(null);
    }
  }, [applyImport, busy, today]);

  const restoreSnapshot = useCallback(() => {
    const backup: Backup | null = state.backup;
    if (!backup) return;
    const snapshot = cloneBackup(backup);
    const count = snapshot.history.length;
    setSheetState(null);
    setConfirm({
      title: "Restore previous snapshot?",
      body: `This replaces your current draft and history with the snapshot saved before your last import (${count} saved ${count === 1 ? "workout" : "workouts"}).`,
      okLabel: "Restore snapshot",
      onConfirm: () => {
        setState((s) => ({
          ...s,
          draft: snapshot.draft,
          history: snapshot.history,
          backup: cloneBackup(s),
        }));
        setNotice("Previous snapshot restored.");
        setPageState("history");
        haptic("success");
      },
      onCancel: () => setSheetState("data"),
    });
  }, [state.backup]);

  return {
    loaded,
    page,
    setPage,
    today,
    todayDate,
    draft: state.draft,
    history: state.history,
    backup: state.backup,
    lastExportAt: state.lastExportAt,
    done,
    bests,
    streakCount,
    notice,
    sheet,
    query,
    setQuery,
    selectedWorkout,
    renameTarget,
    confirm,
    dataFeedback,
    busy,
    updateDraft,
    setDraftName,
    setExerciseSets,
    resumeWorkout,
    openAddExercise,
    openNewWorkout,
    keepLogging,
    discardAndStartNew,
    addExercise,
    removeExercise,
    openRenameExercise,
    saveRenameExercise,
    finishWorkout,
    openWorkout,
    closeWorkout,
    openData,
    closeSheet,
    exportBackup,
    importBackup,
    restoreSnapshot,
    confirmOk,
    closeConfirm,
  };
}

export type WorkoutStore = ReturnType<typeof useWorkoutStore>;
