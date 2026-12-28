import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { WorkoutSet } from "../types";
import { isValidSet } from "../lib/workout";
import { haptic } from "../lib/haptics";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";

export interface PriorSet {
  weight: string;
  reps: string;
}

interface SetRowProps {
  set: WorkoutSet;
  index: number;
  prior?: PriorSet;
  name: string;
  update: (change: Partial<Pick<WorkoutSet, "weight" | "reps" | "done">>) => void;
  remove: () => void;
}

export function SetRow({ set, index, prior, name, update, remove }: SetRowProps) {
  const [weightFocus, setWeightFocus] = useState(false);
  const [repsFocus, setRepsFocus] = useState(false);
  const valid = isValidSet(set);
  const canToggle = valid || set.done;

  return (
    <View style={styles.row}>
      <Text style={[styles.setNumber, setColumnStyles.colSet]}>{index + 1}</Text>

      <View style={[setColumnStyles.colPrevious, styles.cellWrap]}>
        <Text style={styles.priorText} numberOfLines={1}>
          {prior ? `${prior.weight} × ${prior.reps}` : "—"}
        </Text>
      </View>

      <View style={[setColumnStyles.colWeight, styles.cellWrap]}>
        <TextInput
          value={set.weight}
          onChangeText={(text) => update({ weight: text, done: false })}
          onFocus={() => setWeightFocus(true)}
          onBlur={() => setWeightFocus(false)}
          keyboardType="decimal-pad"
          inputMode="decimal"
          style={[
            styles.input,
            set.done ? styles.inputDone : styles.inputIdle,
            weightFocus && styles.inputFocused,
          ]}
          accessibilityLabel={`${name} set ${index + 1} weight in kilograms`}
          selectionColor={colors.linkInk}
          placeholderTextColor={colors.muted}
        />
      </View>

      <View style={[setColumnStyles.colReps, styles.cellWrap]}>
        <TextInput
          value={set.reps}
          onChangeText={(text) => update({ reps: text, done: false })}
          onFocus={() => setRepsFocus(true)}
          onBlur={() => setRepsFocus(false)}
          keyboardType="number-pad"
          inputMode="numeric"
          style={[
            styles.input,
            set.done ? styles.inputDone : styles.inputIdle,
            repsFocus && styles.inputFocused,
          ]}
          accessibilityLabel={`${name} set ${index + 1} reps`}
          selectionColor={colors.linkInk}
          placeholderTextColor={colors.muted}
        />
      </View>

      <Pressable
        onPress={() => {
          if (!canToggle) return;
          haptic(set.done ? "tap" : "success");
          update({ done: !set.done });
        }}
        disabled={!canToggle}
        accessibilityRole="button"
        accessibilityLabel={`${name} set ${index + 1} completed`}
        accessibilityState={{ selected: set.done, disabled: !canToggle }}
        style={({ pressed }) => [
          styles.iconBtn,
          set.done ? styles.doneBtn : styles.idleBtn,
          pressed && canToggle && !set.done && styles.idleBtnPressed,
          !canToggle && styles.disabled,
        ]}
      >
        <Icon name="check" size={17} color={set.done ? colors.doneInk : colors.muted} />
      </Pressable>

      <Pressable
        onPress={remove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${name} set ${index + 1}`}
        style={({ pressed }) => [styles.iconBtn, styles.trashBtn, pressed && styles.trashBtnPressed]}
      >
        {({ pressed }) => (
          <Icon name="trash" size={16} color={pressed ? colors.danger : colors.muted} />
        )}
      </Pressable>
    </View>
  );
}

export const setColumnStyles = StyleSheet.create({
  colSet: {
    width: 30,
    alignItems: "center",
  },
  colPrevious: {
    flex: 1.35,
    minWidth: 0,
  },
  colWeight: {
    flex: 1,
    minWidth: 0,
  },
  colReps: {
    flex: 0.85,
    minWidth: 0,
  },
  colAction: {
    width: 44,
  },
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cellWrap: {
    justifyContent: "center",
  },
  setNumber: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  priorText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  input: {
    width: "100%",
    height: 44,
    minWidth: 0,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.transparent,
    paddingHorizontal: 3,
    paddingVertical: 0,
    textAlign: "center",
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  inputIdle: {
    backgroundColor: colors.inputBg,
  },
  inputDone: {
    backgroundColor: colors.inputDoneBg,
  },
  inputFocused: {
    borderColor: "#b3bdb0",
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.input,
    alignItems: "center",
    justifyContent: "center",
  },
  idleBtn: {
    backgroundColor: colors.inputBg,
  },
  idleBtnPressed: {
    backgroundColor: "#e7eee0",
  },
  doneBtn: {
    backgroundColor: colors.doneBg,
  },
  trashBtn: {
    backgroundColor: colors.transparent,
  },
  trashBtnPressed: {
    backgroundColor: colors.dangerBg,
  },
  disabled: {
    opacity: 0.5,
  },
});
