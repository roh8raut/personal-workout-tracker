import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { exportDate } from "../lib/dates";
import { colors, fonts, radius } from "../theme";
import { Icon } from "../components/Icons";
import { Sheet } from "../components/Sheet";
import { Button, Panel } from "../components/ui";

export function DataSheet({ store }: { store: WorkoutStore }) {
  const backupCount = store.backup?.history.length ?? 0;
  const busy = !!store.busy;

  return (
    <Sheet visible={store.sheet === "data"} onClose={store.closeSheet} title="Backup & Restore">
      <Text style={styles.intro}>
        Your workouts stay on this device. Export a JSON backup or restore a previous one.
      </Text>
      {store.lastExportAt ? (
        <Text style={styles.lastExport}>Last exported {exportDate(store.lastExportAt)}</Text>
      ) : null}

      {store.dataFeedback ? (
        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.feedback,
            store.dataFeedback.error ? styles.feedbackError : styles.feedbackSuccess,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              store.dataFeedback.error ? styles.feedbackTextError : styles.feedbackTextSuccess,
            ]}
          >
            {store.dataFeedback.text}
          </Text>
        </View>
      ) : null}

      <Panel style={styles.card}>
        <View style={styles.cardHead}>
          <View style={styles.iconTile}>
            <Icon name="download" size={18} color={colors.iconTileInk} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Export backup</Text>
            <Text style={styles.cardSub}>
              Save a JSON file with your draft and workout history.
            </Text>
          </View>
        </View>
        <Button
          variant="primary"
          icon="download"
          label={store.busy === "export" ? "Exporting…" : "Export backup"}
          onPress={store.exportBackup}
          disabled={busy}
          style={styles.cardBtn}
        />
      </Panel>

      <Panel style={styles.card}>
        <View style={styles.cardHead}>
          <View style={styles.iconTile}>
            <Icon name="upload" size={18} color={colors.iconTileInk} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Import backup</Text>
            <Text style={styles.cardSub}>
              Restore a Repbook backup or an older Workout Tracker JSON file. Replaces your
              current data.
            </Text>
          </View>
        </View>
        <Button
          variant="addExercise"
          icon="upload"
          label={store.busy === "import" ? "Importing…" : "Choose JSON file"}
          onPress={store.importBackup}
          disabled={busy}
          style={styles.cardBtn}
        />
      </Panel>

      {store.backup ? (
        <Panel style={styles.card}>
          <View style={styles.cardHead}>
            <View style={[styles.iconTile, styles.snapshotTile]}>
              <Icon name="history" size={18} color={colors.trophyInk} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Previous snapshot</Text>
              <Text style={styles.cardSub}>
                Saved before your last import ({backupCount} saved{" "}
                {backupCount === 1 ? "workout" : "workouts"}). Restore it to undo the import.
              </Text>
            </View>
          </View>
          <Button
            variant="addSet"
            icon="history"
            label="Restore snapshot"
            onPress={store.restoreSnapshot}
            disabled={busy}
            style={styles.cardBtn}
          />
        </Panel>
      ) : null}

      <Text style={styles.note}>
        Old Workout Tracker backups are converted automatically (old sets become 0 kg × reps).
        Your current data is only replaced after you confirm.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  lastExport: {
    marginTop: 4,
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  feedback: {
    marginTop: 12,
    borderRadius: radius.control,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  feedbackSuccess: {
    backgroundColor: colors.noticeBg,
    borderColor: colors.noticeBorder,
  },
  feedbackError: {
    backgroundColor: colors.dangerBg,
    borderColor: "#f0d5d0",
  },
  feedbackText: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  feedbackTextSuccess: {
    color: colors.noticeInk,
  },
  feedbackTextError: {
    color: colors.danger,
  },
  card: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: radius.smallTile,
    backgroundColor: colors.iconTile,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  snapshotTile: {
    backgroundColor: colors.trophyBg,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  cardSub: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  cardBtn: {
    marginTop: 12,
    width: "100%",
  },
  note: {
    marginTop: 14,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
  },
});
