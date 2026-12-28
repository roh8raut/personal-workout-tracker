import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { BestRecord } from "../types";
import { fmtDay } from "../lib/dates";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";
import { Panel } from "./ui";

interface BestsProps {
  bests: BestRecord[];
  all?: boolean;
  onOpen?: () => void;
}

export function Bests({ bests, all = false, onOpen }: BestsProps) {
  const rows = all ? bests : bests.slice(0, 3);
  return (
    <Panel style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>Personal Bests</Text>
        {onOpen ? (
          <Pressable
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel="View all personal bests"
            hitSlop={4}
            style={({ pressed }) => [styles.viewAll, pressed && styles.viewAllPressed]}
          >
            <Text style={styles.viewAllText}>View all</Text>
            <Icon name="chevron" size={15} color={colors.linkInk} />
          </Pressable>
        ) : null}
      </View>

      {rows.length === 0 ? (
        <Text style={styles.empty}>Save a completed set to see your first record.</Text>
      ) : (
        rows.map((b, index) => (
          <View
            key={b.name.toLowerCase()}
            style={[styles.row, index === rows.length - 1 && styles.rowLast]}
          >
            <View style={styles.iconTile}>
              <Icon name="trophy" size={17} color={colors.trophyInk} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.name}>{b.name}</Text>
              <Text style={styles.meta}>
                {fmtDay(b.day)} · {b.reps} reps
              </Text>
            </View>
            <Text style={styles.weight}>{b.weight} kg</Text>
          </View>
        ))
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  viewAll: {
    minHeight: 44,
    marginRight: -8,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: radius.control,
  },
  viewAllPressed: {
    backgroundColor: colors.ghostPressed,
  },
  viewAllText: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.linkInk,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: radius.smallTile,
    backgroundColor: colors.trophyBg,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  meta: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  weight: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
    flexShrink: 0,
  },
  empty: {
    paddingVertical: 12,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
