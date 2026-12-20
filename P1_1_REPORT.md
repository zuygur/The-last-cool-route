# Phase P1-1 Report — Scientific Simulation Corrections

**Project:** 42°C: The Last Cool Route (Phaser 3.55.2, Vanilla JS)  
**Scope:** Approved Tier 1 (`P1-S1`–`P1-S5`) and Tier 2 (`P1-O1`, `P1-O2`) scientific simulation corrections with full EN/TR localization parity, zero new infrastructure items, and strict preservation of approved P0-7B Victory/Defeat/Collapse/Soft-Lock criteria (`P1-O3`, Science Cards, and Glossary deferred to later P1 phases).

---

## 1. Exact Formulas: Before vs. After

### 1.1 Neighborhood Coverage & Local Heat (`ClimateSystem.js`)

| Component | Before (P0-7B) | After (P1-1) |
| :--- | :--- | :--- |
| **Neighborhood Grid** | 6 zones (`y = 420, 820`); Southern row (`y = 1220`: Clean Energy Substation, South Park, Cooling Center) omitted | **9 zones** via canonical `getNeighborhoodDefinitions()`: Row 1 (`72, 42, 64`), Row 2 (`78, 58, 70`), Row 3 (`74, 46, 68`); baseline mean preserved (`63.56 → 64` in 2016, `72` in 2026) |
| **Zone Assignment** | Overlapping circular radius `near(x, y, 360)` (border items double/quadruple-counted across adjacent zones!) | **Single nearest-zone Voronoi assignment** (`maxCatchmentRadius = 480px`) in `computeUrbanHeatProfile()` — each structure belongs to **at most one** neighborhood (zero double-counting in `localHeat`, `urbanHeat`, and `climateEquity`) |
| **Local Cooling Weights (`localHeat`)** | `sapling: 9` (same in 2016 & 2026!), `shadeAwning: 8`, `greenRoof: 10`, `fountain: 11`, `solarRoof: 3`, `busStop: 2`, `droughtGreen: 0`, `permeablePavement: 0` | `sapling`: **`4` (2016) / `14` (2026)**, `greenRoof: 14`, `shadeAwning: 10`, `fountain: 6`, `droughtGreen: 6`, `permeablePavement: 5`, `solarRoof: 0`, `busStop: 0` |
| **Urban Heat Risk (`urbanHeat`)** | `clamp(mean(localHeat_6) + (is2016 ? 0 : 8) + heatDelta)` | `clamp(mean(localHeat_9) + (is2016 ? 0 : 8) + heatDelta)` |
| **Climate Equity (`climateEquity`)** | `clamp(12 + coveredAreas_6 * 10 + completedMissions * 5)` (border items counted multiple zones) | `clamp(12 + Math.round((coveredAreas_9 / 9) * 60) + completedMissions * 5)` (max coverage stays `60`; southern row now contributes) |
| **Heat Map Rendering** | 6 zone rectangles; numeric score labels at `depth: 50` occluded behind `Location` building sprites (`depth: 100`) | All **9 zone rectangles** (`depth: 50`) + dedicated `heatMapLabelsOverlay` (`depth: 260`, `y = area.y - 122`) displaying all 9 `Heat risk XX/100` badges cleanly above buildings |

### 1.2 Citywide Ambient Temperature & Diurnal Cycle (`ClimateSystem.js`)

| Component | Before (P0-7B) | After (P1-1) |
| :--- | :--- | :--- |
| **Scenario Baselines** | `2016 = 34°C`, `2026 = 38°C` (no explicit scenario framing) | `2016 = 34°C`, `2026 = 38°C` (`42°C` midday peak preserved) + explicit EN/TR framing as a designed **Mediterranean heatwave + UHI scenario** (not +4°C global warming in 10 yrs) |
| **Citywide `rawInfra` Cooling** | `sapling*(0.15 / 0.50) + shadeAwning*0.35 + greenRoof*0.45 + fountain*0.45 + permeablePavement*0.15 + droughtGreen*0.20 + solarRoof*0.15`, cap `8.0°C` | `sapling*(0.10 / 0.45) + shadeAwning*0.10 + greenRoof*0.45 + fountain*0.10 + permeablePavement*0.15 + droughtGreen*0.20` (`solarRoof = 0.00`), cap `8.0°C` |
| **Midday `diurnal` (`12:00–17:00`)** | `+4.0°C` | `+4.0°C` (unchanged; preserves `42.0°C` unadapted 2026 peak) |
| **Nighttime `diurnal` (`hour < 6 \|\| hour > 21`)** | Fixed `-5.0°C` regardless of concrete/UHI | **UHI-dependent nocturnal cooling:** `uhiFactor = (clamp(urbanHeat, 35, 75) - 35) / 40`, `diurnal = round1(-5.5 + uhiFactor * 3.5)` → `-2.0°C` at `urbanHeat >= 75` to `-5.5°C` at `urbanHeat <= 35` |
| **Structural Temp (Victory/Readiness)** | `max(24, base - infra + crisis)` (omits `diurnal`) | `max(24, base - infra + crisis)` (unchanged; zero Victory sensitivity to time of day) |

### 1.3 Water Security, Clean Energy, Carbon Footprint & Wellbeing (`ClimateSystem.js`)

| Indicator | Before (P0-7B) | After (P1-1) |
| :--- | :--- | :--- |
| **`waterSecurity`** | `clamp(15 + fountain*10 + permeable*12 + rainCollector*18 + waterSaving*14 + droughtGreen*8 + waterDelta)` | `clamp(15 - fountain*4 + permeable*12 + rainCollector*18 + waterSaving*14 + droughtGreen*8 + greenRoof*5 + (is2016 ? 0 : sapling*2) + waterDelta)` |
| **`cleanEnergy`** | `clamp(10 + solarRoof*22 + greenRoof*8 + bikeLane*3 + (busStops > 0 ? 8 : 0))` | Unchanged (preserves `18` baseline and `1 solarRoof → 40 >= 30` Victory calibration) |
| **`carbonFootprint`** | `clamp(100 - (sapling*5 + busStops*4 + bikeLane*6 + solarRoof*14 + greenRoof*6))` | `clamp(100 - (sapling*(is2016 ? 1 : 2) + busStops*6 + bikeLane*7 + solarRoof*16 + greenRoof*6 + droughtGreen*2))` |
| **`wellbeing` / `structuralWellbeing`** | `clamp(100 - max(0, temp - 26)*4.2 - urbanHeat*0.25 + completedMissions*4 + wellbeingDelta)` | Unchanged formula (responds accurately to P1-1 `temp`, `structuralTemp`, and `urbanHeat`) |

### 1.4 Hasan Flood Mission & Flash Flood Preparedness (`tasks.js`, `ClimateEventSystem.js`, `EndgameSystem.js`)

| System | Before (P0-7B) | After (P1-1) |
| :--- | :--- | :--- |
| **`hasanHelp` Objective 1** | `hasan_fountain`: `fountain` within `|x-500|<400, |y-820|<400` (`10 EC`, mislabeled "Rain Garden") | `hasan_greenRoof`: `greenRoof` on an adjacent building rooftop (`|x-500|<=750 && |y-820|<=520`: Apartments Alpha, Hospital, or Substation; same `10 EC` in 2016, `15 EC` in 2026, 2026-eligible) |
| **`flashFlood` Preparedness** | `floodUnits = permCount + countType('fountain') + countType('rainCollector')` | `floodUnits = permCount + countType('greenRoof') + countType('rainCollector')` (fountain removed from flood mitigation; retained in `heatwave` local cooling units) |
| **Cooling Fountain Role** | Falsely labeled "acts like a rain garden"; gave `+10` water security & flood credit | Kept as **Cooling Fountain** (`Serinletici Çeşme`): local pedestrian evaporative oasis (`-6` localHeat, `-0.10°C` citywide), **consumes water (`-4` waterSecurity)**, explicitly distinguished from vegetated rain gardens & green roofs |
| **`droughtGreen` Placement** | `allowedZone: 'building'` (ambiguous neighborhood wording) | Kept `allowedZone: 'building'`; EN/TR copy clarified as low-water **rooftop vegetation** |
| **Dead `coolEffect` Metadata** | Unused conflicting `coolEffect` fields on 7 items in `GameScene.js` | Removed completely from `GameScene.js` |

---

## 2. Scientific Justification & Citations

1. **Cooling Fountain vs. Vegetated Stormwater Infrastructure (`P1-S1`):** Misting fountains cool only immediate pedestrian microclimates via evaporation while consuming municipal water (a drought tradeoff), whereas vegetated green roofs, permeable pavement, and rain gardens retain and infiltrate storm runoff without potable water draw — U.S. EPA *Green Infrastructure Portal* (https://www.epa.gov/green-infrastructure) & UNEP *Beating the Heat* (2021, https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities).
2. **Rooftop Solar & Ambient Urban Air (`P1-S2`):** Rooftop PV generates clean electricity and shades building roof decks (cutting indoor AC loads), but low-albedo silicon panels do not cool daytime ambient urban air and can slightly warm it at high saturation unless paired with vegetated roofs — Khan, Anand, Garshasbi, Santamouris et al., *Nature Cities* 1, 780–790 (2024, https://doi.org/10.1038/s44284-024-00137-2); IPCC AR6 WGIII Ch. 8 (2022, https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/).
3. **Complete District Heat Mapping & Zero Spatial Double-Counting (`P1-S3`):** Equitable urban heat resilience requires monitoring all vulnerable neighborhoods without distorting district averages — IPCC AR6 WGII Ch. 6 (Dodman et al., 2022, https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/); WHO *Climate Change: Heat and Health* (2024, https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health).
4. **Era-Aware Canopy Growth & Local vs. Citywide Cooling Separation (`P1-S4`):** Street trees require years to develop shade canopies, and local shade structures (`shadeAwning`) sharply lower local radiant/surface temperatures (11–25°C) without driving large citywide ambient air-temperature drops — U.S. EPA *Heat Island Reduction Program* (https://www.epa.gov/heatislands); Ziter et al., *PNAS* (2019, https://doi.org/10.1073/pnas.1817561116); Bowler et al., *Landscape and Urban Planning* (2010, https://doi.org/10.1016/j.landurbplan.2010.05.006).
5. **Mediterranean Heatwave & UHI Scenario Framing (`P1-S5`):** Mediterranean mean warming is ~1.5°C above pre-industrial levels (not +4°C per decade), while severe heatwaves compounded by UHI (+5–8°C above rural areas) push cities to 38–42°C — IPCC AR6 WGII CCP4 *Mediterranean Region* (Ali et al., 2022, https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/); WMO (https://wmo.int).
6. **UHI-Dependent Nighttime Cooling (`P1-O1`):** Urban heat islands peak at night as concrete/asphalt re-radiates stored heat, preventing nocturnal recovery during heatwaves — IPCC AR6 WGII Ch. 6 (2022); WMO/WHO; Ziter et al. (2019).
7. **Stormwater Co-Benefits & Refined Carbon Attribution (`P1-O2`):** Green roofs and mature urban trees intercept rainfall and slow runoff (U.S. EPA Green Infrastructure), while urban emissions reductions are led by clean electricity (`solarRoof`) and transit/cycling modal shifts (`busStop`, `bikeLane`) rather than single street trees — IPCC AR6 WGIII Ch. 8 & Ch. 10 (2022, https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/).

---

## 3. Changed Files & Functions

| File | Modified Functions / Sections | Summary of Changes |
| :--- | :--- | :--- |
| [ClimateSystem.js](src/systems/ClimateSystem.js) | `getNeighborhoodDefinitions()`, `computeUrbanHeatProfile()`, `getTemperatureBreakdown()`, `computeBaseTemperature()`, `toggleHeatMap()`, `updateHeatMap()`, `refreshDashboard()` | 9-neighborhood Voronoi heat profile (zero double-counting), era-aware local & citywide cooling, `solarRoof` ambient cooling removed, `fountain` water draw (`-4`) & reduced cooling, UHI-dependent nighttime `diurnal`, `greenRoof` (`+5`) & mature `sapling` (`+2`) stormwater, refined `carbonFootprint`, 9-zone Heat Map with above-building `heatMapLabelsOverlay`. |
| [tasks.js](src/data/tasks.js) | `TaskRegistry.missionMap.hasanHelp[0]` | Replaced `hasan_fountain` with `hasan_greenRoof` (`greenRoof` on adjacent building rooftops: Apartments Alpha, Hospital, or Substation). |
| [ClimateEventSystem.js](src/systems/ClimateEventSystem.js) | `evaluatePreparedness('flashFlood')` | Replaced `countType('fountain')` with `countType('greenRoof')` in `floodUnits`. |
| [EndgameSystem.js](src/systems/EndgameSystem.js) | `computePureEraBuildCost('hasanHelp', is2016)` | Aligned `hasanHelp` affordability/Collapse cost check with `hasan_greenRoof` + `permeablePavement` + `rainCollector` (`20 EC` in 2016, `31 EC` in 2026). |
| [GameScene.js](src/scenes/GameScene.js) | `create()`, `createUrbanPlanningMenu()`, `renderUrbanPlanningCards()` | Initialized `heatMapLabelsOverlay`, removed dead `coolEffect` metadata from all 7 items, tightened card description wrap (`146px`, `10px`) for clean TR spacing beside `Yerleştir 🎯`. |
| [strings.js](src/data/strings.js) | `data.en`, `data.tr` | Updated EN & TR item descriptions, Hasan mission & Flash Flood guidance (clearly distinguishing misting fountains from rain gardens/green roofs), `droughtGreen` rooftop framing, and `2016 → 2026` heatwave + UHI scenario copy with 100% key parity. |
| [index.html](index.html) | Script tags | Bumped cache-bust query strings `?v=p07p6` → `?v=p11`. |

---

## 4. Expected Gameplay Impact & Balance Comparison

### 4.1 Empty-City Baselines (Before vs. After)

| Time & Era | Old (`temp / diu / heat / water / ce / carb / eq / wb`) | New (`temp / diu / heat / water / ce / carb / eq / wb`) | Notes |
| :--- | :--- | :--- | :--- |
| **2016 08:00** | `34.0 / 0.0 / 64 / 15 / 18 / 96 / 12 / 50` | `34.0 / 0.0 / 64 / 15 / 18 / 94 / 12 / 50` | Exact parity (base bus stop carbon `-6` vs `-4`) |
| **2016 14:00** | `38.0 / +4.0 / 64 / 15 / 18 / 96 / 12 / 34` | `38.0 / +4.0 / 64 / 15 / 18 / 94 / 12 / 34` | Exact daytime peak parity |
| **2016 23:00** | `29.0 / -5.0 / 64 / 15 / 18 / 96 / 12 / 71` | `31.0 / -3.0 / 64 / 15 / 18 / 94 / 12 / 63` | UHI traps nighttime heat (`-3.0°C` vs `-5.0°C`) |
| **2026 08:00** | `38.0 / 0.0 / 72 / 15 / 18 / 96 / 12 / 32` | `38.0 / 0.0 / 72 / 15 / 18 / 94 / 12 / 32` | Exact structural baseline parity |
| **2026 14:00** | `42.0 / +4.0 / 72 / 15 / 18 / 96 / 12 / 15` | `42.0 / +4.0 / 72 / 15 / 18 / 94 / 12 / 15` | Preserves iconic **42.0°C** midday heatwave peak |
| **2026 23:00** | `33.0 / -5.0 / 72 / 15 / 18 / 96 / 12 / 53` | `35.7 / -2.3 / 72 / 15 / 18 / 94 / 12 / 41` | High-UHI 2026 city stays dangerously warm at night |

### 4.2 Deterministic 8-Scenario P0-7B Balance Comparison (2026 Finalization, `08:00`)

All 6 approved P0-7B Victory criteria (`damageCount <= 1`, `completedMissions >= 3`, `urbanHeat <= 60`, `waterSecurity >= 40`, `cleanEnergy >= 30`, `structuralWellbeing >= 40`) remain **100% valid and unchanged**, with **8/8 identical Victory/Defeat outcomes**:

| Scenario | Old (`sTemp / Heat / Water / CE / Carb / Eq / sWb`) | New (`sTemp / Heat / Water / CE / Carb / Eq / sWb`) | Outcome (Old → New) |
| :--- | :--- | :--- | :---: |
| **1. Zero-Action City** | `40.0 / 84 / 0 / 18 / 96 / 12 / 0` | `40.0 / 84 / 0 / 18 / 94 / 12 / 0` | Defeat → **Defeat** (`Collapse`) |
| **2. Neglected Cooling** | `39.0 / 82❌ / 100 / 52 / 58 / 57 / 37❌` | `39.2 / 81❌ / 100 / 60 / 42 / 54 / 36❌` | Defeat → **Defeat** |
| **3. Playtest Run As-Is** | `35.1 / 52 / 87 / 18❌ / 86 / 52 / 49` | `36.0 / 59 / 72 / 26❌ / 84 / 32 / 43` | Defeat → **Defeat** (`CE` & `0/3` missions) |
| **4. One-Missed-Event Recovery (2026)** | `34.8 / 52 / 100 / 40 / 72 / 77 / 62` | `35.9 / 58 / 100 / 48 / 66 / 54 / 56` | Victory → **Victory (6/6)** |
| **5. Solar-Only Patch (2/3 missions)** | `35.0 / 52 / 87 / 40 / 72 / 72 / 57` | `36.0 / 59 / 72 / 48 / 68 / 49 / 51` | Defeat → **Defeat** (`5/6`, `2/3` missions) |
| **6. Balanced All-Prepared Run** | `34.7 / 57 / 100 / 40 / 62 / 77 / 79` | `35.3 / 57 / 100 / 48 / 62 / 67 / 77` | Victory → **Victory (6/6)** |
| **7. Two Missed Events** | `35.5 / 59 / 0❌ / 52 / 34 / 67 / 37❌` | `36.1 / 60 / 0❌ / 52 / 36 / 47 / 35❌` | Defeat → **Defeat** (`Water`, `sWb`, `dmg 2`) |
| **8. Heavy Spender (0 missions)** | `38.8 / 79 / 0 / 18 / 96 / 12 / 4` | `38.8 / 79 / 0 / 18 / 94 / 12 / 4` | Defeat → **Defeat** |

---

## 5. Automated & Browser Test Results

### 5.1 Static Syntax & Automated Node Verification
- **JS Syntax Checks (`node --check` on all 14 `.js` files in `src/`):** **PASS** (0 errors).
- **P1-1 Automated Node Test Suite (13/13 PASS):**
  1. All 9 neighborhoods tracked (`[72, 42, 64, 78, 58, 70, 74, 46, 68]`), including Clean Energy Substation, South Community Park, and Cooling Center Haven.
  2. Zero double-counting across adjacent neighborhood borders (`localHeat` & `climateEquity`).
  3. Era-aware vegetation (`sapling` 2016 vs 2026: localHeat `-4` vs `-14`, citywide `-0.10°C` vs `-0.45°C`, stormwater `+0` vs `+2`, carbon `-1` vs `-2`).
  4. Rooftop Solar (`0°C` outdoor air cooling, `0` localHeat, `+22` cleanEnergy, `-16` carbon, zero `coolEffect` metadata in `GameScene.js`).
  5. Cooling Fountain (`-4` waterSecurity, `-6` localHeat, `-0.10°C` citywide, excluded from Flash Flood & Hasan mission, kept in Heatwave local cooling).
  6. Hasan's updated mission & Flash Flood (`greenRoof` accepted on Apartments Alpha, Hospital, and Substation; rejected on distant School/Beta/Cooling Center; `20 EC` in 2016 / `31 EC` in 2026).
  7. Daytime (`42.0°C` unadapted 2026 peak) & UHI-dependent nighttime cooling (`-2.3°C` at `urbanHeat 72` → `-5.5°C` at `urbanHeat <= 35`; `structuralTemp` invariant to hour).
  8. Green roof stormwater (`+5`) & refined `carbonFootprint` weighting.
  9. `droughtGreen` preserved as `allowedZone: 'building'` and Zeynep mission passing in both eras.
  10. SaveSystem v2 migration & legacy 6-zone baseline compatibility.
  11. Collapse, 2016 Soft-Lock, and Victory/Defeat regression.
  12. 100% EN/TR key-set parity, accurate fountain/scenario strings, and Turkish diacritic integrity (`ç, ğ, ı, İ, ö, ş, ü`).
  13. All 8 P0-7B balance scenarios verified on live P1-1 code.

### 5.2 Live Browser QA (`http://localhost:8080`, EN & TR, `1280×720` & `900×600`)
- **Console errors:** `0` across both QA passes.
- **Failed network requests:** `0` (all Phaser 3.55.2 + 14 `?v=p11` scripts returned HTTP `200`).
- **Verified interactively in live gameplay:**
  - **9-zone Heat Map:** All 3 rows (including Clean Energy Substation, South Community Park, and Cooling Center Haven) rendered translucent zones AND clearly readable above-building `Isı riski XX/100` / `Heat risk XX/100` numeric badges; toggling Heat Map OFF cleanly hides both layers.
  - **Southern Row Reactivity:** Placing `droughtGreen` on Clean Energy Substation cooled Zone 6 and raised `climateEquity`, `waterSecurity` (`+8`), and lowered `carbonFootprint` (`-2`).
  - **Rooftop Solar (`solarRoof`):** Placing on Metropolitan Hospital left `Cooling` (`-0.4°C`) and `Urban Heat Risk` (`74/100`) unchanged while increasing `Clean Energy` (`18 → 40`) and lowering `Carbon Footprint` (`90 → 74`).
  - **Cooling Fountain (`fountain`):** Dropped `Water Security` (`13 → 9`, `-4`), cooled only its single nearest block (Central District Parking Lot, no bleed into Apartments Alpha), and left Hasan's `Green Roof Garden` flood task unchecked.
  - **Hasan Mission & Flash Flood:** Flash Flood tab listed Green Roof Garden, Permeable Pavement, and Rainwater Collector; building all three auto-completed `hasanHelp` once (`+40 EC`), added `+5` stormwater from `greenRoof`, and marked Flash Flood prepared.
  - **Nighttime UHI (`Day 1 23:11`):** HUD tooltip showed `Time-of-Day/UHI -2.4°C` (not fixed `-5°C`).
  - **2016 → 2026 Vegetation Maturity & Save/Reload:** `sapling` gave `-0.1°C` cooling / `0` water / `-1` carbon in 2016, then matured in 2026 Recovery Mode to `-0.45°C` total cooling / `+2` water / `-2` carbon; Save → Reload → Continue preserved `2026`, `208 EC`, `3/4` charges, and exact climate indicators.
  - **EN/TR & Viewport Polish:** Verified Turkish HUD tooltip, Climate Dashboard, Events (`Ani Sel`), `Kentsel Planlama` cards (follow-up QA confirmed zero text overlap with `Yerleştir 🎯` across items 4–11 after tightening wrap width), and `900×600` layout with zero broken characters.

---

## 6. Remaining Limitations (Intentionally Deferred Beyond P1-1)

- **No Dedicated Vegetated Rain Garden Item Yet:** Per P1-1 constraints, Cooling Fountain was kept as a water-using evaporative oasis and no new infrastructure item was added; vegetated stormwater retention is currently represented by Green Roofs, Permeable Pavement, and Rainwater Collectors (a separate Rain Garden item can be proposed later if desired).
- **Linear Canopy Cooling (`P1-O3` Deferred):** Non-linear tree-clustering thresholds (~40% canopy cover) remain deferred per approval.
- **Science Cards & In-Game Glossary (`P1-2` / `P1-3`):** Educational cause-and-effect cards (including optional OFF-by-default Study Mode) and the bilingual Glossary are scheduled for subsequent P1 phases.
- **Humidity / Wet-Bulb & Daytime PV Sensible Heating Nuance:** Thermal comfort continues to approximate heat stress via air temperature + urban heat risk without explicit relative humidity, and `solarRoof` models neutral (`0°C`) rather than slightly positive daytime ambient urban air heating — both simplifications will be transparently explained in P1-2 Science Cards.
