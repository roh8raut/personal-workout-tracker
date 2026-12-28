import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Workout } from "../types";
import { fmtDay } from "../lib/dates";
import { formatNumber, savedSets, volume } from "../lib/workout";
import { colors, fonts } from "../theme";
import { Sheet } from "../components/Sheet";

interface WorkoutDetailSheetProps {
  workout: Workout | null;
  onClose: () => void;
}

export function WorkoutDetailSheet({ workout, onClose }: WorkoutDetailSheetProps) {
  return (
    <Sheet visible={!!workout} onClose={onClose} title={workout?.name ?? ""}>
      {workout ? (
        <>
          <Text style={styles.subtitle}>
            {fmtDay(workout.day)} · {formatNumber(volume(savedSets(workout)))} kg total volume
          </Text>
          {workout.exercises.map((exercise) => (
            <View key={exercise.id} style={styles.section}>
              <Text style={styles.exerciseName}>{exercise.name}</Text>
              <View style={styles.sets}>
                {exercise.sets.map((set, index) => (
                  <Text key={set.id} style={styles.setLine}>
                    Set {index + 1}: {set.weight} kg × {set.reps} reps
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    marginBottom: 16,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  section: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 12,
  },
  exerciseName: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  sets: {
    marginTop: 4,
  },
  setLine: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
