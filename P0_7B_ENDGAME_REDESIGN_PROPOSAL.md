# P0-7B — Endgame, Difficulty, Independent Era Timelines & Tutorial Redesign Proposal (Final Audited Revision)

> **Status**: Read-only architecture, balance, and consistency-audited design proposal grounded in direct source inspection and [P0_7A_ENDGAME_AUDIT.md](P0_7A_ENDGAME_AUDIT.md). **No game source files, formulas, UI scripts, or save data have been modified, and none of the proposed changes below are implemented yet.**

---

## 1. Current System & Source-Verified Root Causes

Every item below is verified directly against the current repository source:

1. **Immediate Defeat Upon Entering 2026 (`src/scenes/GameScene.js:1545`, `src/systems/EndgameSystem.js:24-36`)**:
   - Once Day 1's three events resolve (`elapsedMinutes >= 600`, Day 1 `18:00`), `allResolved` becomes `true`.
   - Clicking **Travel to 2026** calls `GameScene.travelEra()`, sets `is2016 = false`, updates temperature/dashboard, and synchronously invokes `EndgameSystem.checkConditions()`.
   - If any of the 6 victory criteria fails, `triggerEndgame('defeat', 'resultsReason_future')` sets `gameData.gameEnded`, halts `GameScene.update()` (`line 2790`), and locks the screen behind the Results overlay—even if the player still holds Time Machine charges and unspent EC.
2. **Single Shared Clock & No Hourly Temperature Tick (`GameScene.js:17-19, 70, 2821-2848`, `ClimateSystem.js:23-27`, `ClimateEventSystem.js:138`)**:
   - `gameData` stores one global clock (`day`, `hour`, `minute`, `elapsedMinutes`) plus `scene.timeAccumulator`.
   - Switching to `2026` carries over `2016`'s timestamp (e.g., `18:14`), and Day 1 `ClimateEventSystem.evaluateProgression()` keeps reading `gameData.elapsedMinutes` even while in `2026`.
   - Additionally, `GameScene.update()` currently does **not** call `updateLiveTemperature()` when `gameData.hour` crosses a diurnal boundary (`06:00`, `12:00`, `18:00`, `22:00`); temperature only updates on build, era travel, or event resolution.
3. **2026 Temperature Jump, Sapling Double-Count & Wellbeing Cliff (`ClimateSystem.js:14-30, 305, 315-316`)**:
   - `base` temperature jumps from `34°C` (`2016`) to `42°C` (`2026`, `+8°C`), `urbanHeat` adds `+8`, and `wellbeing` subtracts `6 × max(0, T - 26)` (`-48` points from the era jump alone).
   - `getTemperatureBreakdown()` double-counts `sapling` via both `futureState.matureTrees * 0.5` and `coolingCounts.sapling * (is2016 ? 0.1 : 0.5)` (`0.6°C` in 2016; `1.0°C` in 2026).
   - `tryPlaceItem()` (`GameScene.js:1198-1224`) increments flat `pastState` / `futureState` counters directly rather than deriving active-era counts from `placedItems[]`.
4. **Hidden Manual Mission Claiming (`GameScene.js:1580-1628`, `ClimateEventSystem.js:417-427`)**:
   - All six resident missions are built through `GameScene.tryPlaceItem()` (`GameScene.js:1119-1262`, which both click placement and `bikeLane` drag placement at `lines 452-456` call), yet `gameData.missions[missionKey]` remains `false` until the player clicks each Resident NPC and presses `🤝 Check Mission`. Clicking `Check preparation` in `⚠️ Events` never marks resident missions complete.
5. **Silent Clean Energy Gate (`ClimateSystem.js:308`, `EndgameSystem.js:33`)**:
   - `cleanEnergy` starts at `18` (`10 + 8` because `futureState.busStops` initializes to `1` at `GameScene.js:41`). Victory requires `cleanEnergy >= 30`, yet no climate event mentions Solar Roofs.
6. **Events `Next event` Button Bugs (`ClimateEventSystem.js:140-147, 305-329, 395-405`)**:
   - On `flashFlood` (`order[2]`), `advanceEvent()` returns at `if (!next)` without calling `this.refreshEventsPanel()`, leaving `"Next event"` visually stale.
   - `evaluateProgression()` overwrites `events.active` back to the earliest `!ev.consequenceApplied` event every game-minute.
7. **Existing 40 EC Time Machine Charge Pack (`GameScene.js:22-24, 1472-1490, 1552-1571, 2088`)**:
   - **Verified Existing Mechanic**: Already implemented and accessible via HUD **`🔄 Time Machine (X/4)`** → yellow `actionBtn2` (`Strings.get('tmBtnBuy')`) → `GameScene.buyChargePack()`.
   - Actual current behavior: Costs `chargePackCost = 40 EC`, adds `+4` charges capped at `maxTmCharges = 4` (`Math.min(4, tmCharges + 4)`), increments `economyStats.spent += 40`, logs `economyStats.lastChargePack`, shows success modal, and saves (`saveGame(false)`). If `ec < 40`, shows `tmBuyFailTitle` without deducting EC. Repeated purchases are permitted; **minor existing edge case**: does not currently block buying when `tmCharges === 4` (should be guarded during implementation so players cannot waste `40 EC` at full charges).
8. **Tutorial First-Run Regression (`TutorialSystem.js:23-39`, `SaveSystem.js:8-10, 86-94`, `EndgameSystem.js:262`, `MenuScene.js:147-158`)**:
   - `lastCoolRoute.tutorial.v1` permanently retains `{ status: 'completed' | 'skipped' }` even after `SaveSystem.clearSavedGame()` / `Start New Game`, suppressing auto-start on a Title Screen with `No saved game yet`. Full audit is in **Section 10**.

---

## 2. Recommended Gameplay Flow: Early 2026 Preview vs. 2026 Recovery Mode

Replace the abrupt "enter 2026 → instant defeat" cutoff with a **player-controlled, three-stage loop** that explicitly distinguishes **Early 2026 Preview** from **2026 Recovery Mode**:

```
[Stage 1: 2016 Proactive Planning — 2016 Clock Active (starts Day 1, 08:00)]
   • Proactive building at 1× EC cost (saplings mature into 2026 shade trees).
   • Day 1 climate events progress strictly on the 2016 clock (11:00 / 14:30 / 18:00).
   • Resident missions auto-complete when actual TaskRegistry objectives are met.
                          │
            ┌─────────────┴─────────────────────────────┐
            ▼ (if allResolved === false)                ▼ (if allResolved === true)
[State A: Early 2026 Preview]               [State B: 2026 Recovery Mode]
 • 2026 clock active (08:00 on 1st entry);   • 2026 clock active (08:00 on 1st entry,
   2016 clock & Day 1 events FROZEN.           or resumes if previously previewed);
 • Inspect future city, mature trees,          2016 clock FROZEN.
   dashboard, Heat Map, dialogues.           • No forced countdown timer!
 • Construction LOCKED (return to 2016).     • 2026 Emergency Retrofits UNLOCKED at 1.5×
 • Finalize button NOT available.              rounded EC (sapling remains 2016-only).
                                             • Return to 2016 allowed if tmCharges >= 1
                                               (or after buying existing 40 EC Charge Pack).
                                             • Live 6-Goal Readiness Card + HUD button:
                                                 📊 Finalize 2026 Assessment
                                                        │
                                                        ▼ (Player clicks Finalize, OR hits
                                                           Immediate Collapse / 2016 Soft-Lock)
                                            [Stage 3: Final Endgame Evaluation & Results Screen]
                                             • Evaluates all 6 criteria once at finalization.
                                             • Displays Victory or Defeat + exact ✅ / ❌ checklist.
```

### 2.1 Explicit Comparison: Early 2026 Preview vs. 2026 Recovery Mode

| Capability / Rule | State A: Early 2026 Preview (`!is2016 && !allResolved`) | State B: 2026 Recovery Mode (`!is2016 && allResolved && !gameEnded`) |
| :--- | :--- | :--- |
| **How It Activates** | Player uses Time Machine `2016 → 2026` before all 3 Day 1 events resolve. | Player enters `2026` once all 3 Day 1 events have `consequenceApplied === true` (`futureAssessment.active = true`). |
| **What Player Can Inspect** | Future city visuals (`matureTrees`, `loc_residential_2026`), live 2026 temperature, Climate Dashboard (`2016 → 2026` compare), Heat Map, Resident stories, Events panel (read-only). | Everything in Preview **plus** the collapsible **2026 Readiness Summary** showing live `✅ / ❌` status for all 6 victory criteria, remaining EC, and TM charges. |
| **Construction Allowed?** | **No** (Urban Planning displays `"Preview Mode — Return to 2016 to build"`). Prevents bypassing Day 1 proactive planning or wasting `1.5×` EC prematurely. | **Yes — Emergency Retrofits** for all non-sapling items at `Math.ceil(item.cost * 1.5)` EC (`eraBuilt: 2026`). `sapling` remains strictly `2016`-only. |
| **Finalize Action Available?** | **No** (hidden/disabled until all 3 Day 1 events resolve in `2016`). | **Yes** (`📊 Finalize 2026 Assessment` button in HUD & Readiness Card; pulses green when all 6 criteria pass). |
| **2026 Clock Behavior** | Starts at `Day 1, 08:00` if first-ever entry (`visited: false → true`); advances while previewing; pauses on return to `2016`. `2016` clock & Day 1 events stay **frozen**. | Starts at `Day 1, 08:00` if first-ever entry, OR resumes at exact paused minute from an earlier Preview; advances while in `2026`; `2016` clock stays **frozen**. |
| **Returning to `2016` After Spending EC / Placing `2026` Retrofits** | No retrofits placed in Preview. Spent TM charge is consumed (`tmCharges -= 1`). | Any `eraBuilt: 2026` items remain stored in `placedItems[]`, are **hidden and excluded** from `2016` collisions/ClimateSystem/TaskRegistry while in `2016`, and **reappear immediately** upon returning to `2026`. **Spent EC is NOT refunded** (`ec` is a single shared campaign budget across eras). |

### 2.2 Meaningful Finalization Without a Short Timer
Removing the fixed 180-minute countdown does **not** make 2026 an infinite or consequence-free mode:
1. **Zero Passive EC Income + `1.5×` Surcharge**: Letting the 2026 clock run generates `0` EC. Every 2026 retrofit costs `1.5×` EC (rounded up), reinforcing why proactive `2016` planning (`1×` EC + mature trees) is superior.
2. **Irreversible Constraints**: `sapling` cannot be planted in `2026`, and past severe disasters (`damageCount`) cannot be undone.
3. **Live 2026 Diurnal Heat Experience**: As `eraClocks.future` advances from `08:00` (`38°C` base) into `12:00–17:00` (`42°C` peak), an under-cooled city experiences visible midday heat stress on the HUD and Heat Map.
4. **Clear Decision Nudges**:
   - **All Goals Met**: Toast + pulsing green **`📊 Finalize 2026 Assessment`** button once all 6 criteria turn `✅`.
   - **Resource Dead-End Alert**: If any victory criterion is `❌` in `2026` Recovery Mode AND `!hasAffordableRecoveryPath(scene)` (defined precisely in Section 8.1), the Readiness Card displays a prominent red banner (`"⚠️ No affordable upgrades remain — click Finalize 2026 Assessment to view your final report"`), preventing confusion or endless stalling.

---

## 3. Independent Active-Era Timelines Architecture

### 3.1 Feasibility & Current Architecture Limitations
Direct source inspection confirmed only **7 files** touch clock state (`GameScene.js`, `HUD.js`, `ClimateSystem.js`, `ClimateEventSystem.js`, `EndgameSystem.js`, `SaveSystem.js`, `TutorialSystem.js`). The architecture cleanly supports independent active-era clocks with three known current-code limitations that implementation must address:
1. **Flat State Counters (`GameScene.js:1198-1224`)**: `pastState` / `futureState` counters are currently mutated flatly on placement. To keep `eraBuilt: 2026` retrofits isolated from `2016`, `ClimateSystem` must compute infrastructure counts dynamically from `getActiveEraPlacedItems()` (`is2016 ? placedItems.filter(p => p.eraBuilt === 2016) : placedItems`).
2. **Missing Hourly Diurnal Refresh (`GameScene.js:2828-2849`)**: `GameScene.update()` must call `this.updateLiveTemperature()` (and `this.refreshClimateDashboardIfVisible()`) whenever `activeClock.hour` changes so diurnal temperature updates live without waiting for a build or era switch.
3. **Charge Pack Purchase at Max Charges (`GameScene.js:1552-1571`)**: `buyChargePack()` should check `tmCharges >= maxTmCharges` before deducting `40 EC`.

### 3.2 Canonical Clock Structure & Strict Active-Era Invariants
```js
eraClocks: {
    past:   { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: true },
    future: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: false }
}
```
Top-level `gameData.day`, `gameData.hour`, `gameData.minute`, `gameData.elapsedMinutes`, and `scene.timeAccumulator` serve strictly as **synchronized mirrors** of `eraClocks[activeEra]`, updated only by `GameScene.syncActiveEraClockToGameData()`.

**Verified Invariants**:
- **Only the active era advances**: `GameScene.update()` advances `eraClocks[is2016 ? 'past' : 'future'].timeAccumulator` by `(rawClockDelta / 1000) * gameData.speed`. The inactive era's `timeAccumulator`, `minute`, `hour`, `day`, and `elapsedMinutes` are never mutated.
- **Game speed affects only the active era's clock** (plus live map animations).
- **Autosave accumulator stays strictly real-time**: `scene.autosaveAccumulator += rawClockDelta` (`15000 ms` real time, independent of `gameData.speed` and independent of `eraClocks.*.timeAccumulator`). Autosave (`15s` + `pagehide` + `visibilitychange` + actions) persists **both** `eraClocks.past` and `eraClocks.future` plus all era-specific progress.
- **Zero fractional loss & zero double-advance on era switch**: Before flipping `is2016` in `travelEra()`, flush `eraClocks[departingEra].timeAccumulator = this.timeAccumulator` without clearing it; after flipping `is2016`, load `eraClocks[arrivingEra]` (applying the `08:00` reset **only once** when `!eraClocks.future.visited`, immediately setting `visited = true`), restore `this.timeAccumulator = activeClock.timeAccumulator`, and call `syncActiveEraClockToGameData()`, `hud.updateClock(...)`, `updateLiveTemperature()`, and `refreshClimateDashboard()`.
- **Actual temperature uses resumed clock**: `ClimateSystem.getTemperatureBreakdown()` reads `gameData.hour` (mirrored directly from `eraClocks[activeEra].hour`), so `2026` at `08:00` genuinely calculates `diurnal = 0°C` (not merely displaying `"08:00"` while computing `13:20`'s `+4°C`).
- **Inactive era events & diurnal cycles stay frozen**: `ClimateEventSystem.evaluateProgression()` returns early whenever `!scene.gameData.is2016` and reads strictly `eraClocks.past.elapsedMinutes`. `consequenceApplied` guards guarantee no event resolves twice across switches or reloads.

### 3.3 State-Transition Example (`2016 → 2026 → 2016 → 2026`)

| Step | Active Era | `eraClocks.past` (2016) | `eraClocks.future` (2026) | Actual Temp Formula (`base + diurnal`) | Events, Items & State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0. New Game** | `2016` | `Day 1, 08:00` (`0m`, `acc 0.0`, `visited: true`) | `Day 1, 08:00` (`0m`, `acc 0.0`, `visited: false`) | `34°C + 0°C` (`08:00`) | `300 EC`, `4/4` TM charges, 3 events pending. |
| **1. Play 2016 to `13:20`** | `2016` | `Day 1, 13:20` (`320m`, `acc 0.6`) — *active* | `Day 1, 08:00` (`0m`, `visited: false`) — *frozen* | `34°C + 4°C (13:20) - infra` | Heatwave (`11:00`) resolved (`prepared`, `+15 EC`); Water Crisis warning sent (`12:30`), strike pending (`14:30`). Builds tagged `eraBuilt: 2016`. |
| **2. Travel `2016 → 2026` (1st Entry: Preview)** | `2026` | `Day 1, 13:20` (`320m`, `acc 0.6`) — **paused** | Initialized once to **`Day 1, 08:00`** (`0m`, `visited: true`) — *active* | `38°C + 0°C (08:00) - infra2026` | `tmCharges: 4 → 3`. State A (Early Preview): Urban Planning & Finalize locked. Player inspects 45m (`future → 08:45, acc 0.3`). Water Crisis (`14:30`) does **not** strike. |
| **3. Return `2026 → 2016`** | `2016` | Resumes **`Day 1, 13:20`** (`320m`, `acc 0.6`) — *active* | `Day 1, 08:45` (`45m`, `acc 0.3`, `visited: true`) — **paused** | `34°C + 4°C (13:20) - infra` | `tmCharges: 3 → 2`. Water Crisis (`14:30`) & Flash Flood (`18:00`) resolve by `18:14` (`614m`, `allResolved = true`). Heatwave is NOT re-resolved. |
| **4. Revisit `2016 → 2026` (Recovery Mode)** | `2026` | `Day 1, 18:14` (`614m`) — **paused** | Resumes **`Day 1, 08:45`** (`45m`, `acc 0.3`, `visited: true`) — *active* *(NOT reset!)* | `38°C + 0°C (08:45) - infra2026` → `+4°C` at `12:00` | `tmCharges: 2 → 1`. State B (Recovery Mode): Readiness Card opens; player places `1` Solar Roof (`15 EC`, `eraBuilt: 2026`) + Zeynep retrofits (`24 EC`, `eraBuilt: 2026`), all 6 goals `✅`, clicks **`Finalize 2026 Assessment`** → **Victory**. |
| *(Alt: 1st-ever 2026 entry AFTER `18:00`)* | `2026` | `Day 1, 18:14` (`614m`) — **paused** | Initialized once to **`Day 1, 08:00`** (`0m`, `visited: true`) — *active* | `38°C + 0°C (08:00) - infra2026` | Enters State B (Recovery Mode) cleanly at morning `08:00`. |

---

## 4. Proposed Temperature & Wellbeing Balance

> **Scientific Framing Note**: All coefficients below are **educational simulation weights** reflecting directional urban-climate dynamics (urban heat island mitigation, tree canopy maturity lag, evaporative/albedo cooling, diurnal cycles). They are not empirical meteorological forecasts and should be validated by domain specialists if scientific calibration is later desired.

### 4.1 Era Base, Diurnal & Active-Era Cooling
- **`base`**: `34.0°C` (`2016`) / **`38.0°C`** (`2026`, so midday `12:00–17:00` `+4.0°C` peaks at **`42.0°C`**, matching the game's title).
- **`diurnal`**: `+4.0°C` (`12 <= hour <= 17`), `-5.0°C` (`hour < 6 || hour > 21`), `0°C` otherwise, computed strictly from `eraClocks[activeEra].hour`. `structuralTemp` (`computeBaseTemperature(false)`) continues omitting `diurnal` so evaluation is fair at any time of day.
- **Single-Counted, Capped Infrastructure Cooling (`Math.min(8.0, rawInfra)`)** over `getActiveEraPlacedItems()`:
  - `sapling` (`2016`-only): **`0.15°C`** in `2016` / **`0.50°C`** in `2026` *(removes `futureState.matureTrees * 0.5` double-count)*.
  - `shadeAwning`: **`0.35°C`** | `greenRoof`: **`0.45°C`** | `fountain`: **`0.45°C`** | `droughtGreen`: **`0.20°C`** | `permeablePavement`: **`0.15°C`** | `solarRoof`: **`0.15°C`**.

### 4.2 Recalibrated Wellbeing & Event Modifiers
- **Proposed formula**: `clamp(100 - max(0, T - 26) * 4.2 - urbanHeat * 0.25 + completedMissions * 4 + wellbeingDelta)` (replaces current `-6.0` thermal slope and `-0.18` heat weight).
- **Proposed event deltas**:
  - `prepared`: `ec +15`, `wellbeing +6`, `temp 0`, `dmg 0` (heatwave `heat -4`; waterCrisis `water +5`; flashFlood `water +6`)
  - `partial`: `ec -10`, `wellbeing -5`, `dmg 0` (heatwave `temp +0.8, heat +5`; waterCrisis `water -6`; flashFlood `heat +2, water -5`)
  - `unprepared`: `ec -25` (`flashFlood -30`), `wellbeing -12` (`flashFlood -14`), `dmg +1` (heatwave `temp +2.0, heat +12`; waterCrisis `water -14`; flashFlood `water -12`)

---

## 5. Source-Verified Audit of All Six Resident Missions & Auto-Completion

Direct inspection of `src/data/tasks.js:4-146` and `src/scenes/GameScene.js:441-461, 1119-1262, 1580-1628` confirms:
- **Every placement path—including `bikeLane` drag painting (`GameScene.js:452-456`)—calls `GameScene.tryPlaceItem()`**.
- **All six missions are 100% infrastructure-driven** (no hidden dialogue flag or separate mini-game is required beyond placing the listed infrastructure in valid zones/locations).

| Mission Key | Resident | Reward (`GameScene.js:1582`) | Exact Requirements (`src/data/tasks.js:5-145`) | Required Spatial Bounds | Allowed Zones (`GameScene.js:528-644`) | Completable in `2016` / `2026` Recovery? | `tryPlaceItem()` Sufficient? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `meryemHelp` | Meryem Nine | `+35 EC` | 1. `busStop` ×1<br>2. `sapling` ×2 | 1. `abs(x-440) < 400 && abs(y-380) < 400`<br>2. Anywhere on map | `busStop`: `sidewalk_or_park`<br>`sapling`: `sidewalk_or_park` | **`2016` required for `sapling` ×2** (`busStop` can be retrofitted in `2026` for `23 EC` if `>= 2` saplings already exist from `2016`) | Yes |
| `elifHelp` | Elif | `+45 EC` | 1. `sapling` ×1<br>2. `shadeAwning` ×1 | Both: `abs(x-1620) < 400 && abs(y-420) < 400` (School) | `sapling`: `sidewalk_or_park`<br>`shadeAwning`: `sidewalk` | **`2016` required for `sapling` ×1** (`shadeAwning` can be retrofitted in `2026` for `15 EC` if `sapling` already exists near School from `2016`) | Yes |
| `denizHelp` | Deniz | `+40 EC` | 1. `bikeLane` ×2<br>2. `bikeLane` ×4 | Any non-intersection road lanes | `bikeLane`: `road` | **Both `2016` (`20 EC` for 4) & `2026` Recovery (`32 EC` for 4)** | Yes |
| `ayseHelp` | Ayşe | `+50 EC` | 1. `sapling` ×3<br>2. `greenRoof` ×1<br>3. `shadeAwning` ×1 (or `sapling` ×5) | 1 & 3: `abs(x-1620) < 420 && abs(y-820) < 420` (Res Beta)<br>2. Any building rooftop | `sapling`: `sidewalk_or_park`<br>`greenRoof`: `building`<br>`shadeAwning`: `sidewalk` | **`2016` required for `sapling` ×3** (`greenRoof` `15 EC` + `shadeAwning` `15 EC` can be retrofitted in `2026` if 3 saplings already exist near Ayşe from `2016`) | Yes |
| `hasanHelp` | Hasan | `+40 EC` | 1. `fountain` ×1<br>2. `permeablePavement` ×1<br>3. `rainCollector` ×1 | All 3: `abs(x-500) < 400 && abs(y-820) < 400` (Central Parking) | `fountain`: `sidewalk_or_park`<br>`permeablePavement`: `road`<br>`rainCollector`: `sidewalk_or_park` | **Both `2016` (`20 EC` total) & `2026` Recovery (`31 EC` total)** | Yes |
| `zeynepHelp` | Zeynep | `+45 EC` | 1. `rainCollector` ×1<br>2. `waterSaving` ×1<br>3. `droughtGreen` ×1 | All 3: `abs(x-500) < 400 && abs(y-1220) < 400` (Substation / South Park) | `rainCollector`: `sidewalk_or_park`<br>`waterSaving`: `building`<br>`droughtGreen`: `building` | **Both `2016` (`15 EC` total) & `2026` Recovery (`24 EC` total)** | Yes |

### Auto-Completion Safety Rules
- Add `GameScene.checkAndCompleteMissions()`, called at the end of `tryPlaceItem()` (`GameScene.js:1257`).
- `TaskRegistry.getTasksForMission(scene, missionKey)` evaluates strictly against `scene.getActiveEraPlacedItems()` so `2026` retrofits can complete only missions whose unmet objectives permit `2026` placement, and never falsely complete `2016` objectives if the player returns to `2016`.
- Strict idempotency guard: `if (this.gameData.missions[missionKey]) return false;` ensures rewards (`+35..+50 EC`) are granted **exactly once**, even across save/reload and `2016 ↔ 2026` switches.
- **Event Preparation ≠ Automatic Mission Completion**: Mitigating an event via global thresholds in `evaluatePreparedness()` (e.g., `waterSecurity >= 45` from Hasan's items) does **not** set `missions.zeynepHelp = true`; only actually satisfying every `TaskRegistry` objective for `zeynepHelp` completes it.
- Character panels replace the required manual `🤝 Check Mission` button with a live completion status footer (`⏳ {done}/{total} built` vs. `✅ Completed (+{reward} EC)`), and HUD/Readiness UI displays `🤝 X/6`.

---

## 6. Event Progression Changes

Keep the Day 1 time-based schedule (`Heatwave 09:00/11:00`, `Water Crisis 12:30/14:30`, `Flash Flood 16:00/18:00`, driven solely by `eraClocks.past.elapsedMinutes` while `is2016 === true`), and fix the verified `ClimateEventSystem.js` bugs:
1. **3-Event Selector Tabs (`viewedEvent` Decoupled from Clock Cursor)**: Add clickable tabs (`🔥 Heatwave` | `💧 Water Crisis` | `🌊 Flash Flood`) with status icons (`⏳`, `⚠️`, `✅`, `💥`). `evaluateProgression()` advances only warnings/strikes in `2016` and never overwrites `viewedEvent`.
2. **Fix Stale `Next event` Button (`ClimateEventSystem.js:305-329`)**: Always invoke `this.refreshEventsPanel()` at the end of `advanceEvent()`, including when `currentIndex === 2` (`flashFlood`). Once `allResolved === true`, replace the button with `🔄 Travel to 2026 Assessment` (in `2016`) or `📊 Finalize 2026 Assessment` (in `2026`).
3. **Clear Distinction of Concepts**: Explicitly label **Forecast** (2016 clock strike time), **Prepared** (protected when strike lands), **Resolved** (reward/penalty applied once), and **Resident Mission** (auto-completed on exact `TaskRegistry` spatial objectives).

---

## 7. Rechecked EC & Recovery Simulations (Exact Arithmetic)

All simulations below were verified directly via Node script with **zero unstated rewards** (every mission reward corresponds to genuinely placed `TaskRegistry` items in valid neighborhoods; starting budget `300 EC`; 2026 retrofit costs = `Math.ceil(cost2016 * 1.5)`):

### 7.1 Assumptions Used
- Starting EC: `300`. Existing map bus stop gives baseline `cleanEnergy = 18` (`10 + 8`).
- 2016 build costs: `sapling 2`, `bikeLane / permeablePavement / rainCollector / waterSaving / droughtGreen 5`, `shadeAwning / solarRoof / greenRoof / fountain 10`, `busStop 15`.
- 2026 retrofit costs (`1.5×` rounded up): `bikeLane / permeablePavement / rainCollector / waterSaving / droughtGreen 8`, `shadeAwning / solarRoof / greenRoof / fountain 15`, `busStop 23`, `sapling` locked (`2016`-only).
- Mission rewards: `meryemHelp +35`, `denizHelp +40`, `elifHelp +45`, `ayseHelp +50`, `hasanHelp +40`, `zeynepHelp +45`.
- Event EC deltas (Proposed vs. Current): Prepared `+15` (`+15`), Partial `-10` (`-15`), Unprepared Heatwave/Water `-25` (`-35`), Unprepared Flash Flood `-30` (`-40`).

### 7.2 Exact Itemized Scenario Accounting (2026 Finalization, `diurnal = 0°C`)

| Scenario & Exact Itemized Builds | 2016 Spend | 2026 Retrofit Spend | Earned Missions (`EC`) | Event Deltas (`EC`) | Final EC (Prop / Cur) | Proposed Indicators (`sTemp / Heat / Water / CE / sWb / Dmg`) | Proposed vs. Current Outcome |
| :--- | :---: | :---: | :--- | :--- | :---: | :--- | :--- |
| **1. Zero-Action City** (`0` items) | `0` | `0` | None (`0`) | `-25 -25 -30 = -80` *(Cur `-110`)* | **`220`** / `190` | `40.0°C / 84 / 0 / 18 / 0 / dmg 3` | **Defeat (`Collapse`)** / Defeat (`Collapse`) |
| **2. Neglected Cooling** (`2016`: `rainCol×2, waterSav×1, drought×1, fount×1, perm×1, bike×4, solar×1`) | `65` | `0` | `zeynep(45) + hasan(40) + deniz(40) = +125` | `Heat -25, Water +15, Flood +15 = +5` *(Cur `-5`)* | **`365`** / `355` | `39.0°C / 82❌ / 100 / 52 / 37❌ / dmg 1` | **Defeat** *(ignoring cooling fails Heat & Wellbeing!)* / Defeat |
| **3. Playtest Run As-Is (Unclaimed / Off-Zone)** (`2016`: `sap×2, awn×2, fount×2, perm×2, rainCol×2`) | `64` | `0` | None (`0`) | `Heat +15, Water -25, Flood +15 = +5` *(Cur `-5`)* | **`241`** / `231` | `35.1°C / 52 / 87 / 18❌ / 49 / dmg 1` | **Enters 2026 Recovery** (Defeat if finalized unchanged: `CE 18`, `0/3` missions) / Instant Defeat (`sWb 8`) |
| **4. One-Missed-Event Full Recovery in 2026** (`2016`: Playtest 10 items at Elif+Hasan; `2026`: `solar×1 (15)` + Zeynep `rainCol×1(8)+waterSav×1(8)+drought×1(8)`) | `64` | `39` | `elif(45) + hasan(40) + zeynep(45) = +130` | `Heat +15, Water -25, Flood +15 = +5` *(Cur `-5`)* | **`332`** / `322` | `34.8°C / 52 / 100 / 40 / 62 / dmg 1` | **Victory** (`300 - 64 - 39 + 130 + 5 = 332 EC`) / **Defeat** under current (`sWb 20 < 40`) |
| **5. Solar-Only Patch Check** (`2016`: Playtest 10 items at Elif+Hasan; `2026`: ONLY `solar×1 (15)`) | `64` | `15` | `elif(45) + hasan(40) = +85` | `+15 -25 +15 = +5` *(Cur `-5`)* | **`311`** / `301` | `35.0°C / 52 / 87 / 40✅ / 57 / dmg 1` (`2/3` missions❌) | **Defeat** *(Solar Roof fixes Clean Energy `18 → 40` WITHOUT bypassing `missions >= 3`!)* / Defeat |
| **6. Balanced All-Prepared Run** (`2016`: `sap×4, awn×1, fount×1, perm×1, rainCol×2, waterSav×1, drought×1, solar×1`) | `63` | `0` | `elif(45) + zeynep(45) + hasan(40) = +130` | `+15 +15 +15 = +45` *(Cur `+45`)* | **`412`** / `412` | `34.7°C / 49 / 100 / 40 / 81 / dmg 0` | **Victory** (`300 - 63 + 130 + 45 = 412 EC`) / Victory (`sWb 53`) |
| **7. Two Missed Events** (`2016`: `sap×4, awn×1, busStop×1, bike×4, solar×1`; Water + Flood unprepared) | `63` | `0` | `elif(45) + meryem(35) + deniz(40) = +120` | `+15 -25 -30 = -40` *(Cur `-60`)* | **`317`** / `297` | `35.5°C / 52 / 0❌ / 52 / 39❌ / dmg 2❌` | **Defeat** (`300 - 63 + 120 - 40 = 317 EC`; 2 missed crises fails meaningfully) / Defeat |
| **8. Heavy Spender Near-Bankruptcy** (`2016`: `210 EC` spent, `0` missions → `90 EC` before events: Heatwave partial `-10`, Water unprepared `-25`, Flood partial `-10`) | `210` | `0` | None (`0`) | `-10 -25 -10 = -45` *(Cur `-65`)* | **`45`** / `25` | `38.8°C / 71❌ / 0❌ / 18❌ / 6❌ / dmg 1` | **Survives w/ `45 EC`** (can still complete Hasan `20 EC` or Zeynep `15 EC` in 2016 to earn `+40/+45 EC` and try recovering, instead of soft-locking; loses if finalized unchanged) / Defeat |

*(Check on `91 → 56 EC` playtest note: If a player enters `waterCrisis` at `91 EC` with `0` missions, current `-35` drops EC to `56`, whereas proposed `-25` drops EC to `66`—still a real setback while preserving `15–40 EC` headroom for follow-up decisions.)*

---

## 8. Unified Victory, Collapse & Defeat Rules

### 8.1 Single Unified Collapse vs. Final-Assessment Defeat Specification

Define one deterministic helper `hasCompletableMission(scene)` and one `hasAffordableRecoveryPath(scene)`:
- **`minCostToComplete(missionKey, era)`**: For an incomplete mission (`missions[key] === false`), sum `getItemCost(item, era)` for every unmet objective. If `!is2016` and an unmet objective requires `sapling`, that mission is only completable by returning to `2016`, so its effective cost requires `tmCharges >= 1` (cost `= 2016 build cost`) OR `ec >= 40 + 2016 build cost` (buying a Charge Pack first).
- **`hasCompletableMission(scene)`**: `true` iff at least one incomplete mission has effective cost `<= gameData.ec`.
- **`hasAffordableRecoveryPath(scene)`**: `true` iff `gameData.ec >= 15` (enough for a major `2026` retrofit) OR `hasCompletableMission(scene)`.

Now apply **one consistent set of terminal rules everywhere**:

| Outcome Type | Exact Trigger Condition | Reason Key | Why & Anti-Stall Guarantee |
| :--- | :--- | :--- | :--- |
| **Immediate Collapse Defeat** | `impacts.damageCount >= 3` **OR** `(impacts.damageCount >= 2 && gameData.ec < 15 && !hasCompletableMission(scene))` | `resultsReason_collapse` | Triggers immediately only when all 3 disasters hit unprepared, OR 2 disasters hit unprepared AND the city is functionally bankrupt with no completable mission to recover EC. |
| **2016 Soft-Lock Defeat** | `is2016 && allResolved && tmCharges < 2 && gameData.ec < 40 && !hasCompletableMission(scene)` | `resultsReason_future` | Prevents trapping a player in `2016` when they lack charges to reach `2026`, cannot afford the `40 EC` Charge Pack, and cannot complete any mission to earn EC. |
| **Final-Assessment Victory** | Player clicks **`📊 Finalize 2026 Assessment`** in State B (`!is2016 && allResolved`) AND **all 6 criteria pass**:<br>`damageCount <= 1` • `completedMissions >= 3` • `urbanHeat <= 60` • `waterSecurity >= 40` • `cleanEnergy >= 30` • `structuralWellbeing >= 40` | `resultsReason_victory` | Rewards holistic adaptation without unfair ambush. |
| **Ordinary Final-Assessment Defeat** | Player clicks **`📊 Finalize 2026 Assessment`** in State B (`!is2016 && allResolved`) AND **any of the 6 criteria fails** (including `damageCount === 2` when the player wasn't bankrupt). | `resultsReason_future` | Shows exact `✅ / ❌` breakdown on Results Screen so players learn *which* criteria failed. |
| **2026 Dead-End Alert** *(non-blocking UX)* | In State B (`!is2016 && allResolved`), at least 1 criterion is `❌` AND the player can neither afford any item/mission that fixes an unmet criterion in `2026` nor return to `2016` (`tmCharges < 1 && ec < 40`). | UI banner on Readiness Card | Explicitly prompts one-click **`Finalize 2026 Assessment`** so a player can never get stuck in an unwinnable loop. |

---

## 9. Legacy Save Migration & Persistence (`SaveSystem.js`)

### 9.1 Source-Verified Creation Paths (`ClimateSystem.js:322-328`, `GameScene.js:105-110`)
- Direct inspection proves `climateBaseline.future` and `climateHistory.future` initialize as `null` in `GameScene.init()` and are **only** ever written in `ClimateSystem.refreshDashboard()` when `scene.gameData.is2016 === false`. They **cannot** exist before a player has actually visited `2026`.
- **Verified Ambiguity in Legacy Saves**: Legacy v1/v2 saves stored only **one** shared clock (`day/hour/minute/elapsedMinutes`). Therefore:
  - If a legacy save is currently in **`2016` (`is2016 === true`)** AND has `climateHistory.future !== null` (player previously visited `2026` and returned to `2016`), the legacy save **does not contain** the distinct `2026` timestamp when they left `2026`.
  - Guessing an invented timestamp or copying `2016`'s `18:14` clock into `eraClocks.future` would be incorrect.

### 9.2 Non-Destructive Migration Rules (`SaveSystem.validateAndMigrateSave()`)
Preserves all buildings (`placedItems`), `ec`, `missions`, `climateEvents`, `eventImpacts`, `climateBaseline`, and `climateHistory`:

1. **Legacy save WITHOUT `eraClocks` AND saved in `2026` (`is2016 === false`)**:
   - `eraClocks.future` = exact legacy `{ day, hour, minute, elapsedMinutes, timeAccumulator, visited: true }` *(preserves exact time already played in `2026`)*.
   - `eraClocks.past` = `{ day, hour, minute, elapsedMinutes, timeAccumulator: 0, visited: true }` *(preserves 2016 progression without rewinding resolved events)*.
2. **Legacy save WITHOUT `eraClocks` AND saved in `2016` (`is2016 !== false`)**:
   - `eraClocks.past` = exact legacy `{ day, hour, minute, elapsedMinutes, timeAccumulator, visited: true }`.
   - `eraClocks.future` = `{ day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: false }`.
   - *Why `visited: false` for both sub-cases (`climateHistory.future === null` AND `!== null`)*: For players who never visited `2026`, first entry starts cleanly at `Day 1, 08:00`. For the rare legacy save that briefly visited `2026` and returned to `2016` under the old single-clock model, no distinct historical `2026` clock existed—so starting their next `2026` visit cleanly at `Day 1, 08:00` is the safest non-destructive fallback (while keeping `climateBaseline.future` / `climateHistory.future` intact!).
3. **Legacy save WITHOUT `futureAssessment`**:
   - Default to `{ active: (!is2016 && allResolved && !gameEnded), finalized: !!gameEnded }`.
4. **Legacy save WITHOUT `climateEvents.viewedEvent`**:
   - Default to `climateEvents.active || 'heatwave'`.
5. **All New Saves (`writeSceneSave()`)**: Persist `eraClocks.past`, `eraClocks.future`, `is2016`, `placedItems[]` (including `eraBuilt: 2016 | 2026`), `climateEvents`, `eventImpacts`, `futureAssessment`, `climateBaseline`, `climateHistory`, and `gameEnded`.

---

## 10. Tutorial First-Run Regression Consistency Audit & Fix Plan

### 10.1 Verified Causes
1. **No Phase 6 Boot Break, Minor Init Ordering Hazard**: `GameScene.init()` constructs `TutorialSystem` and `create()` builds HUD/panels before calling `shouldAutoStartTutorial()` (`GameScene.js:307`). Moving auto-start to the **end** of `create()` (after `escKey`, `cursors`, `wasd`, pointer listeners, and `onSceneShutdown` at `lines 315-393`) removes init-order risk for Step 2+ resume.
2. **Primary Cause**: `SaveSystem.clearSavedGame()` (`SaveSystem.js:86-94`, used by `Start New Game`) deletes only `lastCoolRoute.save.v1`, leaving stale `{ status: 'completed' | 'skipped' }` in `lastCoolRoute.tutorial.v1`. `TutorialSystem.shouldAutoStart()` (`lines 25-28`) immediately returns `null`, skipping the tutorial even when the Title Screen displays `No saved game yet`.
3. **Mid-Tutorial Refresh Gap**: `TutorialSystem.start()` / `enterStep()` do not ensure an initial `lastCoolRoute.save.v1` exists during Steps 1–3 before `pagehide`.
4. **No Title-Screen Control**: `Replay Tutorial` is currently only inside the paused In-Game Menu (`MenuScene.js:75-81`).

### 10.2 Consistent 5-Case `forceTutorial` / `isReplay` Behavior Matrix
Without deleting any existing player data (`lastCoolRoute.tutorial.v1` or `lastCoolRoute.save.v1`):

| Player State (`lastCoolRoute.tutorial.v1`) | Launch Path | Title Toggle Default | `forceTutorial` | `shouldAutoStart()` Result | Persistence Mutation | City State |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **1. Genuinely New Player** (`null`, no prior save) | `Start Game` | `ON` | `true` *(or omitted)* | `{ startStep: 0, isReplay: false }` | Writes `{ status: 'in_progress', step: 0 }` + ensures initial `lastCoolRoute.save.v1` checkpoint | Fresh city |
| **2a. In-Progress Tutorial** (`{ status: 'in_progress', step: k }`) | `Continue` (after refresh) | `ON` | *(omitted)* | `{ startStep: k, isReplay: false }` | Keeps `in_progress` at step `k` until completed/skipped | Restores saved city |
| **2b. In-Progress Tutorial** (`{ status: 'in_progress', step: k }`) | `Start Game` (toggle `ON` / `OFF`) | `ON` | `true` / `false` | `ON`: `{ startStep: 0, isReplay: false }`<br>`OFF`: `null` | `ON`: resets `in_progress` to `0`<br>`OFF`: does **not** erase storage | Fresh city |
| **3. Completed Tutorial** (`{ status: 'completed', step: 9 }`) | `Start Game` (default `OFF`) or `Continue` | `OFF` | `false` *(or omitted)* | `null` (returning player not forced) | Untouched (`completed`) | Fresh or saved city |
| **3b. Completed Tutorial** | `Start Game` with Title toggle switched **`ON`** | `OFF` → `ON` | `true` | `{ startStep: 0, isReplay: true }` | Untouched (`completed` preserved) | Fresh city |
| **4. Skipped Tutorial** (`{ status: 'skipped', step: 9 }`) | `Start Game` (default `OFF`) or `Continue` | `OFF` | `false` *(or omitted)* | `null` | Untouched (`skipped`) | Fresh or saved city |
| **4b. Skipped Tutorial** | `Start Game` with Title toggle switched **`ON`** | `OFF` → `ON` | `true` | `{ startStep: 0, isReplay: true }` | Untouched (`skipped` preserved) | Fresh city |
| **5. Returning Player In-Game** (any status) | `⚙️ Menu → 📖 Replay Tutorial` | N/A | N/A | Direct `startTutorial({ isReplay: true, startStep: 0 })` | Untouched | **Existing city 100% preserved** |

*(Note: `Results Screen → Start New Game` restarts `GameScene` with `{ loadSaved: false }`, omitting `forceTutorial`: genuinely new/in-progress players get Step 0; completed/skipped returning players are not forced through it again.)*

---

## 11. Exact Files to Modify & Aligned Testing Strategy

### 11.1 Planned File & Function Touchpoints
- `src/scenes/GameScene.js`: `init()`, `create()` (move tutorial auto-start after input/shutdown bindings), `syncActiveEraClockToGameData()`, `getActiveEraPlacedItems()`, `getItemCost()`, `tryPlaceItem()`, `enterPlacementMode()`, `travelEra()`, `buyChargePack()` (block at max charges), `checkAndCompleteMissions()`, `showCharacterInfo()`, `update()` (active-era clock tick + hourly diurnal refresh), `restoreSavedPlacedItems()`.
- `src/systems/ClimateSystem.js`: `getTemperatureBreakdown()`, `refreshDashboard()` (active-era item filter, `base 34/38`, single-counted `infra <= 8.0°C`, `-4.2` / `-0.25` Wellbeing, 6-goal status helper).
- `src/systems/ClimateEventSystem.js`: `createEventsPanel()`, `evaluateProgression()` (gated on `is2016 === true`, reading `eraClocks.past.elapsedMinutes`), `resolveEvent()` (`-10 / -25 / -30 EC`, `-5 / -12 / -14` wellbeing), `advanceEvent()` (always refresh panel), `refreshEventsPanel()` (3-event `viewedEvent` tabs + clear `allResolved` CTA).
- `src/systems/EndgameSystem.js`: `checkConditions()`, `hasCompletableMission()`, `hasAffordableRecoveryPath()`, `enter2026Assessment()`, `finalize2026Assessment()`, `triggerEndgame()`, `showResultsScreen()` (6-goal `✅/❌` checklist).
- `src/objects/HUD.js`: `create()`, `refreshLanguage()`, contextual **`📊 Finalize 2026`** button & `🤝 X/6` mission readout.
- `src/systems/SaveSystem.js`: `validateAndMigrateSave()`, `writeSceneSave()` (persist & migrate `eraClocks`, `futureAssessment`, `viewedEvent`, `eraBuilt`).
- `src/systems/TutorialSystem.js` & `src/scenes/MenuScene.js`: `forceTutorial` handling, initial save checkpoint on first-run tutorial start, Title-Screen `📖 Tutorial: ON / OFF` toggle.
- `src/data/tasks.js` & `src/data/strings.js`: Active-era filtering in `TaskRegistry.getTasksForMission()`, plus EN/TR localization for all new UI strings.

### 11.2 Verification Scenarios (Aligned to Final Design)
1. **Automated Node Tests**:
   - Independent clocks (`2016 → 2026 → 2016 → 2026`): `2026` starts at `08:00` (`diurnal = 0°C`) once, pauses/resumes with fractional `timeAccumulator` preserved; `2016` clock & Day 1 events stay frozen while in `2026`.
   - Temporal causality: `eraBuilt: 2026` items hide and are excluded from `ClimateSystem` & `TaskRegistry` in `2016`, reappear in `2026`, and do not refund EC on return.
   - Legacy v1/v2 save migration across all 3 cases (saved in `2026`; saved in `2016` never visited `2026`; saved in `2016` with `climateHistory.future`).
   - All 8 arithmetic scenarios in Section 7.2, unified Collapse vs. Final-Assessment Defeat rules (Section 8.1), `buyChargePack()` guard at `4/4`, idempotent auto-missions across save/reload, `advanceEvent()` on all 3 indices, and all 5 tutorial storage profiles (Section 10.2).
2. **Real Browser QA (`http://localhost:8080`)**:
   - **Early Preview vs. Recovery Mode**: Travel to `2026` at `~13:00` before `allResolved` → confirm `Day 1 — 08:00` (`diurnal = 0°C`), Urban Planning & Finalize locked, `2016` frozen; advance to `08:30`, return to `2016` at `~13:00`; finish Day 1 through `18:10`; revisit `2026` → confirm `08:30` resumed (NOT reset), Recovery Mode unlocked with `1.5×` retrofits (`sapling` locked), no countdown timer.
   - **Recovery & Finalize**: Start `2026` Recovery with `CE 18` & `2/3` missions → place `1` Solar Roof (`15 EC`, verifying `CE 40` alone still shows `2/3` missions `❌`), place Zeynep's 3 retrofits (`24 EC`, verifying auto-mission `+45 EC` once & `3/3 ✅`), save/refresh/continue to verify full persistence, click **`Finalize 2026 Assessment`** → Victory Results Screen in EN & TR with `0` console errors.
   - **Tutorial Matrix**: Test fresh storage auto-launch, mid-tutorial refresh via `Continue`, returning-player suppression + Title Screen `📖 Tutorial: ON / OFF` toggle, and in-game `Replay Tutorial` preserving city state.

---

## 12. Final Design Decisions & Remaining Risks

### Confirmed Design Decisions
- **Player-Controlled 2026 Recovery**: Fixed 180-minute timer removed; final Victory/Defeat runs only on explicit **`Finalize 2026 Assessment`** click (or Immediate Collapse / 2016 Soft-Lock).
- **Independent Active-Era Clocks**: `eraClocks.past` and `eraClocks.future` advance strictly when active; first-ever `2026` entry starts at `Day 1, 08:00` with actual `08:00` diurnal math; subsequent revisits resume from the exact paused minute/fraction.
- **Two Distinct 2026 States**: Early Preview (`!allResolved`, read-only inspection) vs. Recovery Mode (`allResolved`, `1.5×` non-sapling retrofits, shared non-refundable EC budget, `eraBuilt: 2026` hidden in `2016`).
- **Unified Collapse Rule**: Immediate Collapse = `damageCount >= 3 || (damageCount >= 2 && ec < 15 && !hasCompletableMission)`. Ordinary failure on any of the 6 victory criteria evaluates upon Finalize.
- **Idempotent Auto-Missions & Event Tab Separation**: All 6 missions auto-complete via `tryPlaceItem()` using active-era `TaskRegistry` checks, granting rewards once; `⚠️ Events` uses 3 clickable tabs (`viewedEvent`) decoupled from `evaluateProgression()`'s `2016`-only clock.
- **Non-Destructive Tutorial Fix**: Post-input startup order, initial first-run save checkpoint, returning-player suppression preserved, plus explicit Title-Screen `📖 Tutorial: ON / OFF` toggle.

### Source-Verified Architectural Feasibility
- Confirmed all 6 missions flow through `GameScene.tryPlaceItem()` (including `bikeLane` drag painting).
- Confirmed `buyChargePack()` (`40 EC`, `+4` up to `maxTmCharges = 4`) already exists in `GameScene.js:1552-1571`.
- Confirmed `climateBaseline.future` / `climateHistory.future` are only ever written when `is2016 === false`, and only 7 files touch clock fields—making `eraClocks` clean and low-risk.

### Unresolved Questions & Assumptions
- **Educational Weight Calibration**: Proposed temperature (`base2026 = 38°C`, `infra <= 8.0°C`) and Wellbeing (`-4.2` thermal slope) weights are balanced for playability via simulation, not empirical climate science; domain-expert review remains advisable.
- **2026 `busStop` & `bikeLane` Retrofits**: Proposal permits both in `2026` Recovery at `1.5×` EC (`23 EC` / `8 EC`) so `Meryem` (if trees planted in 2016) and `Deniz` remain completable; confirm whether transit/bike lanes should stay 2026-buildable or be restricted alongside saplings.
- **Legacy Save Case 3 (`is2016: true` with prior `climateHistory.future`)**: Starting `eraClocks.future` at `08:00` (`visited: false`) is the safest fallback because no distinct historical 2026 timestamp exists in legacy saves.

### Key Risks to Address During Implementation
1. **Flat Counter Drift (`pastState`/`futureState`)**: Must migrate `ClimateSystem` reads from flat counters to active-era `placedItems` filtering so `2026` retrofits never leak into `2016` stats.
2. **Double-Counting or Missed Hourly Diurnal Refresh**: Must remove `futureState.matureTrees * 0.5` duplication cleanly and hook `updateLiveTemperature()` on hour changes in `GameScene.update()`.
3. **HUD Density at `1280×720` in EN & TR**: Adding the contextual `📊 Finalize 2026` button and `🤝 X/6` mission counter must be layout-tested in both English and Turkish to avoid top-bar overlap.
4. **Legacy Save Auto-Mission Triggering**: On loading a legacy save that already has 10 items placed but `missions[key] === false`, decide cleanly whether `checkAndCompleteMissions()` runs only on new `tryPlaceItem()` placements (recommended so legacy saves don't unexpectedly jump EC on load) or also offers a one-time reconciliation notice.
