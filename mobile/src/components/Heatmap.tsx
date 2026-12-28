import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { HeatDay, Workout } from "../types";
import { heatmapData } from "../lib/workout";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";
import { Panel } from "./ui";

interface HeatmapProps {
  history: Workout[];
  streak: number;
  today: Date;
}

const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

export function Heatmap({ history, streak, today }: HeatmapProps) {
  const data = useMemo(() => heatmapData(history, today), [history, today]);

  const columns = useMemo(() => {
    const cols: HeatDay[][] = [];
    for (let w = 0; w < data.weeks; w++) {
      cols.push(data.days.slice(w * 7, w * 7 + 7));
    }
    return cols;
  }, [data]);

  return (
    <Panel style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Training Activity</Text>
          <Text style={styles.subtitle}>Small steps, strong results.</Text>
        </View>
        <View style={styles.streakPill}>
          <Icon name="flame" size={14} color={colors.streakInk} />
          <Text style={styles.streakText}>{streak}-day streak</Text>
        </View>
      </View>

      <View style={styles.heatWrap}>
        <View style={styles.monthsRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {data.months.map((m, i) => (
            <View
              key={i}
              style={[
                styles.monthCol,
                m.alignEnd ? styles.monthColEnd : styles.monthColStart,
              ]}
            >
              {m.label ? <Text style={styles.monthText}>{m.label}</Text> : null}
            </View>
          ))}
        </View>

        <View style={styles.gridRow}>
          <View
            style={styles.weekdayCol}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {WEEKDAYS.map((label, i) => (
              <Text key={i} style={styles.weekdayText}>
                {label}
              </Text>
            ))}
          </View>

          <View
            style={styles.grid}
            accessibilityRole="image"
            accessibilityLabel={`Workout contribution calendar: ${data.trainingDays} training days in ${data.weeks} weeks`}
          >
            {columns.map((col, c) => (
              <View key={c} style={styles.weekCol}>
                {col.map((day) => (
                  <View
                    key={day.day}
                    style={[
                      styles.cell,
                      { backgroundColor: day.future ? colors.transparent : colors.heatmap[day.level] },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.legendRow}>
          <Text style={styles.trainingDays}>{data.trainingDays} training days</Text>
          <View style={styles.legend}>
            <Text style={[styles.legendText, styles.legendLess]}>Less</Text>
            {colors.heatmap.map((color) => (
              <View key={color} style={[styles.legendSwatch, { backgroundColor: color }]} />
            ))}
            <Text style={[styles.legendText, styles.legendMore]}>More</Text>
          </View>
        </View>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: 20,
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  headerText: {
    flexShrink: 1,
  },
  title: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  subtitle: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.streakBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  streakText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.streakInk,
  },
  heatWrap: {
    marginTop: 19,
    paddingBottom: 4,
  },
  monthsRow: {
    flexDirection: "row",
    gap: 4,
    marginLeft: 36,
    marginBottom: 6,
  },
  monthCol: {
    flex: 1,
    minWidth: 0,
  },
  monthColStart: {
    alignItems: "flex-start",
  },
  monthColEnd: {
    alignItems: "flex-end",
  },
  monthText: {
    width: 40,
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    lineHeight: 15,
    color: colors.muted,
  },
  gridRow: {
    flexDirection: "row",
    gap: 6,
  },
  weekdayCol: {
    width: 30,
    gap: 4,
  },
  weekdayText: {
    height: 13,
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 13,
    color: colors.muted,
  },
  grid: {
    flex: 1,
    flexDirection: "row",
    gap: 4,
  },
  weekCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  cell: {
    height: 13,
    borderRadius: radius.tiny,
  },
  legendRow: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  trainingDays: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  legendLess: {
    marginRight: 2,
  },
  legendMore: {
    marginLeft: 2,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
