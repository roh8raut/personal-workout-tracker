import React, { useEffect, useRef } from "react";
import {
  BackHandler,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useWorkoutStore } from "./src/store/useWorkoutStore";
import { APP_MAX_WIDTH, colors, fonts } from "./src/theme";
import { Header } from "./src/components/Header";
import { TabBar } from "./src/components/TabBar";
import { Icon } from "./src/components/Icons";
import { HomeScreen } from "./src/screens/HomeScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import { TrainScreen } from "./src/screens/TrainScreen";
import { ProgressScreen } from "./src/screens/ProgressScreen";
import { RecordsScreen } from "./src/screens/RecordsScreen";
import { AddExerciseSheet } from "./src/sheets/AddExerciseSheet";
import { NewWorkoutSheet } from "./src/sheets/NewWorkoutSheet";
import { WorkoutDetailSheet } from "./src/sheets/WorkoutDetailSheet";
import { RenameExerciseSheet } from "./src/sheets/RenameExerciseSheet";
import { DataSheet } from "./src/sheets/DataSheet";
import { ConfirmSheet } from "./src/sheets/ConfirmSheet";

function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <View style={styles.loadingTile}>
        <Icon name="barbell" size={28} color={colors.lime} />
      </View>
    </View>
  );
}

function Root() {
  const store = useWorkoutStore();
  const storeRef = useRef(store);
  storeRef.current = store;
  const { width } = useWindowDimensions();
  const wide = width > APP_MAX_WIDTH;

  // Android hardware back closes the topmost overlay, then returns to Home.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const s = storeRef.current;
      if (s.selectedWorkout) {
        s.closeWorkout();
        return true;
      }
      if (s.confirm) {
        s.closeConfirm();
        return true;
      }
      if (s.sheet) {
        s.closeSheet();
        return true;
      }
      if (s.page !== "home") {
        s.setPage("home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  if (!store.loaded) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <LoadingScreen />
      </View>
    );
  }

  let overlay: React.ReactNode = null;
  if (store.selectedWorkout) {
    overlay = (
      <WorkoutDetailSheet workout={store.selectedWorkout} onClose={store.closeWorkout} />
    );
  } else if (store.confirm) {
    overlay = (
      <ConfirmSheet
        confirm={store.confirm}
        onConfirm={store.confirmOk}
        onClose={store.closeConfirm}
      />
    );
  } else if (store.sheet === "add") {
    overlay = <AddExerciseSheet store={store} />;
  } else if (store.sheet === "new") {
    overlay = <NewWorkoutSheet store={store} />;
  } else if (store.sheet === "rename") {
    overlay = <RenameExerciseSheet store={store} />;
  } else if (store.sheet === "data") {
    overlay = <DataSheet store={store} />;
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.column, wide && styles.columnWide]}>
        <Header today={store.todayDate} onHome={() => store.setPage("home")} />
        <View style={styles.main}>
          {store.page === "home" ? <HomeScreen store={store} /> : null}
          {store.page === "history" ? <HistoryScreen store={store} /> : null}
          {store.page === "train" ? <TrainScreen store={store} /> : null}
          {store.page === "progress" ? <ProgressScreen store={store} /> : null}
          {store.page === "records" ? <RecordsScreen store={store} /> : null}
        </View>
        <TabBar page={store.page} onChange={store.setPage} />
      </View>
      {overlay}
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.sans]: require("./assets/fonts/DMSans-Regular.ttf"),
    [fonts.sansMedium]: require("./assets/fonts/DMSans-Medium.ttf"),
    [fonts.sansSemibold]: require("./assets/fonts/DMSans-SemiBold.ttf"),
    [fonts.sansBold]: require("./assets/fonts/DMSans-Bold.ttf"),
    [fonts.display]: require("./assets/fonts/Manrope-SemiBold.ttf"),
    [fonts.displayBold]: require("./assets/fonts/Manrope-Bold.ttf"),
    [fonts.displayExtraBold]: require("./assets/fonts/Manrope-ExtraBold.ttf"),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <LoadingScreen />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgOuter,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  loadingTile: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  column: {
    flex: 1,
    width: "100%",
    maxWidth: APP_MAX_WIDTH,
    alignSelf: "center",
    backgroundColor: colors.bg,
  },
  columnWide: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
  },
  main: {
    flex: 1,
    minHeight: 0,
  },
});
