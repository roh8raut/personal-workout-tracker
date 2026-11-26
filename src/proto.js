// Prototype wiring. Data is saved in IndexedDB and survives reloads.
// URL states: ?state=first | backup | update (comma separated).
(function () {
  const S = window.Streak;
  const t0 = new Date(), p2 = (n) => String(n).padStart(2, "0");
  const TODAY = t0.getFullYear() + "-" + p2(t0.getMonth() + 1) + "-" + p2(t0.getDate());
  const modes = (new URLSearchParams(location.search).get("state") || "").split(",");
  const $ = (id) => document.getElementById(id);
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  let nextId = 1;
  const mk = (date, reps, ex) => ({ id: "s" + nextId++, exerciseId: ex, reps, date });

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Exercises. Push-ups and Planks are built in; the rest are added in Settings and kept in state.custom.
  // kind "reps" is a counted set, kind "time" is seconds shown as m:ss. A set's `reps` field holds the entered
  // value either way. start is the first value offered; show formats a value, say reads it aloud.
  const KINDS = {
    reps: { kind: "reps", entry: "Reps in this set", start: 20, show: (n) => String(n), say: (n) => plural(n, "rep") },
    time: { kind: "time", entry: "Time in this set", start: 30,
      show: (s) => Math.floor(s / 60) + ":" + p2(s % 60),
      say: (s) => ((s >= 60 ? Math.floor(s / 60) + " min " : "") + (s % 60 ? (s % 60) + " sec" : "")).trim() },
  };
  const BUILTIN = [{ id: "pushup", name: "Push-ups", kind: "reps" }, { id: "plank", name: "Planks", kind: "time" }];
  const MAX_EXERCISES = 8, NAME_MAX = 24;
  const spec = (d) => Object.assign({}, KINDS[d.kind], d);
  // a stored or imported exercise definition: a safe id, a short name, a known kind, and not a built-in id
  const validDef = (d) => !!d && typeof d.id === "string" && /^[a-z0-9-]{1,40}$/.test(d.id) && !BUILTIN.some((b) => b.id === d.id)
    && typeof d.name === "string" && d.name.trim().length > 0 && d.name.length <= NAME_MAX && !!KINDS[d.kind];
  const cleanDefs = (list) => list.map((d) => ({ id: d.id, name: d.name.trim(), kind: d.kind }));
  let EXERCISES = BUILTIN.map(spec), exById = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

  const state = { goal: 5, sets: [], custom: [], lastExport: null, backup: null, y: +TODAY.slice(0, 4), m: +TODAY.slice(5, 7), ex: BUILTIN[0].id };

  // persistence: one snapshot record in IndexedDB (db "pushup-tracker", store "kv", key "state")
  const LEGACY_KEY = "pushup-tracker:v1"; // old localStorage copy, migrated once
  const db = new Promise((res, rej) => {
    const r = indexedDB.open("pushup-tracker", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const idb = (mode, fn) => db.then((d) => new Promise((res, rej) => {
    const t = d.transaction("kv", mode), q = fn(t.objectStore("kv"));
    t.oncomplete = () => res(q.result);
    t.onerror = t.onabort = () => rej(t.error);
  }));
  const snapshot = () => ({ goal: state.goal, sets: state.sets, custom: state.custom, lastExport: state.lastExport, backup: state.backup });
  function save() { return idb("readwrite", (s) => s.put(snapshot(), "state")).then(() => true, () => false); } // false: blocked or full, keep running in memory
  function load() {
    return idb("readonly", (s) => s.get("state")).catch(() => null).then((saved) => {
      if (!saved) { try { saved = JSON.parse(localStorage.getItem(LEGACY_KEY)); } catch (x) { saved = null; } }
      if (saved && Array.isArray(saved.sets)) {
        Object.assign(state, { goal: saved.goal, sets: saved.sets, lastExport: saved.lastExport, backup: saved.backup });
        state.custom = Array.isArray(saved.custom) ? cleanDefs(saved.custom.filter(validDef)).slice(0, MAX_EXERCISES - BUILTIN.length) : [];
        nextId = 1 + Math.max(0, ...state.sets.map((s) => parseInt(String(s.id).slice(1), 10) || 0));
      }
      if (modes.includes("backup")) state.backup = { goal: 5, sets: [], custom: [], lastExport: null };
    });
  }

  const fmt = (date, opts) => new Date(S.toN(date) * 86400000).toLocaleDateString("en-GB", Object.assign({ timeZone: "UTC" }, opts));
  const longDate = (d) => fmt(d, { weekday: "long", day: "numeric", month: "long" });
  const shortDate = (d) => fmt(d, { weekday: "short", day: "numeric", month: "short" });
  const yesterday = S.toS(S.toN(TODAY) - 1);

  function streakHtml(n) {
    return `<span class="visually-hidden">Streak: </span><svg width="20" height="20" aria-hidden="true"><use href="#flame"/></svg><span class="num">${plural(n, "week")}</span>`;
  }

  function setsList(ul, date, emptyMsg, e) {
    const list = state.sets.filter((s) => s.date === date && s.exerciseId === e.id);
    ul.innerHTML = list.length
      ? list.map((s, i) => `<li><button type="button" data-id="${s.id}" aria-label="Set ${i + 1}, ${e.say(s.reps)}, edit"><span class="sets__n">Set ${i + 1}</span><span class="sets__reps num">${e.show(s.reps)}</span><span class="sets__edit">Edit</span></button></li>`).join("")
      : `<li class="sets__empty">${emptyMsg}</li>`;
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The control that takes a set's value: Web Awesome's number input for counted exercises (type 125, or use the
  // steppers) and its time input for timed ones (hours, minutes, seconds). The scroll wheel this replaces made big values
  // a long scroll. `root` holds one or both fields. When it holds both (the ghost card and the two sheets) the one that
  // matches the exercise's kind is shown and the other is hidden and disabled, so it never blocks the form.
  const secs = (t) => { const m = /^(\d\d):(\d\d)(?::(\d\d))?/.exec(t || ""); return m ? +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) : 0; }; // 0 while the field is half filled
  const clock = (s) => p2(Math.floor(s / 3600)) + ":" + p2(Math.floor((s % 3600) / 60)) + ":" + p2(s % 60);
  const clamp = (n) => Math.max(1, Math.min(Math.round(n), 9999));
  function makeEntry(root, c0, start) {
    const numEl = root.querySelector("wa-number-input"), timeEl = root.querySelector("wa-time-input");
    let cfg = c0;
    const timed = () => cfg.kind === "time";
    const show = () => {
      if (numEl) { numEl.hidden = timed(); numEl.disabled = timed(); }
      if (timeEl) { timeEl.hidden = !timed(); timeEl.disabled = !timed(); }
    };
    const put = (n) => { if (timed()) timeEl.value = clock(clamp(n)); else numEl.value = String(clamp(n)); };
    if (numEl) numEl.value = String(clamp(timed() ? KINDS.reps.start : start));
    if (timeEl) timeEl.value = clock(clamp(timed() ? start : KINDS.time.start));
    show();
    // tapping into the number selects it, so typing replaces the old value instead of adding to it
    if (numEl) numEl.addEventListener("focus", () => setTimeout(() => { if (numEl.select) numEl.select(); }, 30));
    return {
      get: () => (timed() ? secs(timeEl.value) : Math.round(Number(numEl.value)) || 0), // 0 when empty
      set: put,
      focus: () => (timed() ? timeEl : numEl).focus(),
      config: (c, n) => { cfg = c; put(n); show(); },
    };
  }

  // Home: a grid of tiles, one per exercise. A tap opens that exercise in a bottom sheet (the log, today's sets and records).
  const tiles = $("tiles");
  // 1 second to 2:46:39 (9,999 seconds, the most a set may hold); required, so a half-filled field blocks Add set
  const TIME_INPUT = '<wa-time-input class="timeinput" label="Time in this set" size="l" step="1" hour-format="24" min="00:00:01" max="02:46:39" required></wa-time-input>';
  const NUMBER_INPUT = '<wa-number-input class="numinput" label="Reps in this set" size="l" min="1" max="9999" step="1" inputmode="numeric" enterkeyhint="done" required></wa-number-input>';
  const detailHtml = (e) => `<div class="pear">
      <div class="beat opens">
        <div class="beat__today"><p class="label">Today</p><p class="figure num" data-f="today">0</p><p class="label num" data-f="todayBest"></p></div>
        <div class="beat__yday"><p class="label">Yesterday</p><p class="figure figure--s num" data-f="yday"></p><p class="label num" data-f="ydayBest"></p></div>
      </div>
      <p class="standfirst" data-f="gap"></p>
      <wa-progress-bar class="track" data-f="bar" label="Progress toward yesterday's total"></wa-progress-bar>
      <p class="label num pear__ever" data-f="allBest"></p>
      <p class="label num pear__ever" data-f="allDay"></p>
    </div>
    <form class="entry" data-date="">
      <span class="entry__label">${e.entry}</span>
      <div class="entry__row">
        ${e.kind === "time" ? TIME_INPUT : NUMBER_INPUT}
        <wa-button type="submit" variant="brand" size="l">Add set</wa-button>
      </div>
    </form>
    <section class="card__sets" aria-label="Today's ${esc(e.name)} sets"><h3>Today&rsquo;s sets</h3><ul class="sets" data-f="sets"></ul></section>`;
  let cur = null, curEntry = null; // the exercise open in the sheet: its fields, and its entry control
  const dayEntry = makeEntry($("entry-day"), EXERCISES[0], EXERCISES[0].start);
  const editEntry = makeEntry($("edit-form"), EXERCISES[0], EXERCISES[0].start);
  const recent = (e) => { const l = state.sets.filter((s) => s.exerciseId === e.id).pop(); return l ? l.reps : e.start; };
  function openEx(id) {
    const e = exById[id];
    if (!e) return;
    state.ex = id; // the day sheet starts on the exercise you last opened
    $("ex-name").textContent = e.name;
    $("ex-body").innerHTML = detailHtml(e);
    cur = { id, form: $("ex-body").querySelector("form") };
    $("ex-body").querySelectorAll("[data-f]").forEach((n) => { cur[n.dataset.f] = n; });
    curEntry = makeEntry(cur.form, e, recent(e)); // starts on the last set, a likely repeat
    renderDetail();
    $("ex-sheet").open = true;
  }
  function renderDetail() {
    if (!cur) return;
    const e = exById[cur.id], f = cur, t = S.totals(state.sets, e.id), tt = t[TODAY] || 0, yt = t[yesterday] || 0;
    f.today.textContent = e.show(tt);
    f.todayBest.textContent = tt ? "Best set " + e.show(S.bestSet(state.sets, TODAY, e.id)) : "Best set -";
    f.yday.className = "figure figure--s num" + (yt ? "" : " figure--nodata");
    f.yday.textContent = yt ? e.show(yt) : "No data";
    f.ydayBest.textContent = yt ? "Best set " + e.show(S.bestSet(state.sets, yesterday, e.id)) : "";
    [f.today, f.yday].forEach((n) => n.style.setProperty("--chars", n.textContent.length));
    f.gap.textContent = !yt ? (tt ? "Nothing from yesterday to compare." : "No sets yet. Add your first set below.")
      : tt < yt ? e.show(yt - tt) + " to match yesterday." : tt === yt ? "Level with yesterday." : e.show(tt - yt) + " past yesterday.";
    f.bar.value = Math.round((yt ? Math.min(tt / yt, 1) : 0) * 100);
    f.bar.classList.toggle("is-past", yt > 0 && tt > yt);
    const ever = S.bestEver(state.sets, e.id);
    f.allBest.textContent = ever ? "All-time best set " + e.show(ever) : "All-time best set -";
    const bestDay = S.bestDay(t); // t = this exercise's total for each day, so this is its biggest day
    f.allDay.textContent = bestDay ? "All-time best day " + e.show(bestDay) : "All-time best day -";
    f.form.dataset.date = TODAY;
    setsList(f.sets, TODAY, "No sets yet today. Enter your first set above.", e);
  }
  function renderTiles() {
    tiles.innerHTML = EXERCISES.map((e) => {
      const tt = S.totals(state.sets, e.id)[TODAY] || 0, ever = S.bestEver(state.sets, e.id);
      return `<button type="button" class="tile${tt ? " is-on" : ""}" data-ex="${e.id}" aria-label="${esc(e.name)}, ${tt ? e.say(tt) + " today" : "nothing today"}">`
        + `<span class="tile__name">${esc(e.name)}</span><span class="tile__fig num">${e.show(tt)}</span>`
        + `<span class="tile__note num">${ever ? "Best set " + e.show(ever) : "No sets yet"}</span></button>`;
    }).join("") + (EXERCISES.length < MAX_EXERCISES
      ? `<button type="button" class="tile tile--new" data-new><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span class="tile__name">New exercise</span></button>` : "");
  }
  tiles.addEventListener("click", (e) => {
    const b = e.target.closest(".tile");
    if (!b) return;
    if (b.hasAttribute("data-new")) openNew(); else openEx(b.dataset.ex);
  });
  $("ex-sheet").addEventListener("wa-after-hide", (e) => { if (e.target === e.currentTarget) { cur = null; curEntry = null; $("ex-body").innerHTML = ""; } });
  $("ex-body").addEventListener("submit", (e) => { e.preventDefault(); addSet(e.target, curEntry, cur.id); });

  // apply state.custom: rebuild everything that lists exercises
  function defineExercises() {
    EXERCISES = [...BUILTIN, ...state.custom].map(spec);
    exById = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
    if (!exById[state.ex]) state.ex = EXERCISES[0].id;
    if (!exById[dayEx]) dayEx = EXERCISES[0].id;
    $("day-ex").innerHTML = EXERCISES.map((e) => `<wa-option value="${e.id}">${esc(e.name)}</wa-option>`).join("");
  }

  // New exercise sheet. Quick-pick chips carry a preset type, so most of the time nothing needs typing, and the
  // field below shows how a set will be logged for the chosen type.
  const SUGGEST = [["Squats", "reps"], ["Lunges", "reps"], ["Pull-ups", "reps"], ["Dips", "reps"], ["Wall sit", "time"], ["Dead hang", "time"], ["Sit-ups", "reps"], ["Burpees", "reps"], ["Side plank", "time"]];
  let newKind = "reps";
  const previewEntry = makeEntry($("new-form"), KINDS.reps, KINDS.reps.start);
  function renderGhost() {
    const have = new Set(EXERCISES.map((e) => e.name.toLowerCase())), typed = ($("new-name").value || "").trim().toLowerCase(); // value is undefined until Web Awesome has defined the input
    $("new-chips").innerHTML = SUGGEST.filter(([n]) => !have.has(n.toLowerCase())).slice(0, 6)
      .map(([n, k]) => { const on = typed === n.toLowerCase(); return `<wa-button class="chip" size="s" pill variant="${on ? "brand" : "neutral"}" appearance="${on ? "accent" : "outlined"}" data-name="${esc(n)}" data-kind="${k}">${esc(n)}${k === "time" ? " <small>timed</small>" : ""}${on ? '<span class="visually-hidden"> (selected)</span>' : ""}</wa-button>`; }).join("");
    if ($("new-kind").value !== newKind) $("new-kind").value = newKind;
  }
  function setKind(k) { newKind = k; previewEntry.config(KINDS[k], KINDS[k].start); renderGhost(); }
  function openNew() {
    $("new-name").value = "";
    $("err-new").textContent = "";
    setKind("reps");
    $("new-sheet").open = true;
  }
  $("new-sheet").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (chip) { $("new-name").value = chip.dataset.name; $("err-new").textContent = ""; setKind(chip.dataset.kind); }
  });
  $("new-sheet").addEventListener("input", (e) => { if (e.target.id === "new-name") renderGhost(); });
  $("new-sheet").addEventListener("change", (e) => { if (e.target.id === "new-kind") setKind(e.target.value); });
  $("new-form").addEventListener("submit", (e) => { e.preventDefault(); createExercise(); });
  function createExercise() {
    const name = ($("new-name").value || "").trim().replace(/\s+/g, " "), err = $("err-new");
    if (!name) { err.textContent = "Pick one above or type a name."; $("new-name").focus(); return; }
    if (EXERCISES.some((x) => x.name.toLowerCase() === name.toLowerCase())) { err.textContent = "You already have an exercise with that name."; $("new-name").focus(); return; }
    if (EXERCISES.length >= MAX_EXERCISES) { err.textContent = "You can have up to " + MAX_EXERCISES + " exercises."; return; }
    const id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    hideSnack(); // an Undo for an earlier removal ends here
    state.custom.push({ id, name, kind: newKind });
    $("new-sheet").open = false;
    defineExercises();
    render();
    openEx(id); // straight to the new exercise, ready to log
  }

  // Remove with Undo: no confirm dialog, the change is applied and a snackbar offers to take it back for a few seconds.
  const toast = $("toast");
  let undoItem = null, undoSlot = null;
  function hideSnack() { if (undoItem) undoItem.hide(); undoItem = null; undoSlot = null; }
  function showSnack(text, slot) {
    hideSnack();
    undoSlot = slot;
    const item = document.createElement("wa-toast-item");
    item.setAttribute("duration", "9000");
    const row = document.createElement("div"), msg = document.createElement("span"), undo = document.createElement("wa-button");
    row.className = "toast__row";
    msg.textContent = text;
    undo.setAttribute("size", "s");
    undo.setAttribute("appearance", "outlined");
    undo.textContent = "Undo";
    undo.addEventListener("click", () => {
      const u = undoSlot;
      hideSnack();
      if (!u) return;
      state.custom.splice(Math.min(u.idx, state.custom.length), 0, u.def);
      state.sets.push(...u.sets);
      defineExercises();
      render();
    });
    row.append(msg, undo);
    item.append(row);
    item.addEventListener("wa-after-hide", (e) => { if (e.target === item && undoItem === item) { undoItem = null; undoSlot = null; } });
    undoItem = item;
    toast.append(item);
  }
  function removeExercise(id) {
    const idx = state.custom.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const def = state.custom[idx], sets = state.sets.filter((s) => s.exerciseId === id);
    state.custom.splice(idx, 1);
    state.sets = state.sets.filter((s) => s.exerciseId !== id);
    defineExercises();
    render();
    showSnack(def.name + " removed" + (sets.length ? " with " + plural(sets.length, "set") : ""), { def, idx, sets });
  }

  // This week, Monday to Sunday: a tick on each day you logged anything, a ring on today, and how close you are to the weekly goal.
  const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const CHECK = '<svg width="16" height="16" aria-hidden="true"><use href="#check"/></svg>';
  function renderWeek() {
    const w = S.week(state.sets, TODAY), met = w.active >= state.goal;
    $("week-days").innerHTML = w.days.map((d, i) => {
      const cls = "wd" + (d.active ? " is-on" : "") + (d.today ? " is-today" : "") + (d.future ? " is-future" : "");
      const word = d.active ? "trained" : d.today ? "not yet" : d.future ? "to come" : "no sets";
      return `<li class="${cls}"><span class="wd__c" aria-hidden="true">${d.active ? CHECK : DAY_NAMES[i][0]}</span><span class="visually-hidden">${DAY_NAMES[i]}: ${word}</span></li>`;
    }).join("");
    $("week-status").textContent = met ? "Goal met: " + plural(w.active, "day") + " this week" : w.active + " of " + state.goal + " days this week";
    $("week").classList.toggle("is-met", met);
  }

  function renderHome() {
    $("home-title").textContent = longDate(TODAY);
    const n = S.streak(state.sets, state.goal, TODAY); // one streak for all exercises
    $("streak-home").innerHTML = streakHtml(n);
    renderWeek();
    renderTiles();
    renderDetail();
  }

  // month view: one calendar for every exercise. A day is active if any set was logged,
  // and its shade follows how many sets were done that day.
  function renderMonth() {
    const dates = Object.keys(S.counts(state.sets)).sort();
    const cur = TODAY.slice(0, 7), earliest = dates.length ? dates[0].slice(0, 7) : cur;
    const key = state.y + "-" + String(state.m).padStart(2, "0");
    $("prev").disabled = key <= earliest;
    $("next").disabled = key >= cur;
    $("month-title").textContent = new Date(Date.UTC(state.y, state.m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    const n = S.streak(state.sets, state.goal, TODAY);
    $("streak-month").innerHTML = streakHtml(n) + `<span>in a row</span>`;
    const grid = S.monthCells(state.sets, state.goal, state.y, state.m, TODAY);
    $("month-grid").innerHTML = grid.cells.map((c) => {
      if (!c.date) return `<span class="day day--blank" aria-hidden="true"></span>`;
      const label = shortDate(c.date) + ", " + (c.future ? "not available yet" : c.count ? plural(c.count, "set") + ", level " + c.level + " of 4" + (c.flame ? ", week goal met" : "") : "no sets");
      return `<button class="day${c.today ? " day--today" : ""}" type="button" data-date="${c.date}" data-level="${c.level}" aria-label="${label}"${c.future ? " disabled" : ""}>`
        + `<span class="day__n num">${c.day}</span>`
        + (c.flame ? `<svg class="day__flame" width="12" height="12" aria-hidden="true"><use href="#flame"/></svg>` : "")
        + (c.count ? `<span class="day__reps num">${c.count}</span>` : "") + `</button>`;
    }).join("");
    $("legend-note").textContent = grid.best ? "Shaded by sets done. Your busiest day: " + plural(grid.best, "set") + "." : "Shading starts after your first set.";
  }

  // Settings: the list of exercises. Adding happens on the New exercise tile on Home; removing is here, with Undo.
  function renderExercises() {
    $("ex-list").innerHTML = EXERCISES.map((e) => {
      const custom = state.custom.some((c) => c.id === e.id);
      return `<li class="row"><div class="row__text"><p class="row__title">${esc(e.name)}</p><p class="row__note">${e.kind === "time" ? "Timed" : "Counted in reps"}${custom ? "" : ", built in"}</p></div>`
        + (custom ? `<wa-button size="l" appearance="outlined" variant="danger" data-remove="${e.id}"><span class="visually-hidden">Remove ${esc(e.name)}</span><span aria-hidden="true">Remove</span></wa-button>` : "") + "</li>";
    }).join("");
    $("ex-hint").textContent = EXERCISES.length >= MAX_EXERCISES
      ? "You have " + MAX_EXERCISES + " exercises, the most you can keep. Remove one to add another."
      : "Add a new one with the New exercise tile on Home. An exercise's type is fixed once it is created, so remove it and add it again to change it.";
  }
  $("ex-list").addEventListener("click", (e) => { const b = e.target.closest("[data-remove]"); if (b) removeExercise(b.dataset.remove); });

  function renderSettings() {
    renderExercises();
    $("goal-value").textContent = state.goal;
    $("goal-dec").disabled = state.goal <= 1;
    $("goal-inc").disabled = state.goal >= 7;
    $("export-note").textContent = "Last export: " + (state.lastExport ? new Date(state.lastExport).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Never");
    $("row-restore").hidden = !state.backup;
  }

  // day sheet: lists the day's sets for every exercise; the picker chooses which exercise a new set is for
  let openDate = null, dayEx = EXERCISES[0].id;
  $("day-ex").addEventListener("change", () => {
    if (!exById[$("day-ex").value]) return;
    dayEx = $("day-ex").value;
    dayEntry.config(exById[dayEx], recent(exById[dayEx]));
    renderDay();
  });
  function renderDay() {
    if (!openDate) return;
    const ex = exById[dayEx], has = (e) => state.sets.some((s) => s.date === openDate && s.exerciseId === e.id);
    $("day-title").textContent = longDate(openDate);
    $("day-note").textContent = openDate < TODAY ? "Adding a set here fills in a past day." : "";
    $("day-ex").value = ex.id;
    $("lbl-day").textContent = ex.entry;
    $("entry-day").dataset.date = openDate;
    const box = $("sets-day");
    box.innerHTML = EXERCISES.some(has)
      ? EXERCISES.filter(has).map((e) => `<h3 class="sheet__ex">${esc(e.name)}</h3><ul class="sets" data-ex="${e.id}"></ul>`).join("")
      : `<ul class="sets"><li class="sets__empty">No sets this day. Add one below.</li></ul>`;
    box.querySelectorAll("ul[data-ex]").forEach((ul) => setsList(ul, openDate, "", exById[ul.dataset.ex]));
  }

  function render() { renderHome(); renderMonth(); renderSettings(); renderDay(); save(); }

  // Celebration: full-screen confetti and a banner when today's total passes yesterday's.
  const cheer = $("cheer"), cv = $("confetti");
  let cheerTimer = 0, confettiRaf = 0;
  function stopCheer() {
    clearTimeout(cheerTimer);
    cancelAnimationFrame(confettiRaf);
    cv.getContext("2d").clearRect(0, 0, cv.width, cv.height);
    cheer.classList.remove("on");
    try { cheer.hidePopover(); } catch (x) { /* not open, or popovers unsupported */ }
  }
  function confetti() {
    const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight, g = cv.getContext("2d");
    cv.width = W * dpr; cv.height = H * dpr;
    g.scale(dpr, dpr);
    const colors = ["#f2ce1f", "#d92225", "#34a85a", "#72e19a", "#14161a", "#ffffff"], ps = [];
    const add = (x, y, a, s) => ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: colors[(Math.random() * colors.length) | 0], dot: Math.random() < 0.25, t: Math.random() * 6 });
    // two cannons in the bottom corners, aimed up and inward
    for (let i = 0; i < 80; i++) {
      add(0, H, -0.7 - Math.random() * 0.7, 14 + Math.random() * 14);
      add(W, H, -Math.PI + 0.7 + Math.random() * 0.7, 14 + Math.random() * 14);
    }
    const t0 = performance.now();
    let last = t0;
    (function frame(now) {
      const dt = Math.min((now - last) / 16.67, 2.5), age = now - t0;
      last = now;
      if (age < 1400) for (let i = 0; i < 3; i++) add(Math.random() * W, -12, Math.PI / 2 + (Math.random() - 0.5) * 0.6, 2 + Math.random() * 3); // rain from the top
      g.clearRect(0, 0, W, H);
      let live = 0;
      for (const p of ps) {
        p.vy += 0.38 * dt;
        p.vx *= Math.pow(0.985, dt);
        p.vy *= Math.pow(0.992, dt);
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.t += 0.2 * dt;
        if (p.y < H + 20) live++;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.scale(1, Math.cos(p.t)); // flutter
        g.fillStyle = p.c;
        if (p.dot) { g.beginPath(); g.arc(0, 0, p.w / 2.5, 0, 6.29); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (age < 1400 || live) confettiRaf = requestAnimationFrame(frame);
    })(t0);
  }
  function celebrate(title, sub) {
    stopCheer();
    $("cheer-title").textContent = title;
    $("cheer-sub").textContent = sub;
    $("cheer-live").textContent = "";
    setTimeout(() => { $("cheer-live").textContent = title + " " + sub; }, 50); // a change after the last one, so it is announced
    cheer.classList.add("on");
    try { cheer.showPopover(); } catch (x) { /* falls back to plain z-order */ }
    if (!calm) confetti();
    cheerTimer = setTimeout(stopCheer, 4200);
  }
  // Runs a change to today's sets and celebrates what it earned. At most one celebration per change, the biggest first:
  // a personal best (one set, or a whole day), then reaching the weekly goal, then beating yesterday's total.
  // Each fires only on the change that crosses the line, so more sets after it stay quiet, and backfilling a past day never celebrates.
  function track(exId, date, change) {
    if (date !== TODAY) { change(); return; }
    const snap = () => {
      const t = S.totals(state.sets, exId);
      return { bestSet: S.bestEver(state.sets, exId), today: t[TODAY] || 0, priorDay: Math.max(0, ...Object.entries(t).filter(([d]) => d !== TODAY).map(([, v]) => v)), yday: t[yesterday] || 0, days: S.week(state.sets, TODAY).active };
    };
    const a = snap();
    change();
    const b = snap(), ex = exById[exId];
    if (a.bestSet > 0 && b.bestSet > a.bestSet) celebrate("New personal best!", ex.name + ": " + ex.show(b.bestSet) + " in one set, up from " + ex.show(a.bestSet) + ".");
    else if (a.priorDay > 0 && a.today <= a.priorDay && b.today > a.priorDay) celebrate("New personal best!", ex.name + ": " + ex.show(b.today) + " in one day, up from " + ex.show(a.priorDay) + ".");
    else if (a.days < state.goal && b.days >= state.goal) celebrate("Weekly goal hit!", plural(b.days, "active day") + " this week. Streak: " + plural(S.streak(state.sets, state.goal, TODAY), "week") + ".");
    else if (a.yday > 0 && a.today <= a.yday && b.today > a.yday) celebrate("Congratulations, champ!", ex.name + ": " + ex.show(b.today) + " beats yesterday's " + ex.show(a.yday) + ".");
  }

  // add a set; the date is read at submit time (a real build recomputes today here too)
  function addSet(form, entry, ex) {
    const n = entry.get();
    if (!(n >= 1)) return; // a time field left half filled
    track(ex, form.dataset.date, () => state.sets.push(mk(form.dataset.date, n, ex)));
    render();
  }
  $("entry-day").addEventListener("submit", (e) => { e.preventDefault(); addSet(e.target, dayEntry, dayEx); });

  // edit and delete
  let editing = null;
  function openEdit(id) {
    editing = state.sets.find((s) => s.id === id);
    if (!editing) return;
    const ex = exById[editing.exerciseId];
    $("lbl-edit").textContent = ex.entry;
    editEntry.config(ex, editing.reps);
    $("edit-sheet").open = true;
  }
  document.addEventListener("click", (e) => {
    const row = e.target.closest(".sets button[data-id]");
    if (row) openEdit(row.dataset.id);
    const close = e.target.closest("[data-close]");
    if (close) { const d = close.closest("wa-drawer, wa-dialog"); if (d) d.open = false; }
    const day = e.target.closest(".day[data-date]");
    if (day && !day.disabled) {
      openDate = day.dataset.date;
      dayEx = state.ex; // start on the exercise whose card is in front on Home
      dayEntry.config(exById[dayEx], recent(exById[dayEx]));
      renderDay();
      $("day-sheet").open = true;
    }
  });
  // a Web Awesome sheet announces when it has finished showing or hiding; only react to its own events (a select inside it emits the same names)
  const onSheet = (id, type, fn) => $(id).addEventListener(type, (e) => { if (e.target === e.currentTarget) fn(); });
  onSheet("day-sheet", "wa-after-hide", () => { openDate = null; });
  onSheet("edit-sheet", "wa-after-show", () => editEntry.focus());
  $("edit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const n = editEntry.get();
    if (!(n >= 1)) return;
    track(editing.exerciseId, editing.date, () => { editing.reps = n; });
    $("edit-sheet").open = false;
    render();
  });

  // confirm dialog
  let onOk = null;
  function ask(title, body, okLabel, fn) {
    $("confirm-title").textContent = title;
    $("confirm-body").textContent = body;
    $("confirm-ok").textContent = okLabel;
    onOk = fn;
    $("confirm-ok").setAttribute("variant", okLabel === "Delete" ? "danger" : "brand");
    $("confirm-sheet").open = true;
  }
  $("confirm-ok").addEventListener("click", () => { $("confirm-sheet").open = false; if (onOk) onOk(); });
  $("edit-delete").addEventListener("click", () => {
    const target = editing;
    ask("Delete this set?", "This removes the set and updates the totals.", "Delete", () => {
      state.sets = state.sets.filter((s) => s !== target);
      $("edit-sheet").open = false;
      render();
    });
  });

  // month navigation
  $("prev").addEventListener("click", () => { state.m--; if (state.m < 1) { state.m = 12; state.y--; } renderMonth(); });
  $("next").addEventListener("click", () => { state.m++; if (state.m > 12) { state.m = 1; state.y++; } renderMonth(); });

  // weekly goal (one goal for every exercise), with the old and new streaks shown before it applies
  function changeGoal(g) {
    const from = S.streak(state.sets, state.goal, TODAY), to = S.streak(state.sets, g, TODAY);
    ask("Change the weekly goal to " + plural(g, "day") + "?", "Your streak goes from " + plural(from, "week") + " to " + plural(to, "week") + ". The goal applies to every week, past and present.", "Change goal", () => { state.goal = g; render(); });
  }
  $("goal-dec").addEventListener("click", () => { if (state.goal > 1) changeGoal(state.goal - 1); });
  $("goal-inc").addEventListener("click", () => { if (state.goal < 7) changeGoal(state.goal + 1); });

  // export: a real file download
  $("export").addEventListener("click", () => {
    state.lastExport = Date.now();
    const data = { schemaVersion: 1, settings: { weeklyGoal: state.goal, lastExportAt: state.lastExport, exercises: state.custom }, sets: state.sets };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "workout-tracker-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
    renderSettings();
    save();
  });

  // import: validate everything, then confirm, then replace (the old data is kept for one undo)
  function validate(text) {
    if (text.length > 2000000) return "The file is larger than 2 MB.";
    let d;
    try { d = JSON.parse(text); } catch (x) { return "The file is not valid JSON."; }
    if (!d || d.schemaVersion !== 1 || !Array.isArray(d.sets) || !d.settings) return "The file is not an export from this app.";
    if (d.sets.length > 20000) return "The file has more than 20,000 sets.";
    const g = d.settings.weeklyGoal;
    if (!Number.isInteger(g) || g < 1 || g > 7) return "The weekly goal in the file is out of range.";
    const defs = d.settings.exercises === undefined ? [] : d.settings.exercises; // files from before custom exercises have none
    if (!Array.isArray(defs) || defs.length > MAX_EXERCISES - BUILTIN.length || !defs.every(validDef) || new Set(defs.map((x) => x.id)).size !== defs.length) return "The exercises in the file are not valid.";
    d.settings.exercises = cleanDefs(defs);
    const known = new Set([...BUILTIN, ...d.settings.exercises].map((x) => x.id));
    const ids = new Set();
    for (const s of d.sets) {
      if (typeof s.id !== "string" || ids.has(s.id)) return "A set id is missing or repeated.";
      ids.add(s.id);
      if (!known.has(s.exerciseId)) return "A set has an unknown exercise.";
      if (!Number.isInteger(s.reps) || s.reps < 1 || s.reps > 9999) return "A set has a value outside 1 to 9999.";
      if (typeof s.date !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.date) || S.toS(S.toN(s.date)) !== s.date || s.date > TODAY) return "A set has an invalid or future date.";
    }
    return d;
  }
  $("import-btn").addEventListener("click", () => $("import-file").click());
  $("import-file").addEventListener("change", (e) => {
    const f = e.target.files[0];
    $("err-import").textContent = "";
    if (!f) return;
    f.text().then((text) => {
      const d = validate(text);
      if (typeof d === "string") { $("err-import").textContent = d + " Nothing was changed."; return; }
      ask("Replace all current data with this file?", "Your current data is kept once, so you can restore it from Settings.", "Replace", () => {
        hideSnack();
        state.backup = { goal: state.goal, sets: state.sets, custom: state.custom, lastExport: state.lastExport };
        state.goal = d.settings.weeklyGoal; state.sets = d.sets; state.custom = d.settings.exercises;
        defineExercises();
        render();
      });
    });
    e.target.value = "";
  });
  $("restore").addEventListener("click", () => ask("Restore previous data?", "This swaps your current data for the data from before the last import.", "Restore", () => {
    hideSnack();
    const b = state.backup; state.backup = { goal: state.goal, sets: state.sets, custom: state.custom, lastExport: state.lastExport };
    state.goal = b.goal; state.sets = b.sets; state.lastExport = b.lastExport; state.custom = b.custom || [];
    defineExercises();
    render();
  }));

  // tabs, from the URL hash
  function route() {
    const v = ["home", "month", "settings"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
    ["home", "month", "settings"].forEach((n) => { $("view-" + n).hidden = n !== v; });
    document.querySelectorAll(".tabs a").forEach((a) => { if (a.dataset.tab === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    scrollTo(0, 0);
  }
  addEventListener("hashchange", route);

  $("first-run").hidden = !modes.includes("first");
  $("update").hidden = !modes.includes("update");
  $("reload").addEventListener("click", () => { $("update").hidden = true; });
  setTimeout(() => { if (!customElements.get("wa-button")) document.documentElement.classList.add("no-wa"); }, 4000);
  // first paint waits for the saved data, so an empty state can never overwrite it
  load().then(() => {
    defineExercises();
    render();
    route();
    // drop the old localStorage copy only once the snapshot is safely in IndexedDB
    save().then((ok) => { if (ok) try { localStorage.removeItem(LEGACY_KEY); } catch (x) { /* ignore */ } });
  });
})();
