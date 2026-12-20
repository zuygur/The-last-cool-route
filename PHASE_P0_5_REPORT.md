# Phase P0-5 Report: Interactive First-Run Tutorial

## Summary

Phase P0-5 added a guided **10-step interactive first-run tutorial** integrated into the existing game systems in [GameScene.js](src/scenes/GameScene.js), a **Replay Tutorial / Eğitimi Tekrarla** option in [MenuScene.js](src/scenes/MenuScene.js), separate `localStorage` persistence for first-run vs returning players, full clock/climate-event freeze protection while reading/practicing, and complete English/Turkish localization in [strings.js](src/data/strings.js).

---

## Tutorial Flow & Step Completion Conditions

The tutorial is positioned as a non-intrusive top-left card (`x = 236, y = 168`, `440×172`, clamped cleanly on resize) so the Top HUD (`0..70`), bottom-left `infoPanel`, `Climate Dashboard`, `Events` panel, `Urban Planning`, and central map blocks remain visible and clickable simultaneously. Non-blocking pulsing highlights (`Phaser.GameObjects.Graphics` screen highlight + world-space circle for characters) guide attention directly onto targets without intercepting pointer clicks.

| Step | Topic | Target Highlight | Completion Condition |
| --- | --- | --- | --- |
| **1 of 10** | Welcome & Basic Objective (`welcome`) | None | Click **`Next →`** (does not advance on unrelated map clicks) |
| **2 of 10** | Camera & Map Navigation (`camera`) | None | Pan camera `>= 60 px` via mouse drag or `WASD` / Arrow keys (`cameraPanned`) |
| **3 of 10** | Open Urban Planning (`openPlanning`) | `🏗️ Urban Planning (+)` | Open Urban Planning (`toggleUrbanPlanningPanel(true)` -> `planningOpened`) |
| **4 of 10** | Build Infrastructure (`placeItem`) | `planningPanel` / `plusBtn` (hidden while placing) | Place an affordable item cleanly (`tryPlaceItem` -> `itemPlaced`; includes `Next` fallback if replaying in locked `2026`) |
| **5 of 10** | Eco Credits / Resources (`ecResources`) | HUD `🪙 EC` readout | Click **`Next →`** |
| **6 of 10** | Open Climate Dashboard (`openClimate`) | HUD `📊 Climate` | Open Climate Dashboard (`toggleClimateDashboard(true)` -> `climateOpened`) |
| **7 of 10** | Interact with a Resident (`interactChar`) | Pulsing ring on nearest resident | Click a resident (`showCharacterInfo()` -> `characterOpened`) |
| **8 of 10** | Climate Event Warnings (`openEvents`) | HUD `⚠️ Events` | Open Climate Events (`toggleClimateEvents(true)` -> `eventsOpened`) |
| **9 of 10** | 2016 / 2026 Time Machine (`openTimeMachine`) | HUD `🔄 Time Machine` | Open Time Machine (`openTimeMachinePanel()` -> `timeMachineOpened`) |
| **10 of 10** | Ready / Next Objective (`complete`) | None | Click **`Start Playing! ✓`** (`finishTutorial('completed')`) |

Every step also includes a working **`Skip Tutorial` / `Eğitimi Atla`** button (`finishTutorial('skipped')`) and displays `"⏸️ Clock & climate events paused during tutorial"` on informational steps or `"Perform the highlighted action to continue"` on action-gated steps.

---

## First-Run & Replay Behavior

- **First-Run Auto-Start (`shouldAutoStartTutorial`)**: Automatically launches Step 1 on genuinely new runs (skipping the redundant static `showWelcomePanel()` underneath so the UI remains clean).
- **Returning Players**: Once `'completed'` or `'skipped'`, the tutorial never launches automatically on `Start Game` or `Continue` (normal `showWelcomePanel()` appears on `Start Game`). Existing pre-P0-5 saves (`placedItems.length > 0`, `elapsedMinutes > 0`, or completed missions) also suppress auto-tutorial.
- **Replay Tutorial**: Added `📖 Replay Tutorial` (`Strings.get('replayTutorial')`) to the In-Game Menu in [MenuScene.js](src/scenes/MenuScene.js). Clicking it closes the pause menu and launches the tutorial over the **existing city** (`placedItems`, `ec`, `missions`, `climateEvents` preserved, `isReplay: true`), without overwriting completed/skipped first-run persistence.

---

## Save / Load Compatibility

- **Dedicated Persistence Key**: `lastCoolRoute.tutorial.v1` (`GameScene.getTutorialStorageKey()`), storing `{ status: 'in_progress' | 'completed' | 'skipped', step: 0..9, updatedAt }`.
- **Mid-Tutorial Refresh Recovery**: During first-run, each step updates `{ status: 'in_progress', step }`. Reloading mid-tutorial and clicking `Continue` restores the saved city (`lastCoolRoute.save.v1`) and resumes at the exact `step`. Reloading after `completed` or `skipped` leaves tutorial inactive.
- **Empty Info Panel Fix (`v=p05b`)**: `createInfoPanel()` previously left its background rectangles visible until `showWelcomePanel()` filled them, leaving an empty blue shell during mid-tutorial `Continue` or tutorial steps before character/location clicks. Calling `this.hideInfoPanel()` right after `createInfoPanel()` in `create()` resolved this cleanly.

---

## Clock & Climate Event Pause / Resume Behavior

While `this.tutorialState?.active` is `true`:
- `GameScene.update()` skips `timeAccumulator`, `autosaveAccumulator`, and clock advances, while keeping `this._lastClockTimestamp = performance.now()` updated each frame so resuming never catches up for time spent reading.
- `evaluateClimateEventProgression()` and `checkEndgameConditions()` both return immediately while `this.tutorialState?.active`, preventing background warnings, strikes, resource penalties, or accidental defeat/victory during onboarding.
- Camera drag/keyboard movement, HUD buttons, building placement, resident clicks, Climate Dashboard, Events, and Time Machine inspection remain fully interactive.
- Opening the In-Game Menu pauses `GameScene` (including tutorial UI/tweens), and closing via `ESC` resumes right on the active step. Completing or skipping the tutorial resets `_lastClockTimestamp` cleanly and resumes normal clock and P0-4 event progression.

---

## Localization Details

- Added **30 synchronized keys** (`379` total keys per language in `Strings.data.en` and `Strings.data.tr`) in [strings.js](src/data/strings.js) covering all 10 tutorial titles/instructions, Replay menu button, step counter (`Step {current} of {total}` / `Adım {current} / {total}`), pause/action hints, `Next`/`Finish`/`Skip` buttons, and completion/skip toasts with proper Turkish characters (`ç, ğ, ı, İ, ö, ş, ü`).
- `GameScene.applyLanguage()` invokes `this.refreshTutorialUI()`, updating active tutorial text, buttons, and highlights immediately when switching between English and Turkish mid-tutorial.

---

## Files Changed

- [src/data/strings.js](src/data/strings.js) — Added `30` EN/TR tutorial and replay keys (`379` total per language).
- [src/scenes/MenuScene.js](src/scenes/MenuScene.js) — Expanded In-Game Menu height (`570px`) and added `📖 Replay Tutorial` action.
- [src/scenes/GameScene.js](src/scenes/GameScene.js) — Implemented `lastCoolRoute.tutorial.v1` persistence, `shouldAutoStartTutorial()`, 10-step `startTutorial()` / `enterTutorialStep()` / `notifyTutorialAction()` / `finishTutorial()`, `createTutorialUI()` / `updateTutorialHighlight()` / `repositionTutorialUI()`, `hideInfoPanel()` startup fix, clock/event safety guards, and live `applyLanguage()` / `onSceneShutdown()` integration.
- [index.html](index.html) — Updated script query strings (`?v=p05` / `?v=p05b`).

---

## Automated Tests & Real Browser QA Results

### 1. Post-Edit Syntax & Node Unit Tests (`P05B_POST_EDIT_CHECKS_PASSED`)
- `node --check` exited `0` on [strings.js](src/data/strings.js), [MenuScene.js](src/scenes/MenuScene.js), and [GameScene.js](src/scenes/GameScene.js).
- Verified `379` EN/TR keys with `0` parity mismatches and `0` missing `Strings.get(...)` calls across `src/`.
- Verified first-run auto-start, strict action gating (ignoring unrelated actions), event/clock freeze protection, mid-tutorial refresh step restoration, returning-player suppression, pre-P0-5 veteran save suppression, and `Replay Tutorial` preserving stored `completed` status without altering city state.

### 2. Real Browser QA at `http://localhost:8080`
- **Network & Console**: All `?v=p05` / `GameScene.js?v=p05b` resources returned HTTP `200 OK`, with **0 failed network requests** and **0 console errors**.
- **First-Run 10-Step Walkthrough (Steps 1–10)**: Auto-launched `Step 1 of 10` on fresh `Start Game` with no duplicate Welcome panel; verified unrelated clicks did not advance Step 1, `4x` speed kept HUD clock frozen at `Day 1 — 08:00` throughout Steps 1–10 with zero background events; stepped through camera pan, Urban Planning open, Sapling placement (`300 -> 298 EC`), `EC` step, Climate Dashboard, Meryem Nine highlight & click, Events, Time Machine, and `Start Playing! ✓` resumption (`08:00 -> 09:06` + Heatwave forecast).
- **Live Language Switch, Single-`ESC` Pause & Mid-Tutorial Refresh**: Switched `English -> Türkçe` mid-tutorial on Step 5, closed menu on single `ESC` (`Adım 5 / 10` live-rendered), refreshed browser + clicked `Devam Et` (`Continue`) to restore `Adım 5 / 10` and `298 EC` / sapling cleanly.
- **Returning Player, Replay Tutorial Over Existing City & Skip**: Verified `Start Game` as a returning player showed normal `Welcome` (no tutorial) and advancing clock; verified `Menu -> 📖 Replay Tutorial` opened `Step 1 of 10` cleanly over the existing `298 EC` / sapling city with clock paused; verified `Skip Tutorial` restored normal gameplay (`298 EC` preserved, clock resumed).
- **Empty Shell Follow-Up Fix (`?v=p05b`) & Viewports**: Tested both `900x600` responsive viewport and `1280x720` standard viewport, confirming zero bottom-left empty info box shell on `Continue` / `Step 1–3`, clean `Step 3` Urban Planning highlight, and clean `Skip Tutorial` resumption (final_step_1349.png (local browser capture)).

---

## Known Limitations

- **Direct `localStorage` Script Clearing in Browser Tool**: Resetting `lastCoolRoute.tutorial.v1` back to an unvisited first-run state after browser QA completion cannot be triggered via `page.evaluate` in `webview_browser`; pre-completion vs post-completion state transitions were verified naturally in browser chronological order and via the Node unit harness (`P05B_POST_EDIT_CHECKS_PASSED`).
- **Mid-Replay Refresh**: Refreshing while replaying the tutorial from In-Game Menu (when prior status is already `completed`/`skipped`) exits the replay cleanly without resetting first-run completion status.
