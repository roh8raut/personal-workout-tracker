# personal-workout-tracker

A personal workout tracker for push-ups and planks, built as a PWA for iPhone. No account, no backend, no cost.

> Status: design phase. The app is not built yet.

## What it does (v1)

- Log sets of push-ups (reps) and planks (time) with a number field for reps and a time field (hours, minutes, seconds) for planks. Home is a grid of tiles, one per exercise, showing today’s total and your best set. Tap a tile to log sets and see today against yesterday’s number to beat. Add your own exercises (up to 8 in total) from the dashed "New exercise" tile: pick a quick suggestion or type a name, and choose whether it is counted in reps or timed. Remove them in Settings, with Undo.
- A week strip at the top of Home ticks each day you logged anything and shows how close you are to the weekly goal. A bigger celebration fires when a set or a day beats your personal best, when you reach the weekly goal, or when you beat yesterday.
- One weekly streak across all exercises: a day is active if you logged any set, and a week counts when you hit your goal (default 5 active days, adjustable). No rest passes.
- Month view: one merged Monday-first calendar. Each day is shaded by how many sets you did that day, across exercises, with flames on goal weeks. Tap a day to see its sets, edit, delete or backfill.
- Beta: data stays in the browser's IndexedDB only. Export and import a JSON backup from Settings, since clearing Safari data or losing the install would erase it.

Deferred: meals, calories, AI, voice notes, walk/run tracking.

## Plan

- Hosting: Cloudflare Pages (free), installed from Safari via Add to Home Screen.
- Spec: [`.dev/docs/design_draft.md`](.dev/docs/design_draft.md)
- Theme: the playful "Hum" look (pear yellow, signal red, Chillax) on the [Web Awesome](https://webawesome.com) design system. The controls (buttons, sheets, inputs, toast) are Web Awesome 3.15.0 components, loaded from its CDN, so the app needs a connection to open.

## Run the prototype

```sh
cd src
python3 -m http.server 8080
```

Open http://localhost:8080/. Data is saved in the browser's IndexedDB (database `pushup-tracker`), so it survives reloads.

Check the streak logic:

```sh
node src/streak.check.mjs
```

## Known risks (to test on a real iPhone)

- Whether storage carries over between Safari and the installed app.
- Whether file download works from the installed app.
- Whether storage persists and isn't evicted.

## Next

1. Record Hum, red usage and key-press behavior in the spec.
2. Break the spec into build tasks and build the app.
3. Test the three iPhone behaviors above.
