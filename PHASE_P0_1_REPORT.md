# Phase P0-1 Report: Core Runtime Reliability Fixes

## 1. Issues Found Before Implementation

Inspection of the current codebase confirmed all five reliability issues were present:

1. **Unpaused Gameplay Behind Menus**: [HUD.js](src/objects/HUD.js#L213-L234) launched [MenuScene.js](src/scenes/MenuScene.js) (`{ fromGame: true }`) without pausing `GameScene`, allowing time, traffic, pedestrians, timers, and autosave to keep running while the menu was open.
2. **Frame-Rate-Dependent Movement**: In [GameScene.js](src/scenes/GameScene.js), cars, sidewalk pedestrians, keyboard camera panning, and `updateTransitBus()` moved by fixed per-frame increments rather than `delta`-scaled steps, and intersection turning probabilities fired per frame.
3. **Resize Listener Leak**: [GameScene.js](src/scenes/GameScene.js) registered `this.scale.on('resize', this.repositionClimateEventsPanel)` on the global Phaser `ScaleManager` without deduplication or removal on scene `shutdown` / `destroy`.
4. **Climate Dashboard Bottom Overlap**: In `createClimateDashboard()`, `rowH = 78` pushed the 6th row (`wellbeing`) into `y = 432–486`, overlapping `climateCompareText` (`y = 477`) and `heatMapLegend` (`y = 496`).
5. **Per-Frame HUD Temperature Redraws**: `GameScene.update()` called `this.hud.updateTemperature(...)` every frame, and `HUD.updateTemperature()` unconditionally invoked `setText()` and `setColor()`.

## 2. Files Modified

- [src/objects/HUD.js](src/objects/HUD.js)
- [src/scenes/MenuScene.js](src/scenes/MenuScene.js)
- [src/scenes/GameScene.js](src/scenes/GameScene.js)

## 3. Changes Made

1. **Pause Gameplay Behind Menus**
   - Updated `HUD.showMenu()` (and routed `createMenuButton()` through `showMenu()`) to pause `GameScene` when launching `MenuScene` (`fromGame: true`).
   - Updated `MenuScene.create()` (`fromGame` branch) to ensure `GameScene` is paused and to register a one-time `SHUTDOWN` handler that resumes `GameScene` regardless of how the menu closes (`Resume Game`, `Close Menu`, `ESC`, or toggle).
   - Added `PAUSE`, `RESUME`, `SHUTDOWN`, and `DESTROY` lifecycle handlers in `GameScene.create()` to clear `isDragging` and reset `escKey`, `cursors`, and `wasd` keys, and guarded `rotateKey` with `this.scene.isActive()`.

2. **Frame-Rate-Independent Movement**
   - Added `clampedDelta = Math.min(delta, 100)` and `frameFactor = clampedDelta / (1000 / 60)` (`1.0` at 60 FPS) in `GameScene.update()` and `GameScene.updateTransitBus(delta)`.
   - Scaled car movement, pedestrian movement, transit bus movement, and keyboard camera panning by `frameFactor`.
   - Scaled intersection turn probabilities with `1 - Math.pow(1 - p, frameFactor)` (`p = 0.08` cars, `0.05` pedestrians) and added `Math.max(3/4, step * 0.6)` tolerances so turning behavior matches 60 FPS without skipping intersections at lower frame rates.

3. **Resize Listener Cleanup**
   - Consolidated scale resize handling into `this.handleScaleResize` (updating both `repositionClimateEventsPanel` and `repositionClimateDashboard` with destroyed-object guards).
   - Removed any existing `this.handleScaleResize` listener before re-attaching and removed it cleanly in `GameScene`'s `SHUTDOWN` / `DESTROY` handler.

4. **Climate Dashboard Layout Overlap Fix**
   - Reserved dedicated header (`rowTop = 58`) and footer (`footerReserve = 54`, `footerDivider` at `panelH - 52`) zones inside `createClimateDashboard()`, keeping the `520×520` panel dimensions unchanged.
   - Positioned `climateCompareText` at `panelH - 46` and `heatMapLegend` at `panelH - 20`, with `heatMapButton` aligned at `x = panelW - 14, y = 30`.
   - Computed `rowH = Math.max(46, Math.floor((panelH - rowTop - footerReserve) / 6))` (`68px` at `panelH = 520`), leaving a clean gap below `wellbeing`.

5. **Avoid Unnecessary HUD Temperature Redraws**
   - Cached `_lastTempText` and `_lastTempColor` in `HUD.updateTemperature()` so `setText()` and `setColor()` execute only when the formatted temperature or threshold color changes.
   - Added `GameScene.syncHudTemperature(temp)` and `_lastHudTempKey` so `create()`, `tryPlaceItem()`, and `update()` only invoke `hud.updateTemperature()` when the displayed value or threshold changes.

## 4. Tests and Checks Performed

- **Syntax Check (`node --check` on Node v24.18.0)**: Passed on all 8 `.js` files in `src/`.
- **Mocked Node Unit Verification (`node -e`)**:
  - `HUD.updateTemperature` against [HUD.js](src/objects/HUD.js): verified initial draw (`1` text, `1` color), `0` additional redraws across 60 identical calls, immediate text+color update at `35.0°C`, and text-only update at `35.1°C`.
  - Delta-time parity calculation across `30`, `60`, and `120` FPS: verified identical 1-second displacement (`90 px` car, `75 px` bus) and identical 1-second turn probability (`0.9933`).
  - Dashboard geometry calculation at `camH` = `720`, `600`, `520`: verified `29px` clearance above the footer divider at `camH = 720` and `600`, and `14px` at `camH = 520`.
  - Mocked `MenuScene` + `HUD` lifecycle test: verified `GameScene` pauses on `showMenu()` and resumes cleanly on `MenuScene` `stop()`/`shutdown` across repeated open/close cycles.

## 5. Results, Remaining Limitations & Manual Verification Steps

- **Automated Browser QA Limitation**: No headless browser executable (`chrome`, `msedge`, `chromium`, `firefox`) is available in `PATH` in this environment, and no pre-existing test suite exists in the repository; live Phaser/WebGL/Canvas rendering and interactive mouse/keyboard gameplay were not executed in a browser.
- **Manual Browser Verification Steps**:
  1. Start a local server (`python -m http.server 8080`) and open `http://localhost:8080`.
  2. Click **Start Game**, open **⚙️ Menu**, and verify the HUD clock, cars, pedestrians, and Line 42 bus freeze; close via **Resume Game**, **Close Menu**, and **ESC** and verify everything resumes smoothly.
  3. Confirm traffic, bus, and pedestrian speeds feel natural and match the 60 FPS baseline.
  4. Open **📊 Climate**, toggle **Heat Map: On**, and visit both 2016 and 2026 to verify `climateCompareText` and `heatMapLegend` sit cleanly below **Resident Wellbeing** without overlap.
  5. Resize the browser window and verify **⚠️ Events** and **📊 Climate** panels stay positioned without console errors.
  6. Plant cooling infrastructure or advance to midday (`12:00`) / night (`22:00`) and verify the HUD temperature updates immediately.

## 6. Regressions & Risks Discovered

- **Delta clamping cap**: `delta` is clamped to `100 ms` (`frameFactor <= 6.0`) to prevent huge jumps after switching browser tabs; if FPS drops below `10 FPS`, visual traffic will slow down proportionally rather than teleporting.
- **No regressions observed** in syntax or mocked lifecycle checks; live browser confirmation remains recommended per Section 5.
