import React from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { colors, fonts, radius } from "../theme";
import { BarbellArt } from "../components/BarbellArt";
import { Bests } from "../components/Bests";
import { Heatmap } from "../components/Heatmap";
import { Icon } from "../components/Icons";
import { Button, Panel } from "../components/ui";

export function HomeScreen({ store }: { store: WorkoutStore }) {
  const { width } = useWindowDimensions();
  const layoutWidth = Math.min(width, 460);
  const compact = layoutWidth < 420;
  const heroTitleSize = Math.min(42, Math.max(32, layoutWidth * 0.095));
  const heroWidth = layoutWidth - 32;
  const artWidth = compact ? Math.round(heroWidth * 0.83) : 330;
  const artHeight = compact ? 152 : 170;
  const artRight = compact ? -Math.round(heroWidth * 0.23) : -Math.round(heroWidth * 0.18);
  const hasDraft = store.draft.exercises.length > 0;
  const draftName = store.draft.name.trim() || "Untitled Workout";
  const exerciseCount = store.draft.exercises.length;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.hero,
          { paddingHorizontal: layoutWidth >= 390 ? 20 : 16 },
        ]}
      >
        <View
          pointerEvents="none"
          style={[styles.art, { width: artWidth, height: artHeight, right: artRight }]}
        >
          <BarbellArt />
        </View>

        <View style={styles.heroContent}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>Personal training log</Text>
          </View>
          <Text
            style={[
              styles.heroTitle,
              {
                fontSize: heroTitleSize,
                lineHeight: heroTitleSize * 0.99,
                letterSpacing: heroTitleSize * -0.068,
              },
            ]}
          >
            Build your{"\n"}strength.
          </Text>
          <Text style={styles.heroSubtitle}>Track your lifts and beat your best.</Text>
        </View>
      </View>

      <View style={styles.stack}>
        <Panel style={styles.activeCard}>
          <View style={styles.activeRow}>
            <View style={styles.activeIconTile}>
              <Icon name="barbell" size={22} color={colors.iconTileInk} />
            </View>
            <View style={styles.activeText}>
              <Text style={styles.activeTitle}>{hasDraft ? draftName : "Ready to train?"}</Text>
              <Text style={styles.activeSub}>
                {hasDraft
                  ? `${exerciseCount} ${exerciseCount === 1 ? "exercise" : "exercises"} · ${store.done.length} sets done`
                  : "Start logging your next session."}
              </Text>
            </View>
          </View>
          <Button
            variant="primary"
            label={hasDraft ? "Resume workout" : "Start workout"}
            icon="arrow"
            iconAfter
            iconSize={18}
            spaceBetween
            onPress={store.resumeWorkout}
            style={styles.activeBtn}
          />
        </Panel>

        <Heatmap history={store.history} streak={store.streakCount} today={store.todayDate} />

        <Bests bests={store.bests} onOpen={() => store.setPage("records")} />
      </View>

      <Button
        variant="link"
        icon="shield"
        label="Backup & restore"
        onPress={store.openData}
        style={styles.backupLink}
        textStyle={styles.backupLinkText}
      />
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
  hero: {
    position: "relative",
    overflow: "hidden",
    borderRadius: radius.hero,
    borderWidth: 1,
    borderColor: colors.heroBorder,
    backgroundColor: colors.hero,
    paddingVertical: 21,
  },
  art: {
    position: "absolute",
    bottom: 0,
  },
  heroContent: {
    zIndex: 1,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  eyebrowDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.heroDot,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.heroEyebrow,
  },
  heroTitle: {
    fontFamily: fonts.displayExtraBold,
    color: colors.ink,
  },
  heroSubtitle: {
    marginTop: 12,
    maxWidth: "55%",
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 19.25,
    color: colors.heroSub,
  },
  stack: {
    marginTop: 16,
    gap: 16,
  },
  activeCard: {
    padding: 16,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  activeIconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.iconTile,
    backgroundColor: colors.iconTile,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  activeText: {
    flex: 1,
    minWidth: 0,
  },
  activeTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    lineHeight: 23,
    color: colors.ink,
  },
  activeSub: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  activeBtn: {
    marginTop: 12,
    width: "100%",
  },
  backupLink: {
    alignSelf: "center",
    marginTop: 10,
  },
  backupLinkText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
  },
});
