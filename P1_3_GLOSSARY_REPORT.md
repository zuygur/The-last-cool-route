# P1-3 — In-Game Scientific Glossary Report

**Status:** Complete (Stopped before P1-4, awaiting review)

## 1. Glossary Terms Implemented (16/16)

All 16 required educational terms are implemented in [`src/data/glossary.js`](src/data/glossary.js) with complete English and Turkish parity, scientifically vetted explanations tailored for ages 13–18, a practical urban example, explicit game relevance, and topic-specific institutional URLs.

| # | ID | English Term | Turkish Term | Linked Science Cards | Primary Verified URL |
| --- | --- | --- | --- | --- | --- |
| 1 | `urban_heat_island` | Urban Heat Island | Kentsel Isı Adası | `urban_heat_island` | `https://www.epa.gov/heatislands/learn-about-heat-islands` |
| 2 | `evapotranspiration` | Evapotranspiration | Evapotranspirasyon | `urban_trees`, `green_roofs` | `https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands` |
| 3 | `permeable_pavement` | Permeable Pavement | Geçirgen Zemin | `permeable_pavement` | `https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement` |
| 4 | `stormwater_runoff` | Stormwater Runoff | Yağmur Suyu Yüzey Akışı | `stormwater_vs_supply`, `permeable_pavement` | `https://www.epa.gov/green-infrastructure/mitigate-flooding` |
| 5 | `rainwater_harvesting` | Rainwater Harvesting | Yağmur Suyu Hasadı | `rainwater_harvesting` | `https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain` |
| 6 | `green_roof` | Green Roof | Yeşil Çatı | `green_roofs` | `https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands` |
| 7 | `cool_roof` | Cool Roof | Serin Çatı | *(None)* | `https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands` |
| 8 | `urban_canopy` | Urban Canopy | Kent Ağaç Örtüsü (Kanopi) | `urban_trees` | `https://doi.org/10.1073/pnas.1817561116` |
| 9 | `albedo` | Albedo | Albedo (Yansıtıcılık) | *(None)* | `https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands` |
| 10 | `thermal_mass` | Thermal Mass | Isıl Kütle | `urban_heat_island` | `https://www.epa.gov/heatislands/learn-about-heat-islands` |
| 11 | `climate_adaptation` | Climate Adaptation | İklim Uyumu (Adaptasyon) | `adaptation_equity` | `https://science.nasa.gov/climate-change/adaptation-mitigation/` |
| 12 | `climate_mitigation` | Climate Mitigation | İklim Azaltımı (Mitigasyon) | `solar_roofs`, `bike_lanes` | `https://science.nasa.gov/climate-change/adaptation-mitigation/` |
| 13 | `water_security` | Water Security | Su Güvenliği | `stormwater_vs_supply`, `rainwater_harvesting` | `https://www.unwater.org/publications/water-security-and-global-water-agenda` |
| 14 | `biodiversity` | Biodiversity | Biyoçeşitlilik | *(None)* | `https://climatekids.nasa.gov/biodiversity/` |
| 15 | `carbon_footprint` | Carbon Footprint | Karbon Ayak İzi | `solar_roofs`, `bike_lanes`, `public_transport` | `https://www.epa.gov/ghgemissions/overview-greenhouse-gases` |
| 16 | `climate_resilience` | Climate Resilience | İklim Direnci (Dayanıklılık) | `adaptation_equity` | `https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health` |

## 2. Localization & Search Coverage (EN/TR)

- [`src/data/glossary.js`](src/data/glossary.js) provides full EN and TR sections (`term`, `definition`, `simpleExplanation`, `urbanExample`, `gameRelevance`, `sources`) for all 16 entries.
- [`src/data/strings.js`](src/data/strings.js) adds 16 UI localization keys with 100% EN/TR key parity (`glossaryBtn`, `glossaryShortBtn`, `glossaryHeader`, `glossarySearchPlaceholder`, `glossaryEmptyTitle`, `glossaryEmptyBody`, `glossaryEmptyDetail`, `glossaryClearSearchBtn`, `glossaryBackToList`, `glossaryBackFromJournal`, `glossarySecDefinition`, `glossarySecSimple`, `glossarySecExample`, `glossarySecGame`, `glossarySecRelatedCards`, `glossaryKeyboardHint`).
- Sorting uses `localeCompare(..., 'tr-TR' | 'en-US')`, and search normalization uses `toLocaleLowerCase('tr-TR' | 'en-US')` so Turkish dotted/dotless characters (e.g., searching `"iklim"` matches `"İklim..."` and searching `"ısı"` matches `"Isıl Kütle"` and `"Kentsel Isı Adası"`) filter accurately.
- Switching EN/TR inside the Glossary updates labels, sorting, active search query, and underlying scene/menu immediately without closing the modal.

## 3. UI, Scrolling, Navigation & Science Journal Integration

- **Entry Points (no 5th HUD button):**
  - Title Screen ([`MenuScene.js`](src/scenes/MenuScene.js)): `📖 Scientific Glossary` / `📖 Bilimsel Sözlük`.
  - In-Game Menu ([`MenuScene.js`](src/scenes/MenuScene.js)): `📖 Scientific Glossary` inside the 8-button modal (panel height `628`, spacing `44`).
  - Science Journal header ([`ScienceCardSystem.js`](src/systems/ScienceCardSystem.js)): `📖 Glossary` / `📖 Sözlük` button, or `← Glossary` / `← Sözlük` when viewing a card opened from Glossary.
- **Reader & Scroll Controls ([`GlossarySystem.js`](src/systems/GlossarySystem.js)):**
  - Alphabetical 5-slot left term list with mouse-wheel and draggable scrollbar thumb.
  - Real DOM `<input data-testid="glossary-search">` aligned dynamically to canvas bounds across `1280×720` and `900×600`, with clear button (`×`) and empty-search screen (`Clear Search`).
  - Masked right-hand reader supporting mouse-wheel scrolling, scrollbar track clicking, draggable thumb, `← All Terms` list reset, `↑↓` / `PgUp-PgDn` / `←→` navigation, and single-layer `Escape` closing.
- **Cascading-ESC Fix:**
  - Browser QA uncovered that pressing `Escape` when Glossary had been opened from Science Journal closed both Glossary and Science Journal in one keystroke because `keydown` opened Science Journal while Phaser's subsequent `keydown-ESC` fired on `MenuScene`. Guarding `_suppressEscUntil` in `MenuScene._onEscKeyDown`, `ScienceCardSystem._keyHandler`, and `GlossarySystem._keyHandler` ensures `Escape` closes strictly one layer at a time (verified live in both focused and unfocused states).
- **Non-interference Guarantees:**
  - Viewing or navigating Related Science Cards never grants card unlocks, does not alter Study Mode (`OFF` by default), never mutates EC, game clock, missions, climate formulas, or `SaveSystem` (`version: 2`).

## 4. Modified and Created Files

- Created [`src/data/glossary.js`](src/data/glossary.js) — 16 bilingual glossary entries.
- Created [`src/systems/GlossarySystem.js`](src/systems/GlossarySystem.js) — Glossary reader, search input syncing, wheel/draggable scrollbars, Science Card round-trip integration.
- Created [`tests/p1_3_glossary.test.js`](tests/p1_3_glossary.test.js) — Automated Node suite for P1-3 (8 tests).
- Updated [`src/data/strings.js`](src/data/strings.js) — Added EN/TR Glossary UI keys.
- Updated [`src/systems/ScienceCardSystem.js`](src/systems/ScienceCardSystem.js) — Added `glossarySystem` linking, `returnToGlossaryTermId`, header `📖 Glossary` / `← Glossary` navigation, and `_suppressEscUntil` guard.
- Updated [`src/scenes/MenuScene.js`](src/scenes/MenuScene.js) — Added Title Screen & In-Game Menu entry points, shared `dataScene` wiring, language restart restoration, and `_suppressEscUntil` guard.
- Updated [`src/scenes/GameScene.js`](src/scenes/GameScene.js) — Instantiated `glossarySystem`, linked with `scienceCardSystem`, added input/camera/ESC/wheel/pointer guards, and wired `applyLanguage()`.
- Updated [`src/systems/EndgameSystem.js`](src/systems/EndgameSystem.js) — Closes open Glossary cleanly on Results Screen display.
- Updated [`index.html`](index.html) — Loaded `glossary.js` and `GlossarySystem.js` with cachebuster `?v=p13`.

## 5. Verification Results

- **Syntax check (`node --check` on all `.js` files in `src/`):** PASS (0 errors).
- **Automated Node Test Suites (all executed after final edit):**
  - `node tests/p1_3_glossary.test.js`: **8/8 PASS** (16 terms, EN/TR `Strings` parity, EN/TR sorting, EN/TR search + Turkish `İ/ı` + empty state, `relatedCards` validity & unlinked terms safety, UI interaction/scrolling/card round-trip/`Escape` single-layer return, live language switching, climate/save/EC/Study Mode invariance).
  - `node tests/p1_2_science_cards.test.js`: **8/8 PASS**.
  - `p1_1_tests.js`: **13/13 PASS**.
  - `p1_1_1_tests.js`: **5/5 PASS**.
  - `p1_1_2_tests.js`: **4/4 PASS**.
- **Live Browser QA (`http://localhost:8080/?cb=p13qa` & `http://localhost:8080/?cb=p13qa2`):**
  - **Console errors:** `0`
  - **Failed network requests:** `0` (`glossary.js?v=p13` and `GlossarySystem.js?v=p13` served `200 OK`)
  - Verified at `1280×720` and `900×600` (Title Screen -> Glossary, alphabetical sort, search `"roof"` & empty `"zzzz"` + `Clear Search`, mouse-wheel list/detail scroll, draggable detail thumb, unlinked `Albedo`/`Cool Roof` vs linked `Green Roof` -> Science Journal -> `← Glossary`, live EN/TR switch + `"iklim"`/`"ısı"` search, HUD 4-button layout invariant, In-Game Menu -> Glossary, Science Journal `📖 Glossary` -> single `Escape` return to Science Journal in both unfocused & focused search states -> second `Escape` to Game Menu, plus Save -> Reload -> Continue).
- **Known Scope / Limitations:**
  - All P1-3 Node tests run against a sandboxed mock Phaser display layer for UI lifecycle verification, paired with live Chromium/Phaser interaction testing via Browser QA for rendered layout, input alignment, and font sizing.
  - Gameplay simulation formulas, carbon/cooling/water weights, event rules, missions, Victory/Defeat/Collapse/Soft-Lock logic, `SaveSystem` schema (`version: 2`), `Study Mode` default (`OFF`), and HUD button count (`4`) were kept strictly unchanged.
