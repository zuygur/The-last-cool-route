# Phase P1-2 Report — Science Cards & Science Journal

**Project:** 42°C: The Last Cool Route (Phaser 3.55.2, Vanilla JS)  
**Scope:** Twelve scientifically grounded, bilingual (EN/TR) Science Cards, deterministic unlock system, OFF-by-default Study Mode, persistent Science Journal UI across Main Menu / In-Game Menu / Climate Dashboard / non-blocking unlock toasts, and automated + live browser verification. Glossary UI (`P1-3`) and accessibility/mobile redesign remain deferred.

---

## 1. Gameplay & Formula Integrity Statement

**Confirmed: Zero gameplay formulas, infrastructure weights, climate calculations, event schedules/penalties, mission requirements, infrastructure costs, HUD button count (strictly 4 top-bar buttons), or approved P0-7B Victory/Defeat/Collapse/Soft-Lock criteria were modified in P1-2.**  
- Save schema version remains **`version: 2`**; legacy v1/v2 saves migrate cleanly with an optional `gameData.scienceProgress: { unlocked: [] }` mirror alongside dedicated `localStorage` persistence (`lastCoolRoute.science.v1`).
- Unlocking Science Cards and enabling Study Mode grant **zero EC, zero mission credit, and zero gameplay advantages**.

---

## 2. All 12 Science Cards & Deterministic Unlock Conditions

All 12 cards are defined in [scienceCards.js](src/data/scienceCards.js) with full English and Turkish parity across all 5 required sections (**1. What It Does**, **2. How It Works**, **3. Scale of Impact**, **4. Limitations & Trade-Offs**, **5. Evidence & Sources**):

| # | Card ID | English Title / Turkish Title | Deterministic Unlock Condition | Key Scientific Clarifications Included |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `urban_trees` | Urban Trees, Shade & Maturation / *Kent Ağaçları, Gölge ve Büyüme Süreci* | Place first `sapling` (2016) | Young sapling vs. mature canopy lag; evapotranspiration; block-scale canopy threshold vs. single tree; drought/species/carbon limits |
| 2 | `green_roofs` | Green Roofs: Thermal & Stormwater Co-Benefits / *Yeşil Çatılar: Isı ve Yağmur Suyu Ortak Faydaları* | Place first `greenRoof` | Roof heat flux & stormwater retention; structural load, upfront cost, Mediterranean irrigation, and saturation limits |
| 3 | `permeable_pavement` | Permeable Pavement & Urban Infiltration / *Geçirgen Zemin ve Kentsel Sızdırma* | Place first `permeablePavement` | Porous stone recharge beds; runoff & surface cooling; clogging/vacuum maintenance, clay-soil, slope, and heavy-truck limits |
| 4 | `rainwater_harvesting` | Rainwater Harvesting & Water Conservation / *Yağmur Suyu Hasadı ve Su Tasarrufu* | Place first `rainCollector` or `waterSaving` | Non-potable cistern storage vs. demand reduction; requires filtration for drinking; depends on seasonal rainfall |
| 5 | `cooling_fountains` | Cooling Fountains & Pedestrian Microclimates / *Serinletici Çeşmeler ve Yaya Mikroiklimleri* | Place first `fountain` or `shadeAwning` | Explicitly states Cooling Fountain is a **water-using evaporative cooling feature—NOT a vegetated rain garden**; `-4` Water Security tradeoff, humidity sensitivity, and micro-scale reach |
| 6 | `solar_roofs` | Rooftop Solar: Clean Power vs. Outdoor Air / *Çatı Güneş Panelleri: Temiz Güç ve Dış Hava Ayrımı* | Place first `solarRoof` | PV electricity & roof-deck shading; explicitly states Solar Roof does **NOT directly cool outdoor ambient urban air** (and dense dark PV can slightly warm daytime near-surface air unless paired with cool/green roofs) |
| 7 | `drought_vegetation` | Drought-Tolerant Rooftop Vegetation / *Kuraklığa Dayanıklı Çatı Bitki Örtüsü* | Place first `droughtGreen` | Low-water sedums/xeriscaping on rooftops; lower irrigation demand vs. weaker evaporative cooling than dense trees or deep green roofs |
| 8 | `bike_lanes` | Bike Lanes & Low-Carbon Mobility / *Bisiklet Yolları ve Düşük Karbonlu Ulaşım* | Place first `bikeLane` | IPCC Avoid-Shift-Improve modal shift; explicitly states **Carbon Footprint is a relative 0–100 educational game score, NOT measured tonnes of CO₂e or an LCA**; safety & extreme-heat limits |
| 9 | `public_transport` | Public Transport, Mobility & Urban Emissions / *Toplu Taşıma, Erişilebilirlik ve Kentsel Emisyonlar* | Place first `busStop` OR complete `meryemHelp` or `denizHelp` | Transit accessibility & mobility equity; depends on ridership, bus electrification, and shaded stops |
| 10 | `urban_heat_island` | Urban Heat Island & Nighttime Heat Retention / *Kentsel Isı Adası ve Gece Isı Tutulumu* | Open Climate Dashboard (or Heat Map) OR encounter `heatwave` warning/resolution | Nighttime heat release from concrete/asphalt; explicitly frames **2016–2026 as a designed Mediterranean heatwave + UHI scenario, NOT +4°C global warming in 10 years** |
| 11 | `stormwater_vs_supply` | Stormwater Retention vs. Water Supply / *Yağmur Suyu Tutma ve Su Arzı Ayrımı* | Encounter `waterCrisis` or `flashFlood` warning/resolution OR complete `hasanHelp` or `zeynepHelp` | Explicitly states **Water Security in the game is a composite urban water-resilience & stormwater-retention index, NOT a pure drinking-water supply measurement**; flash-flood vs. drought mechanisms |
| 12 | `adaptation_equity` | Combined Adaptation, Equity & Limits / *Bütüncül Uyum, Eşitlik ve Tekil Çözümlerin Sınırları* | Complete any resident mission OR travel to `2026` via Time Machine | Mitigation + adaptation synergy, vulnerable populations, 9-neighborhood equity, and why single interventions fail alone |

---

## 3. Source Bibliography (Verified Institutional & Peer-Reviewed URLs)

1. **U.S. Environmental Protection Agency (EPA)** (2024). *Heat Island Reduction Program (Trees, Vegetation, Green Roofs, Cool Pavements)*. https://www.epa.gov/heatislands
2. **U.S. Environmental Protection Agency (EPA)** (2024). *What is Green Infrastructure? (Green Roofs, Permeable Pavements, Rainwater Harvesting, Stormwater)*. https://www.epa.gov/green-infrastructure
3. **Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G.** (2019). *Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer*. PNAS. https://doi.org/10.1073/pnas.1817561116
4. **Bowler, D. E., Buyung-Ali, L., Knight, T. M., & Pullin, A. S.** (2010). *Urban greening to cool towns and cities: A systematic review of the empirical evidence*. Landscape and Urban Planning. https://doi.org/10.1016/j.landurbplan.2010.05.006
5. **United Nations Environment Programme (UNEP)** (2021). *Beating the Heat: A Sustainable Cooling Handbook for Cities*. https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities
6. **UN-Water Task Force on Water Security** (2013). *Water Security and the Global Water Agenda*. https://www.unwater.org/publications/water-security-and-global-water-agenda
7. **Khan, A., Anand, P., Garshasbi, S., Santamouris, M., et al.** (2024). *Rooftop photovoltaic solar panels warm up and cool down cities*. Nature Cities, 1, 780–790. https://doi.org/10.1038/s44284-024-00137-2
8. **IPCC Working Group III (AR6)** (2022). *Chapter 8: Urban Systems and Other Settlements*. https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/
9. **IPCC Working Group III (AR6)** (2022). *Chapter 10: Transport*. https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/
10. **Ali, E., Cramer, W., Carnicer, J., et al. (IPCC AR6 WGII)** (2022). *Cross-Chapter Paper 4: Mediterranean Region*. https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/
11. **Dodman, D., Hayward, B., Pelling, M., et al. (IPCC AR6 WGII)** (2022). *Chapter 6: Cities, Settlements and Key Infrastructure*. https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/
12. **World Meteorological Organization (WMO)** (2024). *Heatwaves & Urban Climate Resources*. https://wmo.int
13. **NOAA / National Integrated Drought Information System (NIDIS)** (2024). *What is Drought?* https://www.drought.gov/what-is-drought
14. **World Health Organization (WHO)** (2024). *Climate Change: Heat and Health (Fact Sheet)*. https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health
15. **NASA Science** (2024). *Climate Change Adaptation and Mitigation*. https://science.nasa.gov/climate-change/mitigation-adaptation/

---

## 4. Architecture & Files Created / Modified

| File | Status | Purpose |
| :--- | :---: | :--- |
| [scienceCards.js](src/data/scienceCards.js) | **New** | Data module containing all 12 bilingual EN/TR Science Cards, unlock rules, 5 sections, and verified source URLs. |
| [ScienceCardSystem.js](src/systems/ScienceCardSystem.js) | **New** | Deterministic unlock evaluator, idempotent `localStorage` persistence (`lastCoolRoute.science.v1`), OFF-by-default Study Mode, non-blocking dismissible unlock toast, and masked scrollable Science Journal modal usable in both `MenuScene` and `GameScene` (mouse wheel, click buttons, `↑↓`, `PgUp/PgDn`, `←→`, `ESC`, live EN/TR switch, clickable source links). |
| [p1_2_science_cards.test.js](tests/p1_2_science_cards.test.js) | **New** | Automated Node test suite verifying all 12 cards, EN/TR parity, 5 sections, trusted URLs, scientific accuracy clauses, deterministic unlocks, idempotency, Study Mode, save/load & legacy v1/v2 migration, and unchanged formulas/HUD. |
| [strings.js](src/data/strings.js) | Modified | Added 24 EN + 24 TR UI strings for Science Journal, Study Mode notices, section headings, and unlock toasts (100% key parity). |
| [SaveSystem.js](src/systems/SaveSystem.js) | Modified | Safely normalizes optional `gameData.scienceProgress.unlocked` during v1/v2 migration without bumping `version: 2`. |
| [MenuScene.js](src/scenes/MenuScene.js) | Modified | Added `🔬 Science Journal` entry button on both Title Screen and In-Game Menu, live EN/TR journal reopen handling, and layered `ESC` close behavior. |
| [ClimateSystem.js](src/systems/ClimateSystem.js) | Modified | Added bottom-right `🔬 Science Journal` button inside Climate Dashboard footer (zero overlap with Heat Map legend) and dashboard-open unlock trigger. |
| [ClimateEventSystem.js](src/systems/ClimateEventSystem.js) | Modified | Triggered non-blocking `scienceCardSystem.evaluateUnlocks()` on event warning and resolution (zero event-logic changes). |
| [EndgameSystem.js](src/systems/EndgameSystem.js) | Modified | Closes open Science Journal/toast cleanly when Results Screen displays. |
| [GameScene.js](src/scenes/GameScene.js) | Modified | Instantiated `scienceCardSystem`, added silent unlock sync on load, non-blocking unlock triggers on placement/mission/2026 travel, `ESC`/wheel/pointer/language wiring. |
| [index.html](index.html) | Modified | Loaded `scienceCards.js` & `ScienceCardSystem.js` and updated cache-busting query string to `?v=p12`. |

---

## 5. Automated & Live Browser Test Results

### 5.1 Static Syntax & Automated Node Suites (`29/29` PASS)
- **JS Syntax Checks (`node --check` on all 16 `src/` files):** **PASS** (0 errors).
- **New P1-2 Suite ([p1_2_science_cards.test.js](tests/p1_2_science_cards.test.js)):** **7/7 PASS** (12 distinct cards, EN/TR parity, 5 sections + verified URLs, scientific accuracy checks, all 12 deterministic unlocks, idempotency, Study Mode OFF default & zero rewards, save/load + era transitions + legacy v1 migration, unchanged baseline formulas & 4-button HUD).
- **P1-1 Suite (`p1_1_tests.js`):** **13/13 PASS** (including all 8 P0-7B balance scenarios, 9 neighborhoods, Hasan/Flash Flood, Collapse, 2016 Soft-Lock).
- **P1-1.1 Suite (`p1_1_1_tests.js`):** **5/5 PASS** (100% Voronoi spatial coverage, eastern overhang, sunrise/sunset continuity, all 6 additional final-review scenarios).
- **P1-1.2 Suite (`p1_1_2_tests.js`):** **4/4 PASS** (full 1,440-minute continuity `<= 0.10°C/min`, exact `42.0°C` 2026 midday plateau, save/load across all 4 transition windows).

### 5.2 Live Browser QA (`http://localhost:8080/?cb=p12qa`, EN & TR, `1280×720` & `900×600`)
- **Console errors:** `0` | **Failed network requests:** `0` (`36/36` HTTP `200`, Phaser 3.55.2 + all 16 `?v=p12` scripts).
- **Title Screen Entry, Study Mode & Live EN/TR Switch:** Opened `🔬 Science Journal` at `0/12 Unlocked` with `Study Mode: OFF`; verified locked `How to Unlock:` instructions, left-column scroll `1-6 / 12` → `7-12 / 12`, Study Mode ON notice banner + full 5-section reading on Cards #5 and #6 with clickable URLs, live EN↔TR switch (`🔬 Bilim Günlüğü`, clean Turkish diacritics), and Study Mode OFF restoring locked state.
- **In-Game HUD, Climate Dashboard, Non-Blocking Toast & Layered ESC:** Confirmed strictly **4 top HUD buttons**; opening Climate Dashboard unlocked Card #10 with non-blocking bottom-left toast while game clock kept advancing (`08:00 → 08:53`); `Heat Map: On` legend had zero overlap with `🔬 Science Journal` button; planting a `sapling` unlocked Card #1 and clicking `Read →` on the toast jumped straight to Card #1; keyboard `ArrowDown`/`PageDown`/`ArrowRight`/`ESC` all worked; from paused `Menu`, first `ESC` closed only Science Journal and second `ESC` resumed gameplay.
- **Save / Reload / Continue Persistence & `900×600` TR Layout:** Saved at `298 EC`, reloaded `?cb=p12qa`, clicked `Continue` → restored gameplay + persisted `3/12 Unlocked` in Science Journal; resized to `900×600` in Turkish (`TR`) and confirmed clean `Bilim Günlüğü` scaling with zero overlap or clipping.

---

## 6. Remaining Limitations / Deferred Scope
- **In-Game Glossary UI (`P1-3`):** Searchable bilingual glossary and inline term cross-links are deferred to Phase P1-3.
- **Accessibility / Mobile Redesign (`P1-4`):** Full mobile/high-contrast accessibility layout remains deferred beyond `1280×720` and `900×600` support.
- **External Source Links in Sandbox:** Clicking source URLs invokes `window.open(url, '_blank', 'noopener,noreferrer')`; in embedded webviews that block popups, users can read the full URL directly in Section 5.
