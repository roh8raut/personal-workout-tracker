import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { colors, fonts, radius } from "../theme";
import { Icon } from "./Icons";
import type { IconName } from "../types";

export const panelStyle = {
  borderRadius: radius.panel,
  borderWidth: 1,
  borderColor: colors.line,
  backgroundColor: colors.card,
} as const;

export function Panel({
  style,
  children,
  ...rest
}: { style?: StyleProp<ViewStyle>; children: React.ReactNode } & Omit<
  React.ComponentProps<typeof View>,
  "style" | "children"
>) {
  return (
    <View style={[panelStyle, style]} {...rest}>
      {children}
    </View>
  );
}

interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  icon?: IconName;
  iconAfter?: boolean;
  variant?: "primary" | "ghost" | "addExercise" | "addSet" | "link";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  spaceBetween?: boolean;
  iconSize?: number;
}

export function Button({
  label,
  icon,
  iconAfter = false,
  variant = "ghost",
  style,
  textStyle,
  spaceBetween = false,
  iconSize,
  disabled,
  ...rest
}: ButtonProps) {
  const isDisabled = !!disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        variant === "primary" && styles.btnPrimary,
        variant === "ghost" && styles.btnGhost,
        variant === "addExercise" && styles.btnAddExercise,
        variant === "addSet" && styles.btnAddSet,
        variant === "link" && styles.btnLink,
        pressed && !isDisabled && variant === "primary" && styles.btnPrimaryPressed,
        pressed && !isDisabled && variant === "ghost" && styles.btnGhostPressed,
        pressed && !isDisabled && variant === "addExercise" && styles.btnAddExercisePressed,
        pressed && !isDisabled && variant === "addSet" && styles.btnAddSetPressed,
        pressed && !isDisabled && variant === "link" && styles.btnGhostPressed,
        isDisabled && variant === "primary" && styles.btnPrimaryDisabled,
        isDisabled && styles.btnDisabled,
        spaceBetween && styles.btnSpaceBetween,
        style,
      ]}
      {...rest}
    >
      {icon && !iconAfter ? (
        <Icon
          name={icon}
          size={iconSize ?? 17}
          color={
            variant === "primary"
              ? isDisabled
                ? colors.muted
                : colors.white
              : variant === "addExercise"
                ? colors.addExInk
                : variant === "addSet"
                  ? colors.addSetInk
                  : variant === "link"
                    ? colors.linkInk
                    : colors.ink
          }
        />
      ) : null}
      <Text
        style={[
          styles.btnText,
          variant === "primary" && styles.btnTextPrimary,
          variant === "addExercise" && styles.btnTextAddExercise,
          variant === "addSet" && styles.btnTextAddSet,
          variant === "link" && styles.btnTextLink,
          isDisabled && variant === "primary" && styles.btnTextPrimaryDisabled,
          textStyle,
        ]}
      >
        {label}
      </Text>
      {icon && iconAfter ? (
        <Icon
          name={icon}
          size={iconSize ?? 17}
          color={
            variant === "primary"
              ? isDisabled
                ? colors.muted
                : colors.white
              : variant === "link"
                ? colors.linkInk
                : colors.ink
          }
        />
      ) : null}
    </Pressable>
  );
}

export function NoticeBanner({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={styles.notice}
    >
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  btn: {
    minHeight: 44,
    borderRadius: radius.control,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnSpaceBetween: {
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  btnPrimary: {
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
  },
  btnPrimaryPressed: {
    backgroundColor: colors.inkPressed,
  },
  btnPrimaryDisabled: {
    backgroundColor: colors.primaryDisabledBg,
  },
  btnGhost: {
    backgroundColor: colors.transparent,
  },
  btnGhostPressed: {
    backgroundColor: colors.ghostPressed,
  },
  btnAddExercise: {
    backgroundColor: colors.addExBg,
    borderWidth: 1,
    borderColor: colors.addExBorder,
  },
  btnAddExercisePressed: {
    backgroundColor: "#e5ecde",
  },
  btnAddSet: {
    backgroundColor: colors.addSetBg,
  },
  btnAddSetPressed: {
    backgroundColor: "#e9eee5",
  },
  btnLink: {
    backgroundColor: colors.transparent,
    paddingHorizontal: 8,
  },
  btnDisabled: {
    opacity: 0.75,
  },
  btnText: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  btnTextPrimary: {
    color: colors.white,
  },
  btnTextPrimaryDisabled: {
    color: colors.muted,
  },
  btnTextAddExercise: {
    color: colors.addExInk,
  },
  btnTextAddSet: {
    color: colors.addSetInk,
  },
  btnTextLink: {
    color: colors.linkInk,
  },
  notice: {
    marginBottom: 12,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.noticeBorder,
    backgroundColor: colors.noticeBg,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  noticeText: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.noticeInk,
  },
});

export { colors, fonts };
