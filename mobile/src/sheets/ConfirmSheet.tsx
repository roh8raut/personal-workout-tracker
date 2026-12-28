import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ConfirmRequest } from "../store/useWorkoutStore";
import { colors, fonts } from "../theme";
import { Sheet } from "../components/Sheet";
import { Button } from "../components/ui";

interface ConfirmSheetProps {
  confirm: ConfirmRequest | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmSheet({ confirm, onConfirm, onClose }: ConfirmSheetProps) {
  return (
    <Sheet
      visible={!!confirm}
      onClose={onClose}
      title={confirm?.title ?? ""}
      scrollable={false}
      footer={
        <View style={styles.footer}>
          <Button variant="ghost" label="Cancel" onPress={onClose} />
          <Button variant="primary" label={confirm?.okLabel ?? "Confirm"} onPress={onConfirm} />
        </View>
      }
    >
      <Text style={styles.body}>{confirm?.body ?? ""}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
  },
});
