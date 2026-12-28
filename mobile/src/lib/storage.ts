// Local, on-device persistence with AsyncStorage. Repbook keeps one snapshot (draft + history +
// one-shot import backup). On first launch after the rewrite, data from the old push-ups/planks
// storage key is migrated into Repbook workouts.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AppState } from "../types";
import { todayKey } from "./dates";
import { cleanStoredBackup, migrateLegacyStored } from "./backup";
import { blankDraft } from "./workout";

export const STORAGE_KEY = "repbook:state:v1";
export const LEGACY_STORAGE_KEY = "pushup-tracker:state:v1";

export function emptyState(today: string = todayKey()): AppState {
  return {
    draft: blankDraft(today),
    history: [],
    backup: null,
    lastExportAt: null,
  };
}

export function cleanState(raw: unknown, today: string): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const data = cleanStoredBackup({ draft: s.draft, history: s.history }, today);
  if (!data) return null;
  return {
    draft: data.draft,
    history: data.history,
    backup: s.backup ? cleanStoredBackup(s.backup, today) : null,
    lastExportAt: typeof s.lastExportAt === "number" && Number.isFinite(s.lastExportAt) ? s.lastExportAt : null,
  };
}

export async function loadState(today: string = todayKey()): Promise<AppState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const clean = cleanState(JSON.parse(raw), today);
      if (clean) return clean;
    }
  } catch {
    // fall through to legacy migration
  }
  try {
    const rawOld = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawOld) {
      const migrated = migrateLegacyStored(JSON.parse(rawOld), today);
      if (migrated) {
        return {
          draft: migrated.draft,
          history: migrated.history,
          backup: null,
          lastExportAt: null,
        };
      }
    }
  } catch {
    // ignore legacy read failures
  }
  return null;
}

// Writes are queued so a fast burst of changes can never land out of order.
let writeChain: Promise<boolean> = Promise.resolve(true);

export function saveSnapshot(state: AppState): Promise<boolean> {
  const json = JSON.stringify(state);
  writeChain = writeChain
    .catch(() => false)
    .then(() =>
      AsyncStorage.setItem(STORAGE_KEY, json).then(
        () => true,
        () => false,
      ),
    );
  return writeChain;
}
