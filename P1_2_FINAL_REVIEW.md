# P1-2 Final Review — Source Precision & Unlock Semantics

**Project:** 42°C: The Last Cool Route (Phaser 3.55.2, Vanilla JS)  
**Scope:** Narrow review and correction of P1-2 source precision (URLs, direct pages, accurate publication dates), `cooling_fountains` unlock criteria, and clean separation between global educational reading history and per-run discovery progression. Zero gameplay formulas, infrastructure weights, costs, mission requirements, event penalties, save schema version (`version: 2`), or approved P0-7B Victory criteria were altered.

---

## 1. Source Verification Table (All 12 Science Cards)

All 12 cards were inspected individually across `en` and `tr`. Living agency web pages without a fixed single-report publication year now omit the year instead of guessing `'2024'`, and all confirmed 404 or generic homepage links were replaced with verified direct institutional or peer-reviewed URLs:

| # | Card ID | Sources & Direct URLs | HTTP / Access Check | Year Label |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `urban_trees` | 1. U.S. EPA — *Using Trees and Vegetation to Reduce Heat Islands* (`https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands`)<br>2. U.S. EPA — *Soak Up the Rain: Trees Help Reduce Runoff* (`https://www.epa.gov/soakuptherain/soak-rain-trees-help-reduce-runoff`)<br>3. Ziter et al. (*PNAS*) (`https://doi.org/10.1073/pnas.1817561116`)<br>4. Bowler et al. (*Landscape & Urban Planning*) (`https://doi.org/10.1016/j.landurbplan.2010.05.006`) | EPA pages HTTP `200`; Elsevier DOI HTTP `200` (redirect); PNAS DOI bot-403 in `urllib` (standard Crossref/PNAS DOI) | Omitted on living EPA pages; **`2019`**, **`2010`** on papers |
| 2 | `green_roofs` | 1. U.S. EPA — *Using Green Roofs to Reduce Heat Islands* (`https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands`)<br>2. U.S. EPA — *Soak Up the Rain: Green Roofs* (`https://www.epa.gov/soakuptherain/soak-rain-green-roofs`)<br>3. UNEP — *Beating the Heat: A Sustainable Cooling Handbook for Cities* (`https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities`) | EPA pages HTTP `200`; UNEP bot-403 in `urllib` (confirmed via COP26/UNEP search) | Omitted on living EPA pages; **`2021`** on UNEP handbook |
| 3 | `permeable_pavement` | 1. U.S. EPA — *Soak Up the Rain: Permeable Pavement* (`https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement`)<br>2. U.S. EPA — *Using Cool Pavements to Reduce Heat Islands* (`https://www.epa.gov/heatislands/using-cool-pavements-reduce-heat-islands`) | Both HTTP `200` | Omitted on living EPA pages |
| 4 | `rainwater_harvesting` | 1. U.S. EPA — *What You Can Do to Soak Up the Rain* (`https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain`)<br>2. U.S. EPA WaterSense — *Statistics and Facts* (`https://www.epa.gov/watersense/statistics-and-facts`)<br>3. UN-Water — *Water Security and the Global Water Agenda* (`https://www.unwater.org/publications/water-security-and-global-water-agenda`) | EPA pages HTTP `200`; UN-Water bot-403 in `urllib` | Omitted on living EPA pages; **`2013`** on UN-Water brief |
| 5 | `cooling_fountains` | 1. UNEP — *Beating the Heat: A Sustainable Cooling Handbook for Cities* (`https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities`)<br>2. U.S. EPA — *Green Infrastructure: Reduce Urban Heat Islands* (`https://www.epa.gov/green-infrastructure/reduce-heat-islands`)<br>3. U.S. EPA — *Soak Up the Rain: Rain Gardens* (`https://www.epa.gov/soakuptherain/soak-rain-rain-gardens`) | EPA pages HTTP `200` | **`2021`** on UNEP handbook; omitted on living EPA pages |
| 6 | `solar_roofs` | 1. Khan, Santamouris et al. (*Nature Cities*, 1, 780–790) (`https://doi.org/10.1038/s44284-024-00137-2`)<br>2. IPCC AR6 WGIII — *Chapter 8: Urban Systems and Other Settlements* (`https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/`) | Nature DOI HTTP `200`; IPCC bot-403 in `urllib` | **`2024`**, **`2022`** |
| 7 | `drought_vegetation` | 1. U.S. EPA WaterSense — *Outdoors* (`https://www.epa.gov/watersense/outdoors`)<br>2. U.S. EPA — *Using Green Roofs to Reduce Heat Islands* (`https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands`)<br>3. NOAA / NIDIS — *What is Drought?* (`https://www.drought.gov/what-is-drought`) | All 3 HTTP `200` | Omitted on living EPA & NIDIS pages |
| 8 | `bike_lanes` | 1. IPCC AR6 WGIII — *Chapter 10: Transport* (`https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/`)<br>2. U.S. EPA — *Transportation, Air Pollution, and Climate Change* (`https://www.epa.gov/transportation-air-pollution-and-climate-change`) | EPA HTTP `200`; IPCC bot-403 in `urllib` | **`2022`** on IPCC; omitted on living EPA page |
| 9 | `public_transport` | 1. IPCC AR6 WGIII — *Chapter 10: Transport* (`https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/`)<br>2. U.S. EPA — *Greenhouse Gas Emissions from a Typical Passenger Vehicle* (`https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle`)<br>3. IPCC AR6 WGII — *Chapter 6: Cities, Settlements and Key Infrastructure* (`https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/`) | EPA HTTP `200`; IPCC bot-403 in `urllib` | **`2022`** on IPCC; omitted on living EPA page |
| 10 | `urban_heat_island` | 1. IPCC AR6 WGII — *CCP4: Mediterranean Region* (`https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/`)<br>2. IPCC AR6 WGII — *Chapter 6* (`https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/`)<br>3. WMO — *Extreme Heat* (`https://wmo.int/themes/extreme-heat`) | WMO HTTP `200`; IPCC bot-403 in `urllib` | **`2022`** on IPCC; omitted on WMO topic page |
| 11 | `stormwater_vs_supply` | 1. UN-Water — *Water Security and the Global Water Agenda* (`https://www.unwater.org/publications/water-security-and-global-water-agenda`)<br>2. U.S. EPA — *Green Infrastructure: Mitigate Flooding* (`https://www.epa.gov/green-infrastructure/mitigate-flooding`)<br>3. NOAA NWS — *Flood Safety Tips and Resources* (`https://www.weather.gov/safety/flood`)<br>4. NOAA / NIDIS — *What is Drought?* (`https://www.drought.gov/what-is-drought`) | EPA, NWS, and NIDIS all HTTP `200`; UN-Water bot-403 in `urllib` | **`2013`** on UN-Water; omitted on living EPA/NOAA pages |
| 12 | `adaptation_equity` | 1. WHO — *Heat and health (Fact Sheet)* (`https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health`)<br>2. IPCC AR6 WGII — *Chapter 6* (`https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/`)<br>3. NASA Science — *Mitigation and Adaptation* (`https://science.nasa.gov/climate-change/adaptation-mitigation/`) | WHO & NASA both HTTP `200`; IPCC bot-403 in `urllib` | Omitted on living WHO/NASA pages; **`2022`** on IPCC Ch. 6 |

### 1.1 Replaced / Corrected URLs
- **Replaced broken 404 NASA URL:** `https://science.nasa.gov/climate-change/mitigation-adaptation/` (HTTP 404) → **`https://science.nasa.gov/climate-change/adaptation-mitigation/`** (HTTP `200`, Card #12).
- **Replaced generic homepages with direct topic pages:**
  - `https://www.epa.gov/heatislands` → `https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands` (Card #1), `.../using-green-roofs-reduce-heat-islands` (Cards #2, #7), `.../using-cool-pavements-reduce-heat-islands` (Card #3), `https://www.epa.gov/green-infrastructure/reduce-heat-islands` (Card #5).
  - `https://www.epa.gov/green-infrastructure` → `https://www.epa.gov/soakuptherain/soak-rain-trees-help-reduce-runoff` (Card #1), `.../soak-rain-green-roofs` (Card #2), `.../soak-rain-permeable-pavement` (Card #3), `.../what-you-can-do-soak-rain` (Card #4), `.../soak-rain-rain-gardens` (Card #5), `https://www.epa.gov/watersense/outdoors` & `.../statistics-and-facts` (Cards #4, #7), `https://www.epa.gov/green-infrastructure/mitigate-flooding` + `https://www.weather.gov/safety/flood` (Card #11).
  - `https://wmo.int` → **`https://wmo.int/themes/extreme-heat`** (HTTP `200`, Card #10).
- **Card-specific transport citations added (replacing shared IPCC Ch. 8 on transport cards):** Added EPA `https://www.epa.gov/transportation-air-pollution-and-climate-change` (Card #8) and `https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle` (Card #9).

---

## 2. Cooling Fountains Unlock Condition

- Changed `cooling_fountains` in [scienceCards.js](src/data/scienceCards.js) from `itemIds: ['fountain', 'shadeAwning']` to **`itemIds: ['fountain']`**.
- Updated EN/TR `unlockHint` to explicitly require placing a **Cooling Fountain** (`Serinletici Çeşme`), and clarified how evaporative fountains differ from waterless **Shade Awnings** and from vegetated **Rain Gardens** without altering any gameplay effect.

---

## 3. Exact New Game vs. Persistent Learning Behavior

Two stores work cleanly without altering save schema (`version: 2`):
1. **`lastCoolRoute.science.v1` (Global Educational Reading Library & Study Mode Preference):**
   - Stores `{ unlocked: [...], studyMode: boolean, updatedAt }`.
   - **Never wiped by starting a New Game:** previously unlocked cards remain readable across runs (`📚 Learned` / `📚 Öğrenildi` badge with `"Readable from earlier run — not yet triggered in this run"`).
   - **Study Mode preference** (`false` by default) persists explicitly across Title Screen, New Game, Continue, and Reloads, granting educational reading access without mutating `unlocked` counts or gameplay rewards.
2. **`gameData.scienceProgress.unlocked` (Current-Run Discovery Progression inside `lastCoolRoute.save.v1`):**
   - Starts at **`[]` (`0/12 Run`)** on every **New Game** (`GameScene.init({ loadSaved: false })`).
   - Old-run global cards are **never** copied downward into a new run's `scienceProgress.unlocked` (merges run discoveries upward into `lastCoolRoute.science.v1` only).
   - `evaluateUnlocks()` checks `isUnlockedInRun(card.id)` when an active run exists, so previously read cards only count toward `Run` discovery once earned in that playthrough.
   - `MenuScene` passes `{ dataScene: this.scene.get('GameScene') }` when opened from an active game (`fromGame: true`), ensuring both `Climate Dashboard -> Science Journal` and `Game Menu -> Science Journal` display identical **`X/12 Run • Y/12 Library`** progression and run badges (`✓ Unlocked` vs. `📚 Learned` vs. `🔒 Locked`).

---

## 4. Modified Files

| File | Summary of P1-2.1 Review Edits |
| :--- | :--- |
| [scienceCards.js](src/data/scienceCards.js) | Upgraded all URLs to verified direct pages, fixed 404 NASA URL (`adaptation-mitigation/`), omitted publication years on undated living agency web pages, and changed `cooling_fountains` unlock rule strictly to `['fountain']`. |
| [ScienceCardSystem.js](src/systems/ScienceCardSystem.js) | Added `dataScene` support for In-Game `MenuScene`, strictly separated `isUnlockedInRun` (`gameData.scienceProgress`) from `isUnlockedGlobally` (`lastCoolRoute.science.v1`), removed downward overwrite of new-run progress, and added distinct `Run • Library` / `✓ Unlocked` / `📚 Learned` / `📖 Study` / `🔒 Locked` states. |
| [MenuScene.js](src/scenes/MenuScene.js) | Passed `{ dataScene: activeRunScene }` to `ScienceCardSystem` when opened from In-Game Menu. |
| [GameScene.js](src/scenes/GameScene.js) | Added explicit `scienceProgress: { unlocked: [] }` default on `GameScene.init()`. |
| [strings.js](src/data/strings.js) | Added EN/TR localization keys for `Run • Library` (`Tur • Arşiv`), `📚 Learned` (`📚 Öğrenildi`), and prior-run notice banner with 100% EN/TR key parity. |
| [index.html](index.html) | Bumped cache-busting query string `?v=p12` → `?v=p122`. |
| [p1_2_science_cards.test.js](tests/p1_2_science_cards.test.js) | Added assertions for `fountain`-only Card #5 unlock, New Game global-library vs. per-run isolation, In-Game `MenuScene` `dataScene` proxy, and `weather.gov` domain allowlist. |

---

## 5. Automated & Browser Regression Test Results

### 5.1 Automated Node Suites (`30/30` PASS)
- **JS Syntax Checks (`node --check` on all 16 `src/` files):** **PASS** (0 errors).
- **P1-2 Suite ([p1_2_science_cards.test.js](tests/p1_2_science_cards.test.js)):** **8/8 PASS** (12 cards, EN/TR parity, verified URLs, scientific accuracy, deterministic unlocks including `shadeAwning` NOT unlocking Card #5, New Game vs. global reading isolation + `MenuScene` `dataScene` proxy, idempotency, Study Mode OFF default, SaveSystem v2/v1 migration, unchanged gameplay baselines & 4-button HUD).
- **P1-1 (`p1_1_tests.js`):** **13/13 PASS** (including all 8 P0-7B scenarios).
- **P1-1.1 (`p1_1_1_tests.js`):** **5/5 PASS** (including 100% Voronoi coverage & all 6 additional balance scenarios).
- **P1-1.2 (`p1_1_2_tests.js`):** **4/4 PASS** (full 1,440-minute continuity `<= 0.10°C/min`).

### 5.2 Live Browser QA (`http://localhost:8080/?cb=p122qa`, 1280×720, EN & TR)
- **Console errors:** `0` | **Failed network requests:** `0` (`50/50` requests succeeded across reload).
- **Run 1 Save & Continue:** Planting `Plant Sapling` (`2 EC`) + Save + Reload + `Continue` restored `298 EC` cleanly and `⚙️ Menu -> 🔬 Science Journal` displayed `1/12 Run • 6/12 Library` with Card #1 `✓ Unlocked`.
- **Fresh New Game Isolation (`⚙️ Menu -> 🔬 Science Journal`):** After clicking `Start Game` (`300 EC`), opening Science Journal immediately showed **`0/12 Run • 6/12 Library`**, Card #1 readable via `📚 Learned` (`"Readable from earlier run — not yet triggered in this run"`), and Card #2 `🔒 Locked`.
- **Cooling Fountain Unlock Rule:** Placing `Shade Awning` left Card #5 `🔒 Locked` (`"Place your first Cooling Fountain on a sidewalk or in a park."`); placing `Cooling Fountain` immediately unlocked Card #5 with updated EPA URLs.
- **Card #12 URL, Study Mode & Turkish Switch:** Confirmed Card #12 NASA URL (`https://science.nasa.gov/climate-change/adaptation-mitigation/`), Study Mode ON/OFF toggle, and clean Turkish rendering (`Bilim Günlüğü (0/12 Tur • 6/12 Arşiv)`, `📚 Öğrenildi`, `ESC` close back to gameplay).
