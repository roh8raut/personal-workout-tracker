import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { LIBRARY, CUSTOM_GROUP } from "../data/library";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { colors, fonts, radius } from "../theme";
import { Icon } from "../components/Icons";
import { Sheet } from "../components/Sheet";
import { Button } from "../components/ui";

export function AddExerciseSheet({ store }: { store: WorkoutStore }) {
  const query = store.query;
  const trimmed = query.trim();
  const visible = store.sheet === "add";

  const filtered = useMemo(() => {
    const needle = trimmed.toLowerCase();
    return LIBRARY.filter(([name, group]) =>
      `${name} ${group}`.toLowerCase().includes(needle),
    );
  }, [trimmed]);

  const exactMatch = LIBRARY.some(([name]) => name.toLowerCase() === trimmed.toLowerCase());
  const showCustom = trimmed.length > 0 && !exactMatch;

  return (
    <Sheet visible={visible} onClose={store.closeSheet} title="Add Exercise">
      <Text style={styles.label}>Find an exercise or enter a custom name</Text>
      <TextInput
        value={query}
        onChangeText={store.setQuery}
        placeholder="Search exercises…"
        placeholderTextColor={colors.muted}
        style={styles.search}
        accessibilityLabel="Search exercises"
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="search"
        selectionColor={colors.linkInk}
      />

      <View>
        {filtered.map(([name, group]) => (
          <Pressable
            key={name}
            onPress={() => store.addExercise(name, group)}
            accessibilityRole="button"
            accessibilityLabel={`Add ${name}, ${group}`}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <Icon name="barbell" size={17} color={colors.ink} />
            <Text style={styles.rowName}>{name}</Text>
            <Text style={styles.rowGroup}>{group}</Text>
            <Icon name="plus" size={17} color={colors.ink} />
          </Pressable>
        ))}
      </View>

      {showCustom ? (
        <Button
          variant="primary"
          icon="plus"
          label={`Add “${trimmed}”`}
          onPress={() => store.addExercise(trimmed, CUSTOM_GROUP)}
          style={styles.customBtn}
          textStyle={styles.customBtnText}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  search: {
    marginTop: 8,
    marginBottom: 12,
    minHeight: 44,
    width: "100%",
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 0,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
    backgroundColor: colors.card,
  },
  row: {
    minHeight: 48,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  rowPressed: {
    backgroundColor: "#eef2e9",
  },
  rowName: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  rowGroup: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  customBtn: {
    marginTop: 12,
    maxWidth: "100%",
    paddingHorizontal: 12,
    justifyContent: "flex-start",
  },
  customBtnText: {
    flexShrink: 1,
    textAlign: "left",
  },
});
