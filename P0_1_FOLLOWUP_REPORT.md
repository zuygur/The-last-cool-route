# P0-1 Follow-up Report: Autosave on Refresh & Single-Press ESC

## 1. Root Causes

### Issue 1: Autosave on Page Refresh
1. **Missing Page-Lifecycle & Action Save Triggers**: [GameScene.js](src/scenes/GameScene.js) only called `saveGame()` on a 15-second `autosaveAccumulator` timer in `update()` and on manual `Save Game` clicks in [MenuScene.js](src/scenes/MenuScene.js). There were no `pagehide`, `beforeunload`, or `visibilitychange` handlers, and state-changing actions (`tryPlaceItem`, `travelEra`, `setGameSpeed`, `completeMission`, `buyChargePack`, climate event prep/advance) did not persist state. Refreshing within 15 seconds of starting or changing state reverted to an older save (reproduced in the built-in browser: a fresh game at `2026 (Present)`, `Day 1 — 08:01`, `42.0°C`, `3/4` charges reloaded at `~1.85s` reverted to a prior session's `Day 1 — 22:32`, `37.0°C`).
2. **Incomplete Visual Restoration on Load**: `GameScene.create()` restored `this.gameData.speed` and `this.gameData.is2016` from `localStorage`, but did not call `this.hud.updateSpeedDisplay(this.gameData.speed)` or `loc.updateEraVisual(false)` for 2026 residential blocks on initial load.

### Issue 2: ESC Requires Two Presses (Keyboard State & Lifecycle)
1. **Stateful `Key.on('down')` Gating in `MenuScene`**: [MenuScene.js](src/scenes/MenuScene.js) used `this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC); this.escKey.on('down', ...)`. In Phaser 3, `Key.onDown` only emits `'down'` when `this.isDown` transitions from `false` to `true`, so any missed `keyup` (window blur, focus loss, or synchronous `scene.stop()` during keydown) can leave `isDown` stale and swallow the first `ESC` press.
2. **Missing Blur Reset & Resume Debounce**: `GameScene` did not reset keyboard state on `window` `blur`, and resuming `GameScene` synchronously inside `MenuScene`'s `ESC` handler lacked a brief guard against same-tick `JustDown(this.escKey)` propagation.

## 2. Files Modified

- [src/scenes/GameScene.js](src/scenes/GameScene.js)
- [src/scenes/MenuScene.js](src/scenes/MenuScene.js)

## 3. Exact Changes

### [src/scenes/GameScene.js](src/scenes/GameScene.js)
- **Initialization & Incomplete-Save Guard**: Added `this._isWorldReady = false` and `this._suppressEscUntil = 0` in `init()`; set `this._isWorldReady = true` only after `create()` finishes restoring HUD, placed items, and camera; guarded `saveGame()` with `if (!this._isWorldReady || !this.gameData || !this.cameras?.main) return false;` and reset `this.autosaveAccumulator = 0` on save.
- **Full Visual Restore on Load**: Called `this.hud.updateSpeedDisplay(this.gameData.speed)` and `this.locations.forEach(loc => loc.updateEraVisual(false))` (when `!this.gameData.is2016`) in `create()`.
- **Unload / Hide / Pause & Action Saves**: Added `onPageHideSave` (for `window` `pagehide` and `beforeunload`), `onVisibilityChangeSave` (for `document` `visibilitychange` when `hidden`), and `onWindowBlur` (`resetInputState()`), all cleanly removed in `onSceneShutdown`. Also invoked `saveGame(false)` on `PAUSE` and after `setGameSpeed()`, `tryPlaceItem()`, `travelEra()`, `buyChargePack()`, `completeMission()`, `advanceClimateEvent()`, and `prepareActiveClimateEvent()`.
- **Resume ESC Guard**: Set `this._suppressEscUntil = performance.now() + 80` in `onSceneResume` and checked it alongside `Phaser.Input.Keyboard.JustDown(this.escKey)` in `update()`.

### [src/scenes/MenuScene.js](src/scenes/MenuScene.js)
- **Stateless First-Press ESC Handling**: Replaced `addKey(ESC)` + `escKey.on('down')` with `this.input.keyboard.on('keydown-ESC', this._onEscDown, this)` (ignoring `event?.repeat` and guarding `this.scene.isActive('MenuScene')`).
- **Shutdown Cleanup**: Updated `_onMenuShutdown` to detach `_onEscKeyDown` from `this.input.keyboard`, destroy any open `this.modalContainer`, and resume `GameScene` if paused.

## 4. Browser Tests Performed & Results (`http://localhost:8080`)

### Syntax Check
- `node --check` passed on both [MenuScene.js](src/scenes/MenuScene.js) and [GameScene.js](src/scenes/GameScene.js).

### Test A: Quick Autosave on Refresh (No Manual Save)
- **Trial 1 (`8.5s` before reload)**: Closed Welcome panel, set speed `4x`, planted a sapling in Sunrise Central Park (`-2 EC`), traveled via Time Machine to `2026 (Present)` (`3/4` charges).
  - Pre-reload HUD: `2026 (Present)`, `Day 1 — 08:36`, `4x` highlighted, `41.0°C`, `298 EC`, `Time Machine (3/4)`, mature tree in Sunrise Central Park.
  - After page refresh + `Continue`: Restored `2026 (Present)`, `Day 1 — 08:39`, `4x` highlighted, `41.0°C`, `298 EC`, `Time Machine (3/4)`, and the mature tree in Sunrise Central Park.
- **Trial 2 (`10.3s` before reload)**: Traveled back to `2016 (Past)` and planted a second sapling (`-2 EC`).
  - Pre-reload HUD: `2016 (Past)`, `Day 1 — 10:45`, `4x` highlighted, `32.8°C`, `296 EC`, `Time Machine (2/4)`, 2 saplings visible.
  - After page refresh + `Continue`: Restored `2016 (Past)`, `Day 1 — 10:49`, `4x` highlighted, `32.8°C`, `296 EC`, `Time Machine (2/4)`, and both saplings visible.

### Test B: Single-Press ESC, Menu Pause & Manual Save
- **Trial 1 (`⚙️ Menu` -> wait `1.5s` -> 1× `Escape`)**: Clock stayed frozen at `Day 1 — 11:34` while menu was open; first `Escape` closed `MenuScene` immediately and clock resumed (`11:38` -> `11:45`).
- **Trial 2 (`⚙️ Menu` -> wait `1.5s` -> 1× `Escape`)**: Clock stayed frozen at `Day 1 — 14:43`; first `Escape` closed `MenuScene` immediately and clock resumed (`14:47` -> `14:52`).
- **Trial 3 (`⚙️ Menu` -> `Settings` -> `Close` -> wait `1.5s` -> 1× `Escape`)**: Clock stayed frozen at `Day 1 — 14:55`; first `Escape` closed `MenuScene` immediately and clock resumed (`15:00` -> `15:06`).
- **Manual Save**: Clicked `Save Game` in `⚙️ Game Menu`; confirmation modal displayed `"💾 Game saved successfully on this device..."` with `296 EC`, `2/4` charges, `4x` speed, and both saplings intact (final_step_126.png (local browser capture)).

## 5. Console Errors & Network Status

- **Browser Console Errors**: `0` console errors observed across all runs.
- **Network Requests**: `0` failed requests (`50` total requests logged in the browser session; all returned `200` or `304`).

## 6. Remaining Limitations

- **Window-Focus Edge Case Outside Canvas**: Phaser's keyboard listener receives key events when the browser page/document has focus; if the browser address bar or an external OS panel holds focus instead of the game page, the browser itself intercepts `Escape` until the user clicks inside the page.
- **Sub-Modal Escape Behavior**: When a sub-modal (`Settings`, `Language / Dil`, `Help & Controls`, `Save Game`) is open inside `MenuScene`, pressing `Escape` closes the entire `MenuScene` (and destroys the modal) rather than stepping back to the main pause menu first, matching the current single-ESC-closes-menu expectation.
- **Non-Error Warnings**: The browser tool surfaces console errors directly; separate non-error `console.warn` messages are not independently listed unless captured in logs.
