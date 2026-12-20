# P0-7B Phase 6 Report — Tutorial First-Run Reliability, Controls & Full P0 Regression

> **Status**: Phase 6 implemented and verified via syntax checks (`14/14` JS files), comprehensive automated Node regression tests (Parts A–E), and interactive Browser QA (`1280×720` and `900×600`, EN & TR). **All 6 phases of P0-7B are now complete and verified.** Implementation is stopped pending final review and approval.

---

## 1. Root Cause of the Tutorial Startup Issue

Direct code inspection verified three distinct causes behind the tutorial failing to appear or resume reliably on new games:

1. **Initialization Ordering Hazard in `GameScene.create()`**: `shouldAutoStartTutorial()` / `startTutorial()` previously ran *before* `escKey`, `rotateKey`, `cursors`, `wasd`, pointer drag/placement/wheel listeners, and `pagehide` / `visibilitychange` / `SHUTDOWN` handlers were bound. Moving the startup block (`results` / `tutorial` / `welcome`) to the **very end of `GameScene.create()`** ensures all input and lifecycle bindings are active before Step 1 renders.
2. **Stale `lastCoolRoute.tutorial.v1` Without a Title-Screen Control**: `SaveSystem.clearSavedGame()` (called on `Start New Game`) clears only `lastCoolRoute.save.v1`, leaving `{ status: 'completed' | 'skipped' }` in `lastCoolRoute.tutorial.v1`. `TutorialSystem.shouldAutoStart()` unconditionally returned `null` for `completed`/`skipped` players, and the Title Screen had no `Tutorial: ON / OFF` control to allow opting in or out cleanly without erasing saved progress.
3. **Missing Initial Save Checkpoint During Steps 1–3**: `TutorialSystem.start()` persisted `lastCoolRoute.tutorial.v1` (`in_progress`) but did not ensure an initial `lastCoolRoute.save.v1` existed for genuinely new players—so refreshing during Steps 1–3 before any build or 15s autosave could leave `Continue` disabled.

---

## 2. Exact Files & Functions Changed

| File | Modified / Added Functions | Summary of Changes |
| :--- | :--- | :--- |
| [src/systems/SaveSystem.js](src/systems/SaveSystem.js) | `getTutorialPrefStorageKey()`, `readTutorialPrefFromStorage()`, `saveTutorialPrefToStorage()`, `getEffectiveTutorialPref()` | Added separate persistent Title-Screen preference key (`lastCoolRoute.tutorialPref.v1`: `'on'` \| `'off'`) without modifying or clearing `lastCoolRoute.save.v1` or `lastCoolRoute.tutorial.v1`. Defaults to `ON` for new / `in_progress` players and `OFF` for `completed` / `skipped` players until explicitly toggled. |
| [src/systems/TutorialSystem.js](src/systems/TutorialSystem.js) | `shouldAutoStart()`, `start()`, `createUI()` | Implemented the full `forceTutorial` / `_loadedFromSave` / `savedTut` / `tutorialPref` startup matrix; wrote an initial `saveGame(false)` checkpoint when `!isReplay && !SaveSystem.hasValidSavedGame()` so mid-tutorial refreshes reliably enable `Continue`; added `scene.ignorePlacementPointerUp = true` on tutorial card click surfaces so clicking the card cannot drop a held item behind it. |
| [src/scenes/GameScene.js](src/scenes/GameScene.js) | `init()`, `create()` | Captured `this._forceTutorial` from scene launch data; relocated results/tutorial/welcome startup to the end of `create()` (after `escKey`, `rotateKey`, `cursors`, `wasd`, pointer/wheel, and shutdown/autosave listeners); aligned `insideEvents` click-guard height (`400 → 436`) with the Phase 4 3-tab Events panel. |
| [src/scenes/MenuScene.js](src/scenes/MenuScene.js) | `create()` (Title Screen) | Added functional, localized **`📖 Tutorial: ON / OFF`** (`📖 Eğitim: AÇIK / KAPALI`) toggle button on the Title Screen; persisted toggle changes via `SaveSystem.saveTutorialPrefToStorage()` and passed `{ loadSaved: false, forceTutorial: this.tutorialToggleOn }` from `Start Game` while keeping `Continue` on `{ loadSaved: true }`. |
| [src/data/strings.js](src/data/strings.js) | `Strings.data.en`, `Strings.data.tr` | Added `titleTutorialOn` / `titleTutorialOff` in EN & TR and updated Step 10 (`tutorial_10_title`, `tutorial_10_body`) in EN & TR to clearly explain that the tutorial is complete and normal gameplay resumes (`464` balanced keys, `0` missing static references). |
| [index.html](index.html) | Script cache-bust query strings | Bumped all 14 script tags to `?v=p07p6`. |

---

## 3. Tutorial `ON / OFF` Persistence & Startup Behavior Matrix

| Case | Storage State (`tutorial.v1` / `tutorialPref.v1`) | Action | Toggle Default | Resulting Behavior | Storage / City Effect |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **1. Genuine First-Run** | `null` / `null` | `Start Game` | `ON` | Starts Step 1 (`isReplay: false`) | Writes `in_progress` + initial `save.v1` checkpoint |
| **2. Mid-Tutorial Refresh** | `in_progress (step k)` | Refresh → `Continue` | `ON` | Resumes exact step `k` (`isReplay: false`) | Preserves city & step `k` |
| **3. First-Run Opt-Out** | `null` / `'off'` | `Start Game` | `OFF` | Skips tutorial (Welcome panel shown) | `'off'` persists across reloads |
| **4. Completed Player** | `completed` / `null` | `Start Game` or `Continue` | `OFF` | Skips tutorial | `completed` & save untouched |
| **5. Skipped Player** | `skipped` / `null` | `Start Game` or `Continue` | `OFF` | Skips tutorial | `skipped` & save untouched |
| **6. Completed + Toggle `ON`** | `completed` / `'on'` | `Start Game` | `ON` | Starts Step 1 (`isReplay: true`) | `'on'` persists; `completed` & prior save NOT reset |
| **7. Completed + Toggle `ON`** | `completed` / `'on'` | `Continue` | `ON` | Skips tutorial (does not force on save) | Restores saved city cleanly |
| **8. Legacy Save (No Tut Key)** | `null` / `null` (played save) | `Continue` | `ON` | Skips tutorial (`hasPriorPlay === true`) | Restores saved city cleanly |
| **9. In-Game Replay** | Any | `⚙️ Menu → 📖 Replay Tutorial` | N/A | Starts Step 1 (`isReplay: true`) | **Existing city 100% preserved** |
| **10. Results → New Game** | `completed` or `'off'` | `Start New Game` | N/A | Respects `completed`/`skipped`/`'off'` | Does not force returning players |

---

## 4. Automated Test Results (Node Suite)

- **Syntax Check (`node --check` on all 14 JS files)**: **PASSED** (`SYNTAX_OK: 14 files`).
- **Localization Parity & Copy Audit (`PASS 1`)**: `464/464` EN/TR keys balanced, `0` missing static `Strings.get()` references; confirmed Step 4 explains `ESC` cancellation in EN & TR and Step 10 explicitly confirms tutorial completion and normal gameplay resumption in EN & TR.
- **Tutorial Truth Table (`PASS 2`)**: All **10** cases in Section 3 above verified deterministically (`PASSED`).
- **Tutorial Action Gating, Step 4 ESC & Ordering (`PASS 3`)**: Confirmed unrelated actions (`climateOpened`, `planningOpened`) do not advance Step 2; picking up `sapling` in Step 4 and calling `cancelPlacementMode()` (ESC path) releases the held item while keeping Step 4 active; confirmed `GameScene.create()` binds `escKey`/inputs before `shouldAutoStartTutorial()` (`PASSED`).
- **Part D — All 13 Phase 5 Persistence & Endgame Scenarios (`PASS 4`)**:
  - `D1`: `2026` Recovery save/reload preserves retrofits, Readiness state, and `gameEnded === null` (no auto-finalize).
  - `D2`: Explicit Finalize → Victory → reload preserves `gameEnded.status === 'victory'` and `futureAssessment.finalized === true`; duplicate finalize returns `null`.
  - `D3`: Explicit Finalize → Ordinary Defeat (`5/6`) → reload preserves exact EC and finalized Defeat with zero duplicate rewards/finalization.
  - `D4`: Early `2026` Preview save/reload stays strictly read-only (`solarRoof` & `finalize2026Assessment()` blocked).
  - `D5–D7`: Repeated `2016 ↔ 2026` travel preserves exact paused clocks; `2016` events stay frozen in `2026`; `2026` midday diurnal stays frozen while in `2016` and restores on revisit.
  - `D8–D11`: Exact `1.5×` rounded costs (`bikeLane 8 EC`, `solarRoof 15 EC`), `sapling` & `busStop` blocked in `2026`, dynamic Readiness updates, explicit-only Finalize.
  - `D12–D13`: Non-blocking `2026` Dead-End Alert (`is2026DeadEnd() === true, gameEnded === null`), Immediate Collapse (`dmg = 2, ec = 6, !completable`), and `2016` Soft-Lock (`tm = 1, ec = 12, !completable`) all verified (`PASSED`).

---

## 5. Interactive Browser QA Results (`http://localhost:8080/`, `?v=p07p6`)

- **Network & Console**: All `14` `?v=p07p6` scripts + `phaser.min.js` (`3.55.2`) returned **HTTP 200 OK** (`50/50` requests succeeded); **`0` browser console errors**, **`0` failed network requests**.
- **Tested Combinations**: **English (`EN`)** and **Turkish (`TR`)** at both **`1280×720`** and **`900×600`**.
- **Title Screen `Tutorial: ON / OFF` & Persistence (`1280×720` & `900×600`, EN & TR)**:
  - Verified toggling `📖 Tutorial: OFF` → `📖 Tutorial: ON` persisted across `page.reload()`.
  - Verified Turkish rendering (`📖 Eğitim: AÇIK` and `📖 Eğitim: KAPALI`) with zero overlap at both `1280×720` and `900×600` (final_step_2079.png (local browser capture)).
- **Full 10-Step Tutorial Walkthrough, Step 4 ESC Cancellation, Step 10, Replay, Skip & `Continue` (`1280×720`, EN)**:
  - `Start Game` with `Tutorial: ON` automatically launched `Step 1 of 10` while freezing the `2016` clock (`Day 1 — 08:00`).
  - Completed Steps 1 → 4; in Step 4 selected `Plant Sapling`, verified ghost & placement banner, pressed **`ESC` once** → held item cancelled cleanly while staying on Step 4 (not skipped or trapped).
  - Placed `1` `Plant Sapling` (`300 → 298 EC`) → advanced cleanly through Steps 5 → 10 (`Tutorial Complete — You Are Ready!`) → clicked **`Start Playing! ✓`** → tutorial exited and game clock resumed (`08:00 → 08:33` at `4x`).
  - Verified single-press `ESC` Menu pause/resume, `📖 Replay Tutorial` preserving `298 EC` and placed sapling, `Skip Tutorial` resuming cleanly, and reload → `Continue` restoring `298 EC` + sapling without re-triggering the tutorial.
  - Verified toggling **`📖 Tutorial: OFF`** on Title Screen skipped the tutorial on `Start Game` (Welcome panel shown, clock ticked immediately).
- **Phase 5 Ordinary Final-Assessment Defeat & Reload + Cross-Phase Regressions (`1280×720` & `900×600`, EN & TR)**:
  - Built Hasan (`+40 EC`) and Elif (`+45 EC`) (`2/6` missions), prepared & resolved all 3 Day 1 crises (`396 EC`), travelled `2016 → 2026` → entered Recovery Mode without instant defeat (`📊 2026 Readiness (4/6)`).
  - Clicked **`📊 Finalize 2026 Assessment`** → verified **Ordinary Final-Assessment Defeat** (`💔 DEFEAT`, `Readiness Goals Met: 4 / 6`, `396 EC`).
  - Reloaded & clicked `Continue` → restored finalized Defeat Results Screen cleanly with zero duplicate rewards or re-finalization; switched to Turkish (`💔 YENİLGİ`, `Karşılanan Hazırlık Hedefi: 4 / 6`) at `900×600` and returned cleanly via `🏠 Ana Menüye Dön`.
  - *(Preview → Recovery → Explicit Finalize Victory was also verified interactively in Browser QA during Phase 5: final_step_2000.png (local browser capture).)*

---

## 6. Scenarios Verified in Node Only & Known Remaining Limitations

1. **Browser Sandbox `localStorage` Seeding Limit**: Because the built-in browser sandbox forbids direct `localStorage` clearing/injection, truly blank-storage first-run (`tutorial.v1 === null`), mid-tutorial refresh with an initially empty save slot, non-blocking Dead-End Alert (`ec = 6, tmCharges = 0`), and bankruptcy Immediate Collapse / `2016` Soft-Lock thresholds were verified deterministically in the automated Node suite (`PASS 2` & `PASS 4`), while every interactive UI path (Title toggle ON/OFF persistence, full 10-step walkthrough, Step 4 ESC, Replay, Skip, `Continue`, Preview, Recovery, Victory, and Ordinary Defeat + reload in EN & TR) was verified live in the browser.
2. **Existing Minor Visual Polish Item (Non-Blocking)**: As noted since Phase 2, the Turkish `busStop` info-modal header `"Otobüs Durakları Yalnızca 2016'da"` sits close to the `✕` close icon in the `340px` bottom-left panel.

---

## 7. Confirmation of Preserved Balance & Phase 1–5 Behavior

- **No** climate formulas, temperature baselines (`34°C`/`38°C`), cooling cap (`8.0°C`), Wellbeing coefficients (`-4.2`/`-0.25`), event consequence deltas (`+15`/`-10`/`-25..-30 EC`), mission rewards (`+35..+50 EC`), `1.5×` retrofit costs, Collapse/Soft-Lock thresholds, or Victory criteria were altered in Phase 6.
- All P0-1 through P0-6 and P0-7B Phases 1–5 behaviors remain intact and regression-verified.
