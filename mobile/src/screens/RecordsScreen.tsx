import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { colors, fonts } from "../theme";
import { Bests } from "../components/Bests";

export function RecordsScreen({ store }: { store: WorkoutStore }) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Your Records</Text>
      <Text style={styles.subtitle}>
        Your heaviest completed set for each exercise. Ties go to the set with more reps.
      </Text>
      <Bests bests={store.bests} all />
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
});
