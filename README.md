# 42°C: The Last Cool Route

An educational 2D urban climate-adaptation and city-planning strategy game built with **Phaser 3.55.2** and **Vanilla JavaScript** (no build system required). Designed initially for students aged ~13–18, players manage a Mediterranean neighborhood across a **2016 → 2026** regional heatwave and urban heat island scenario—investing Eco Credits (EC) in green, water, energy, and mobility infrastructure while supporting six residents and preparing for worsening climate extremes.

**Play Live:** [https://the-last-cool-route.vercel.app/](https://the-last-cool-route.vercel.app/)

---

## Screenshots

| Main Menu | City & Infrastructure Gameplay |
|---|---|
| ![Main Menu](docs/screenshots/main-menu.png) | ![City Gameplay](docs/screenshots/city-gameplay.png) |

| Climate Dashboard & Neighborhood Heat Map | Science Journal (12 Cards & Study Mode) |
|---|---|
| ![Climate Dashboard & Heat Map](docs/screenshots/climate-dashboard-heatmap.png) | ![Science Journal](docs/screenshots/science-journal.png) |

| Scientific Glossary (16 Bilingual Terms) |
|---|
| ![Scientific Glossary](docs/screenshots/scientific-glossary.png) |

---

## Concept, Objective & Core Gameplay Loop

The 2016 (`34°C` structural baseline) to 2026 (`38°C` structural baseline, `42°C` unadapted midday peak) contrast models a designed Mediterranean heatwave and urban heat island scenario rather than global average temperature change over a decade.

1. **Plan in 2016:** Begin Day 1 at `08:00` with `300 EC` and 4 Time Machine charges. Inspect the nine city blocks, talk to residents, and place cooling, water, clean-energy, and active-mobility infrastructure within valid map zones.
2. **Survive Day 1 Climate Events:** Three scheduled crises trigger automatically on the active 2016 clock—**Heatwave** (`11:00`), **Water Crisis** (`14:30`), and **Flash Flood** (`18:00`). Advance forecasts warn you to prepare the right infrastructure; prepared neighborhoods earn grants (`+15 EC`), while partial or unprepared blocks suffer budget penalties (`-10 EC` / `-25 EC`) and cumulative disaster damage (`damageCount`).
3. **Preview & Adapt in 2026:**
   - Visiting 2026 *before* all three Day 1 events resolve opens a read-only **Early 2026 Preview** at `08:00`, showing how your early choices (including saplings maturing into full shade trees) shape the future city while keeping your 2016 clock paused.
   - Once all three events are resolved, entering 2026 unlocks **Recovery Mode** (`1.5×` retrofit pricing for eligible measures; saplings and bus stops remain 2016-only) alongside a collapsible **2026 Readiness Card**.
4. **Finalize 2026 Assessment:** When ready, trigger **Finalize 2026 Assessment** from the Readiness Card to evaluate all six victory criteria:
   - Climate disasters with severe damage: **≤ 1**
   - Resident missions completed: **≥ 3 / 6**
   - Urban Heat Risk: **≤ 60 / 100**
   - Water Security: **≥ 40 / 100**
   - Clean Energy: **≥ 30 / 100**
   - Structural Resident Wellbeing: **≥ 40 / 100**
   - Severe collapse (`damageCount >= 3`, or `damageCount >= 2` with `< 15 EC` and no completable mission) or an unrecoverable 2016 soft-lock ends the run immediately in defeat.

---

## Implemented Systems & Features

- **Interactive First-Run Tutorial:** 10-step guided onboarding (can be toggled ON/OFF on the Title Screen, skipped at any time, or replayed from the In-Game Menu without erasing your city state).
- **11 Urban Planning Infrastructure Measures (`src/scenes/GameScene.js`, `src/data/tasks.js`):**
  - *Sidewalk or Park:* Plant Sapling (`2 EC`, 2016-only — matures into a shade tree in 2026), Add Bus Stop (`15 EC`, 2016-only — integrates with the bus transit route), Cooling Fountain (`10 EC` — localized pedestrian misting, consumes water), Rainwater Collector (`5 EC`).
  - *Sidewalk:* Shade Awning (`10 EC`).
  - *Road Lanes:* Paint Bike Lane (`5 EC`, supports continuous drag-painting and `R` rotation), Permeable Pavement (`5 EC`, `R` rotation).
  - *Building Rooftops:* Rooftop Solar (`10 EC`, `R` rotation), Green Roof Garden (`10 EC`, `R` rotation), Water-Saving Infrastructure (`5 EC`, `R` rotation), Drought-Resistant Greens (`5 EC`, `R` rotation).
- **9 District Blocks & 6 Resident Missions:** Explore Mediterranean Apartments Alpha, Sunrise Central Park, Neighborhood School Campus, Central District Parking Lot, Metropolitan Hospital, Apartment Blocks Beta, Clean Energy Substation, South Community Park, and Cooling Center Haven—plus 4 existing bus stops—and auto-complete missions for **Meryem Nine**, **Elif**, **Deniz**, **Ayşe**, **Hasan**, and **Zeynep** (`+40 EC` once per completed mission).
- **Scientific Urban Climate Model (`src/systems/ClimateSystem.js`):**
  - Continuous 24-hour raised-cosine diurnal cycle (smooth sunrise, midday plateau `12:00–17:00`, and UHI-weighted nighttime cooling) separated from time-independent structural evaluation (`structuralTemp` / `structuralWellbeing`).
  - Complete spatial assignment across all 9 neighborhoods with zero double-counting, distinct pedestrian vs. citywide effects (e.g., Cooling Fountain provides local relief while using water; Rooftop Solar generates clean power without fake outdoor cooling), and a toggleable world-space **Heat Map** with non-color severity labels (`low`, `moderate`, `high`, `critical`).
- **Time Machine & Era Persistence (`src/scenes/GameScene.js`, `src/systems/SaveSystem.js`):** Independent paused/resumed clocks for `2016 Past` and `2026 Present`, `1× / 2× / 4×` speed controls, Time Machine charge packs (`40 EC` when `< 4`), Save Schema v2 with legacy migration, 15-second autosave, and `pagehide` / `beforeunload` / `visibilitychange` persistence.
- **Bilingual Localization (EN / TR) & Accessibility (`src/data/strings.js`):** Instant English and Turkish switching across menus, HUD, tutorials, events, residents, Science Journal, Glossary, and Results Screen; constrained `16:9` layout tested at `1280×720` and `900×600`; single-layer `ESC` modal closing and draggable scrollbars.

---

## Educational Content: Science Journal & Scientific Glossary

- **12 Bilingual Science Cards (`src/data/scienceCards.js`, `src/systems/ScienceCardSystem.js`):**
  1. *Urban Trees, Shade & Maturation*
  2. *Green Roofs: Thermal & Stormwater Co-Benefits*
  3. *Permeable Pavement & Urban Infiltration*
  4. *Rainwater Harvesting & Water Conservation*
  5. *Cooling Fountains & Pedestrian Microclimates*
  6. *Rooftop Solar: Clean Power vs. Outdoor Air*
  7. *Drought-Tolerant Rooftop Vegetation*
  8. *Bike Lanes & Low-Carbon Mobility*
  9. *Public Transit Expansion & Shift*
  10. *Urban Heat Island & Nighttime Heat Retention*
  11. *Stormwater Management vs. Water Supply*
  12. *Climate Adaptation Equity & Resident Vulnerability*

  Each card follows a consistent 5-part format (**What It Does**, **How It Works**, **Scale of Impact**, **Limitations & Trade-Offs**, and **Evidence & Sources**) citing institutional/peer-reviewed literature (US EPA, IPCC AR6, WHO, WMO, UNEP, NASA, NOAA, USGS, UN-Water, UNDRR, and *Nature Cities* / *PNAS*). Cards unlock deterministically during play or can all be read freely via **Study Mode ON** without granting gameplay rewards.

- **16 Bilingual Glossary Terms (`src/data/glossary.js`, `src/systems/GlossarySystem.js`):** Covers *Albedo*, *Biodiversity*, *Carbon Footprint*, *Climate Adaptation*, *Climate Mitigation*, *Climate Resilience*, *Cool Roof*, *Evapotranspiration*, *Green Roof*, *Permeable Pavement*, *Rainwater Harvesting*, *Stormwater Runoff*, *Thermal Mass*, *Urban Canopy*, *Urban Heat Island*, and *Water Security*—alphabetically sorted per active language, live-searchable, cross-linked to related Science Cards, and paired with explicit scope disclaimers (e.g., clarifying that dashboard `0–100` indicators are relative educational scores rather than measured tonnes of CO₂e or formal LCA values).

---

## Controls & How to Play

| Action | Input |
|---|---|
| Pan Map | Click & drag, `WASD`, or `Arrow` keys |
| Inspect Locations / Residents | Left-click buildings, parks, or resident sprites |
| Open Urban Planning | Bottom-right **Urban Planning (+)** button |
| Place Infrastructure | Click a valid highlighted zone (drag along roads for Bike Lanes) |
| Rotate Rotatable Items | `R` key (`90°` increments before placement) |
| Cancel Placement / Close Top Modal | `ESC` (cancels held item first, or closes only the topmost open modal) |
| Game Speed / Pausing | HUD `1x`, `2x`, `4x` buttons; gameplay pauses automatically behind Menus |
| Time Travel / Climate / Events / Menu | Top HUD buttons: **Events**, **Time Machine**, **Climate**, **Menu** |
| Scroll Science Journal & Glossary | Mouse wheel, draggable right-hand scrollbar, `↑ / ↓`, `PgUp / PgDn`, `← / →` (cards) |

---

## Technology Stack

- **Game Engine:** Phaser `3.55.2` (loaded via CDN in `index.html`)
- **Language:** Vanilla JavaScript (ES6+ classes loaded in deterministic order—no bundler or transpiler)
- **Rendering & Storage:** HTML5 `<canvas>` (`1280×720` `FIT` scale mode), CSS3, browser `localStorage`
- **Graphics:** 100% procedural pixel-art and icon textures generated at runtime in `src/assets/graphics.js`

---

## Local Development & Running Tests

No build step or runtime package installation is required—serve the static files over HTTP (opening `index.html` via `file://` may be restricted by browser storage/script policies). **Node.js** is only needed if you want to run the automated test suites.

### 1. Run Locally

```bash
git clone https://github.com/zuygur/The-last-cool-route.git
cd The-last-cool-route
python -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080) in a modern browser (Chrome, Edge, Firefox, or Safari).  
Alternatively, use `npx http-server -p 8080` or VS Code's **Live Server** extension on `index.html`. Append `?debug=1` or `#debug` in the URL for coordinate debug output if needed.

### 2. Run Automated Tests (Node.js)

```bash
node tests/p1_2_science_cards.test.js
node tests/p1_3_glossary.test.js
node tests/p1_4_accessibility.test.js
```

---

## Repository Structure

```text
├── index.html                           # Entry point, CDN Phaser 3.55.2, script order
├── README.md
├── docs/
│   └── screenshots/                     # Real gameplay screenshots captured at 1280×720
├── src/
│   ├── main.js                          # Phaser game configuration and boot
│   ├── assets/
│   │   └── graphics.js                  # Procedural pixel-art texture generator
│   ├── data/
│   │   ├── glossary.js                  # 16 bilingual Glossary terms + cited sources
│   │   ├── scienceCards.js              # 12 bilingual Science Cards + cited sources
│   │   ├── strings.js                   # Full EN / TR localization dictionary
│   │   └── tasks.js                     # Single source of truth for missions & event tasks
│   ├── objects/
│   │   ├── Character.js                 # Resident NPC entities and dialogue/mission hooks
│   │   ├── HUD.js                       # Top bar (era, clock, speed, temp, EC, 4 actions)
│   │   └── Location.js                  # Interactive neighborhood blocks and stops
│   ├── scenes/
│   │   ├── GameScene.js                 # Core simulation loop, placement, UI coordination
│   │   └── MenuScene.js                 # Title Screen, In-Game Menu, Settings, Language
│   └── systems/
│       ├── ClimateEventSystem.js        # Day 1 crises, warnings, consequences, tabs
│       ├── ClimateSystem.js             # 9-zone heat model, diurnal curves, Heat Map, UI
│       ├── EndgameSystem.js             # Readiness Card, Collapse/Soft-Lock, Finalize, Results
│       ├── GlossarySystem.js            # Searchable modal UI and Science Card linking
│       ├── SaveSystem.js                # Schema v2 validation, legacy migration, autosave
│       ├── ScienceCardSystem.js         # Journal UI, deterministic unlocks, Study Mode
│       └── TutorialSystem.js            # 10-step interactive first-run onboarding & replay
├── tests/
│   ├── p1_2_science_cards.test.js       # 8 Science Cards integration checks
│   ├── p1_3_glossary.test.js            # 8 Scientific Glossary checks
│   └── p1_4_accessibility.test.js       # 7 Layout, modal ESC, scrollbar & parity checks
└── P0_* / P1_* / PHASE_*.md             # Architecture, scientific, accessibility & QA reports
```

---

## Verification Status & Known Limitations

As documented in [P1_5_FINAL_VALIDATION_REPORT.md](P1_5_FINAL_VALIDATION_REPORT.md):
- **Automated Checks:** `21/21` JavaScript files pass `node --check`, and `23/23` committed regression assertions in `tests/` (`8` Science Cards, `8` Glossary, `7` Accessibility/Layout) plus `26` phase-specific verification checks pass after the final P1-5 edits.
- **Browser QA:** Verified at `1280×720` and `900×600` in both English and Turkish with zero console errors and zero failed local requests.
- **Known Limitations:**
  - Because UI controls render inside Phaser's `<canvas>`, native DOM focus outlines and ARIA screen-reader announcements are not present without a separate DOM overlay (`DEFERRED` architectural boundary).
  - Empirical classroom learning-effectiveness trials with students aged 13–18 have not yet been conducted (`NOT TESTED`); scientific accuracy, source attribution, and clarity for ages 13–18 were validated through code and source review.
  - Some publisher/UN links (`doi.org` PNAS, `unwater.org`, `ipcc.ch`) block automated non-browser HTTP bots (`403 Forbidden`) while remaining valid pages for standard browsers.

---

## Credits & License

Created as a 2026 climate-education hackathon and urban-resilience simulation project (**42°C: The Last Cool Route**). No dedicated audio assets are included in this build; all visuals are generated programmatically with Phaser 3.
