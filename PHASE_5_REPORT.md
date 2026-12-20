# P0-7B Phase 5 Report — Early 2026 Preview, Recovery Mode, Collapsible Readiness Card & Finalize Assessment

> **Status**: Phase 5 implemented and verified via syntax checks (`14/14` JS files), automated Node integration tests, and end-to-end interactive Browser QA (`1280×720` and `900×600`, EN & TR). Implementation is paused pending review and explicit approval for Phase 6.

---

## 1. Changed Files & Functions

| File | Modified / Added Functions | Summary of Changes |
| :--- | :--- | :--- |
| [src/scenes/GameScene.js](src/scenes/GameScene.js) | `init()`, `areAllClimateEventsResolved()`, `get2026Mode()`, `is2026Preview()`, `is2026Recovery()`, `getItemCost()`, `isItemEligibleInEra()`, `create()`, `renderUrbanPlanningCards()`, `enterPlacementMode()`, `rotatePlacement()`, `updatePlacementGhost()`, `tryPlaceItem()`, `cancelPlacementMode()`, `travelEra()` | Added `futureAssessment` state, Preview vs. Recovery mode helpers, and single-source `getItemCost()` (`1×` in `2016`, `Math.ceil(cost * 1.5)` in `2026`); locked all `2026` construction in Early Preview while preserving `sapling` & `busStop` `2016`-only locks and `bikeLane` eligibility in Recovery Mode; added Preview/Recovery travel notices and Readiness Card creation/repositioning around `placementBanner`. |
| [src/systems/EndgameSystem.js](src/systems/EndgameSystem.js) | `computePureEraBuildCost()`, `getVictoryCriteriaStatus()`, `ensureFutureAssessmentState()`, `enter2026Assessment()`, `finalize2026Assessment()`, `create2026ReadinessUI()`, `refresh2026ReadinessUI()`, `checkConditions()`, `triggerEndgame()`, `showResultsScreen()`, `applyLanguage()` | Removed automatic ordinary Victory/Defeat from `checkConditions()` on entering `2026` (preserving Immediate Collapse and `2016` Soft-Lock); added the collapsible top-left `2026` Preview / Readiness Card with all 6 live criteria, non-blocking Dead-End Alert strip, and explicit **`Finalize 2026 Assessment`** CTA; guarded `finalize2026Assessment()` against Preview, `2016`, and duplicate calls; added `Readiness Goals Met: X / 6` to the Results Screen. |
| [src/systems/ClimateSystem.js](src/systems/ClimateSystem.js) | `refreshDashboard()` | Triggered `scene.endgameSystem?.refresh2026ReadinessUI?.()` on every climate refresh so the Readiness Card updates immediately after builds, missions, diurnal ticks, and era changes. |
| [src/systems/SaveSystem.js](src/systems/SaveSystem.js) | `validateAndMigrateSave()` | Added non-destructive schema v2 persistence and legacy migration for `gameData.futureAssessment` (`active`, `finalized`, `collapsed`, `readyToastSent`). |
| [src/data/strings.js](src/data/strings.js) | `Strings.data.en`, `Strings.data.tr` | Added synchronized EN/TR keys for Early Preview, Recovery Mode, `1.5×` Urban Planning titles, collapsible Readiness Card criteria/CTAs, all-met toast, and Results goals readout (`462` balanced keys, `0` missing static references). |
| [index.html](index.html) | Script cache-bust query strings | Bumped all 14 script tags to `?v=p07p5`. |

*(Strict Phase 5 scope preserved: `HUD.js` was NOT modified — no 5th top-level HUD button was added; `TutorialSystem.js` and `MenuScene.js` were NOT modified.)*

---

## 2. Preview vs. Recovery Mode Transition Logic

- **`GameScene.get2026Mode()`**:
  - `'none'` when `is2016 !== false` (`2016` planning — Readiness Card hidden).
  - `'preview'` (**State A: Early `2026` Preview**) when `is2016 === false && !areAllClimateEventsResolved()`:
    - First entry initializes `eraClocks.future` at `Day 1, 08:00` while freezing `eraClocks.past` and all unresolved `2016` events.
    - `isItemEligibleInEra()` returns `false` for every item (`Urban Planning [Preview]` with muted `🔒 Preview` badges; `enterPlacementMode()` and `tryPlaceItem()` show read-only Preview modal and deduct `0 EC`).
    - Top-left card renders **`👁️ 2026 Preview (Read-Only)`** with **`🔄 Open Time Machine (Return to 2016)`** and hides `Finalize`.
    - `finalize2026Assessment()` returns `null`; `checkConditions()` never triggers ordinary Victory/Defeat.
  - `'recovery'` (**State B: `2026` Recovery Mode**) when `is2016 === false && areAllClimateEventsResolved()`:
    - Resumes `eraClocks.future` at its exact paused minute (or `08:00` if first-ever entry).
    - `checkConditions()` calls `enter2026Assessment()` (`futureAssessment.active = true`, never auto-finalizing).
    - Eligible non-sapling, non-busStop `2026` retrofits unlock at `1.5×` EC (`bikeLane` eligible; `sapling` & `busStop` blocked as `2016 Only`), inherited `2016` footprints remain reserved, and returning to `2016` hides `2026` retrofits without refunding EC.
    - Top-left collapsible Readiness Card renders **`📊 2026 Readiness (X/6)`**, all 6 live criteria, conditional non-blocking Dead-End Alert, and **`📊 Finalize 2026 Assessment`** (shifting `y: 80 → 124` while placement mode is active so `placementBanner` never touches it).

---

## 3. Exact `1.5×` Cost Verification (`GameScene.getItemCost`)

Verified in Node across all 11 items (`Math.ceil(cost * 1.5)` in `2026`; `1×` in `2016`) and in live Browser QA (`Rooftop Solar = 15 EC`, `Paint Bike Lane = 8 EC`, `Shade Awning = 15 EC`):

| Item ID | `2016` Cost (`1×`) | `2026` Cost (`1.5×`) | `2026` Recovery Eligibility |
| :--- | :---: | :---: | :---: |
| `sapling` | `2 EC` | `3 EC` *(locked)* | **Blocked (`2016 Only`)** |
| `busStop` | `15 EC` | `23 EC` *(locked)* | **Blocked (`2016 Only`)** |
| `bikeLane` | `5 EC` | **`8 EC`** | **Eligible** |
| `permeablePavement` | `5 EC` | **`8 EC`** | **Eligible** |
| `rainCollector` | `5 EC` | **`8 EC`** | **Eligible** |
| `waterSaving` | `5 EC` | **`8 EC`** | **Eligible** |
| `droughtGreen` | `5 EC` | **`8 EC`** | **Eligible** |
| `shadeAwning` | `10 EC` | **`15 EC`** | **Eligible** |
| `solarRoof` | `10 EC` | **`15 EC`** | **Eligible** |
| `greenRoof` | `10 EC` | **`15 EC`** | **Eligible** |
| `fountain` | `10 EC` | **`15 EC`** | **Eligible** |

---

## 4. All Six Readiness Criteria, Boundary Tests & Finalize Results (Node Suite)

- **Syntax & Localization**: `node --check` passed on `14/14` JS files; `462/462` EN/TR keys balanced with `0` missing static `Strings.get()` calls.
- **Exact Boundary Verification (`PASS 4`)**:
  - Pass boundary (`6/6`): `damageCount = 1 (≤1)`, `completedMissions = 3 (≥3)`, `urbanHeat = 60 (≤60)`, `waterSecurity = 40 (≥40)`, `cleanEnergy = 30 (≥30)`, `structuralWellbeing = 40 (≥40)` → `allPassed === true`.
  - Independent 1-unit failures (`5/6`, `allPassed === false`): `damageCount = 2`, `completedMissions = 2`, `urbanHeat = 61`, `waterSecurity = 39`, `cleanEnergy = 29`, `structuralWellbeing = 39` — each verified independently.
- **Non-Blocking Dead-End Alert**: In `2026` Recovery with `cleanEnergy = 18 ❌`, `ec = 6`, `tmCharges = 0`, `!hasCompletableMission`: `readinessUI.deadEndBg.visible === true` while `gameData.gameEnded === null`.
- **Finalize Victory & Ordinary Defeat (`PASS 5`)**:
  - **Proposal Scenario #4 (One-Missed-Event Full Recovery)**: `2016` playtest 10 items (`64 EC`, Elif + Hasan auto-completed) + Water Crisis unprepared (`-25 EC`, `dmg 1`) + `2026` Recovery (`1 Solar Roof 15 EC` + Zeynep 3 retrofits `24 EC`, auto-completing Zeynep `+45 EC`) → **`332 EC`** exact, still unfinalized until explicit `finalize2026Assessment()` → **Victory (`resultsReason_victory`, `6/6`)**. Duplicate call returns `null` (`resultsShownCount === 1`).
  - **Proposal Scenario #5 (Solar-Only Patch)**: Same `2016` setup + only `1 Solar Roof (15 EC)` in `2026` → **`311 EC`** exact, `CE 40 ✅` but `missions 2/3 ❌` → explicit `finalize2026Assessment()` → **Ordinary Final-Assessment Defeat (`resultsReason_future`, `5/6`)**.
- **Save/Load & Phase 1–4 Regressions (`PASS 6` & `PASS 7`)**:
  - Save/reload in Recovery preserves `futureAssessment.{active, collapsed}`, `2026` retrofits, and `gameEnded === null` (no auto-finalize); legacy v2 saves without `futureAssessment` migrate cleanly.
  - Phase 1 independent clocks, Phase 2 causal `2016 → 2026` footprints & climate math, Phase 3 automatic missions, and Phase 4 Immediate Collapse (`dmg = 3`) + `2016` Soft-Lock (`tm = 1, ec = 10, !completable`) all remain intact.

---

## 5. Interactive Browser QA Evidence (`http://localhost:8080/`, `?v=p07p5`)

- **Network & Console**: All `14` `?v=p07p5` scripts + `phaser.min.js` returned **HTTP 200 OK** (`50/50` requests succeeded); **`0` browser console errors**, **`0` failed network requests**.
- **Early `2026` Preview (`1280×720`, EN)**:
  - Travelled `2016 → 2026` before resolving events → entered `2026` at `Day 1 — 08:00`, no Victory/Defeat triggered, displayed `👁️ Early 2026 Preview` modal and top-left `👁️ 2026 Preview (Read-Only)` card (collapse/expand verified).
  - Urban Planning showed `🏗️ Urban Planning [Preview]` with `🔒 Preview` badges; clicking showed read-only lock modal (`0 EC` spent).
  - Returned `2026 → 2016` after advancing `2026` clock to `08:14` → `2016` resumed its paused clock with unresolved events intact and Preview Card hidden.
- **`2026` Recovery Mode, `1.5×` Surcharge & Live Readiness Card (`1280×720`, EN)**:
  - After completing Elif, Zeynep, and Hasan (`3/6` missions) and resolving all 3 Day 1 events (`399 EC`, `Clean Energy = 18/30 ❌`), travelled `2016 → 2026`: resumed Preview clock (`Day 1 — 08:26`, not `08:00`) with **no instant defeat**.
  - Verified `🏗️ Urban Planning (2026 — 1.5×)` displaying `Rooftop Solar = 🪙 15 EC`, `Paint Bike Lane = 🪙 8 EC`, and `2016 Only` on Sapling & Bus Stop.
  - Placed `Rooftop Solar` (`399 → 384 EC`, exact `-15 EC`) → Readiness updated `4/6 → 5/6` (`Clean Energy 40/≥30 ✅`); placed `Shade Awning` (`384 → 369 EC`, exact `-15 EC`) → Readiness immediately turned green **`📊 2026 Readiness (6/6)`** (`Urban Heat Risk 59/≤60 ✅`) with green **`📊 Finalize 2026 Assessment`** button—without auto-finalizing.
- **Refresh Persistence, Turkish `900×600` & Explicit Finalize → Victory**:
  - Reloaded + `Continue` → restored `2026 (Present)`, `369 EC`, `1/4` charges, and `📊 2026 Readiness (6/6)` with zero auto-finalization.
  - Switched to **Türkçe** at **`900×600`** → verified `📊 2026 Hazırlık (6/6)`, all 6 Turkish criterion labels (`Ağır Hasar`, `Sakin Görevleri`, `Kentsel Isı Riski`, `Su Güvenliği`, `Temiz Enerji`, `Temel Refah`), and `📊 2026 Değerlendirmesini Bitir` rendered cleanly with zero overlap.
  - Clicked `📊 2026 Değerlendirmesini Bitir` → displayed Turkish Victory Results Screen (`🏆 ZAFER — SERİN VE DİRENÇLİ ŞEHİR`, `Karşılanan Hazırlık Hedefi: 6 / 6`), then live-switched via `🌐 English` to English Victory Results (`🏆 VICTORY — COOL & RESILIENT CITY`, `Readiness Goals Met: 6 / 6`) (final_step_2000.png (local browser capture)).

---

## 6. Known Limitations & Deferred Work

1. **Dead-End Alert & Ordinary Defeat Browser Coverage**: The non-blocking `2026` Dead-End Alert (`ec = 6, tmCharges = 0, !completable`) and Ordinary Final-Assessment Defeat (`Solar-Only Patch`, `5/6`) were verified deterministically in the automated Node test suite (`PASS 4` & `PASS 5`), while interactive Browser QA exercised the full Preview → Recovery → `1.5×` retrofit → refresh → Turkish `900×600` → explicit Finalize Victory path.
2. **Deferred to Phase 6 (Strict Scope)**: Tutorial first-run startup fix (`GameScene.create()` ordering, initial first-run save checkpoint, Title-Screen `📖 Tutorial: ON / OFF` toggle, updated Step 10 wording) and full P0-1..P0-6 + P0-7B regression pass were intentionally not started.
