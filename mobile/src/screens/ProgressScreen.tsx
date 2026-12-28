import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { IconName } from "../types";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { fmtDay } from "../lib/dates";
import {
  formatNumber,
  recentVolume,
  recentWorkouts,
  weeklyVolume,
} from "../lib/workout";
import { colors, fonts, radius } from "../theme";
import { Heatmap } from "../components/Heatmap";
import { Icon } from "../components/Icons";
import { Panel } from "../components/ui";

interface Metric {
  label: string;
  value: string;
  note: string;
  icon: IconName;
  bg: string;
  ink: string;
}

export function ProgressScreen({ store }: { store: WorkoutStore }) {
  const recent = recentWorkouts(store.history, store.todayDate);
  const volume30 = recentVolume(store.history, store.todayDate);
  const streak = store.streakCount;
  const weeks = weeklyVolume(store.history, store.todayDate);
  const maxWeek = Math.max(1, ...weeks.map((w) => w.value));

  const metrics: Metric[] = [
    {
      label: "Workouts",
      value: formatNumber(store.history.length),
      note: `${recent.length} in the last 30 days`,
      icon: "barbell",
      bg: colors.metricSageBg,
      ink: colors.metricSageInk,
    },
    {
      label: "Training Volume",
      value: `${formatNumber(volume30)} kg`,
      note: "Lifted in the last 30 days",
      icon: "trend",
      bg: colors.metricSageBg,
      ink: colors.metricSageInk,
    },
    {
      label: "Current Streak",
      value: `${streak} ${streak === 1 ? "day" : "days"}`,
      note: "Consecutive training days",
      icon: "flame",
      bg: colors.metricAmberBg,
      ink: colors.metricAmberInk,
    },
    {
      label: "Personal Bests",
      value: formatNumber(store.bests.length),
      note: "Exercises with a record",
      icon: "trophy",
      bg: colors.metricStoneBg,
      ink: colors.metricStoneInk,
    },
  ];

  const metricRows = [metrics.slice(0, 2), metrics.slice(2, 4)];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.top}>
        <Text style={styles.heading}>Progress</Text>
        <Text style={styles.subtitle}>See how often you train and how much you lift.</Text>
      </View>

      <Heatmap history={store.history} streak={streak} today={store.todayDate} />

      <View
        style={styles.metrics}
        accessibilityLabel="Training statistics"
      >
        {metricRows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.metricRow}>
            {row.map((m) => (
              <Panel key={m.label} style={styles.metricCard}>
                <View style={styles.metricHead}>
                  <View style={[styles.metricIcon, { backgroundColor: m.bg }]}>
                    <Icon name={m.icon} size={16} color={m.ink} />
                  </View>
                  <Text style={styles.metricLabel}>{m.label}</Text>
                </View>
                <Text
                  style={styles.metricValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {m.value}
                </Text>
                <Text style={styles.metricNote}>{m.note}</Text>
              </Panel>
            ))}
          </View>
        ))}
      </View>

      <Panel style={styles.weeklyPanel}>
        <Text style={styles.panelTitle}>Weekly Volume</Text>
        <Text style={styles.panelSubtitle}>
          Total kilograms lifted over the last six weeks.
        </Text>

        <View style={styles.bars}>
          {weeks.map((w) => (
            <View key={w.from} style={styles.barRow}>
              <Text style={styles.barLabel}>{fmtDay(w.from)}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.min(100, (w.value / maxWeek) * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.barValue}>{formatNumber(w.value)} kg</Text>
            </View>
          ))}
        </View>
      </Panel>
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
    gap: 16,
  },
  top: {},
  heading: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.76,
    color: colors.ink,
  },
  subtitle: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  metrics: {
    gap: 10,
  },
  metricRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: 0,
    padding: 12,
  },
  metricHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metricIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  metricLabel: {
    flex: 1,
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 17.5,
    color: colors.muted,
  },
  metricValue: {
    marginTop: 8,
    fontFamily: fonts.displayExtraBold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.9,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  metricNote: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 19.25,
    color: colors.muted,
  },
  weeklyPanel: {
    padding: 20,
  },
  panelTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  panelSubtitle: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  bars: {
    marginTop: 20,
    gap: 12,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  barLabel: {
    width: 60,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  barTrack: {
    flex: 1,
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.chartTrack,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.chartFill,
  },
  barValue: {
    width: 100,
    textAlign: "right",
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
});
