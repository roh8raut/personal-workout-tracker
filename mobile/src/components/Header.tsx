import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { headerDate } from "../lib/dates";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";

interface HeaderProps {
  today: Date;
  onHome: () => void;
}

export function Header({ today, onHome }: HeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: Math.max(12, insets.top) }]}>
      <Pressable
        onPress={onHome}
        accessibilityRole="button"
        accessibilityLabel="Repbook home"
        style={({ pressed }) => [styles.brand, pressed && styles.brandPressed]}
      >
        <View style={styles.logoTile}>
          <Icon name="barbell" size={21} color={colors.lime} />
        </View>
        <Text style={styles.wordmark}>
          repbook<Text style={styles.dot}>.</Text>
        </Text>
      </Pressable>

      <View style={styles.datePill}>
        <Icon name="calendar" size={15} color={colors.muted} />
        <Text style={styles.dateText}>{headerDate(today)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  brand: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: radius.control,
  },
  brandPressed: {
    opacity: 0.8,
  },
  logoTile: {
    width: 36,
    height: 36,
    borderRadius: radius.smallTile,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmark: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -1.68,
    color: colors.ink,
  },
  dot: {
    color: colors.limeText,
  },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dateText: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
