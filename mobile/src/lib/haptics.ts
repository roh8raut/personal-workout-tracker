import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

export function haptic(kind: "tap" | "warn" | "success" = "tap") {
  if (Platform.OS === "web") return;
  if (kind === "success") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } else if (kind === "warn") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}
