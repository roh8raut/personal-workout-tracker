import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ExerciseLog, WorkoutSet } from "../types";
import { blankSet } from "../lib/workout";
import { colors, fonts, radius, shadowDropdown } from "../theme";
import { Icon } from "./Icons";
import { SetRow, setColumnStyles } from "./SetRow";
import { Button, Panel } from "./ui";

interface ExerciseCardProps {
  exercise: ExerciseLog;
  previous?: ExerciseLog;
  onChange: (sets: WorkoutSet[]) => void;
  onRemove: () => void;
  onRename: () => void;
}

export function ExerciseCard({
  exercise,
  previous,
  onChange,
  onRemove,
  onRename,
}: ExerciseCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const updateSet = (setId: string, change: Partial<Pick<WorkoutSet, "weight" | "reps" | "done">>) => {
    onChange(exercise.sets.map((s) => (s.id === setId ? { ...s, ...change } : s)));
  };

  const removeSet = (setId: string) => {
    onChange(exercise.sets.filter((s) => s.id !== setId));
  };

  const addSet = () => {
    const last = exercise.sets[exercise.sets.length - 1];
    onChange([
      ...exercise.sets,
      {
        ...blankSet(),
        weight: last?.weight ?? "",
        reps: last?.reps ?? "",
      },
    ]);
  };

  return (
    <Panel style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconTile}>
          <Icon name="barbell" size={21} color={colors.iconTileInk} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>{exercise.name}</Text>
          <Text style={styles.group}>{exercise.group}</Text>
        </View>
        <View style={styles.menuWrap}>
          <Pressable
            onPress={() => setMenuOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel={`Options for ${exercise.name}`}
            accessibilityState={{ expanded: menuOpen }}
            style={({ pressed }) => [styles.menuBtn, pressed && styles.menuBtnPressed]}
          >
            <Icon name="dots" size={20} color={colors.ink} />
          </Pressable>
          {menuOpen ? (
            <View style={styles.dropdown}>
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onRename();
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              >
                <Icon name="edit" size={17} color={colors.ink} />
                <Text style={styles.menuItemText}>Rename exercise</Text>
              </Pressable>
              <View style={styles.menuDivider} />
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onRemove();
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              >
                <Icon name="trash" size={17} color={colors.danger} />
                <Text style={[styles.menuItemText, styles.menuItemDanger]}>Remove exercise</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.colLabel, setColumnStyles.colSet]}>Set</Text>
        <Text style={[styles.colLabel, setColumnStyles.colPrevious]}>Previous</Text>
        <Text style={[styles.colLabel, setColumnStyles.colWeight]}>kg</Text>
        <Text style={[styles.colLabel, setColumnStyles.colReps]}>Reps</Text>
        <View style={setColumnStyles.colAction} />
        <View style={setColumnStyles.colAction} />
      </View>

      <View style={styles.rows}>
        {exercise.sets.map((set, i) => (
          <SetRow
            key={set.id}
            set={set}
            index={i}
            prior={previous?.sets[i]}
            name={exercise.name}
            update={(change) => updateSet(set.id, change)}
            remove={() => removeSet(set.id)}
          />
        ))}
      </View>

      <Button
        variant="addSet"
        icon="plus"
        iconSize={16}
        label="Add Set"
        onPress={addSet}
        style={styles.addSetBtn}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: radius.iconTile,
    backgroundColor: colors.iconTile,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  group: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  menuWrap: {
    position: "relative",
    zIndex: 20,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  menuBtnPressed: {
    backgroundColor: colors.ghostPressed,
  },
  dropdown: {
    position: "absolute",
    top: 44,
    right: 0,
    zIndex: 30,
    width: 192,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 4,
    ...shadowDropdown,
  },
  menuItem: {
    minHeight: 44,
    borderRadius: radius.control,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  menuItemPressed: {
    backgroundColor: colors.ghostPressed,
  },
  menuItemText: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  menuItemDanger: {
    color: colors.danger,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 2,
  },
  tableHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  colLabel: {
    textAlign: "center",
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    paddingBottom: 2,
  },
  rows: {
    gap: 6,
  },
  addSetBtn: {
    marginTop: 8,
    width: "100%",
  },
});
