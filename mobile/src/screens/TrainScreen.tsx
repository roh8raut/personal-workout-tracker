import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { NAME_MAX } from "../data/library";
import { previousExercise } from "../lib/workout";
import { colors, fonts } from "../theme";
import { ExerciseCard } from "../components/ExerciseCard";
import { Icon } from "../components/Icons";
import { Button, NoticeBanner, Panel } from "../components/ui";

export function TrainScreen({ store }: { store: WorkoutStore }) {
  const hasExercises = store.draft.exercises.length > 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner text={store.notice} />

        <View style={styles.headingRow}>
          <Text style={styles.heading}>Workout Log</Text>
          {hasExercises ? (
            <Button
              variant="ghost"
              icon="plus"
              label="New"
              onPress={store.openNewWorkout}
              style={styles.newBtn}
            />
          ) : null}
        </View>

        <Panel style={styles.nameBar}>
          <View style={styles.nameRow}>
            <Icon name="barbell" size={18} color={colors.ink} />
            <TextInput
              value={store.draft.name}
              onChangeText={store.setDraftName}
              placeholder="Workout name"
              placeholderTextColor={colors.muted}
              maxLength={NAME_MAX}
              style={styles.nameInput}
              accessibilityLabel="Workout name"
              selectionColor={colors.linkInk}
            />
            <View style={styles.doneBadge}>
              <Icon name="check" size={15} color={colors.muted} />
              <Text style={styles.doneText}>
                {store.done.length} {store.done.length === 1 ? "set" : "sets"} done
              </Text>
            </View>
          </View>
        </Panel>

        {hasExercises ? (
          <View style={styles.list}>
            {store.draft.exercises.map((ex) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                previous={previousExercise(store.history, ex.name)}
                onChange={(sets) => store.setExerciseSets(ex.id, sets)}
                onRemove={() => store.removeExercise(ex.id)}
                onRename={() => store.openRenameExercise(ex)}
              />
            ))}
          </View>
        ) : (
          <Panel style={styles.emptyPanel}>
            <Text style={styles.emptyText}>Add an exercise to start logging sets.</Text>
          </Panel>
        )}
      </ScrollView>

      <View style={styles.actionBar}>
        <Button
          variant="addExercise"
          icon="plus"
          label="Add Exercise"
          onPress={store.openAddExercise}
          style={styles.actionBtn}
        />
        <Button
          variant="primary"
          icon="check"
          label="Finish Workout"
          onPress={store.finishWorkout}
          disabled={store.done.length === 0}
          style={styles.actionBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 20,
  },
  headingRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  heading: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.76,
    color: colors.ink,
  },
  newBtn: {
    paddingHorizontal: 12,
  },
  nameBar: {
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
  },
  nameInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 0,
    fontFamily: fonts.sansBold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  doneBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  doneText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  list: {
    gap: 12,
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
  actionBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.footer,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  actionBtn: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
  },
});
