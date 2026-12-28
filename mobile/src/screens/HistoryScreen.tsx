import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { fmtDay } from "../lib/dates";
import { savedSets, sortedHistory } from "../lib/workout";
import { colors, fonts, radius } from "../theme";
import { Icon } from "../components/Icons";
import { NoticeBanner, Panel } from "../components/ui";

export function HistoryScreen({ store }: { store: WorkoutStore }) {
  const sorted = useMemo(() => sortedHistory(store.history), [store.history]);
  const count = sorted.length;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <NoticeBanner text={store.notice} />

      <Text style={styles.heading}>Workout History</Text>
      <Text style={styles.subtitle}>
        {count} saved {count === 1 ? "workout" : "workouts"}. Select one to see its sets.
      </Text>

      {count === 0 ? (
        <Panel style={styles.emptyPanel}>
          <Text style={styles.emptyText}>
            No saved workouts yet. Finish a workout in Train to see it here.
          </Text>
        </Panel>
      ) : (
        <Panel style={styles.listPanel}>
          {sorted.map((w, index) => {
            const sets = savedSets(w).length;
            return (
              <Pressable
                key={w.id}
                onPress={() => store.openWorkout(w)}
                accessibilityRole="button"
                accessibilityLabel={`${w.name}, ${fmtDay(w.day)}, ${sets} sets`}
                style={({ pressed }) => [
                  styles.row,
                  index < count - 1 && styles.rowDivider,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={styles.iconTile}>
                  <Icon name="barbell" size={18} color={colors.iconTileInk} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.name}>{w.name}</Text>
                  <Text style={styles.meta}>
                    {fmtDay(w.day)} · {sets} {sets === 1 ? "set" : "sets"}
                  </Text>
                </View>
                <Icon name="chevron" size={17} color={colors.muted} />
              </Pressable>
            );
          })}
        </Panel>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: fonts.displayBold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.9,
    color: colors.ink,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 20,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  emptyPanel: {
    padding: 20,
  },
  emptyText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  listPanel: {
    padding: 0,
    overflow: "hidden",
  },
  row: {
    minHeight: 64,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowPressed: {
    backgroundColor: "#f3f6ef",
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.iconTile,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  meta: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
