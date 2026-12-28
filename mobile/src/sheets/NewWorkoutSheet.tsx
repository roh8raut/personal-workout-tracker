import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { WorkoutStore } from "../store/useWorkoutStore";
import { colors, fonts } from "../theme";
import { Sheet } from "../components/Sheet";
import { Button } from "../components/ui";

export function NewWorkoutSheet({ store }: { store: WorkoutStore }) {
  return (
    <Sheet
      visible={store.sheet === "new"}
      onClose={store.closeSheet}
      title="Start a new workout?"
      scrollable={false}
      footer={
        <View style={styles.footer}>
          <Button variant="ghost" label="Keep logging" onPress={store.keepLogging} />
          <Button
            variant="primary"
            label="Discard & start new"
            onPress={store.discardAndStartNew}
          />
        </View>
      }
    >
      <Text style={styles.body}>
        You have an active workout. Keep logging it or discard the draft and start fresh.
      </Text>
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
