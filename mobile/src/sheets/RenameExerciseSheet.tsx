import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { NAME_MAX } from "../data/library";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { colors, fonts, radius } from "../theme";
import { Sheet } from "../components/Sheet";
import { Button } from "../components/ui";

export function RenameExerciseSheet({ store }: { store: WorkoutStore }) {
  const target = store.renameTarget;
  const [name, setName] = useState("");

  useEffect(() => {
    if (target) setName(target.name);
  }, [target]);

  const trimmed = name.trim().replace(/\s+/g, " ");
  const save = () => {
    if (!target || !trimmed) return;
    store.saveRenameExercise(target.id, trimmed);
  };

  return (
    <Sheet
      visible={store.sheet === "rename" && !!target}
      onClose={store.closeSheet}
      title="Rename exercise"
      scrollable={false}
      footer={
        <View style={styles.footer}>
          <Button variant="ghost" label="Cancel" onPress={store.closeSheet} />
          <Button variant="primary" label="Save" onPress={save} disabled={!trimmed} />
        </View>
      }
    >
      <Text style={styles.helper}>Enter a new name for this exercise.</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Exercise name"
        placeholderTextColor={colors.muted}
        maxLength={NAME_MAX}
        autoFocus
        selectTextOnFocus
        returnKeyType="done"
        onSubmitEditing={save}
        style={styles.input}
        accessibilityLabel="Exercise name"
        selectionColor={colors.linkInk}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  helper: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  input: {
    marginTop: 8,
    minHeight: 44,
    width: "100%",
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 0,
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
    backgroundColor: colors.card,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
});
