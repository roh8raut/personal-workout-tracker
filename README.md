# personal-workout-tracker

Repbook, a personal workout tracker built as a React Native (Expo) app in [`mobile/`](mobile/). No account, no backend, no cost. The design follows the "Repbook — Personal Workout Tracker" Figma Make file.

## What it does

- Five tabs: Home, History, Train, Progress and Records.
- Train: log weight × reps per set, with the previous session's numbers shown beside each set. Add exercises from a library or type a custom name (no limit). Finish a workout to save it to History.
- History: saved workouts with per-exercise sets and total volume.
- Progress: training heatmap, streak, 30-day volume and weekly volume for the last six weeks.
- Records: your heaviest completed set for each exercise.
- Data stays on the device (AsyncStorage). Export and import a JSON backup from "Backup & restore" at the bottom of Home. Import also accepts old Workout Tracker backups (push-ups and planks); those sets come in as 0 kg × reps.

## Run

```sh
cd mobile
npm install
npx expo start
```

Then press `i` for the iOS Simulator, `a` for an Android emulator, or scan the QR code with Expo Go. For a standalone build, use `npx expo run:ios` (or EAS Build).

Check the logic and types:

```sh
cd mobile
npm test
npm run typecheck
```

The original web prototype was removed from the working tree. It remains in git history before the Repbook commit.
