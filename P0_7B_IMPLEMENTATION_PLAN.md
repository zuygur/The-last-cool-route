# P0-7B — Staged Implementation Plan

> **Mode**: **PLANNING ONLY.** No game source files, formulas, UI scripts, save data, or configuration files have been modified, and no proposed behaviors have been implemented. All file paths and function signatures below were verified directly against the current repository source and [P0_7B_ENDGAME_REDESIGN_PROPOSAL.md](P0_7B_ENDGAME_REDESIGN_PROPOSAL.md).

---

## 1. Executive Summary

This plan breaks the approved **P0-7B Endgame, Difficulty, Independent Era Timelines & Tutorial Redesign** into **6 sequential, independently verifiable phases** with explicit stop conditions and regression gates.

- **Architectural Fit**: Source inspection confirms the existing Phase 6 modular layout (`GameScene.js`, `SaveSystem.js`, `ClimateSystem.js`, `ClimateEventSystem.js`, `EndgameSystem.js`, `TutorialSystem.js`, `HUD.js`, `MenuScene.js`, `tasks.js`, `strings.js`) supports every approved requirement without a structural rewrite or external dependencies.
- **Execution Model**: Implement **one phase at a time**, running Node syntax/unit tests and targeted Browser QA at `http://localhost:8080/` after each phase before starting the next.
- **Highest-Risk Areas**:
  1. **Cross-era isolation** (`placedItems[].eraBuilt`, `busStopsData` / `busRoute` waiting passengers, and `checkPlacementValidity()` overlap rules across `2016 ↔ 2026`).
  2. **Active-era clock & event gating** (`eraClocks.past` vs. `eraClocks.future`, fractional `timeAccumulator` preservation, hourly diurnal refresh, and zero duplicate event strikes).
  3. **Legacy save migration** (`is2016: true` saves with prior `climateHistory.future` lacking separate timestamps) and **2026 Recovery Mode + HUD density** at `1280×720` in Turkish (`TR`).

---

## 2. Phase-by-Phase Implementation Sequence

### Phase 1 — Independent Era Clocks, Charge Pack Guard & Save Migration
- **Objective & Expected Behavior**:
  - Introduce `gameData.eraClocks.{past, future}` (`{ day, hour, minute, elapsedMinutes, timeAccumulator, visited }`) with top-level `gameData.day/hour/minute/elapsedMinutes` and `scene.timeAccumulator` mirrored strictly from the active era via `syncActiveEraClockToGameData()`.
  - Only the active era's clock advances in `GameScene.update()` (multiplied by `gameData.speed`); the inactive era's clock and Day 1 events remain completely frozen (`ClimateEventSystem.evaluateProgression()` runs only when `is2016 === true` using `eraClocks.past.elapsedMinutes`).
  - First-ever entry to `2026` (`!eraClocks.future.visited`) initializes `eraClocks.future` at **`Day 1, 08:00`** (`elapsedMinutes: 0`, `timeAccumulator: 0`, `visited: true`); subsequent revisits resume exact paused time & fractional `timeAccumulator`.
  - Keep `autosaveAccumulator` strictly real-time (`15000 ms`, unaffected by `gameData.speed` or era switching) and persist both clocks.
  - Migrate legacy v1/v2 saves non-destructively in `SaveSystem.validateAndMigrateSave()` without inventing historical 2026 timestamps.
  - Guard `GameScene.buyChargePack()` (`40 EC`) so players at `tmCharges >= maxTmCharges (4)` cannot waste `40 EC` (disable button / show `"Time Machine already at full charge (4/4)"` notice).
- **Exact Source Files & Functions**:
  - `src/scenes/GameScene.js`: `init()`, `create()`, `travelEra()`, `buyChargePack()`, `openTimeMachinePanel()`, `update()`, new `syncActiveEraClockToGameData()`.
  - `src/systems/SaveSystem.js`: `validateAndMigrateSave()`, `writeSceneSave()`, `mergeSavedGameData()`.
  - `src/systems/ClimateEventSystem.js`: `evaluateProgression()` (gate on `is2016 === true`, read `eraClocks.past.elapsedMinutes`).
  - `src/data/strings.js`: EN/TR string for full-charge Charge Pack guard (`tmBuyFullBody`).
- **Dependencies**: None (foundation phase).
- **Potential Regressions & Risk Level**: **High** — clock double-advance, fractional time loss, Day 1 events accidentally firing in 2026 or re-firing on return to 2016, broken v1/v2 `Continue`.
- **Unit / Integration Tests (Node)**:
  - `2016 → 2026 → 2016 → 2026` clock simulation verifying `08:00` first-entry once, fractional `timeAccumulator` preservation, inactive-era freeze, `4x` speed isolation, real-time `autosaveAccumulator` independence.
  - Legacy v1/v2 migration fixtures: (a) saved in `2026`, (b) saved in `2016` never visited `2026`, (c) saved in `2016` with `climateHistory.future !== null` (verifies `future` initializes to `08:00, visited: false` without inventing a timestamp and without rewinding `past`).
  - `buyChargePack()` unit test at `4/4` charges (`0 EC` deducted) vs. `2/4` charges (`-40 EC`, `4/4`) vs. `ec < 40` (`0 EC`).
- **Browser QA Scenarios**:
  - Advance `2016` to `~13:00` (`4x`), travel to `2026` → confirm `Day 1 — 08:00`, let `2026` reach `08:25`, pause via ESC/Menu, tab-switch, return to `2016` → confirm `~13:00` resumed & no Water Crisis fired during `2026` visit; revisit `2026` → confirm `08:25` resumed (NOT reset).
  - Save, refresh, `Continue` → confirm both clocks preserved; test `Buy Charge Pack` at `4/4` vs. `< 4/4`.
- **Acceptance Criteria**: All invariants in Safeguards C, D, and E pass with `0` console/network errors.
- **Independently Implementable & Testable?**: **Yes.**
- **Stop Condition**: Do **not** start Phase 2 if any clock drifts, resets on 2nd `2026` entry, double-advances, fires `2016` events in `2026`, or fails legacy v1/v2 migration.

---

### Phase 2 — Era-Specific City State, Hourly Diurnal Refresh & Climate Formulas
- **Objective & Expected Behavior**:
  - Add `GameScene.getActiveEraPlacedItems()` (`is2016 ? placedItems.filter(p => p.eraBuilt === 2016) : placedItems`) and `GameScene.syncEraVisualsAndStops()` so `eraBuilt: 2026` items (including sprites, `busStopsData` waiting passengers, and `busRoute` stops) are fully isolated from `2016` visuals, simulation, and `TaskRegistry` checks.
  - Refactor `ClimateSystem.refreshDashboard()` and `getTemperatureBreakdown()` to compute all counts dynamically from `getActiveEraPlacedItems()` (eliminating flat `pastState`/`futureState` drift).
  - Fix `sapling` double-counting (`remove futureState.matureTrees * 0.5`), set `base` = `34°C` (`2016`) / `38°C` (`2026`, peaking `42.0°C` at `12:00–17:00`), apply single-counted cooling weights capped at `8.0°C`, and update Wellbeing to `clamp(100 - max(0, T - 26) * 4.2 - urbanHeat * 0.25 + completedMissions * 4 + wellbeingDelta)`.
  - Trigger `updateLiveTemperature()` and `refreshClimateDashboardIfVisible()` (plus Heat Map update if visible) inside `GameScene.update()` whenever `activeClock.hour` changes so HUD temperature, hover tooltip, Climate Dashboard, and Wellbeing never display stale diurnal values.
- **Exact Source Files & Functions**:
  - `src/scenes/GameScene.js`: `getActiveEraPlacedItems()` (new), `syncEraVisualsAndStops()` (new), `restoreSavedPlacedItems()`, `registerFunctionalBusStop()`, `setupPassengerSpawnTimer()`, `updateTransitBus()`, `travelEra()`, `checkPlacementValidity()`, `update()`.
  - `src/systems/ClimateSystem.js`: `getTemperatureBreakdown()`, `computeBaseTemperature()`, `refreshDashboard()`, `updateHeatMap()`.
  - `src/data/tasks.js`: `TaskRegistry.getTasksForMission()` (use `scene.getActiveEraPlacedItems?.() || scene?.placedItems || []`).
- **Dependencies**: **Phase 1** (requires active-era `eraClocks` mirroring into `gameData.hour` for diurnal boundaries).
- **Potential Regressions & Risk Level**: **High** — `busRoute` index bugs if `busRoute` mutates while bus is moving; cross-era placement overlap if `2026` item sits under a `2016` click; stale HUD temperature cache (`_lastHudTempKey`).
- **Unit / Integration Tests (Node)**:
  - Active-era filtering: verify `eraBuilt: 2026` items contribute `0` to `2016` `urbanHeat`, `waterSecurity`, `cleanEnergy`, `carbonFootprint`, `climateEquity`, `wellbeing`, `infra`, and `TaskRegistry`, and full values in `2026`.
  - Temperature & Wellbeing math: verify `sapling` single-count (`0.15°C` in `2016`, `0.50°C` in `2026`), `8.0°C` cap (`20` saplings cap at `8.0°C`), `2026` `08:00` (`38.0°C`, `diurnal 0`) vs. `12:00` (`42.0°C`, `diurnal +4`), and `-4.2` Wellbeing slope across all Section 7 scenarios.
- **Browser QA Scenarios**:
  - Advance `2026` from `08:00` across `12:00` at `4x` speed with HUD temp tooltip & Climate Dashboard open → confirm live temperature rises `+4.0°C` (e.g., `38.0°C → 42.0°C` unadapted) and Wellbeing updates immediately without building anything.
  - Verify `sapling` matures visually in `2026` and reverts to sapling in `2016` with accurate temperature deltas.
- **Acceptance Criteria**: Safeguards A & B pass; Node formula tests match exact Section 7 numbers; zero HUD/Dashboard stale values across hour crossings.
- **Independently Implementable & Testable?**: **Yes.**
- **Stop Condition**: Do **not** start Phase 3 if any `2026` item leaks into `2016` calculations/visuals, if `sapling` double-counts, or if diurnal transitions fail to refresh HUD/Dashboard.

---

### Phase 3 — Automatic Idempotent Resident Missions & Rewards
- **Objective & Expected Behavior**:
  - Add `GameScene.checkAndCompleteMissions()`, called at the end of `GameScene.tryPlaceItem()` (`GameScene.js:1257`, which serves both click placement and `bikeLane` drag placement).
  - Evaluate all 6 missions in `TaskRegistry.missionMap` against active-era items; whenever all objectives for an incomplete mission become `done`, mark `gameData.missions[missionKey] = true`, record `climateMemory[missionKey]`, grant its exact reward (`+35..+50 EC`) **once**, update HUD EC + mission counter, refresh Dashboard/Character/Events panels, show completion toast, and save (`saveGame(false)`).
  - Keep resident mission completion strictly separate from `ClimateEventSystem.evaluatePreparedness()` global shortcuts (event mitigation never marks a mission complete unless its exact spatial `TaskRegistry` objectives are met).
  - Update Character info panel (`showCharacterInfo()`) so manual `🤝 Check Mission` is no longer required—displaying clear progress (`⏳ X/Y objectives built` vs. `✅ Completed (+reward EC)`), and surface a mission count indicator (`🤝 X/6`) on Climate Dashboard / HUD without crowding `1280×720` TR text.
- **Exact Source Files & Functions**:
  - `src/scenes/GameScene.js`: `tryPlaceItem()`, `completeMission()`, new `checkAndCompleteMissions()`, `showCharacterInfo()`, `applyLanguage()`.
  - `src/objects/HUD.js` (or `ClimateSystem.js` dashboard header): compact mission counter (`🤝 X/6`) + `refreshLanguage()`.
  - `src/data/strings.js`: EN/TR auto-completion toast & updated mission status strings.
- **Dependencies**: **Phase 2** (depends on `TaskRegistry` reading `getActiveEraPlacedItems()` so `2026` retrofits only satisfy missions permitted in `2026`).
- **Potential Regressions & Risk Level**: **Medium** — duplicate EC rewards on save/reload or era switch; legacy save unexpected EC jump if auto-completion ran on load instead of `tryPlaceItem()`; Character panel scroll height clipping.
- **Unit / Integration Tests (Node)**:
  - Test all 6 missions (`meryemHelp`, `elifHelp`, `denizHelp`, `ayseHelp`, `hasanHelp`, `zeynepHelp`) verifying exact item counts, spatial bounds, allowed zones, and exact EC rewards (`35/45/40/50/40/45`).
  - Test idempotency: repeated `checkAndCompleteMissions()`, era round-trip `2016 → 2026 → 2016`, and save/reload grant rewards **exactly once**.
  - Test isolation: placing 3 `rainCollector` items outside Zeynep's `(500, 1220)` zone prepares `waterCrisis` globally while leaving `missions.zeynepHelp === false`.
- **Browser QA Scenarios**:
  - Build Hasan's 3 items near `(500, 820)` and Deniz's 4 `bikeLane` segments by drag → verify automatic `+40 EC` toasts, `🤝 2/6` update, Character panel shows `✅ Completed` without clicking Check, and reload does not re-award EC.
- **Acceptance Criteria**: All 6 missions auto-complete exclusively on real spatial/item completion, rewards are strictly single-grant, and `0/6` manual-claim trap is eliminated.
- **Independently Implementable & Testable?**: **Yes.**
- **Stop Condition**: Do **not** start Phase 4 if any mission grants duplicate EC, completes out-of-zone, or couples falsely to global event preparedness.

---

### Phase 4 — Climate Events UX, Revised EC Balance & Unified Collapse Logic
- **Objective & Expected Behavior**:
  - Keep Day 1 time-based schedule (`60/180m`, `270/390m`, `480/600m` on `eraClocks.past.elapsedMinutes`).
  - Separate `climateEvents.viewedEvent` (3 clickable event tabs in `⚠️ Events`: Heatwave / Water Crisis / Flash Flood with `⏳/⚠️/✅/💥` badges) from `evaluateProgression()`'s chronological cursor so switching tabs never snaps back every game-minute.
  - Fix `ClimateEventSystem.advanceEvent()` so `this.refreshEventsPanel()` always runs (eliminating the stale `"Next event"` button on `flashFlood`) and displays a clear CTA when `allResolved === true`.
  - Apply revised event impact deltas in `resolveEvent()`: Prepared `+15 EC / +6 wb`; Partial `-10 EC / -5 wb` (`temp +0.8` heatwave, `water -6/-5`); Unprepared `-25 EC / -12 wb` (`flashFlood -30 EC / -14 wb`, `heatwave temp +2.0`).
  - Implement unified Collapse & Soft-Lock rules in `EndgameSystem`:
    - Add `minCostToComplete(missionKey, era)`, `hasCompletableMission()`, and `hasAffordableRecoveryPath()`.
    - Immediate Collapse (`resultsReason_collapse`): `damageCount >= 3 || (damageCount >= 2 && ec < 15 && !hasCompletableMission())`.
    - 2016 Soft-Lock (`resultsReason_future`): `is2016 && allResolved && tmCharges < 2 && ec < 40 && !hasCompletableMission()`.
- **Exact Source Files & Functions**:
  - `src/systems/ClimateEventSystem.js`: `createEventsPanel()`, `evaluateProgression()`, `resolveEvent()`, `advanceEvent()`, `refreshEventsPanel()`, `prepareActiveEvent()`, `onActionClick()`, `applyLanguage()`.
  - `src/systems/EndgameSystem.js`: `checkConditions()`, new `minCostToComplete()`, `hasCompletableMission()`, `hasAffordableRecoveryPath()`.
  - `src/systems/SaveSystem.js`: `validateAndMigrateSave()` default `climateEvents.viewedEvent`.
  - `src/data/strings.js`: EN/TR event tab labels, revised event status/progress labels.
- **Dependencies**: **Phase 1** (2016-only clock), **Phase 2** (climate math), **Phase 3** (`missions` state for `hasCompletableMission()`).
- **Potential Regressions & Risk Level**: **Medium-High** — `eventsPanel` interactive hitboxes (`setScrollFactor(0)` + `setContainerInputEnabled()`), accidental duplicate `resolveEvent()` on reload, false Collapse when a cheap mission is still completable.
- **Unit / Integration Tests (Node)**:
  - Verify `viewedEvent` remains sticky across `evaluateProgression()` ticks; `advanceEvent()` refreshes on `heatwave`, `waterCrisis`, and `flashFlood`.
  - Verify all revised event EC/wellbeing/heat/water deltas and `consequenceApplied` single-execution guard across save/reload.
  - Verify unified Collapse matrix: `dmg = 3` → Collapse; `dmg = 2, ec = 10, completableMission = false` → Collapse; `dmg = 2, ec = 10, completableMission = true` (e.g., 1 sapling left for `2 EC`) → **No** Collapse; `dmg = 2, ec = 50` → **No** immediate Collapse (ordinary final-assessment Defeat later).
- **Browser QA Scenarios**:
  - Click between all 3 tabs in `⚠️ Events` while `4x` clock runs in `2016` → verify tab stays selected while forecasts/strikes still fire on schedule.
  - Prepare & resolve `flashFlood` → verify `"Next event"` never stalls and updates cleanly; verify EN/TR switching updates tabs and buttons cleanly.
- **Acceptance Criteria**: Zero stale Next buttons, zero tab snap-back, exact revised event penalties, unified Collapse verified.
- **Independently Implementable & Testable?**: **Yes.**
- **Stop Condition**: Do **not** start Phase 5 if any event fires twice, reverts user tab selection, stalls on `flashFlood`, or triggers contradictory Collapse vs. Soft-Lock outcomes.

---

### Phase 5 — Early 2026 Preview, 2026 Recovery Mode & Explicit Final Assessment
- **Objective & Expected Behavior**:
  - Implement **State A — Early 2026 Preview** (`!is2016 && !allResolved`): read-only inspection (`Urban Planning` shows `"Preview Mode — Return to 2016 to build"`), Finalize hidden, `2016` clock & events frozen, `2026` clock advances from `08:00` on first entry.
  - Implement **State B — 2026 Recovery Mode** (`!is2016 && allResolved && !gameEnded`):
    - **No** instant defeat on entering `2026` and **no** fixed 180-minute deadline.
    - Add `GameScene.getItemCost(item)` returning `is2016 ? item.cost : Math.ceil(item.cost * 1.5)` used consistently by `renderUrbanPlanningCards()`, `enterPlacementMode()`, `updatePlacementGhost()`, and `tryPlaceItem()`.
    - Unlock non-sapling emergency retrofits in State B tagged `eraBuilt: 2026` (`sapling` stays strictly `2016`-only); spent EC is shared and non-refundable on return to `2016`.
    - Display a collapsible **2026 Readiness Summary Card** (with live `✅/❌` status for all 6 victory criteria, remaining EC/charges, a dead-end red alert when failing & `!hasAffordableRecoveryPath`, and **`📊 Finalize 2026 Assessment`** CTA pulsing green when all 6 pass).
    - Trigger final Victory/Defeat evaluation **only** via `EndgameSystem.finalize2026Assessment()` (or Phase 4 Immediate Collapse / 2016 Soft-Lock), and display the 6-criterion `✅/❌` checklist on the Results Screen.
- **Exact Source Files & Functions**:
  - `src/scenes/GameScene.js`: `init()` (`futureAssessment`), new `getItemCost()`, `renderUrbanPlanningCards()`, `enterPlacementMode()`, `updatePlacementGhost()`, `tryPlaceItem()` (`eraBuilt: this.gameData.is2016 ? 2016 : 2026`), `travelEra()`, `applyLanguage()`.
  - `src/systems/EndgameSystem.js`: `checkConditions()` (remove instant 2026 defeat; activate `futureAssessment`), new `enter2026Assessment()`, `create2026ReadinessUI()`, `refresh2026ReadinessUI()`, `finalize2026Assessment()`, `showResultsScreen()` (add 6-goal `✅/❌` checklist).
  - `src/systems/SaveSystem.js`: `validateAndMigrateSave()` (`futureAssessment` migration & persistence).
  - `src/objects/HUD.js`: contextual `2026` Readiness / Finalize indicator (designed below or cleanly integrated without breaking `1280×720` TR top bar).
  - `src/data/strings.js`: EN/TR strings for Preview lock, `1.5×` retrofit notice, 2026 Readiness Card, Finalize button, dead-end alert, and Results checklist.
- **Dependencies**: **Phases 1–4** (requires independent clocks, era isolation, auto-missions, revised climate/event balance, and `hasAffordableRecoveryPath()`).
- **Potential Regressions & Risk Level**: **High** — cost mismatch between Urban Planning card & deducted EC; `2026` retrofit leaking back into `2016` on round-trip; `Readiness Card` overlapping `infoPanel`, `placementBanner`, or `planningPanel`; `Results Screen` overflow with 6-goal checklist.
- **Unit / Integration Tests (Node)**:
  - Verify `getItemCost()` 1× vs. 1.5× rounded values for all 11 items; verify `sapling` rejected in `2026` and all items rejected in State A (Preview).
  - Verify full end-to-end simulation of all 4 mandatory balance scenarios (Section 7 below): Viable Recovery (`Victory`), Soft-Lock/Dead-End (`Alert / Defeat`), Ordinary Final-Assessment Defeat (`Solar-Only` & `2 Missed`), and Clean Victory.
  - Verify `2026` retrofit saved, reloaded, hidden on return to `2016`, non-refundable EC, restored on revisit to `2026`.
- **Browser QA Scenarios**:
  - Complete end-to-end playthrough: Preview `2026` before `18:00` (verify locked builds & `08:00` clock) → return to `2016` → resolve Day 1 with 1 missed event & `Clean Energy = 18` → revisit `2026` (verify resumed clock, no instant defeat, Readiness Card lists `CE 18/30 ❌`) → place `1` Solar Roof (`15 EC`) + Zeynep retrofits (`24 EC`, auto-mission `+45 EC`) → return briefly to `2016` & back to `2026` (confirm causal hiding & persistence) → refresh & `Continue` → click **`Finalize 2026 Assessment`** → verify Victory Results Screen in EN & TR.
- **Acceptance Criteria**: Both 2026 states operate cleanly, zero instant ambush defeat, zero 2026→2016 leakage, full persistence, clean EN/TR layout at `1280×720` and `900×600`.
- **Independently Implementable & Testable?**: **Yes** (once Phases 1–4 are complete).
- **Stop Condition**: Do **not** start Phase 6 if any cost mismatches, if `2026` items leak into `2016`, if UI panels overlap in EN/TR, or if Finalize fails to reach a clean terminal Results state.

---

### Phase 6 — Tutorial First-Run Fix, UI Polish & Full P0 Regression
- **Objective & Expected Behavior**:
  - Move `shouldAutoStartTutorial()` / `startTutorial()` to the **end** of `GameScene.create()` (after `escKey`, `rotateKey`, `cursors`, `wasd`, pointer handlers, and `onSceneShutdown` are bound).
  - Ensure `TutorialSystem.start()` writes an initial `lastCoolRoute.save.v1` checkpoint when `!isReplay && !SaveSystem.hasValidSavedGame()` so refreshing during Steps 1–3 always enables `Continue` and restores `savedTut.step`.
  - Add a clean Title-Screen `📖 Tutorial: ON / OFF` toggle in `MenuScene.create()` (auto-`ON` when `!savedTut || savedTut.status === 'in_progress'`, auto-`OFF` when `completed` or `skipped`), passing `{ loadSaved: false, forceTutorial }` to `GameScene` without deleting any existing `lastCoolRoute.tutorial.v1` or `lastCoolRoute.save.v1` data.
  - Verify the full 5-case `forceTutorial` / `isReplay` truth table (Safeguard F), confirm Tutorial Step 4 `ESC` cancellation and non-blocking placement remain intact, and verify tutorial Step 10 text reflects the updated 2026 Assessment & Clean Energy guidance in EN & TR.
  - Run a full end-to-end regression pass across P0-1 through P0-6 + P0-7B (and bump `?v=p07` cache-busters in `index.html`).
- **Exact Source Files & Functions**:
  - `src/scenes/GameScene.js`: `init()` (capture `data?.forceTutorial`), `create()` (move tutorial auto-start after input/shutdown registration).
  - `src/systems/TutorialSystem.js`: `shouldAutoStart()`, `start()`.
  - `src/scenes/MenuScene.js`: `create()` (Title Screen `📖 Tutorial: ON / OFF` toggle + localized label).
  - `src/data/strings.js`: EN/TR Title Screen toggle labels & updated `tutorial_10_body`.
  - `index.html`: cache-bust query version bump (`?v=p07`).
- **Dependencies**: **Phase 5** (so Tutorial Step 10 wording and full regression test the final 2026 Recovery & Finalize flow).
- **Potential Regressions & Risk Level**: **Low-Medium** — accidentally overwriting `completed` status when replaying via Title toggle; breaking `ESC` single-press menu close or Step 4 placement cancellation; breaking `Continue` on pre-P0-7 saves.
- **Unit / Integration Tests (Node)**:
  - Exhaustive 7-row `shouldAutoStart()` truth-table test covering clean storage, `in_progress` (`Continue` & `Start Game` ON/OFF), `completed` (`OFF`/`ON`), `skipped` (`OFF`/`ON`), and `Results → Start New Game`.
  - Full `Strings.data.en` / `Strings.data.tr` key parity & zero missing `Strings.get(...)` reference check across all 14 scripts.
- **Browser QA Scenarios**:
  - Test fresh-origin first-run tutorial auto-launch, Step 4 `ESC` cancel & placement, mid-tutorial refresh (`Continue` resumes exact step), returning-player `Start Game` suppression (`OFF` default), Title toggle switched `ON` (`isReplay: true`, preserves `completed`), and `Menu → Replay Tutorial` preserving existing city.
  - Full P0-1..P0-6 smoke regression: single-press `ESC` menu pause/resume, Urban Planning wheel & scrollbar, `✕ Cancel (ESC)` button, adjacent placement, `(i)` hover tooltips in EN & TR, HUD temperature tooltip, `0` console errors & `0` failed network requests.
- **Acceptance Criteria**: 100% of Node tests and Browser QA checks pass in EN & TR at `1280×720` and `900×600` with `0` console/network errors.
- **Independently Implementable & Testable?**: **Yes** (Tutorial fix itself has zero runtime coupling to Phase 5 except Step 10 text and final regression, so it sits cleanly as Phase 6).
- **Stop Condition**: Do **not** declare P0-7B complete until every P0-1..P0-6 + P0-7B regression check passes with zero unresolved console errors or broken layouts.

---

## 3. Dependency Map

```mermaid
flowchart TD
    P1["Phase 1: Independent Era Clocks, Charge Pack Guard & Save Migration"]
    P2["Phase 2: Era-Specific City State, Diurnal Refresh & Climate Formulas"]
    P3["Phase 3: Auto-Complete Missions & Idempotent Rewards"]
    P4["Phase 4: Climate Events Tabs, Revised EC & Unified Collapse"]
    P5["Phase 5: 2026 Preview, Recovery Mode & Final Assessment"]
    P6["Phase 6: Tutorial First-Run Fix, Localization & Full P0 Regression"]

    P1 --> P2
    P1 --> P4
    P2 --> P3
    P2 --> P5
    P3 --> P4
    P3 --> P5
    P4 --> P5
    P5 --> P6
```

- **Hard Sequential Dependencies**:
  - `Phase 1 → Phase 2`: Hourly diurnal refresh and era-accurate temperature depend on `eraClocks.{past, future}` mirroring `gameData.hour`.
  - `Phase 2 → Phase 3`: Auto-mission completion depends on active-era item filtering (`getActiveEraPlacedItems()`) inside `TaskRegistry`.
  - `Phase 1 + Phase 3 → Phase 4`: `evaluateProgression()` depends on `eraClocks.past.elapsedMinutes`, and `hasCompletableMission()` depends on finalized auto-mission state.
  - `Phase 1..4 → Phase 5`: 2026 Preview vs. Recovery Mode and `Finalize 2026 Assessment` integrate all four prior subsystems.
  - `Phase 5 → Phase 6`: Final tutorial copy and full P0 regression gate run on the completed feature set.

---

## 4. Source Files & Function Impact Map

| File | Existing Functions Modified | New Functions / Fields Added | Phases |
| :--- | :--- | :--- | :--- |
| `src/scenes/GameScene.js` | `init`, `create`, `restoreSavedPlacedItems`, `registerFunctionalBusStop`, `setupPassengerSpawnTimer`, `updateTransitBus`, `renderUrbanPlanningCards`, `enterPlacementMode`, `updatePlacementGhost`, `tryPlaceItem`, `checkPlacementValidity`, `openTimeMachinePanel`, `travelEra`, `buyChargePack`, `completeMission`, `showCharacterInfo`, `applyLanguage`, `update` | `syncActiveEraClockToGameData()`, `getActiveEraPlacedItems()`, `syncEraVisualsAndStops()`, `getItemCost(item)`, `checkAndCompleteMissions()`, `gameData.eraClocks`, `gameData.futureAssessment` | P1, P2, P3, P5, P6 |
| `src/systems/SaveSystem.js` | `validateAndMigrateSave`, `writeSceneSave`, `mergeSavedGameData` | Legacy-to-`eraClocks` migration, `futureAssessment` & `viewedEvent` defaults | P1, P4, P5 |
| `src/systems/ClimateSystem.js` | `getTemperatureBreakdown`, `computeBaseTemperature`, `refreshDashboard`, `updateHeatMap`, `applyLanguage` | `getVictoryGoalStatus()` helper (6-criterion live `✅/❌` evaluator) | P2, P5 |
| `src/systems/ClimateEventSystem.js` | `createEventsPanel`, `evaluateProgression`, `resolveEvent`, `advanceEvent`, `refreshEventsPanel`, `prepareActiveEvent`, `onActionClick`, `applyLanguage` | 3-tab `viewedEvent` selector UI | P1, P4 |
| `src/systems/EndgameSystem.js` | `checkConditions`, `triggerEndgame`, `showResultsScreen`, `applyLanguage` | `minCostToComplete()`, `hasCompletableMission()`, `hasAffordableRecoveryPath()`, `enter2026Assessment()`, `create2026ReadinessUI()`, `refresh2026ReadinessUI()`, `finalize2026Assessment()` | P4, P5 |
| `src/objects/HUD.js` | `create`, `layoutLeftGroup`, `layoutTopActionButtons`, `refreshLanguage` | Mission progress readout (`🤝 X/6`) / contextual `2026` Readiness toggle | P3, P5 |
| `src/data/tasks.js` | `TaskRegistry.getTasksForMission` | Active-era item filter (`scene.getActiveEraPlacedItems?.()`) | P2 |
| `src/systems/TutorialSystem.js` | `shouldAutoStart`, `start` | `forceTutorial` support & first-run initial save checkpoint | P6 |
| `src/scenes/MenuScene.js` | `create` (Title Screen) | Title-Screen `📖 Tutorial: ON / OFF` toggle | P6 |
| `src/data/strings.js` | `Strings.data.en`, `Strings.data.tr` | Synchronized EN/TR keys for all P0-7B UI, toasts, and tooltips | P1, P3–P6 |
| `index.html` | Script `<script src="...?v=p07">` tags | Cache-bust version bump | P6 |

---

## 5. Test Matrix, Mandatory Safeguards & Acceptance Criteria

| Safeguard | Technical Enforcement | Automated Node Test | Browser QA Verification |
| :--- | :--- | :--- | :--- |
| **A. Era Isolation** | `getActiveEraPlacedItems()` drives `ClimateSystem`, `TaskRegistry`, `syncEraVisualsAndStops()`, `busStopsData` passengers, and `busRoute` stops. Cross-era placement check explicitly guards against invisible `2026` sprite stacking (see Section 9). | Place `eraBuilt: 2026` items (incl. `busStop`, `solarRoof`), switch to `2016` → assert `0` impact on `2016` indicators, `TaskRegistry`, and active bus stops; switch back to `2026` → assert full restoration. | Place `2026` Solar Roof + Bus Stop in Recovery Mode → return to `2016` → verify sprite & waiting passengers disappear and `Clean Energy` drops back to `2016` value → revisit `2026` → verify restored. |
| **B. Diurnal Temperature** | `GameScene.update()` tracks `prevHour !== activeClock.hour`, invoking `updateLiveTemperature()`, `refreshClimateDashboardIfVisible()`, and `updateHeatMap()` (if open). | Simulate `2026` clock advancing `08:00 → 12:00 → 18:00 → 22:00` → assert `diurnal` transitions `0 → +4 → 0 → -5°C` and `syncHudTemperature` updates each boundary. | Watch HUD readout, HUD hover tooltip, and Climate Dashboard at `4x` crossing `12:00` in `2026` → confirm live `+4.0°C` jump & Wellbeing update with zero manual clicks. |
| **C. Charge Pack (`40 EC`)** | `buyChargePack()` checks `tmCharges >= maxTmCharges` first (disables/dims button or displays `tmBuyFullBody` modal, deducting `0 EC`). | Call `buyChargePack()` at `4/4`, `3/4` (`ec=50`), and `2/4` (`ec=20`) → assert `4/4` spends `0`, `3/4` spends `40` (`4/4`), `ec=20` spends `0`. | Open Time Machine at `4/4` → click Buy Charge Pack → confirm `EC` unchanged and clear notice; spend charges → buy pack → confirm `-40 EC` & `4/4`. |
| **D. Save Migration** | `SaveSystem.validateAndMigrateSave()` handles missing `eraClocks`, `futureAssessment`, and `viewedEvent` non-destructively without inventing 2026 timestamps. | Test 4 fixtures: v1 save, v2 in `2016` (no `climateHistory.future`), v2 in `2016` (WITH `climateHistory.future` → `future` starts `08:00, visited: false`, `climateHistory.future` preserved), v2 in `2026` (preserves exact `2026` time & `past` progress). | Load pre-P0-7 save in `Continue`, verify buildings/EC/missions/events intact and `2026` behaves cleanly. |
| **E. Clock & Event Integrity** | Single active `eraClocks[eraKey]` tick; `evaluateProgression()` returns early when `!is2016`; fractional `timeAccumulator` flushed on `travelEra()`; `autosaveAccumulator` strictly real-time; `consequenceApplied` idempotent. | Test `2016 → 2026 → 2016 → 2026`, speed `1x/2x/4x`, pause/resume, visibility hide/show, and reload after resolved event → assert `0` double-advance, `0` frozen-era drift, `0` duplicate event penalties. | Pause via ESC, switch browser tabs, toggle `4x`, travel across eras twice, refresh & `Continue` → confirm exact minute continuity & zero duplicate modals. |
| **F. Tutorial Startup** | Post-input auto-start in `GameScene.create()`; initial save checkpoint on first-run start; Title-Screen `📖 Tutorial: ON / OFF` toggle; zero deletion of `lastCoolRoute.tutorial.v1`. | Test all 7 rows of the `forceTutorial` / `isReplay` truth table (`clean`, `in_progress` Continue, `in_progress` Start ON/OFF, `completed` OFF/ON, `skipped` OFF/ON, `Replay Tutorial` in-game, `Results → New Game`). | Verify fresh auto-start, Step 4 `ESC` cancel, mid-tutorial refresh via `Continue`, returning-player `OFF` default, Title toggle `ON`, and `Menu → Replay Tutorial` preserving city. |

---

## 6. Risk Register

| ID | Risk | Severity | Phase | Mitigation |
| :--- | :--- | :---: | :---: | :--- |
| **R1** | `2026` `busStop` retrofits leave active waypoints/waiting passengers in `2016` (`busStopsData` / `busRoute`). | **High** | P2, P5 | Tag dynamically added stops/waypoints with `eraBuilt`; hide waiting sprites and skip `eraBuilt === 2026` stops in `setupPassengerSpawnTimer()` & `updateTransitBus()` when `is2016 === true`. |
| **R2** | Cross-era footprint collision: building in `2016` on a spot occupied by a hidden `2026` retrofit causes overlapping sprites upon returning to `2026`. | **High** | P2, P5 | Decide before Phase 2 (see Section 9): check all `placedItems` in `checkPlacementValidity()` with explicit `"Occupied by a 2026 retrofit"` reason (or show subtle translucent `2026` blueprint outline in `2016`). |
| **R3** | Top HUD overflow at `1280×720` or `900×600` in Turkish (`TR`) when adding mission counter & Finalize action. | **Medium-High** | P3, P5 | Do **not** cram a 5th long button into `layoutTopActionButtons()`; place **`📊 Finalize 2026 Assessment`** inside the collapsible **2026 Readiness Card** (top-left below HUD) and place `🤝 X/6` either compactly in Climate Dashboard + Readiness Card or as a slim icon badge verified in TR at `1280×720` & `900×600`. |
| **R4** | Legacy save loads with items already meeting a resident's objectives while `missions[key] === false`. | **Medium** | P3 | Run `checkAndCompleteMissions()` strictly inside `tryPlaceItem()` (NOT silently on load) so legacy saves never jump EC unexpectedly on `Continue`; show `"Place or update to sync"` or keep a fallback one-click claim button ONLY if `allDone && !missions[key]` on legacy saves. |
| **R5** | Fractional `timeAccumulator` lost or double-applied when `travelEra()` runs right as a minute ticks. | **Medium** | P1 | Always flush `eraClocks[departingEra].timeAccumulator = this.timeAccumulator` at the start of `travelEra()` and restore `this.timeAccumulator = eraClocks[arrivingEra].timeAccumulator` immediately after flipping `is2016`. |
| **R6** | `1.5×` retrofit pricing desync between card display, ghost banner, affordability tint, and EC deduction. | **Medium** | P5 | Route **all four** calls through one single helper `GameScene.getItemCost(item)`. |
| **R7** | Tutorial Step 10 or `Results Screen` overflow with new 6-goal `✅/❌` checklist in Turkish. | **Low-Medium** | P5, P6 | Keep Results Screen checklist compact (two-column 3+3 grid inside existing `860×590` card) and verify visually in both EN and TR during Browser QA. |

---

## 7. Balance, EC Arithmetic & Victory/Defeat Validation Suite

Every proposed numerical parameter must have an explicit automated Node regression assertion:
- **Constants Under Test**: `base2016 = 34°C`, `base2026 = 38°C` (`+4°C` midday = `42.0°C`), `infraCap = 8.0°C`, single-counted `sapling` (`0.15 / 0.50°C`), Wellbeing formula (`-4.2 * max(0, T - 26) - 0.25 * urbanHeat + 4 * missions + wbDelta`), Event deltas (`+15 / -10 / -25..-30 EC`, `+6 / -5 / -12..-14 wb`), `2026` retrofit multiplier (`Math.ceil(cost * 1.5)`), `Charge Pack = 40 EC` (`+4` capped at `4`), Victory gates (`dmg <= 1`, `missions >= 3`, `urbanHeat <= 60`, `waterSecurity >= 40`, `cleanEnergy >= 30`, `structuralWellbeing >= 40`), Collapse (`dmg >= 3 || (dmg >= 2 && ec < 15 && !hasCompletableMission)`).

### Mandatory Regression Scenarios (Exact Verified Arithmetic)

| # | Scenario Type | Setup & Actions | Exact EC Math (`Start 300`) | Expected Indicators (`2026, diurnal 0`) | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Viable Recovery (1 Missed Event)** | `2016`: Playtest 10 items at Elif+Hasan (`64 EC`), Water Crisis unprepared (`-25`), Heat+Flood prepared (`+15+15`), auto-missions `elif(+45)+hasan(+40)`. `2026` Recovery: `1 Solar Roof (15)` + Zeynep 3 retrofits (`8+8+8 = 24`), auto-mission `zeynep(+45)`. | `300 - 64 - 39 + 130 + 5` = **`332 EC`** | `sTemp 34.8°C`, `Heat 52`, `Water 100`, `CE 40`, `sWb 62`, `Missions 3/6`, `dmg 1` | **Victory** upon clicking `Finalize 2026 Assessment` |
| **2** | **Clean Proactive Victory** | `2016`: `sap×4, awn×1, fount×1, perm×1, rainCol×2, waterSav×1, drought×1, solar×1` (`63 EC`), 3/3 events prepared (`+45`), auto-missions `elif+zeynep+hasan (+130)`. | `300 - 63 + 130 + 45` = **`412 EC`** | `sTemp 34.7°C`, `Heat 49`, `Water 100`, `CE 40`, `sWb 81`, `Missions 3/6`, `dmg 0` | **Victory** upon clicking `Finalize 2026 Assessment` |
| **3** | **Ordinary Final-Assessment Defeat (Solar-Only Patch)** | `2016`: Playtest 10 items (`64 EC`), `elif+hasan (+85)`, events `+15 -25 +15 (+5)`. `2026` Recovery: ONLY `1 Solar Roof (15 EC)`. | `300 - 64 - 15 + 85 + 5` = **`311 EC`** | `sTemp 35.0°C`, `Heat 52`, `Water 87`, `CE 40 ✅`, `sWb 57`, `Missions 2/6 ❌`, `dmg 1` | **Defeat (`resultsReason_future`)** on Finalize *(proves Solar Roof doesn't bypass other gates)* |
| **4** | **Ordinary Final-Assessment Defeat (2 Missed Events / Neglected Cooling)** | (4a) `2` missed (`Water -25, Flood -30, Heat +15 = -40`), `63 EC` spent, `3` missions (`+120`) → **`317 EC`**, `dmg 2 ❌, Water 0 ❌, sWb 39 ❌`.<br>(4b) Neglected cooling (`65 EC` spent, `zeynep+hasan+deniz +125`, `Heat -25, Water+Flood +30 = +5`) → **`365 EC`**, `Heat 82 ❌, sWb 37 ❌`. | (4a) **`317 EC`**<br>(4b) **`365 EC`** | Both fail mandatory resilience gates despite healthy EC | **Defeat (`resultsReason_future`)** on Finalize |
| **5** | **Soft-Lock Warning / Defeat & Collapse + Charge Pack** | (5a) **2016 Soft-Lock**: `is2016`, `allResolved`, `tmCharges = 1`, `ec = 12`, `hasCompletableMission = false` (cannot buy `40 EC` Charge Pack) → **Soft-Lock Defeat**.<br>(5b) **Charge Pack Recovery**: same but `ec = 45` → buys Charge Pack (`45 - 40 = 5 EC`, `tmCharges = 4`) → travels to `2026` cleanly.<br>(5c) **Immediate Collapse**: `dmg = 2, ec = 10, hasCompletableMission = false` (or `dmg = 3`) → **Immediate Collapse Defeat (`resultsReason_collapse`)**.<br>(5d) **2026 Dead-End Alert**: in `2026` Recovery with `CE 18 ❌`, `ec = 6`, `tmCharges = 0`, `hasCompletableMission = false` → red dead-end banner prompts `Finalize 2026 Assessment`. | (5a) `12 EC`<br>(5b) `45 → 5 EC`<br>(5c) `10 EC`<br>(5d) `6 EC` | Verified against exact unified Section 8.1 rules | Exact expected terminal or dead-end alert state |

---

## 8. Recommended Implementation Order & Review Checkpoints

- **Strategy**: **One phase at a time (Phases 1 → 2 → 3 → 4 → 5 → 6)**, with an automated Node check + targeted Browser QA gate at the end of every phase. Do **not** bundle Phases 1–5 together—each phase touches distinct state invariants, and isolating Phase 1 (clocks/save) and Phase 2 (era isolation/math) prevents debugging clock bugs and balance bugs simultaneously.
- **High-Risk Phases Deserving Extra Browser QA**:
  - **Phase 1** (independent clocks, pause/tab-switch, `2016 → 2026 → 2016 → 2026` round-trip, legacy save `Continue`).
  - **Phase 2** (live `08:00 → 12:00` diurnal temperature rise, `eraBuilt` visual/bus-stop isolation).
  - **Phase 5** (State A Preview vs. State B Recovery Mode, `1.5×` retrofits, EN/TR HUD & Readiness Card layout at `1280×720` and `900×600`, full Save/Refresh/Continue).
- **Review Checkpoints**:
  - **Checkpoint A (After Phase 2)**: Verify clock independence, legacy migration, and calibrated climate/wellbeing numbers before building missions/events/recovery on top.
  - **Checkpoint B (After Phase 4)**: Verify auto-missions, 3-tab Events panel, and unified Collapse math before unlocking 2026 Recovery Mode.
  - **Checkpoint C (After Phase 6)**: Full EN/TR regression across P0-1..P0-6 + P0-7B and sign-off report.

---

## 9. Unresolved Questions, Assumptions & Items to Reconsider Before Implementation

1. **Cross-Era Footprint Overlap (`checkPlacementValidity` in `2016`)** *(Recommend deciding before Phase 2)*:
   - If a player places a `2026` retrofit at `(x, y)` and returns to `2016` where that sprite is hidden, should `2016` placement:
     - **(Recommended)** Reserve that footprint with a clear reason (`"Occupied by a 2026 retrofit"`) + optional faint blueprint outline so sprites never stack on revisit to `2026`, **OR**
     - Allow overlapping `2016` placement (risking visually stacked sprites in `2026`)?
2. **2026 `busStop` & `bikeLane` Retrofit Eligibility** *(Proposal item to reconsider before Phase 5)*:
   - Allowing `busStop` (`23 EC`) in `2026` adds era-conditional complexity to `busStopsData`, `busRoute`, and `setupPassengerSpawnTimer()`. Confirm whether `busStop` and `bikeLane` should be retrofittable in `2026` (letting players finish `Meryem` [if trees exist] and `Deniz` in `2026`), or restricted to `2016` alongside `sapling` (simpler, but forces `Deniz`/`Meryem` back to `2016`).
3. **HUD Placement for `📊 Finalize 2026` & `🤝 X/6` Counter** *(Recommend confirming before Phase 3/5)*:
   - Because the `1280px` top HUD bar is tight in Turkish (`TR`), placing `📊 Finalize 2026 Assessment` inside the collapsible **2026 Readiness Card** (below HUD) rather than squeezing a 5th button into `layoutTopActionButtons()` avoids overlap risk.
4. **Legacy Save Pre-Satisfied Missions** *(Recommend confirming before Phase 3)*:
   - When loading a pre-P0-7 save that already has 10 items placed (`missions[key] === false`), should auto-completion fire only on the next `tryPlaceItem()` (recommended to avoid surprising EC jumps on load) while preserving a fallback manual `"Claim Completed Mission"` button in the Character panel strictly for already-satisfied unclaimed legacy missions?
5. **Scientific Validation of Balance Weights**:
   - Proposed temperature/wellbeing weights (`base2026 = 38°C`, `infraCap = 8.0°C`, `-4.2` Wellbeing slope) are balanced for educational gameplay fairness, not empirical meteorology.
