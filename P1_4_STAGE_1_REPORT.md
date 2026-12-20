# P1-4 Stage 1 Report — Core Interaction, Modal, and Layout Fixes

**Stage 1 Status:** Complete & Verified (All 9 Stage 1 findings `#1–#9` passed automated Node suites and live Browser QA at `1280×720` and `900×600` in EN & TR). Ready to proceed to Stage 2.

---

## 1. Files Changed in Stage 1

- [`index.html`](index.html) — Viewport-fitted `16:9` `#game-container` CSS (`overflow: hidden` on `100vh` body) and `?v=p14` script cachebuster.
- [`src/scenes/MenuScene.js`](src/scenes/MenuScene.js) — Unified single-layer `keydown-ESC` handler across both Title Screen and In-Game Menu (`modalContainer` → `glossarySystem` → `scienceCardSystem` → `scene.stop()` when `fromGame`); redesigned `showPlaceholderModal()` (`Help & Controls` / `Settings` / `Save`) with top-aligned wrapped body, horizontal divider, and dynamic box height.
- [`src/systems/EndgameSystem.js`](src/systems/EndgameSystem.js) — Fixed `2026 Readiness Card` (`origin(0.5, 0)`, `setSize` + `setDisplaySize` + `updateDisplayOrigin()`), widened card to `332px` with wrapped Preview/Finalize button text, and offset card to `y = 306` when `TutorialCard` is visible.
- [`src/systems/TutorialSystem.js`](src/systems/TutorialSystem.js) — Triggered `refresh2026ReadinessUI()` on tutorial UI creation/destruction so `ReadinessCard` repositions immediately.
- [`src/systems/ClimateSystem.js`](src/systems/ClimateSystem.js) — `toggleDashboard(true)` automatically closes `eventsPanel`, `infoPanel`, and active tooltips.
- [`src/systems/ClimateEventSystem.js`](src/systems/ClimateEventSystem.js) — `toggleEventsPanel(true)` automatically closes `climateDashboard`, `infoPanel`, and active tooltips.
- [`src/systems/ScienceCardSystem.js`](src/systems/ScienceCardSystem.js) — Raised modal depth to `12000`, closed open `infoPanel`/`taskTooltip` on open, wired click-to-jump track + `draggable: true` thumb on the right detail reader, and added a matching draggable scrollbar to the left 12-card list.
- [`src/systems/GlossarySystem.js`](src/systems/GlossarySystem.js) — Raised modal depth to `12100` and closed open `infoPanel`/`taskTooltip` on open.
- [`src/scenes/GameScene.js`](src/scenes/GameScene.js) — Replaced frame-polled `JustDown(this.escKey)` with event-driven `keydown-ESC` (`handleGameEsc()`) including Climate Events and Climate Dashboard; widened Urban Planning panel (`348×524`), moved `▲`/`▼` controls to footer, right-aligned `costBadge` & `placeBtn`, hid `plusBtn` while panel is open; expanded bottom-left `InfoPanel` (`372×264`, `148px` masked viewport) with wrapped `infoTitle`, compact draggable scrollbar track/thumb, removed duplicated resident name row, and distinct muted disabled badge styles; closed map overlays on `openTimeMachinePanel()`.
- [`tests/p1_4_accessibility.test.js`](tests/p1_4_accessibility.test.js) — Added focused regression suite covering `#1`, `#2`, `#3`, `#4`, `#5`, `#7`, and `#9`.

---

## 2. Stage 1 Findings Verified

| Finding | Summary | Automated Test | Live Browser QA (`1280×720` & `900×600`, EN & TR) |
| --- | --- | --- | --- |
| `#1` | Single-layer `ESC` for inner modals (`Settings`, `Help`, `Language`) on both Title Screen & In-Game Menu | PASS | PASS |
| `#2` | `2026 Readiness Card` below HUD, clean collapse/expand resize, wrapped button text, Tutorial clearance | PASS | PASS |
| `#3` | Mutual exclusion between Climate Dashboard, Events, and InfoPanel; zero InfoPanel bleed above Journal/Glossary | PASS | PASS |
| `#4` | Science Journal draggable right detail scrollbar + track click + left 12-card draggable scrollbar | PASS | PASS |
| `#5` | Urban Planning footer `▲`/`▼` arrows uncovered, unclipped `EC` badges, hidden bottom trigger when open | PASS | PASS |
| `#6` | `Help & Controls` top-aligned body & divider cleanly separated from title in EN & TR | — | PASS |
| `#7` | Zero outer browser vertical scrollbar at `1280×720` and `900×600`, centered `16:9` aspect ratio | PASS | PASS |
| `#8` | Bottom-left `InfoPanel` wrapped title clear of `✕`, duplicate resident name removed, taller viewport + draggable scrollbar, distinct disabled pill | — | PASS |
| `#9` | Event-driven `keydown-ESC` (`handleGameEsc`) closes Events, Climate Dashboard, Urban Planning, InfoPanel cleanly (re-verified after fixing `JustDown` defect caught in initial QA run) | PASS | PASS |

---

## 3. Stage 1 Verification Results

- **Syntax check (`node --check` on all `.js` files in `src/`):** PASS (0 errors).
- **Automated Node Test Suites:**
  - `node tests/p1_4_accessibility.test.js`: **5/5 PASS**
  - `node tests/p1_3_glossary.test.js`: **8/8 PASS**
  - `node tests/p1_2_science_cards.test.js`: **8/8 PASS**
  - `p1_1_tests.js`: **13/13 PASS**
  - `p1_1_1_tests.js`: **5/5 PASS**
  - `p1_1_2_tests.js`: **4/4 PASS**
- **Live Browser QA (`http://localhost:8080/?cb=p14s1` & `?cb=p14s1fix`):**
  - **Console errors:** `0`
  - **Failed network requests:** `0` (`20/20` returned HTTP `200`)
  - Initial QA run detected `#9` failing intermittently under frame-polled `JustDown(this.escKey)` for `Events` and post-time-travel `Climate Dashboard`. Replacing it with event-driven `keydown-ESC` (`handleGameEsc`) resolved the defect and passed full EN/TR re-verification (`?cb=p14s1fix`).
  - Note: A thin orange band visible at the bottom-right world edge (`y ≈ 716..720`) in 2016 was confirmed via screenshot inspection to be the Hospital building's roof at the bottom edge of the camera viewport, not a UI element.

---

## 4. Remaining Limitations (Entering Stage 2)

- Sub-`12px` font readability at `900×600`, reader bottom-line margin, contrast fixes (`HUD` Events warning, Title credits, hover states), non-color severity indicators (Heat Map & Results), and Events panel dynamic Y spacing are addressed in **Stage 2 (`#10, #11, #12, #14`)**.
- Full DOM/ARIA screen-reader navigation (`#13`) remains explicitly deferred outside P1-4 scope.
