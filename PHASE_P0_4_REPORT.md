# Phase P0-4 Report: Climate Events, Gameplay Consequences & Endgame

## Summary

Phase P0-4 completed the core climate-adaptation gameplay loop in **42°C: The Last Cool Route**:
1. Automatic Day 1 climate event forecasting and strikes (`Heatwave`, `Water Crisis`, `Flash Flood`).
2. Persistent, preparedness-based climate and economic consequences (prevented from being overwritten by per-frame update loops or duplicated on refresh).
3. Clear, fair Victory and Defeat rules evaluated against real infrastructure, missions, and indicators.
4. A bilingual EN/TR Endgame Results Screen with working **Return to Main Menu**, **Start New Game**, and live **Language Switch** controls.

---

## Initial Findings

Inspection of [GameScene.js](src/scenes/GameScene.js) before P0-4 implementation revealed:
1. **Manual-Only Event Skeleton**: `gameData.climateEvents` initialized `heatwave` as `'pending'` and `waterCrisis`/`flashFlood` as `'locked'` with `active: null`. Events never triggered from game time (`timeAccumulator` only incremented clock display) and applied no economic or climate consequences.
2. **Update-Loop Overwrites**: `GameScene.update()` recomputed `this.gameData.temperature` every frame and `refreshClimateDashboard()` recomputed all six climate indicators from `placedItems`, `missions`, and `temperature` — meaning any transient crisis penalty would be erased on the next frame or dashboard refresh.
3. **Diurnal Swing & Momentary `wellbeing`**: In 2026 (`42°C` baseline), initial `wellbeing` evaluated to `0/100`, and momentary midday (`12:00–17:00`, `+4°C`) vs night (`<06:00 / >21:00`, `-5°C`) swings changed live `wellbeing` by `~24` points depending solely on clock hour. Terminal checks therefore needed crisis resolution before firing and needed `structuralWellbeing` (baseline temp without hourly swing) alongside real climate penalties so neither starting a game nor peaking into 2026 early caused accidental instant defeat.
4. **No Win/Lose Conditions or Results Screen**: There was no terminal victory/defeat evaluation or endgame screen.
5. **Issues Caught & Fixed During Browser QA (`p04` -> `p04b`)**:
   - `eventsPanel` children lacked `.setScrollFactor(0)` and used a centered/shrinking `Text` hitArea overlapping the `"Next step..."` guidance text, causing clicks on `Check preparation` to miss when scrolled or overlapped; also `notificationPanel` overlapped the `eventsPanel` header. Replaced with fixed `Rectangle` buttons (`eventActionBg`, `closeBg`), `.setScrollFactor(0).ignoreCull = true` on all `eventsPanel` and `resultsOverlay` children, enlarged `eventsPanel` (`520×400` at `y = 158`), and placed `notificationPanel` above it (`y = 108`).
   - Offscreen/throttled `requestAnimationFrame` in headless Chromium capped Phaser `delta` (~62ms/frame), throttling `4x` time progression to `~0.25` game min/sec. Updated HUD clock progression to use real wall-clock elapsed delta (`_lastClockTimestamp`, capped at `2500ms`/tick and reset on scene resume / tab focus) while preserving `P0-1` `frameFactor` traffic smoothness.

---

## Implemented Mechanics

### 1. Automatic Climate Event Progression (`evaluateClimateEventProgression`)
Scheduled along Day 1 (`elapsedMinutes` since Day 1 `08:00`, tracked continuously and persisted across saves):
- **Heatwave (`heatwave`)**: Forecast warning at `Day 1 — 09:00` (`60` min), automatic strike at `Day 1 — 11:00` (`180` min).
- **Water Crisis (`waterCrisis`)**: Forecast warning at `Day 1 — 12:30` (`270` min), automatic strike at `Day 1 — 14:30` (`390` min).
- **Flash Flood (`flashFlood`)**: Forecast warning at `Day 1 — 16:00` (`480` min), automatic strike at `Day 1 — 18:00` (`600` min).

Behavior:
- Events occur strictly in chronological order; one crisis does not unlock until the previous crisis resolves (`consequenceApplied: true`).
- At the forecast minute (`warnAt`), `status` transitions to `'warning'` (unless already manually marked prepared), HUD highlights `⚠️ Events (!)` / `⚠️ Olaylar (!)` via `HUD.setEventsWarning(true)` ([HUD.js](src/objects/HUD.js)), and a localized forecast warning banner notifies the player what infrastructure to build.
- Manual checking in the Events panel (`prepareActiveClimateEvent` / `advanceClimateEvent`) is preserved: preparing early in 2016 and clicking `Next event` resolves the active prepared threat (`+15 EC`, `'prepared'`, `consequenceApplied: true`) cleanly before advancing, and never duplicates penalties.

### 2. Preparedness-Driven Consequences (`evaluateEventPreparedness` & `resolveClimateEvent`)
Impacts are persisted once inside `gameData.eventImpacts` (`tempDelta`, `heatDelta`, `waterDelta`, `wellbeingDelta`, `ecNet`, `damageCount`, `preparedCount`) and factored directly into `computeBaseTemperature()` and `refreshClimateDashboard()`, preventing update loops or reloads from erasing or re-applying effects:

| Event | Protectors Checked | Prepared (`+15 EC` Grant) | Partial | Unprepared (`damageCount + 1`) |
| --- | --- | --- | --- | --- |
| **Heatwave** | `sapling`, `shadeAwning`, `greenRoof`, `fountain`, `elifHelp`, `urbanHeat` | `ev.prepared` OR (`cooling >= 4` & (`elifHelp` or `urbanHeat <= 55`)) -> `-4 heat`, `+6 wellbeing` | `cooling >= 2` or `urbanHeat <= 62` -> `-15 EC`, `+1.0°C`, `+6 heat`, `-8 wellbeing` | `-35 EC`, `+2.5°C`, `+14 heat`, `-18 wellbeing` |
| **Water Crisis** | `rainCollector`, `waterSaving`, `droughtGreen`, `waterSecurity` | `ev.prepared` OR `waterUnits >= 3` OR `waterSecurity >= 45` -> `+5 water`, `+6 wellbeing` | `waterUnits >= 1` or `waterSecurity >= 28` -> `-15 EC`, `-8 water`, `-8 wellbeing` | `-35 EC`, `-18 water`, `-18 wellbeing` |
| **Flash Flood** | `permeablePavement`, `fountain`, `rainCollector` | `ev.prepared` OR (`floodUnits >= 3 && permeable >= 1`) -> `+6 water`, `+6 wellbeing` | `floodUnits >= 1` -> `-15 EC`, `-6 water`, `+2 heat`, `-8 wellbeing` | `-40 EC`, `-14 water`, `-20 wellbeing` |

---

## Exact Win / Lose Rules & Why They Are Fair

`checkEndgameConditions()` does **not** trigger at game start (`0` resolved events, `damageCount === 0`):

1. **Defeat — Repeated Disaster Collapse (`resultsReason_collapse`)**:
   - Triggers if `eventImpacts.damageCount >= 3` (all 3 crises struck unprepared), OR `damageCount >= 2 && ec < 10` (depleted emergency funds after multiple unprepared crises).
2. **All 3 Events Resolved (`heatwave`, `waterCrisis`, `flashFlood` all `consequenceApplied: true`)**:
   - If still in **2016** (with charges or budget to travel), notifies the player (`eventFutureEvalToast`) to travel to **2026** for final evaluation.
   - Once in **2026** (or if soft-locked in 2016 with `< 2` charges and `ec < chargePackCost`), evaluates **Victory (`resultsReason_victory`)**:
     - `damageCount <= 1`
     - `completedMissions >= 3` (out of 6)
     - `urbanHeat <= 60` (down from 72 baseline in 2026)
     - `waterSecurity >= 40` (up from 15 baseline)
     - `cleanEnergy >= 30` (up from 10 baseline)
     - `structuralWellbeing >= 40`
   - If any of these fail upon reaching 2026 -> **Defeat (`resultsReason_future`)**.

**Fairness rationale**:
- A player starts with `300 EC` and earns `35–50 EC` per resident mission plus `+15 EC` per prepared crisis; meeting 3+ missions and the indicator thresholds costs ~`90–140 EC` net and was verified achievable in real browser play (`420 EC` remaining, `4/6` missions, Heat `40`, Water `100`, Clean Energy `70`, Wellbeing `46`).
- Ignoring all warnings across all 3 crises reliably leads to collapse defeat without triggering unfairly during early exploration or brief 2026 inspection trips.

---

## Endgame Results Screen (`showResultsScreen`)

- High-depth (`9000`) interactive modal overlay with full-screen `1280×720` hit-blocker backdrop; sets `gameData.gameEnded` so `GameScene.update()` and `setupPassengerSpawnTimer()` halt completely.
- Displays:
  - Victory (`#4ade80`) or Defeat (`#fb7185`) header + localized root-cause summary (`reasonKey`).
  - All 6 final climate indicators with score bars and delta vs original baseline (`climateBaseline`).
  - All 3 climate event outcomes (`Mitigated (Prepared)`, `Moderate Impact`, `Severe Damage`, or `Not yet triggered`).
  - Resident missions completed (`X / 6`), structures built & `EC` invested, evaluated era & day, and remaining `EC`.
  - Working interactive buttons:
    - **🏠 Return to Main Menu / Ana Menüye Dön**: stops `GameScene` and opens `MenuScene`.
    - **🔄 Start New Game / Yeni Oyun Başlat**: clears terminal save and restarts a fresh Day 1 run cleanly.
    - **🌐 Türkçe / 🌐 English**: live-toggles localization on the Results Screen (`applyLanguage()`).

---

## Save Compatibility Details

- Schema remains `version: 2` (`lastCoolRoute.save.v1`), adding persistent `elapsedMinutes`, `eventImpacts`, `gameEnded`, and extended per-event tracking (`warnSent`, `outcome`, `consequenceApplied`, `resolvedAt`, `futureReadyNotified`) inside `gameData`.
- `GameScene.validateAndMigrateSave()` safely normalizes legacy unversioned, `v1`, and older `v2` saves without P0-4 fields (deriving `elapsedMinutes` from `day`/`hour`/`minute` if absent and validating `gameEnded`).
- Reloading mid-progression never duplicates already-applied penalties (`consequenceApplied` check) and reloading after terminal outcome restores `gameData.gameEnded` directly onto the Results Screen.

---

## Files Changed

- [src/data/strings.js](src/data/strings.js) — Added `37` new EN and TR keys (`349` synchronized keys per language) covering forecasts, impacts, outcomes, HUD warning label, and Results Screen UI.
- [src/objects/HUD.js](src/objects/HUD.js) — Added `setEventsWarning(active)` and updated `refreshLanguage()` to preserve alert badge styling on language switches.
- [src/scenes/GameScene.js](src/scenes/GameScene.js) — Added `elapsedMinutes`, `eventImpacts`, `gameEnded`, wall-clock delta timing, automatic schedule & preparedness evaluation, consequence modifiers, Victory/Defeat rules, `showResultsScreen()`, `hideResultsScreen()`, `applyLanguage()` results refresh, `eventsPanel` & `resultsOverlay` `setScrollFactor(0)` + `Rectangle` hit-area fixes, and `validateAndMigrateSave` updates.
- [index.html](index.html) — Bumped script cache busters (`?v=p04` / `?v=p04b`).

---

## Automated Checks & Real Browser QA Results

### 1. Post-Edit Static & Node Simulation Checks
- **Syntax checks (`node --check`)**: Exited `0` on `strings.js`, `HUD.js`, and `GameScene.js`.
- **Node simulation suite (`P04B_SIMULATION_PASSED`)**: Verified `0` missing `Strings.get` references across `src/`, EN/TR parity (`349` keys), unprepared collapse defeat (`300 -> 265 -> 230 -> 190 EC`, no double penalty, save/load terminal preservation), prepared 2026 victory (`urbanHeat <= 60`, `waterSecurity >= 40`, `cleanEnergy >= 30`), and older `v2` save migration.

### 2. Real Browser QA at `http://localhost:8080` (`GameScene.js?v=p04b`)
- **Network & Console**: `GameScene.js?v=p04b` and all assets returned HTTP `200`/`304`, with **0 failed network requests** and **0 console errors**.
- **Test 1 — Unprepared Run, Reload & Defeat Results Screen**:
  - `4x` speed advanced organically; Heatwave forecast triggered at `09:00` (`⚠️ Events (!)` badge + non-overlapping toast above `Events` panel), `Check preparation` clicked cleanly without hitting Sunrise Central Park and showed `"Preparation Incomplete"`.
  - Heatwave strike at `11:00` applied `300 -> 265 EC` (`36.5°C`); `ESC`/Menu pause froze and resumed clock on single `ESC`; refreshing page and clicking `Continue` preserved `265 EC` with zero duplicate penalty or retrigger.
  - Water Crisis (`14:30`, `265 -> 230 EC`) and Flash Flood (`18:00`, `230 -> 190 EC`) resolved automatically and opened the **Defeat Results Screen**, freezing background clock & traffic.
  - Verified live Turkish translation on Defeat Results Screen, `Return to Main Menu` -> `Continue` terminal save reload (`190 EC` intact), and `Start New Game` clean reset (`Day 1 — 08:00`, `300 EC`).
- **Test 2 — Prepared City, Missions & Victory Results Screen**:
  - Built 17 structures (`105 EC` invested) across school, Apartment Blocks Beta, Zeynep's Substation, and Hasan's Commercial District; completed Ayşe (`+50`), Elif (`+45`), Zeynep (`+45`), and Hasan (`+40`) missions.
  - Mitigated Heatwave automatically (`+15 EC`), and resolved Water Crisis & Flash Flood cleanly via `Events -> Check preparation -> Next event` (`+15 EC` each -> `420 EC`).
  - Travelled via Time Machine to `2026 (Present)` and verified **Victory Results Screen** (`🏆 VICTORY — COOL & RESILIENT CITY`: Heat `40/100`, Water `100/100`, Clean Energy `70/100`, Carbon `37/100`, Equity `92/100`, Wellbeing `46/100`), plus live Turkish Victory Results Screen (final_step_1246.png (local browser capture)).

---

## Remaining Limitations & Known Issues

- **Direct `localStorage` Injection in Browser Tool**: While older `v2`/`v1` saves were tested in the Node validation suite and mid-progression + terminal saves were tested via real gameplay reloads in the browser, `webview_browser` restricts direct `localStorage` script injection inside browser steps.
- **Unprepared Time-Skip vs Early Travel**: Players cannot skip forward past upcoming unprepared crises before their scheduled Day 1 hours (`11:00`, `14:30`, `18:00`); they can use `1x`/`2x`/`4x` speed controls or proactively build infrastructure and advance prepared events early in the Events panel.
