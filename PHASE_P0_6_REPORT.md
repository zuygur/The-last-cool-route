# Phase P0.6 — Gameplay UX, Placement & Feedback Improvements Report

## 1. Summary

Phase P0.6 addressed eight playtesting UX, placement, and feedback issues in **42°C: The Last Cool Route** (`Phaser 3.55.2`, Vanilla JavaScript) while preserving existing gameplay mechanics, save schema v2 compatibility, climate balance, time-based event progression, and P0-1 through P0-5 functionality.

---

## 2. Files Changed

| File | Role of Changes |
| :--- | :--- |
| `src/data/tasks.js` *(new)* | Added centralized `TaskRegistry` (`missionMap`, `eventMissionMap`, `getTasksForMission`, `getTasksForEvent`) as the single source of truth for mission & event task titles, tooltips, and live completion rules. |
| `src/data/strings.js` | Updated `tutorial_4_body` (EN/TR) to explain `ESC` / Cancel item release; added `hudTempTooltip`, `climateTempNote`, and 15 synced `task_*_title` / `task_*_tip` pairs in EN and TR (411 total balanced keys). |
| `src/systems/TutorialSystem.js` | Positioned `tutorialCard` at `(236, 206)` with `cardH = 178` and clamped `repositionUI()` (`y` in `[180, camH - 105]`) so Step 4 sits cleanly below `placementBanner`. |
| `src/objects/HUD.js` | Wired `tempText` hover (`pointerover`/`pointerout`) to display `scene.showTaskTooltip(...)` using `ClimateSystem.getTemperatureBreakdown()`. |
| `src/systems/ClimateSystem.js` | Added `getTemperatureBreakdown()` (`base`, `infra`, `diurnal`, `crisis`, `temp`) preserving exact model math, and updated `climateEraText` with `climateTempNote`. |
| `src/systems/ClimateEventSystem.js` | Updated `createEventsPanel()` and `refreshEventsPanel()` to render live `TaskRegistry` task rows with automatic `✅` / `⬜` checkmarks and `(i)` hover info icons, plus `hideTaskTooltip()` when closing. |
| `src/scenes/GameScene.js` | Added mouse-wheel scrolling and draggable right-side scrollbar for Urban Planning; fixed `createPlacementBanner()` `scrollFactor(0)` + `Rectangle` hit target for `Cancel (ESC)` and `cancelPlacementMode()` input guard; calibrated `getPlacementRadius()` / `checkPlacementValidity()` for adjacent placement; added `createTaskTooltip`, `showTaskTooltip`, `hideTaskTooltip`, `createTaskInfoIcon`, scrollable Character task rows (`infoScrollInner`, `infoTasksContainer`, `infoFooterText`), and synced `buildMissionProgress` / `getMissionGuidance` / `getLocalizedCharacterStory` via `TaskRegistry`. |
| `index.html` | Loaded `src/data/tasks.js?v=p06` after `strings.js` and updated cache-busting query strings across all 14 local scripts to `?v=p06`. |

---

## 3. Root Causes & Implementation Details

### 3.1 Tutorial ESC Cancellation & Non-Overlapping Overlay
- **Root Cause**: `tutorialCard` (`y = 168`, `depth = 9500`) overlapped `placementBanner` (`y = 94`, `depth = 3000`), and `tutorial_4_body` did not mention pressing `ESC` to put down a held item.
- **Implementation**:
  - Updated `tutorial_4_body` (EN & TR) to state that `ESC` (or clicking Cancel) releases any held placement item.
  - Lowered `tutorialCard` in `TutorialSystem.createUI()` (`y = 206`, `cardH = 178`, clamped via `repositionUI()`), leaving `placementBanner` (`y = 94`) completely unobstructed and clickable during Step 4.
  - `GameScene.update()` already prioritizes `cancelPlacementMode()` on `ESC` before panel/menu actions, so pressing `ESC` during Step 4 cancels placement cleanly without skipping the tutorial.

### 3.2 Urban Planning Mouse-Wheel & Scrollbar Navigation
- **Root Cause**: Urban Planning only exposed `▲` / `▼` arrow buttons and lacked wheel listeners and a scrollbar.
- **Implementation**:
  - Widened `planningPanel` (`328` px at `x = 1106`), added `planningScrollTrack` and a draggable `planningScrollThumb` updated by `updatePlanningScrollbar()`.
  - Added a scene-level `this.input.on('wheel', ...)` handler in `GameScene.create()` that routes wheel deltas (accumulated in `_planningWheelAccum`, threshold `36`) to `scrollPlanningList()` when over `planningPanel` (and `scrollInfo()` when over `infoPanel`), stopping event propagation so the game world/camera never pans while scrolling menus.

### 3.3 Centralized Task Definitions & Label Synchronization
- **Root Cause**: Task labels and guidance differed between Urban Planning (`item_*_name`), Character panels (`char_*_obj*` / `char_*_guide*`), and the Events panel (`event_*_tasks`), duplicating completion rules across components.
- **Implementation**:
  - Created `TaskRegistry` in `src/data/tasks.js` mapping every mission (`meryemHelp`, `elifHelp`, `denizHelp`, `ayseHelp`, `hasanHelp`, `zeynepHelp`) and climate event (`heatwave` → `elifHelp`, `waterCrisis` → `zeynepHelp`, `flashFlood` → `hasanHelp`) to `{ id, missionKey, itemId, itemName, title, tooltip, done }`.
  - Localized task titles interpolate `{item}` directly from `Strings.get('item_' + itemId + '_name')`, ensuring Urban Planning, Character panels, and Events panels display matching names, completion rules, and live states in both English and Turkish.

### 3.4 Actionable Hover Information Icons `(i)`
- **Implementation**:
  - Added `GameScene.createTaskTooltip()`, `showTaskTooltip()`, `hideTaskTooltip()`, and `createTaskInfoIcon()` using `setScrollFactor(0)` and `ignoreCull = true`.
  - Tooltips clamp horizontally and vertically inside viewport bounds (`8..camW - boxW - 8`, `8..camH - boxH - 8`) so text never clips at panel or window edges.
  - Added `(i)` icons to every objective row in both Character panels (`renderCharacterTaskRows`) and Events panel (`refreshEventsPanel`). Hovering shows actionable step-by-step instructions (translated in EN & TR); clicking does not trigger placement or require interaction, and icons scrolled out of `infoMaskHeight` disable their input hitboxes (`syncInfoTaskIconInputs()`).

### 3.5 Automatic Event Objective Checkmarks
- **Implementation**:
  - `ClimateEventSystem.refreshEventsPanel()` renders `TaskRegistry.getTasksForEvent(scene, active)` with live `✅` / `⬜` indicators reflecting placed infrastructure state.
  - `placeInfrastructure()`, `toggleEventsPanel()`, `applyLanguage()`, and save restoration automatically refresh the panel; time-based event progression in `ClimateEventSystem.evaluateProgression()` remains unchanged.

### 3.6 Cancel (`✕ Cancel (ESC)`) Button Fix
- **Root Cause**: `createPlacementBanner()` children (`cancelBtn`, `bannerBg`, `placementBannerText`) lacked `.setScrollFactor(0)` inside a `scrollFactor(0)` container—desyncing Phaser pointer hit testing when the camera panned—and relied on an un-padded `Text` hit region without stopping pointer-up propagation.
- **Implementation**:
  - Added `.setScrollFactor(0)` and `ignoreCull = true` on all `placementBanner` children, made `bannerBg` interactive to block world clicks behind the banner, replaced the cancel text hitbox with a fixed `120×28` `cancelPlacementBg` rectangle (`cancelPlacementBtn` centered inside), and invoked `cancelPlacementMode()` (setting `ignorePlacementPointerUp = true` and clearing `placementDragStart`).

### 3.7 Adjacent Infrastructure Placement
- **Root Cause**: `checkPlacementValidity()` used inflated `getPlacementRadius()` values (`18–36` px) plus an unconditional `buffer = 8` px, forcing `44–80` px spacing even though sprites in `src/assets/graphics.js` span `16–44` px.
- **Implementation**:
  - Removed the artificial `buffer = 8` and calibrated `getPlacementRadius(type)` to actual sprite footprints (`sapling: 11`, `shadeAwning: 14`, `bikeLane: 15`, `rainCollector: 15`, `fountain: 16`, `permeablePavement: 16`, `waterSaving: 17`, `droughtGreen: 18`, `solarRoof: 19`, `greenRoof: 19`, `busStop: 20`).
  - Adjacent identical and compatible items (`≥ r1 + r2`, e.g. `22` px for saplings, `31` px for fountain + rain collector) place cleanly side-by-side while true overlaps (`< r1 + r2`) and invalid terrain rules (such as fountains on roads or saplings in intersections) remain enforced.

### 3.8 Local vs. Citywide Temperature Feedback Audit & UX Clarification
- **Audit Finding**:
  - Citywide HUD temperature (`computeBaseTemperature`) starts at `34.0°C` (2016), subtracts gradual citywide cooling (`-0.1°C` per sapling, `-0.25°C` per shade awning, `-0.35°C` per fountain/green roof), and adds diurnal cycle offsets (`+4.0°C` during hours `12–17`, `-5.0°C` nights) plus active event deltas (`+1.0°C`).
  - Because `12:00–17:00` shifts citywide display by `+4.0°C` and water items around Zeynep's block (`y = 1220`) target Water Security / South block resilience rather than heat-zone sampling, players saw strong local Heat Map color drops (`localHeat`) while HUD temperature appeared dominated by diurnal swings.
- **Implementation (Preserving Model Math)**:
  - Kept exact climate weights, `localHeat`, and victory/defeat thresholds unchanged.
  - Added `ClimateSystem.getTemperatureBreakdown()` and wired HUD temperature hover (`hudTempTooltip`) plus the Climate Dashboard header (`climateTempNote`) to display Base, Infrastructure Cooling, Time-of-Day, and Active Crisis deltas explicitly alongside the Heat Map distinction.

---

## 4. Verification Results

### 4.1 Automated Node Checks
1. **Syntax Check (`node --check` across all `src/**/*.js`)**:
   - Result: **PASSED** (`SYNTAX_OK: 14 files`, exit code `0`).
2. **Script-Order Integration Check (`node` + `vm` loading all 13 non-entry scripts from `index.html`)**:
   - Localization parity & literal `Strings.get(...)` key coverage: **PASSED** (`411` matched EN/TR keys, `0` missing keys).
   - `TaskRegistry` EN/TR translation & completion parity across all `6` resident missions and `3` climate events: **PASSED**.
   - Adjacent placement & collision checks (`GameScene.prototype.checkPlacementValidity` + `getPlacementRadius`): adjacent `sapling` (`24 px` apart) = `valid: true`, overlapping `sapling` (`10 px`) = `valid: false`, `fountain` on road (`y = 620`) = `valid: false`, adjacent `rainCollector` beside `fountain` (`33 px` apart) = `valid: true`, overlapping `rainCollector` (`15 px`) = `valid: false` — **PASSED**.
   - `ClimateSystem.getTemperatureBreakdown()` check: `{"base":34,"infra":3.7,"diurnal":4,"crisis":0,"temp":34.3}` — **PASSED**.

### 4.2 Targeted Real Browser QA (`http://localhost:8080/`, `1280×720`)
- **Network & Console**: All `48/48` requests succeeded (including `?v=p06` scripts and `src/data/tasks.js?v=p06`) with **0 console errors** and **0 failed network requests**.
- **Tutorial Step 4 & `ESC` Cancellation**: Confirmed `tutorial_4_body` states the `ESC`/Cancel hint and renders below `placementBanner` without overlap; pressing `ESC` cancelled the held `Plant Sapling` cleanly while keeping Tutorial on Step 4; placing a `Plant Sapling` on the School sidewalk advanced cleanly to Step 5.
- **Urban Planning Scrolling**: Verified mouse-wheel down/up scrolled the item list (`1–5` ↔ `7–11 of 11`) without moving `cameras.main`, and dragging the right-side scrollbar thumb scrolled the list accurately.
- **Cancel Button & `ESC` Parity (Panned Camera)**: With `scrollX > 0`, clicking `✕ Cancel (ESC)` on `placementBanner` exited placement mode cleanly without placing or spending EC; pressing `ESC` independently also exited cleanly.
- **Adjacent Placement & Invalid Terrain/Overlap Prevention**: Placed two adjacent `Plant Sapling` instances (`~28 px` apart) and adjacent `Cooling Fountain` + `Rainwater Collector` (`~37 px` apart) plus nearby `Permeable Pavement`; verified red invalid preview and `0 EC` spent when hovering directly over an existing sapling (`~6 px`) or placing `Cooling Fountain` onto an asphalt road.
- **Task Sync, Checkmarks & `(i)` Hover Tooltips (EN & TR)**: Verified synchronized labels across Urban Planning, Hasan's Character panel, and Events (`⬜` → automatic `✅` upon infrastructure placement without blocking time progression); verified `(i)` hover tooltips appeared on pointer-over and hid on pointer-out in EN Hasan, TR Events (`İklim Olayları`), and TR Hasan with clean Turkish typography (`ç, ğ, ı, İ, ö, ş, ü`) and no clipping.
- **Temperature Feedback & Save/Refresh/Continue**: Verified HUD temperature hover breakdown tooltip in both EN and TR plus `climateTempNote` in Climate Dashboard; saved in Turkish, refreshed, and confirmed `Devam Et` restored placed items, `3` Event `✅` checkmarks, HUD temperature (`36.9°C`), `194 EC`, and Turkish UI state cleanly.

---

## 5. Remaining Limitations & Known Notes
- Browser sandbox security prevented invoking `localStorage.clear()` via `page.evaluate`, so first-run English tutorial behavior was tested after hard reload plus `Replay Tutorial` while Save/Refresh/Continue verified full persistence.
- An intermediate automated Events `(i)` hover click attempt during browser QA initially targeted an uncalibrated canvas offset before verifying the calibrated TR Events `(i)` hover and EN/TR Hasan `(i)` hovers cleanly via the shared `createTaskInfoIcon()` helper.
