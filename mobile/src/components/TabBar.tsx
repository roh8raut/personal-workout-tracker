import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName, Page } from "../types";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";

interface NavItem {
  page: Page;
  label: string;
  icon: IconName;
}

const NAV: NavItem[] = [
  { page: "home", label: "Home", icon: "grid" },
  { page: "history", label: "History", icon: "history" },
  { page: "train", label: "Train", icon: "barbell" },
  { page: "progress", label: "Progress", icon: "chart" },
  { page: "records", label: "Records", icon: "trophy" },
];

interface TabBarProps {
  page: Page;
  onChange: (page: Page) => void;
}

export function TabBar({ page, onChange }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { paddingBottom: 6 + insets.bottom }]}
    >
      {NAV.map((item) => {
        const active = page === item.page;
        const isTrain = item.page === "train";
        const iconColor = isTrain
          ? colors.lime
          : active
            ? colors.navActiveInk
            : colors.muted;
        return (
          <Pressable
            key={item.page}
            onPress={() => onChange(item.page)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.tab,
              active && styles.tabActive,
              pressed && !active && styles.tabPressed,
            ]}
          >
            <View style={[styles.iconSlot, isTrain && styles.trainIconTile]}>
              <Icon name={item.icon} size={18} color={iconColor} />
            </View>
            <Text
              style={[
                styles.label,
                active ? styles.labelActive : styles.labelInactive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    gap: 2,
    paddingHorizontal: 6,
    paddingTop: 6,
    backgroundColor: colors.footer,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabActive: {
    backgroundColor: colors.navActiveBg,
  },
  tabPressed: {
    backgroundColor: colors.navPressed,
  },
  iconSlot: {
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  trainIconTile: {
    width: 32,
    borderRadius: 8,
    backgroundColor: colors.ink,
  },
  label: {
    fontSize: 13,
    lineHeight: 16,
  },
  labelActive: {
    fontFamily: fonts.sansBold,
    color: colors.navActiveInk,
  },
  labelInactive: {
    fontFamily: fonts.sansMedium,
    color: colors.muted,
  },
});
