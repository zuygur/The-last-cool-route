# P0.7-A — Read-Only Endgame, Difficulty & Progression Audit

This report documents a **read-only** technical and mathematical audit of victory/defeat conditions, 2016→2026 progression, climate/wellbeing formulas, climate event impacts, resident mission completion, and "Next" button flows in **42°C: The Last Cool Route**. No game source files, formulas, thresholds, or UI scripts were modified.

---

## 1. Executive Summary

### Confirmed Code Behavior
- **Immediate Defeat Trigger (`2026, Day 1, 18:14`)**: Because Day 1's three scheduled climate events resolve by `18:00` (`elapsedMinutes >= 600`), travelling to `2026` at `18:14` immediately calls `EndgameSystem.checkConditions()` inside `GameScene.travelEra()` (`src/scenes/GameScene.js:1545`). Because `!is2016 && allResolved` is true, the game evaluates Victory/Defeat synchronously and sets `gameData.gameEnded`, freezing `GameScene.update()` (`src/scenes/GameScene.js:2790`) with **zero opportunity to act in 2026 or return to 2016**.
- **Exact Causes of Observed Defeat**: Three of the six simultaneous victory criteria failed:
  1. `completedMissions >= 3`: Observed `0 / 6` (**FAIL**).
  2. `cleanEnergy >= 30`: Observed `18 / 100` (**FAIL**).
  3. `structuralWellbeing >= 40`: Observed `8 / 100` (**FAIL**). *(At `18:14`, `diurnal = 0`, so `structuralWellbeing === displayed wellbeing === 8`.)*
- **Why Clean Energy Was `18`**: `ClimateSystem.refreshDashboard()` starts `cleanEnergy` at `10` plus `(busStops > 0 ? 8 : 0)`. Because `gameData.futureState.busStops` starts at `1`, initial `cleanEnergy` is already **`18/100`**. Heat/water/flood infrastructure (`sapling`, `shadeAwning`, `fountain`, `permeablePavement`, `rainCollector`, `waterSaving`, `droughtGreen`) adds **`0`** to `cleanEnergy`; only `solarRoof (+22)`, `greenRoof (+8)`, and `bikeLane (+3)` raise it above `18`.
- **Why Resident Wellbeing Collapsed to `8`**: In 2026, `ClimateSystem.getTemperatureBreakdown()` jumps `base` temperature from `34°C` to **`42°C`** (`+8°C`), while `ClimateSystem.refreshDashboard()` simultaneously adds `+8` to `urbanHeat` and penalizes `wellbeing` by **`-6` points per `1°C` above `26°C`** (`-48` points from the `34°C -> 42°C` jump alone). One unprepared event also shifts `wellbeingDelta` from `+6` to `-18` (`-24` relative swing).
- **Why Unprepared Event Cost Was `35 EC`**: `ClimateEventSystem.resolveEvent()` applies `ec: -35` for unprepared `heatwave` or `waterCrisis` (`91 - 35 = 56 EC`). On the `231 EC` Results Screen run, `300 (start) - 64 (builds) + 15 (Heatwave) - 35 (Water Crisis) + 15 (Flash Flood) = 231 EC`. *(The `91 → 56 EC` observation matches the exact same `-35 EC` penalty observed on a lower-EC run or moment.)*

### Suspected Bugs vs. Design Issues
1. **Suspected Bug — `ClimateEventSystem.advanceEvent()` / Events "Next event" Button Can Stall or Revert (`src/systems/ClimateEventSystem.js:140-147, 305-329`)**:
   - **Revert**: If an earlier event (e.g. `heatwave`) has `prepared = true` but `consequenceApplied = false` (prior to `11:00`) and the player clicks **Next event**, `advanceEvent()` resolves it or moves `events.active`; however, if any earlier unresolved event exists, `evaluateProgression()` overwrites `events.active` back to the earliest `!ev.consequenceApplied` event every game-minute.
   - **Visual Stall on Last Event (`flashFlood`)**: On `flashFlood` (`order[2]`), `advanceEvent()` hits `if (!next) { scene.checkEndgameConditions(); return; }` **without calling `this.refreshEventsPanel()`**, leaving the button stuck displaying `"Next event"` when clicked.
   - **Action-Gating Confusion**: While `!event.prepared && !event.consequenceApplied`, the button says `"Check preparation"` (`eventActionCheck`), NOT `"Next event"`, and opens a `"Preparation Incomplete"` modal until every objective of the mapped mission is built.
2. **Suspected Bug / Design Friction — Mission Completion Is Never Automatic and `0/6` Can Persist Despite Event Preparation (`src/scenes/GameScene.js:1580-1628`)**:
   - `gameData.missions[missionKey]` is ONLY set when clicking **`🤝 Check Mission`** inside that character's panel. Building infrastructure or clicking **`Check preparation`** inside `⚠️ Events` **does not mark the corresponding resident mission completed** or grant its EC reward.
   - Furthermore, `evaluatePreparedness()` grants `Heatwave: Prepared` (`>= 4` cooling items & `urbanHeat <= 55`) and `Flash Flood: Prepared` (`>= 3` flood items & `>= 1` permeable pavement anywhere on the map) even if spatial mission checks (`elifHelp`, `hasanHelp`) are unfulfilled or unclaimed.
3. **Suspected Balance / Formula Defect — Double-Counting `sapling` & `matureTrees` vs. Disproportionate 2026 Wellbeing Cliff (`src/systems/ClimateSystem.js:15-20, 305, 314-316`)**:
   - In `getTemperatureBreakdown()`, `sapling` contributes both via `futureState.matureTrees * 0.5` AND via `coolingCounts.sapling * (is2016 ? 0.1 : 0.5)` (`0.6°C` in 2016, `1.0°C` in 2026). Even with that unintended double boost, the `-6 × (T - 26)` Wellbeing slope against `42°C` baseline creates an extreme mathematical cliff requiring heavy 2016 cooling infrastructure (`~4+°C` cooling = `>= 6–10` cooling structures) AND multiple missions just to hit `structuralWellbeing >= 40`.
4. **Confirmed Intent / Design Question — Immediate Terminal Evaluation Upon Entering 2026**: `travelEra()` triggers `checkEndgameConditions()` immediately upon arrival in 2026 if `allResolved` is true, leaving no grace period to inspect 2026 or return to 2016 via remaining `tmCharges`.

---

## 2. Exact Victory & Defeat Rules

All endgame checks live in `EndgameSystem.checkConditions()` (`src/systems/EndgameSystem.js:8-44`), invoked from:
- `GameScene.travelEra()` (`src/scenes/GameScene.js:1545`)
- `GameScene.completeMission()` (`src/scenes/GameScene.js:1626`)
- `ClimateEventSystem.evaluateProgression()` (`src/systems/ClimateEventSystem.js:179`)
- `ClimateEventSystem.advanceEvent()` (`src/systems/ClimateEventSystem.js:316, 327`)

### Trigger Guards
1. Returns `null` immediately if `!scene.gameData`, `scene.gameData.gameEnded` is already truthy, or `scene.tutorialState?.active` is `true` (`EndgameSystem.js:10`).
2. Otherwise refreshes `scene.updateLiveTemperature()` and `scene.refreshClimateDashboard()` before reading `climateState`.

### Immediate Collapse Defeat (Evaluated Every Check, Even Before All Events Resolve)
- **Condition (`EndgameSystem.js:20-22`)**:
  - `impacts.damageCount >= 3`, **OR**
  - `impacts.damageCount >= 2 && gameData.ec < 10`
- **Outcome**: Immediate defeat with reason `resultsReason_collapse`.

### Post-Events Evaluation Gate
- **Prerequisite (`EndgameSystem.js:17, 24`)**:
  - `allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => events[id]?.consequenceApplied === true)`
  - If `!allResolved`, returns `null` (no victory or final defeat yet).
- **Era & Soft-Lock Gate (`EndgameSystem.js:26-43`)**:
  - `softLockedIn2016 = gameData.is2016 && gameData.tmCharges < 2 && gameData.ec < gameData.chargePackCost` (`40` EC).
  - If `!gameData.is2016 || softLockedIn2016`: **Endgame is evaluated immediately.**
  - If still in `2016` and NOT soft-locked: Displays `eventFutureEvalToast` once (`events.futureReadyNotified = true`) and waits until the player travels to `2026`.

### Final Victory Conditions (`EndgameSystem.js:28-35`)
**ALL six conditions must pass simultaneously** (no EC minimum is checked for victory):

| Condition | Code Expression (`EndgameSystem.js:28-34`) | Playtest Value | Result |
| :--- | :--- | :--- | :--- |
| Max Severe Damages | `(impacts.damageCount \|\| 0) <= 1` | `1` (Water Crisis) | **PASS** |
| Resident Missions | `completedMissions >= 3` (of 6) | `0` | **FAIL** |
| Urban Heat Risk | `(state.urbanHeat ?? 100) <= 60` | `52` | **PASS** |
| Water Security | `(state.waterSecurity ?? 0) >= 40` | `83` | **PASS** |
| Clean Energy | `(state.cleanEnergy ?? 0) >= 30` | `18` | **FAIL** |
| Structural Wellbeing | `(state.structuralWellbeing ?? 0) >= 40` | `8` *(since `diurnal=0` at `18:14`)* | **FAIL** |

- If any of the 6 checks fails when `!is2016 || softLockedIn2016`, `triggerEndgame('defeat', 'resultsReason_future')` runs immediately.
- Once `gameData.gameEnded` is assigned (`EndgameSystem.js:91`), `GameScene.update()` returns immediately on line `2790` (`if (this.gameData?.gameEnded) return;`), halting clock, camera movement, and simulation loops while `showResultsScreen()` renders a blocking `1280×720` overlay (`depth 9000`) offering only **Return to Main Menu**, **Start New Game**, and **Language Switch**.

---

## 3. 2016-to-2026 Progression (`travelEra()`)

Trace of `GameScene.travelEra()` (`src/scenes/GameScene.js:1492-1550`):

1. **Charge Requirement Check (`lines 1494-1503`)**:
   - Leaving 2016 (`is2016 === true`): requires `tmCharges >= 2` (keeps `1` charge reserved for return).
   - Leaving 2026 (`is2016 === false`): requires `tmCharges >= 1`.
   - Deducts `1` charge (`this.gameData.tmCharges -= 1`) and toggles `is2016 = !is2016`.
2. **Visual & Era State Updates (`lines 1512-1538`)**:
   - Cancels active placement mode if open (`cancelPlacementMode()`).
   - Flashes camera, updates HUD charges/era badge, swaps `Location` textures (`loc_residential_2016` ↔ `loc_residential_2026`), and swaps placed `sapling` sprites (`item_sapling` ↔ `item_tree_mature`).
   - Refreshes Urban Planning lock visuals (`"2016 Only"` in 2026).
   - Opens Time Machine travel modal (`tmSuccessTitle`) and calls `maybeAnnounceActiveClimateEvent()` if `!is2016 && climateEvents.active`.
3. **Temperature & Climate Recalculation (`lines 1542-1544`)**:
   - **Additional Temperature Jump**: `ClimateSystem.getTemperatureBreakdown()` switches `base` from `34` to **`42`** (`+8°C`). At the same time, `coolingCounts.sapling` multiplier shifts from `0.1` to `0.5` (`+0.4°C` cooling per sapling).
   - **Indicator Recalculation**: `refreshClimateDashboard()` recomputes all 6 indicators cleanly from state (`urbanHeat` adds **`+8`** for `!is2016`), initializes `climateBaseline.future` on first arrival in 2026, and overwrites `climateHistory.future`.
   - **Event Consequences Are NOT Re-Applied**: `ClimateEventSystem.resolveEvent()` checks `if (!ev || ev.consequenceApplied) return null;`. Previously accumulated `gameData.eventImpacts` remain active.
4. **Endgame Evaluation & Post-Transition Capabilities (`lines 1545-1548`)**:
   - `checkEndgameConditions()` runs **inside `travelEra()`**.
   - **If `allResolved === true`** (e.g. after Day 1 `18:00`): entering 2026 triggers `triggerEndgame()` + `showResultsScreen()` synchronously and hides `infoPanel` (`lines 1546-1547`), **terminating gameplay immediately** even if `tmCharges >= 1` remained.
   - **If `allResolved === false`** (arrived in 2026 before `18:00` with `< 3` damage): gameplay continues in 2026. Building (`enterPlacementMode` / `tryPlaceItem`), `prepareActiveEvent()`, and `advanceEvent()` (`onActionClick` checks `is2016`) are locked in 2026, whereas time clock, `evaluateProgression()`, `travelEra()` back to 2016, and `completeMission()` (does NOT check `is2016`) remain usable.

---

## 4. Climate & Indicator Formulas

All indicators are computed in `ClimateSystem.refreshDashboard()` (`src/systems/ClimateSystem.js:272-321`) and temperature is computed in `ClimateSystem.getTemperatureBreakdown()` (`lines 8-31`), clamped via `Phaser.Math.Clamp(Math.round(value), 0, 100)`.

### Temperature Breakdown
- `base`: `34` (`is2016 === true`) or `42` (`is2016 === false`)
- `infra`: `futureState.matureTrees * 0.5 + shadeAwning * 0.25 + greenRoof * 0.35 + fountain * 0.35 + sapling * (is2016 ? 0.1 : 0.5)`
  - *Suspected Bug*: Each `sapling` increments `futureState.matureTrees += 1` upon placement in 2016 (`GameScene.js:1201`) **and** counts in `placedItems` as `sapling`, so 1 sapling yields `0.6°C` in 2016 and `1.0°C` in 2026.
- `diurnal`: `+4` if `12 <= hour <= 17`; `-5` if `hour < 6 || hour > 21`; `0` otherwise (`08:00` start and `18:14` endgame both have `diurnal = 0`).
- `crisis`: `gameData.eventImpacts.tempDelta || 0` (`+1.0` partial / `+2.5` unprepared Heatwave; `0` Water Crisis / Flash Flood).
- `temperature` = `Math.max(24, base - infra + diurnal + crisis)`
- `structuralTemp` (`computeBaseTemperature(false)`) = `Math.max(24, base - infra + crisis)` (excludes `diurnal`).

### Six Dashboard Indicators (plus `structuralWellbeing`)

| Indicator | Direction | Formula (`ClimateSystem.js:291-316`) | Start Baseline (`2016, 08:00`) | 2026 Baseline (`0 builds`) | Limits | Missions? | Event Modifiers (`eventImpacts`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Urban Heat Risk** (`urbanHeat`) | Negative (lower better, `<= 60` wins) | `clamp(avg(localHeat) + (is2016 ? 0 : 8) + heatDelta)` where `localHeat` samples 6 central/north zones (`base: [72,42,64,78,58,70]`, `r=360px`: `sapling -9, awning -8, greenRoof -10, fountain -11, solarRoof -3, busStop -2`) | `64` | `72` | `0–100` | Indirect (`0`) | `heatDelta`: Heatwave `-4/+6/+14`; Flood `+0/+2/+0` |
| **Water Security** (`waterSecurity`) | Positive (higher better, `>= 40` wins) | `clamp(15 + rainGardens*10 + permeablePavements*12 + rainCollectors*18 + waterSaving*14 + droughtGreens*8 + waterDelta)` | `15` | `15` | `0–100` | None (`0`) | `waterDelta`: WaterCrisis `+5/-8/-18`; Flood `+6/-6/-14` |
| **Clean Energy** (`cleanEnergy`) | Positive (higher better, `>= 30` wins) | `clamp(10 + solarRoofs*22 + greenRoofs*8 + bikeLanes*3 + (busStops > 0 ? 8 : 0))` *(Note: `futureState.busStops` initializes to `1` in `GameScene.js:41`)* | **`18`** | **`18`** | `0–100` | None (`0`) | None (`0`) |
| **Carbon Footprint** (`carbonFootprint`) | Negative (lower better; *not gated in Endgame*) | `clamp(100 - (matureTrees*5 + busStops*4 + bikeLanes*6 + solarRoofs*14 + greenRoofs*6))` | **`96`** *(1 bus stop)* | **`96`** | `0–100` | None (`0`) | None (`0`) |
| **Climate Equity** (`climateEquity`) | Positive (higher better; *not gated in Endgame*) | `clamp(12 + coveredAreas*10 + completedMissions*5)` (`coveredAreas` = count of the 6 heat-sample zones with `>= 1` item within `360px`) | `12` | `12` | `0–100` | `+5` / mission | None (`0`) |
| **Resident Wellbeing** (`wellbeing` / `structuralWellbeing`) | Positive (higher better, `structuralWellbeing >= 40` wins) | Displayed: `clamp(100 - max(0, temp - 26)*6 - urbanHeat*0.18 + completedMissions*4 + wellbeingDelta)`<br>Victory check: uses `structuralTemp` (omits `diurnal`) | `40` (`08:00`) / `16` (`12:00–17:00`) | **`0`** (`100 - 96 - 13 = 0`) | `0–100` | `+4` / mission | `wellbeingDelta`: Prepared `+6`, Partial `-8`, Unprepared `-18` (Flood `-20`) |

### Why 10 Built Items Yielded `Clean Energy = 18` & `Resident Wellbeing = 8`
- **Clean Energy = `18`**: Starts at `10 + 8 = 18` (`busStops = 1`). All 10 placed items were cooling/water/flood items (`0 solarRoof`, `0 greenRoof`, `0 bikeLane`), contributing `+0` Clean Energy. *(Even **1** `solarRoof` for `10 EC` would have jumped Clean Energy from `18` to `40`, passing the `>= 30` gate.)*
- **Carbon Footprint = `86` & Wellbeing = `8` Reconciliation**:
  - `carbonFootprint = 86` means `100 - (matureTrees*5 + 1*4) = 86` → **`matureTrees = 2`** (`2 saplings`, `4 EC`), leaving `8` non-tree, non-solar/green/bike/bus items totaling `60 EC`.
  - Solving backwards from `wellbeing = 8` (`urbanHeat = 52`, `completedMissions = 0`, `wellbeingDelta = -6`, `diurnal = 0` at `18:14`):
    `100 - (temp2026 - 26) * 6 - 52 * 0.18 - 6 ≈ 8` ⇒ `temp2026 ≈ 38.8°C` ⇒ `infra = 42 - 38.8 = 3.2°C`.
  - With `2 saplings` (`2.0°C` in 2026), adding e.g. `2 shadeAwnings (20 EC, +0.5°C)` + `2 fountains (20 EC, +0.7°C)` + `2 permeablePavements (10 EC)` + `2 rainCollectors (10 EC)` = **10 items, `64 EC`, `infra = 3.2°C`, `waterSecurity = 15 + 80 - 12 = 83`, `wellbeing = 7.84 -> 8`**, matching **every single observed indicator and EC count to the exact integer**.

---

## 5. Climate Event Schedule, Rewards & Penalties

Schedule (`ClimateEventSystem.getSchedule()`, `lines 8-14`) & Outcome Table (`resolveEvent()`, `lines 240-268`):

| Event (Day 1) | Forecast (`warnAt`) | Strike (`strikeAt`) | Preparedness Logic (`evaluatePreparedness`) | Prepared Reward | Partial Impact | Unprepared Penalty |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Heatwave** (`heatwave`) | `09:00` (`60m`) | `11:00` (`180m`) | **Prepared**: `ev.prepared` OR (`coolingUnits >= 4 && (elifDone \|\| urbanHeat <= 55)`)<br>**Partial**: `coolingUnits >= 2 \|\| urbanHeat <= 62` | **`+15 EC`**, `heat -4`, `wellbeing +6`, `temp 0`, `dmg 0` | `-15 EC`, `heat +6`, `wellbeing -8`, `temp +1.0`, `dmg 0` | **`-35 EC`**, `heat +14`, `wellbeing -18`, `temp +2.5`, **`dmg +1`** |
| **Water Crisis** (`waterCrisis`) | `12:30` (`270m`) | `14:30` (`390m`) | **Prepared**: `ev.prepared` OR `waterUnits >= 3` (`rainCollector`+`waterSaving`+`droughtGreen`) OR `waterSecurity >= 45`<br>**Partial**: `waterUnits >= 1 \|\| waterSecurity >= 28` | **`+15 EC`**, `water +5`, `wellbeing +6`, `temp 0`, `dmg 0` | `-15 EC`, `water -8`, `wellbeing -8`, `dmg 0` | **`-35 EC`**, `water -18`, `wellbeing -18`, **`dmg +1`** |
| **Flash Flood** (`flashFlood`) | `16:00` (`480m`) | `18:00` (`600m`) | **Prepared**: `ev.prepared` OR (`floodUnits >= 3 && permCount >= 1`)<br>**Partial**: `floodUnits >= 1` (`perm`+`fountain`+`rainCollector`) | **`+15 EC`**, `water +6`, `wellbeing +6`, `dmg 0` | `-15 EC`, `heat +2`, `water -6`, `wellbeing -8`, `dmg 0` | **`-40 EC`**, `water -14`, `wellbeing -20`, **`dmg +1`** |

- **91 → 56 EC Explained**: `Math.max(0, 91 + (-35)) = 56` comes directly from `waterCrisis` (or `heatwave`) resolving as `unprepared` (`ClimateEventSystem.js:267`). *(If EC drops below `35`, it floors cleanly at `0`.)*
- **Persistence & Single Application**:
  - `resolveEvent()` sets `ev.consequenceApplied = true`, stores deltas in `gameData.eventImpacts`, saves immediately (`scene.saveGame(false)`), and exits early (`if (!ev || ev.consequenceApplied) return null;`) on any subsequent call or reload. Consequences are **never applied twice**.
- **Can One Missed Event Make Victory Impossible?**
  - **No, mathematically recoverable in 2016**, *but punishing on Wellbeing*:
    - `damageCount = 1` still satisfies `damageCount <= 1`.
    - Net Wellbeing swing of 1 Unprepared event (`-18` vs `+6`) is **`-24`** points (`wellbeingDelta = -6` across 2 Prepared + 1 Unprepared instead of `+18`).
    - To achieve `structuralWellbeing >= 40` in 2026 (`base = 42`) with `damageCount = 1` (`wellbeingDelta = -6`), `urbanHeat = 50` (`-9`), and `3` missions (`+12`), the player needs `100 - (T - 26)*6 - 9 + 12 - 6 >= 40` ⇒ `T <= 35.5°C` ⇒ **`infra >= 6.5°C` cooling** in 2016 (e.g., `~6–7` saplings = `6.0°C` + `2` green roofs/fountains). Meanwhile `waterDelta` (`-12` total if Flood prepared) is easily offset by `>= 2–3` water structures.

---

## 6. Resident Missions & `Next` Button Investigation

### Why Resident Missions Showed `0 / 6` Completed
1. **Manual Claim Button Required (`GameScene.completeMission`, `lines 1580-1628`)**:
   - Even after placing all required neighborhood items (or preparing events), `gameData.missions[missionKey]` remains `false` unless the player:
     1. Clicks that resident NPC on the map (`Meryem`, `Elif`, `Deniz`, `Ayşe`, `Hasan`, `Zeynep`), AND
     2. Explicitly clicks **`🤝 Check Mission`** (`this.actionBtnMission`) at the bottom of the Character dialog panel.
2. **Spatial & Specific-Item Prerequisites (`src/data/tasks.js:5-145`)**:
   - `elifHelp`, `ayseHelp`, `hasanHelp`, `zeynepHelp`, and `meryemHelp` require items within `400–420 px` of specific coordinates (`zeynepHelp` specifically requires `waterSaving` and `droughtGreen` **on a building rooftop** — the Clean Energy Substation — within `400 px` of `(500, 1220)`).
   - Conversely, `evaluatePreparedness('waterCrisis')` only counts `rainCollector + waterSaving + droughtGreen >= 3` or `waterSecurity >= 45` globally (so `Water Security = 83` can coexist with `zeynepHelp = false` if no `waterSaving` / `droughtGreen` was built on Zeynep's block — which is also why Water Crisis can hit unprepared if the player built only `permeablePavement` + `rainCollector` for Hasan and missed `waterSaving`/`droughtGreen`, wait: no, if `waterSecurity >= 45` BEFORE `14:30`, Water Crisis would have been Prepared! Here Water Security hit `83` **after** Water Crisis struck at `14:30`, i.e., `rainCollector` / `fountain` / `perm` for Flash Flood were built between `14:30` and `18:00`!).
   - Critically, **none of the Events panel's `"Check preparation"` checks mark resident missions as complete**, and no toast tells the player after mitigating Heatwave/Flash Flood that `missions` is still `0/6`.

### Why Pressing "Next" Failed to Advance to Another Task
Inspection identified **three distinct mechanisms** matching the symptom across `ClimateEventSystem.js` and `TutorialSystem.js`:

1. **Confirmed Bug in Events Panel `Next event` (`ClimateEventSystem.js:140-147, 305-329, 395-405`)**:
   - **On `flashFlood` (index `2`)**: `advanceEvent()` computes `const next = order[currentIndex + 1]` (`undefined`) and executes `if (!next) { scene.checkEndgameConditions(); return; }` (`lines 314-318`) **without refreshing `eventsPanel` (`refreshEventsPanel()` is skipped)**. If `is2016 === true`, the button remains rendered as `"Next event"` (`Sonraki olay`) and clicking it appears to do nothing visible once `futureReadyNotified` has already shown.
   - **Before previous event's strike time**: If the player prepares `heatwave` (e.g. `10:00`) and clicks `"Next event"` to switch `events.active = 'waterCrisis'`, `evaluateProgression()` (`lines 140-147`) runs on the next game-minute tick (`<= 1s`), scans `order` from `i = 0` (`heatwave`), sees `!heatwave.consequenceApplied`, and **resets `events.active = 'heatwave'`** unless `advanceEvent()` resolved `heatwave` early (note: `advanceEvent` line `312` DOES resolve `heatwave` early ONLY if `heatwave.prepared === true`, so if `prepared` became `true` via button click it advances, whereas if `heatwave.consequenceApplied` was still `false` because player hadn't clicked `Check preparation` or switched early, `evaluateProgression()` snaps back).
   - **While event is NOT yet `prepared`**: The button renders `"Check preparation"` (localized `"Hazırlığı kontrol et"`), NOT `"Next event"`; clicking it without completing **all** objectives of the mapped mission (`elifHelp`, `zeynepHelp`, `hasanHelp`) refuses to advance and opens `"Preparation Incomplete"`. Even having `Water Security = 83` globally won't satisfy `prepareActiveEvent()` for `waterCrisis` unless `zeynepHelp`'s exact 3 items are at `(500, 1220)`.
2. **UI Separation Between `⚠️ Events` and Character `🤝 Check Mission`**:
   - The Events panel never links directly to the 3 non-event missions (`Meryem`, `Deniz`, `Ayşe`), nor does completing Character objectives automatically reveal or advance a "next mission" button — there is no "Next Mission" UI button anywhere in the Character panel.
3. **Tutorial `Next →` Action Gating (`TutorialSystem.js:284-290`)**:
   - Interactive tutorial steps (`Steps 2, 3, 4, 6, 7, 8, 9`) intentionally hide `Next →`; Step 4 hides `Next →` while in `2016` until an item is placed (`allowManualNext` becomes `true` only if player travels to `2026`).

---

## 7. Root Causes of the Observed Playtest Defeat

1. **Failed Conditions (Direct Cause)**:
   - `completedMissions = 0 < 3` (even though 10 items were placed, none were claimed via Resident NPC `Check Mission` dialogs, and `waterSecurity` builds came too late/outside Zeynep's block for `waterCrisis` at `14:30`).
   - `cleanEnergy = 18 < 30` (player built 0 `solarRoof`, `greenRoof`, or `bikeLane` items; `cleanEnergy` never moved above the starting baseline `18`).
   - `structuralWellbeing = 8 < 40` (`42°C` 2026 base temperature minus `3.2°C` cooling = `38.8°C`, incurring `-76.8` thermal penalty + `-9.4` heat penalty + `-6` event net penalty).
2. **Terminal Timing Trap**: Reaching `2026` at `18:14` (after `18:00` Flash Flood resolution) triggered `EndgameSystem.checkConditions()` inside `travelEra()`, preventing the player from noticing low `Clean Energy` / `0/6` missions in 2026 and using remaining TM charges (`tmCharges >= 1`, `231 EC`) to return to 2016.
3. **Silent Gameplay Gaps**:
   - No HUD warning that `0/6` missions were claimed.
   - No explicit warning before entering 2026 that travelling after all 3 events have resolved permanently ends the game if requirements aren't met.
   - Events panel only tracks 3 of 6 missions (`Elif`, `Zeynep`, `Hasan`) and never mentions `solarRoof` / `Clean Energy` (which is ONLY needed for the `>= 30` Victory threshold and `ayseHelp` `greenRoof`, never for any of the 3 Climate Events!).

---

## 8. Difficulty & Recovery Analysis

| Scenario | Mathematically Recoverable? | Conditions / Failure Mode |
| :--- | :--- | :--- |
| **Missing 1 Event (Unprepared, `damageCount = 1`)** | **Yes (before entering 2026 post-`18:00`)**, but narrow margin | Uses `-35`/`-40 EC` and `-18`/`-20` wellbeing. Must reach `>= 6.5°C` total `infra` cooling (`~6–7` saplings or mix of trees/roofs/fountains) AND `>= 3` claimed missions (`+12` wellbeing) BEFORE travelling to 2026 after all 3 events resolve. |
| **Missing 2 Events (Unprepared, `damageCount = 2`)** | **Soft-locked / Impossible Victory** | Fails `damageCount <= 1` (`EndgameSystem.js:29`). Player is guaranteed Defeat upon final evaluation (and immediate collapse defeat if `EC < 10`). |
| **Zero / Missed Resident Missions** | **Impossible Victory** (`completedMissions >= 3` hard gate) | If player builds for events only (`Elif`, `Zeynep`, `Hasan`) or global metrics without clicking NPC **`Check Mission`**, stays `0/6` -> Defeat. Even if `10` items were built, **clicking Claim is mandatory**. |
| **Low Clean Energy (`18/100`)** | **Easy to fix in 2016 (`10 EC`), impossible in 2026** | `1 solarRoof` (`10 EC`) lifts Clean Energy `18 → 40`. However, because **no climate event and only 1 character (`ayseHelp`: green roof) explicitly mentions energy/solar**, a player focused on Heat/Water/Flood can easily finish all 3 events with `Clean Energy = 18` and never discover the `>= 30` victory gate until Defeat. |
| **Low Resident Wellbeing (`8/100`)** | **Unrecoverable once in 2026 after `18:00`** | Moving from 2016 (`34°C`) to 2026 (`42°C`) creates a `-48` Wellbeing cliff (partially offset by saplings `0.4°C` boost = `+2.4` wellbeing per sapling). At `18:00`, total `wellbeing` drops instantaneously by `~45` points unless ~`6+` cooling structures already exist. |
| **Entering 2026 After `18:00` With Poor Indicators** | **100% Unrecoverable** | `travelEra()` triggers `checkEndgameConditions()` immediately and locks `gameEnded`. Remaining `231 EC` and `tmCharges` are discarded. |

**Key Structural Soft-Lock**: There is **no in-game readiness check / confirmation dialog** before leaving 2016 after `allResolved === true`, even though the player still holds `231 EC` and Time Machine charges. Worse, `damageCount >= 2` makes victory mathematically impossible as soon as the second unprepared event hits (`14:30` or `18:00`), yet the game lets the player keep playing until `18:00` / `2026` unless `ec < 10`.

---

## 9. Recommended Changes, Ranked by Priority

*(Note: Categorized strictly between bug fixes vs. design/balance recommendations; no changes implemented.)*

### Priority 1 (P0 Bugs / UX Blockers)
1. **Fix `ClimateEventSystem.advanceEvent()` Refresh & Re-Evaluation Conflict *(Bug Fix)***:
   - Refresh `eventsPanel` at the end of `advanceEvent()` even when `currentIndex` is at `flashFlood` (`allResolved`), hiding or relabeling the action button instead of leaving `"Next event"` stale.
   - Respect manual tab selection or hide `"Next event"` when `allResolved` so pressing Next never appears non-functional.
2. **Prevent Unintended Double-Counting in `ClimateSystem.getTemperatureBreakdown()` & Review `-6 * (T - 26)` Wellbeing Scaling *(Bug Fix + Balance Validation)***:
   - Stop counting `sapling` twice in `infra` (`futureState.matureTrees * 0.5` + `coolingCounts.sapling * 0.5`); define one clear per-era cooling table.
   - Calibrate the 2026 temperature-to-wellbeing coefficient (`* 6` above `26°C`) alongside the `+8°C` era jump (`34 -> 42°C`) so mitigating 2/3 events plus moderate cooling keeps `structuralWellbeing >= 40` achievable without spamming saplings, while keeping 0-adaptation cities near defeat.

### Priority 2 (P0/P1 Progression Clarity & Unrecoverable State Fixes)
3. **Sync Mission Completion & Clean Energy Guidance With Play Progression *(Design Recommendation)***:
   - Either automatically complete `missions[missionKey]` (with reward notification) when all of a character's objectives become `done`, OR show a prominent HUD badge/banner (`"Missions ready to claim: X"`) and allow `prepareActiveEvent()` to remind/link directly.
   - Ensure Urban Planning / tutorial / Events / Characters clearly surface that **Clean Energy (`solarRoof`, `greenRoof`, `bikeLane`) is required (`>= 30`)** for a resilient 2026 city (e.g. a 4th guidance line or resident/dashboard goal).
4. **Warn Before Terminal 2026 Evaluation / Support Pre-Travel Readiness Check *(Design Recommendation)***:
   - When `allResolved === true` in 2016 and `travelEra()` is clicked, either show a clear confirmation modal (`"Final Evaluation Ready — Current 2026 forecast passes/fails X checks"`) when the player still has `EC`/`tmCharges`, OR give a post-arrival review before locking `gameEnded` if `damageCount <= 1`.
5. **Handle `damageCount >= 2` Early Defeat Clearly *(Design Recommendation)***:
   - Since `damageCount <= 1` is required to win, continuing for another 3.5 game-hours after `damageCount === 2` gives false hope; evaluate collapse cleanly at `damageCount >= 2` (or allow recovery / partial forgiveness).

### Priority 3 (Playtest Questions Requiring User Observation)
- Determine whether `structuralWellbeing >= 40` is intended to require `~5` cooling items or `~8+` when 1 event is unprepared.
- Clarify whether `"Next button"` failing to advance occurred specifically on `flashFlood` (`allResolved`), on `"Check preparation"` before all objectives were placed, or in `Tutorial` Step 4.
- Verify whether players expect `prepareActiveEvent()` in `⚠️ Events` to automatically claim `Elif`/`Zeynep`/`Hasan` missions as well.

---

## 10. Exact File, Function & Constant Reference

| Concept | Exact File | Function / Property | Relevant Constants / Rules |
| :--- | :--- | :--- | :--- |
| Endgame Victory / Defeat | `src/systems/EndgameSystem.js` | `checkConditions()`, `triggerEndgame()`, `showResultsScreen()` | Collapse: `damageCount >= 3 \|\| (damageCount >= 2 && ec < 10)`; Win: `damageCount <= 1 && completedMissions >= 3 && urbanHeat <= 60 && waterSecurity >= 40 && cleanEnergy >= 30 && structuralWellbeing >= 40` |
| Time Machine Transition | `src/scenes/GameScene.js` | `travelEra()`, `buyChargePack()`, `update()` | `tmCharges` start `4`, `maxTmCharges = 4`, `chargePackCost = 40`; `requiredCharges` in 2016 = `2`; `if (this.gameData?.gameEnded) return;` |
| Climate Event Schedule & Actions | `src/systems/ClimateEventSystem.js` | `getSchedule()`, `onActionClick()`, `evaluateProgression()`, `evaluatePreparedness()`, `resolveEvent()`, `advanceEvent()`, `prepareActiveEvent()` | `heatwave (60/180m)`, `waterCrisis (270/390m)`, `flashFlood (480/600m)`; EC deltas `+15 / -15 / -35 (or -40)` |
| Temperature & Indicators | `src/systems/ClimateSystem.js` | `getTemperatureBreakdown()`, `computeBaseTemperature()`, `refreshDashboard()` | `base`: `34` (2016) / `42` (2026); `diurnal`: `+4` (12–17h), `-5` (<6h or >21h); `urbanHeat`: `+8` in 2026; `cleanEnergy`: `10 + solar*22 + green*8 + bike*3 + (busStops>0?8:0)`; `wellbeing`: `100 - max(0, T-26)*6 - urbanHeat*0.18 + missions*4 + impacts.wellbeingDelta` |
| Missions & Spatial Rules | `src/data/tasks.js`, `src/scenes/GameScene.js` | `TaskRegistry`, `GameScene.buildMissionProgress()`, `GameScene.completeMission()` | 6 missions (`meryemHelp: 35`, `denizHelp: 40`, `elifHelp: 45`, `ayseHelp: 50`, `hasanHelp: 40`, `zeynepHelp: 45`), initial `ec = 300`, `futureState.busStops = 1` |
| Save & Tutorial State | `src/systems/SaveSystem.js`, `src/systems/TutorialSystem.js` | `writeSceneSave()`, `validateAndMigrateSave()`, `refreshUI()` | Save key `lastCoolRoute.save.v1`, Tutorial key `lastCoolRoute.tutorial.v1`, `allowManualNext` on Steps 1, 5, 10 (or Step 4 in 2026) |
