# P0-7B Phase 2 Report — Era-Specific City State, Hourly Diurnal Refresh & Climate Calculations

> **Status**: Phase 2 implemented and verified via automated Node tests and interactive Browser QA (`1280×720` and `900×600`, EN & TR). Implementation is paused pending review and explicit approval for Phase 3.

---

## 1. Changed Files

| File | Summary of Changes |
| :--- | :--- |
| [src/scenes/GameScene.js](src/scenes/GameScene.js) | Added `isItemEligibleInEra()`, `getActiveEraPlacedItems()`, `syncEraVisuals()`, and `syncEraCountersFromPlacedItems()`; updated `restoreSavedPlacedItems()`, `renderUrbanPlanningCards()`, `enterPlacementMode()`, `tryPlaceItem()`, `checkPlacementValidity()`, `travelEra()`, `syncHudTemperature()`, and `update()` (hourly diurnal refresh). |
| [src/systems/ClimateSystem.js](src/systems/ClimateSystem.js) | Switched `getTemperatureBreakdown()` and `refreshDashboard()` to compute dynamically from `getActiveEraPlacedItems()`; updated `base` (`34°C` / `38°C`), removed `sapling` double-counting, applied single-counted cooling weights with `8.0°C` cap, and updated Wellbeing/structuralWellbeing thermal & urban-heat coefficients (`-4.2` / `-0.25`). |
| [src/systems/ClimateEventSystem.js](src/systems/ClimateEventSystem.js) | Updated `evaluatePreparedness()` to read `getActiveEraPlacedItems()` so `2026` items cannot leak into `2016` event preparedness. |
| [src/data/tasks.js](src/data/tasks.js) | Updated `TaskRegistry.getTasksForMission()` to evaluate objectives against `scene.getActiveEraPlacedItems()`. |
| [src/data/strings.js](src/data/strings.js) | Added 5 synchronized EN/TR keys (`urbanPlanningTitle2026`, `urbanPlanningSub2026`, `item2016OnlyBadge`, `busStop2016OnlyTitle`, `busStop2016OnlyBody`; `419` total balanced keys). |
| [index.html](index.html) | Bumped script cache-bust query strings across all 14 scripts to `?v=p07p2`. |

---

## 2. Exact Implementation Details

1. **Causal `2016 → 2026` Era Isolation & Active-Era Filtering**:
   - `GameScene.getActiveEraPlacedItems(is2016)` returns `placedItems.filter(p => (p.eraBuilt || 2016) === 2016)` while in `2016`, and returns all `placedItems` (`2016` carried forward + `2026` retrofits) while in `2026`.
   - `GameScene.syncEraVisuals()` sets sprite visibility per active era (`eraBuilt === 2016` only in `2016`; all in `2026`) and swaps `sapling` textures (`item_sapling` ↔ `item_tree_mature`).
   - `GameScene.syncEraCountersFromPlacedItems()` derives `pastState` and `futureState` counts cleanly from `placedItems`, preventing flat counter drift.
   - `checkPlacementValidity()` checks overlap strictly against `getActiveEraPlacedItems()`, so `2026` builds never reserve coordinates in `2016`, while same-era overlaps remain prohibited.
   - `ClimateSystem`, `TaskRegistry`, and `ClimateEventSystem.evaluatePreparedness()` all consume `getActiveEraPlacedItems()`.
2. **2026 Construction Eligibility (`1×` Cost in Phase 2; Preview Lock & `1.5×` Deferred to Phase 5)**:
   - `isItemEligibleInEra(item)` blocks `sapling` (`trees2016OnlyTitle`) and `busStop` (`busStop2016OnlyTitle`) in `2026`, while allowing `bikeLane` (click & drag painting) and all other 8 upgrades (`eraBuilt: 2026`).
   - `renderUrbanPlanningCards()` renders `🏗️ Urban Planning (2026)` / `🏗️ Kentsel Planlama (2026)` with muted `2016 Only` / `Sadece 2016` badges on `sapling` and `busStop`.
3. **Hourly Diurnal Temperature Refresh**:
   - `GameScene.update()` records `prevHour = activeClock.hour` before advancing minutes; whenever `activeClock.hour !== prevHour`, it invokes `this.updateLiveTemperature()` and `this.refreshClimateDashboard()` (which updates `gameData.temperature`, HUD temperature, Climate Dashboard indicators, Wellbeing, `climateHistory`, and `heatMapOverlay` if visible).
   - `syncHudTemperature()` includes `is2016` in `_lastHudTempKey` so era switches never leave stale HUD color/value state.
   - `tryPlaceItem()` calls `this.updateLiveTemperature()` and `this.refreshClimateDashboard()` unconditionally after every build so `permeablePavement`, `droughtGreen`, and `solarRoof` cooling reflects immediately.

---

## 3. Before / After Formula Comparisons

| Calculation | Before (Phase 1) | After (Phase 2) |
| :--- | :--- | :--- |
| **Era Base Temperature (`base`)** | `34°C` (`2016`) / `42°C` (`2026`) | `34°C` (`2016`) / **`38°C`** (`2026`; midday `12–17h` `+4°C` peaks at **`42.0°C`**) |
| **Sapling Cooling** | `futureState.matureTrees * 0.5 + sapling * (is2016 ? 0.1 : 0.5)` (`0.60°C` / `1.00°C` double-counted) | Single-counted: **`0.15°C`** (`2016`) / **`0.50°C`** (`2026`) |
| **Other Cooling Weights** | `shadeAwning 0.25`, `greenRoof 0.35`, `fountain 0.35` (`permeablePavement`, `droughtGreen`, `solarRoof` = `0`) | `shadeAwning 0.35`, `greenRoof 0.45`, `fountain 0.45`, `droughtGreen 0.20`, `permeablePavement 0.15`, `solarRoof 0.15` |
| **Total Infrastructure Cooling Cap** | Uncapped | **`Math.min(8.0, rawInfra)`** (`8.0°C` max) |
| **Diurnal Cycle (`diurnal`)** | `+4°C` (`12–17h`), `-5°C` (`<6h or >21h`), `0°C` otherwise; **no hourly live refresh** | Same bands, computed from active era's `hour` with **automatic hourly refresh** to HUD, Dashboard, Wellbeing, and Heat Map |
| **Urban Heat Risk (`urbanHeat`)** | `clamp(avg(localHeat) + (is2016 ? 0 : 8) + heatDelta)` over flat `placedItems` | Same formula computed strictly over **`getActiveEraPlacedItems()`** |
| **Resident Wellbeing (`wellbeing` / `structuralWellbeing`)** | `clamp(100 - max(0, T - 26) * 6.0 - urbanHeat * 0.18 + missions * 4 + wellbeingDelta)` | `clamp(100 - max(0, T - 26) * 4.2 - urbanHeat * 0.25 + missions * 4 + wellbeingDelta)` |

---

## 4. Era Isolation & Eligibility Test Results (Node Suite)

- **Syntax Check (`node --check` across all 14 JS files)**: **PASSED** (`SYNTAX_OK: 14 files`, exit code `0`).
- **Localization Parity (`Strings.data.en` vs. `Strings.data.tr` & static `Strings.get(...)`)**: **PASSED** (`419` matched keys, `0` missing).
- **Era Isolation & Eligibility**:
  - `2016` sapling at `(460, 572)`: placed (`infra = 0.15°C`); same-era overlap at `(465, 572)` rejected (`false`).
  - Travel `2016 → 2026`: sapling matured (`item_tree_mature`, `infra = 0.50°C`); `sapling` & `busStop` blocked in `2026` (`trees2016OnlyTitle`, `busStop2016OnlyTitle`); `bikeLane` (×2) & `solarRoof` at `(500, 420)` placed cleanly (`CE = 46`, Deniz task 1 `done: true`); same-era overlaps against both `2016` sapling and `2026` solarRoof rejected (`false`).
  - Return `2026 → 2016`: `2026` sprites hidden (`visible === false`), `2016` `CE` reverted to `18`, `infra` reverted to `0.15°C`, Deniz task 1 `done: false`; identical rooftop coordinate `(500, 420)` returned `valid: true` in `2016` and accepted a `2016` `greenRoof` cleanly.
  - Revisit `2016 → 2026`: all `5` items (`2` from `2016`, `3` from `2026`) visible & active (`CE = 54`).

---

## 5. Numerical Climate Test Results (Expected vs. Actual)

| Test Case | Expected Values | Actual Node Result | Status |
| :--- | :--- | :--- | :---: |
| `2016` Baseline `08:00` (`diurnal 0`) | `temp 34.0`, `urbanHeat 64`, `water 15`, `CE 18`, `carbon 96`, `wb 50`, `sWb 50` | `34.0`, `64`, `15`, `18`, `96`, `50`, `50` | **PASS** |
| `2016` Hourly Crossing `08:00 → 12:00` | `temp 38.0` (`+4`), `wb 34`, `sWb 50`, HUD & Heat Map auto-updated | `38.0`, `34`, `50`, HUD updated, Heat Map updated (`>= 4` hour ticks) | **PASS** |
| `2016` Hourly Crossing `12:00 → 18:00 → 22:00` | `18:00`: `34.0 / wb 50`; `22:00`: `29.0 / wb 71` | `18:00`: `34.0 / 50`; `22:00`: `29.0 / 71` | **PASS** |
| `2026` Baseline `08:00` (`diurnal 0`) | `temp 38.0`, `urbanHeat 72`, `wb 32`, `sWb 32` | `38.0`, `72`, `32`, `32` | **PASS** |
| `2026` Hourly Crossing `08:00 → 12:00` | `temp 42.0` (`+4` peak), `wb 15`, `sWb 32` | `42.0`, `15`, `32` | **PASS** |
| Single Sapling (`1` item) | `2016`: `infra 0.15°C`; `2026`: `infra 0.50°C` | `0.15°C` / `0.50°C` | **PASS** |
| Cooling Cap (`20` saplings in `2026`) | `raw 10.0°C → capped 8.0°C`, `temp 30.0°C` | `infra 8.0`, `temp 30.0` | **PASS** |
| Mixed `2026` Cooling (`2 sap, 1 awn, 1 green, 1 fount, 1 perm, 1 drought, 1 solar`) | `infra 2.75°C`, `temp 35.25°C` (`08:00`) | `infra 2.75`, `temp 35.25` | **PASS** |

---

## 6. Save / Load & Phase 1 Regression Results

- **Node Round-Trip**: Saved `iso` in `2026` with `2` `2016` items + `3` `2026` items → reloaded (`loadSaved: true`) → confirmed `is2016 === false`, `5` restored items (`3` tagged `eraBuilt: 2026`), `Clean Energy = 54`, independent clocks intact → travelled back to `2016` → confirmed only the `2` `2016` items visible and `Clean Energy = 26` (`18 + 8` from `2016` Green Roof).
- **Browser Unload Autosave → Refresh → `Continue`**: Verified restoring `2026 (Present)` (`Day 1 — 14:22`, `40.9°C`, `273 EC`, `1/4` charges, `Clean Energy 51/100`, all `2016` + `2026` sprites intact).

---

## 7. Browser QA Evidence (`http://localhost:8080/`, `?v=p07p2`)

- **Network & Console**: `50/50` requests returned **HTTP 200 OK** (all `14` `?v=p07p2` scripts + `phaser.min.js`), **`0` console errors**, **`0` failed network requests**.
- **2016 Baseline & Single-Counted Sapling (`1280×720`, EN)**: Baseline `34.0°C`, `Urban Heat 64`, `Water 15`, `CE 18`, `Wellbeing 50`. Placing `1` sapling (`300 → 298 EC`) dropped temp to `33.9°C` (`Cooling -0.1°C` rounded from `0.15°C`); same-spot overlap rejected (`0 EC`).
- **2026 Entry, Eligibility & Builds (`1280×720`, EN)**: Entered `2026` at `Day 1 — 08:01`, `37.5°C` (`Base 38.0°C | Cooling -0.5°C | Time-of-day 0.0°C`). `Urban Planning (2026)` showed muted `2016 Only` on Sapling & Bus Stop; clicking Bus Stop showed `"Bus Stops Are 2016 Only"` (`0 EC`). Placed `bikeLane` (`5 EC`) + `Rooftop Solar` (`10 EC`) on Alpha roof → `Clean Energy 18 → 43/100`, temp `37.4°C`.
- **Hourly Diurnal Crossing (`2026`, `10:14 → 12:08` at `4x`)**: With Dashboard & Heat Map open and zero manual clicks, temp jumped **`37.4°C → 41.4°C`** (`Time-of-day +4.0°C`) and Wellbeing dropped **`35 → 18/100`**.
- **Return to `2016` & Identical Rooftop Coordinates**: `2016` resumed paused clock (`08:22`), `2026` Solar Roof & Bike Lane disappeared, `Clean Energy` returned to `18/100`, and a `2016` `Green Roof Garden` (`10 EC`) placed cleanly on the exact same Alpha rooftop coordinates; revisiting `2026` resumed `14:04` (NOT `08:00`) with `Clean Energy 51/100` and `40.9°C`.
- **Turkish (`TR`) & `900×600` Viewport** (final_step_1776.png (local browser capture)): Verified `🏗️ Kentsel Planlama (2026)`, `Sadece 2016` badges, `İklim Paneli`, and HUD temp tooltip in TR at both `1280×720` and `900×600` (`868×488.25` scaled canvas) with `0` console errors.

---

## 8. Known Limitations & Unresolved Issues

1. **Minor Turkish Info-Modal Header Width**: In the bottom-left `340px` info modal, `"Otobüs Durakları Yalnızca 2016'da"` slightly approaches the right-hand `✕` close button at `1280×720`. Shortening the Turkish title (e.g., `"Duraklar: Sadece 2016"`) in a follow-up UI polish pass will resolve this cleanly.
2. **Expected Visual Overlap When Reusing Identical Rooftop Coordinates Across Eras**: Because `2026` items do not reserve coordinates in `2016` and `2016` builds carry forward into `2026`, placing a `2016` roof item at the exact pixel where a `2026` roof item already exists renders both sprites at that coordinate in `2026` (visible on Alpha rooftop in `final_step_1776.png`). Both items count accurately in `2026` calculations and stay isolated in `2016`.
3. **Deferred to Later Phases (Strict Scope)**: Automatic mission completion (Phase 3), 3-tab Events / revised event penalties / unified Collapse (Phase 4), Early Preview lock / `1.5×` retrofit pricing / `Finalize 2026 Assessment` card (Phase 5), and Tutorial first-run fix (Phase 6) were intentionally not started.
