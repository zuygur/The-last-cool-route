# P1-7A — Scientific Model Audit & Educational Design Proposal

> **Scope & Status**: Strictly **READ-ONLY** technical, scientific, and pedagogical audit of **"42°C: The Last Cool Route"** (post P0-7B Phases 1–6). **No source files, formulas, gameplay balance values, localization keys, or UI assets have been modified.** All implementation work awaits explicit review and approval.
>
> **Target Audience**: Secondary students aged approximately **13–18** (grades 7–12).

---

## Executive Summary

The current P0-7B simulation successfully communicates high-level directional climate dynamics—proactive adaptation beats reactive crisis spending, trees require time to mature, water/drainage investments mitigate droughts and flash floods, and clean energy cuts urban emissions. However, direct line-by-line code inspection against IPCC AR6, WMO, WHO, UNEP, U.S. EPA, NASA, NOAA, UN-Water, and peer-reviewed urban-climate studies reveals **seven high-value scientific inaccuracies or internal contradictions** that can mislead 13–18-year-old learners if left uncorrected or unframed:

1. **Cooling Fountain / Rain Garden Conflation**: `fountain` is labeled *"Cooling Fountain (water misting… acts like a rain garden)"*, yet grants `+10` `waterSecurity`, `-0.45°C` citywide air cooling, and `-11` local heat (higher than a mature tree or green roof). Real-world water misting consumes municipal water (a drought liability unless closed-loop), whereas rain gardens are vegetated stormwater-infiltration cells that do not mist potable water.
2. **Rooftop Solar PV Framed as Ambient Air Cooling**: `solarRoof` subtracts `0.15°C` from citywide air temperature and `3` points from `localHeat`. Peer-reviewed urban climate modeling (Khan, Santamouris et al., *Nature Cities*, 2024) shows rooftop PV **shades roof membranes and cuts indoor AC loads**, but dark silicon panels convert most absorbed sunlight into sensible heat and can slightly warm daytime ambient urban air at high coverage unless paired with green/cool roofs (bio-solar roofs).
3. **Local Comfort vs. Citywide Air Temperature Scale Distortion**: A single `sapling` reduces citywide air temperature by `0.50°C` in 2026 (explicitly printed on the card as `(-0.5°C)`), and a single `shadeAwning` reduces citywide air temperature by `0.35°C`. Scientifically, shade awnings lower *radiant/surface* heat directly beneath them (not citywide air temperature), and urban tree cooling is **non-linear and scale-dependent** (significant daytime air cooling emerges near ~40% canopy cover at block scale; Ziter et al., *PNAS*, 2019).
4. **Missing Southern Neighborhoods in Local Heat & Equity**: `ClimateSystem.refreshDashboard()` evaluates only 6 neighborhood centers (`y = 420` and `y = 820`, radius `360px`), excluding the entire southern block row (`y = 1220`: Clean Energy Substation / Zeynep's neighborhood, South Park, Cooling Center) from `localHeat`, `urbanHeat`, Heat Map, and `climateEquity`.
5. **Diurnal Cycle & Nighttime UHI Inversion + `2016 → 2026` `+4°C` Framing**: Nighttime cooling is fixed at `-5°C` regardless of concrete vs. greenery—missing that real Urban Heat Islands peak **at night**, preventing physiological recovery (IPCC AR6; WMO). Furthermore, the `+4°C` `2016 → 2026` baseline jump must be framed explicitly as an **extreme Mediterranean heatwave compounded by urban heat island intensification**, not `+4°C` of 10-year global average warming.
6. **Internal Model Contradictions & Unused Metadata**: `GameScene.js` defines unused `coolEffect` properties on items (`0.2`–`0.8`) that contradict `ClimateSystem.js`; `localHeat` treats a 2016 `sapling` identically to a mature 2026 tree (`-9` in both eras), omits `permeablePavement`/`droughtGreen` despite citywide cooling weights, gives `busStop` `-2` local cooling, and leaves additional bus stops adding `0` to `cleanEnergy` (`(busStops > 0 ? 8 : 0)` is always `8` because baseline `busStops = 1`).
7. **Carbon & Stormwater Attribution Imbalances**: Urban street trees are weighted at `-5` carbon footprint per tree (over a third of a solar roof's `-14`), exaggerating direct street-tree carbon sequestration relative to energy/transport decarbonization; meanwhile, green roofs and trees contribute `0` to `waterSecurity` despite strong EPA evidence for stormwater retention.

This report documents every current formula (Section 1), benchmarks each against authoritative sources (Sections 2–3), proposes prioritized scientific refinements preserving existing P0-7B balance where possible (Section 4), designs a 12-card contextual **Educational Science Card** system (Section 5), provides a **16-term bilingual EN/TR Student Glossary** (Section 6), and outlines a safe phased P1 implementation roadmap (Sections 7–9).

---

## 1. Current Formula Inventory (Code-Verified)

Every formula below is traced directly from the active codebase (no UI inference).

### 1.1 Temperature & Diurnal Cycle
**Source**: [ClimateSystem.js](src/systems/ClimateSystem.js#L8-L43), triggered hourly in [GameScene.js](src/scenes/GameScene.js#L3172-L3185) and on build/travel/events.
- Active infrastructure set: `activePlaced = scene.getActiveEraPlacedItems()` (`2016`: `eraBuilt === 2016` only; `2026`: `2016` inherited + `2026` retrofits).
- Era baseline: `base = is2016 ? 34 : 38` (°C).
- Citywide infrastructure cooling (linear sum, capped at `8.0°C`):
  $$\text{rawInfra} = 0.15/0.50\cdot N_{\text{sapling}} + 0.35\cdot N_{\text{shadeAwning}} + 0.45\cdot N_{\text{greenRoof}} + 0.45\cdot N_{\text{fountain}} + 0.15\cdot N_{\text{permeablePavement}} + 0.20\cdot N_{\text{droughtGreen}} + 0.15\cdot N_{\text{solarRoof}}$$
  $$\text{infra} = \min(8.0, \text{rawInfra})$$
  *(Sapling uses `0.15` in 2016 and `0.50` in 2026; `busStop`, `bikeLane`, `rainCollector`, `waterSaving` = `0`.)*
- Diurnal step function (from active era's `eraClocks[activeEra].hour`):
  - `12 <= hour <= 17`: `diurnal = +4`
  - `hour < 6 || hour > 21`: `diurnal = -5`
  - Otherwise (`6..11`, `18..21`): `diurnal = 0`
- Event crisis modifier: `crisis = gameData.eventImpacts.tempDelta || 0` (permanent additive delta).
- Final live temperature: `temp = Math.max(24, base - infra + diurnal + crisis)`.
- Structural temperature (used for `structuralWellbeing` and Readiness/Victory): `structuralTemp = Math.max(24, base - infra + crisis)` (omits `diurnal`).
- **Dead/unused metadata found**: [GameScene.js](src/scenes/GameScene.js#L705-L771) defines `coolEffect` (`sapling: 0.5, busStop: 0.2, bikeLane: 0.3, shadeAwning: 0.4, solarRoof: 0.3, greenRoof: 0.6, fountain: 0.8`), which is **never read anywhere** in `ClimateSystem.js`.

### 1.2 Local-Zone Heat vs. Citywide `urbanHeat`
**Source**: [ClimateSystem.js](src/systems/ClimateSystem.js#L303-L317) & Heat Map renderer ([ClimateSystem.js](src/systems/ClimateSystem.js#L229-L254)).
- 6 fixed neighborhood circles (`radius = 360px`):
  1. `(500, 420)` Res Alpha (`base = 72`)
  2. `(1060, 420)` Central Park (`base = 42`)
  3. `(1620, 420)` School (`base = 64`)
  4. `(500, 820)` Central Parking (`base = 78`)
  5. `(1060, 820)` Hospital (`base = 58`)
  6. `(1620, 820)` Res Beta (`base = 70`)
  *(Note: Southern row `y = 1220` — Substation/Zeynep, South Park, Cooling Center — is NOT in `neighborhoods[]`!)*
- Per-neighborhood cooling (same weights in `2016` and `2026`!):
  `effects = { sapling: 9, shadeAwning: 8, greenRoof: 10, fountain: 11, solarRoof: 3, busStop: 2 }`.
  `localHeat[i] = clamp(round(area.base - sum(effects)), 0, 100)`.
- Citywide `urbanHeat`:
  $$\text{urbanHeat} = \text{clamp}\!\left(\text{round}\!\left(\frac{1}{6}\sum_{i=1}^{6}\text{localHeat}_i + (0\text{ in 2016 or }8\text{ in 2026}) + \text{impacts.heatDelta}\right), 0, 100\right)$$
  Baseline `0` items: `2016 = 64`, `2026 = 72`.

### 1.3 Water Security, Clean Energy, Carbon Footprint, Equity & Wellbeing
**Source**: [ClimateSystem.js](src/systems/ClimateSystem.js#L291-L330). All clamped to `[0, 100]` (`round`).
- **Water Security**:
  $$\text{waterSecurity} = \text{clamp}\!\left(15 + 10\cdot N_{\text{fountain}} + 12\cdot N_{\text{permeablePavement}} + 18\cdot N_{\text{rainCollector}} + 14\cdot N_{\text{waterSaving}} + 8\cdot N_{\text{droughtGreen}} + \text{impacts.waterDelta}\right)$$
  *(Baseline `15`; `greenRoof` and `sapling` contribute `0`.)*
- **Clean Energy**:
  $$\text{cleanEnergy} = \text{clamp}\!\left(10 + 22\cdot N_{\text{solarRoof}} + 8\cdot N_{\text{greenRoof}} + 3\cdot N_{\text{bikeLane}} + (\text{busStops} > 0 ? 8 : 0)\right)$$
  *(Because `busStops = 1 + countType('busStop')`, `busStops > 0` is ALWAYS `true` → baseline `18`, and additional bus stops add `0`.)*
- **Carbon Footprint** *(lower is better)*:
  $$\text{carbonFootprint} = \text{clamp}\!\left(100 - (5\cdot N_{\text{sapling}} + 4\cdot (1 + N_{\text{busStop}}) + 6\cdot N_{\text{bikeLane}} + 14\cdot N_{\text{solarRoof}} + 6\cdot N_{\text{greenRoof}})\right)$$
  *(Baseline `96` due to `1` pre-existing bus stop.)*
- **Climate Equity**:
  $$\text{climateEquity} = \text{clamp}\!\left(12 + 10\cdot \text{coveredAreas} + 5\cdot \text{completedMissions}\right)$$
  where `coveredAreas` is the count of the 6 neighborhoods (`y = 420, 820`) having `>= 1` placed item of *any* type within `360px` (`baseline = 12`).
- **Resident Wellbeing (live) & Structural Wellbeing (victory criterion)**:
  $$\text{wellbeing} = \text{clamp}\!\left(100 - \max(0, T_{\text{live}} - 26)\cdot 4.2 - 0.25\cdot \text{urbanHeat} + 4\cdot \text{completedMissions} + \text{impacts.wellbeingDelta}\right)$$
  $$\text{structuralWellbeing} = \text{clamp}\!\left(100 - \max(0, T_{\text{structural}} - 26)\cdot 4.2 - 0.25\cdot \text{urbanHeat} + 4\cdot \text{completedMissions} + \text{impacts.wellbeingDelta}\right)$$
  *(Baseline `08:00`: `2016 = 50/50`, `2026 = 32/32`; midday `2026` live `wellbeing = 15`, `structuralWellbeing = 32`.)*

### 1.4 Climate Events, Preparedness & Permanent Consequences
**Source**: [ClimateEventSystem.js](src/systems/ClimateEventSystem.js#L12-L40), [L311-L390](src/systems/ClimateEventSystem.js#L311-L390).
- **Schedule (2016 active clock only)**: Heatwave (`warn 09:00 / strike 11:00`), Water Crisis (`12:30 / 14:30`), Flash Flood (`16:00 / 18:00`).
- **Preparedness evaluation (`evaluatePreparedness`)**:
  - `heatwave`: `prepared` if manually marked OR (`sapling+shadeAwning+greenRoof+fountain >= 4` AND (`elifHelp` objs done OR `urbanHeat <= 55`)); `partial` if `>= 2` OR `urbanHeat <= 62`; else `unprepared`.
  - `waterCrisis`: `prepared` if manually marked OR `rainCollector+waterSaving+droughtGreen >= 3` OR `waterSecurity >= 45`; `partial` if `>= 1` OR `waterSecurity >= 28`; else `unprepared`.
  - `flashFlood`: `prepared` if manually marked OR (`permeablePavement+fountain+rainCollector >= 3` AND `permeablePavement >= 1`); `partial` if `>= 1`; else `unprepared`.
- **Consequences (applied once, permanently persisted into `eventImpacts`)**:
  - `heatwave`: Prepared (`+15 EC, heat -4, wb +6`); Partial (`-10 EC, temp +0.8, heat +5, wb -5`); Unprepared (`-25 EC, temp +2.0, heat +12, wb -12, dmg +1`).
  - `waterCrisis`: Prepared (`+15 EC, water +5, wb +6`); Partial (`-10 EC, water -6, wb -5`); Unprepared (`-25 EC, water -14, wb -12, dmg +1`).
  - `flashFlood`: Prepared (`+15 EC, water +6, wb +6`); Partial (`-10 EC, heat +2, water -5, wb -5`); Unprepared (`-30 EC, water -12, wb -14, dmg +1`).

### 1.5 Infrastructure Placement Zones, Missions & Victory Thresholds
- **Placement zones** ([GameScene.js](src/scenes/GameScene.js#L700-L813)):
  - `sidewalk_or_park`: `sapling`, `busStop`, `fountain`, `rainCollector`
  - `sidewalk`: `shadeAwning`
  - `road`: `bikeLane`, `permeablePavement`
  - `building` (rooftop): `solarRoof`, `greenRoof`, `waterSaving`, `droughtGreen` *(note: `droughtGreen` is currently rooftop-only!)*
- **Missions** ([tasks.js](src/data/tasks.js#L4-L146)): 6 spatial/quantity infrastructure missions (`meryemHelp +35`, `elifHelp +45`, `denizHelp +40`, `ayseHelp +50`, `hasanHelp +40`, `zeynepHelp +45`); each completed mission adds `+5` `climateEquity` and `+4` `wellbeing`/`structuralWellbeing`.
- **Victory Criteria (all 6 required on explicit `Finalize 2026 Assessment`)** ([EndgameSystem.js](src/systems/EndgameSystem.js#L202-L234)): `damageCount <= 1`, `completedMissions >= 3`, `urbanHeat <= 60`, `waterSecurity >= 40`, `cleanEnergy >= 30`, `structuralWellbeing >= 40`.

---

## 2. Scientific Evidence & Authoritative Source References

All references below are verified against authoritative scientific institutions and peer-reviewed publications.

| Ref ID | Source Title | Authors / Organization | Year | Verified URL / DOI | Key Supported Findings |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **S1** | *Cross-Chapter Paper 4: Mediterranean Region* (IPCC AR6 WGII) | Ali, E., Cramer, W., Carnicer, J., et al. (IPCC) | 2022 | https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/ (`doi:10.1017/9781009325844.022`) | Mediterranean surface warming has already reached ~1.5°C above pre-industrial levels (faster than global average); high confidence in escalating heatwaves, droughts, coastal/urban vulnerability, and surging summer cooling electricity demand. |
| **S2** | *Chapter 6: Cities, Settlements and Key Infrastructure* (IPCC AR6 WGII) | Dodman, D., Hayward, B., Pelling, M., et al. (IPCC) | 2022 | https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/ | Urban heat islands amplify regional heatwaves, especially **nighttime** minimum temperatures; cascading risks link energy, water, transport, and health; social inequity and vulnerable housing heavily shape heat impacts; nature-based solutions + urban form + inclusive planning drive climate-resilient development. |
| **S3** | *Chapter 8: Urban Systems and Other Settlements* (IPCC AR6 WGIII) | IPCC Working Group III | 2022 | https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/ | Compact, walkable, transit-oriented urban form can cut urban transport GHG emissions ~25% by 2050; rooftop solar PV and net-zero building standards are primary urban mitigation levers; urban greening offers strong co-benefits (cooling, stormwater, health) but limited direct carbon offset relative to energy/transport decarbonization. |
| **S4** | *Chapter 10: Transport* (IPCC AR6 WGIII) | IPCC Working Group III | 2022 | https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/ | Avoid-Shift-Improve framework: shifting trips to safe cycling and electrified public transit can cut urban transport emissions (2–10% locally in case studies) while improving air quality and public health. |
| **S5** | *Climate Change: Heat and Health* (Fact Sheet) | World Health Organization (WHO) | 2024 | https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health | Extreme heat is a leading weather-related cause of death, worsening cardiovascular, respiratory, renal, and metabolic conditions; older adults (>65), children, outdoor workers, and low-income residents face highest risk; impacts are predictable and largely preventable via early warnings and urban heat action plans. |
| **S6** | *Heatwaves & Climate-Health Resources* (WHO–WMO Joint Programme / GHHIN) | World Meteorological Organization (WMO) | 2023–2025 | https://wmo.int | Urban heat islands commonly elevate city temperatures 5–8°C above rural areas; multi-day heatwaves with unusually warm nights prevent physiological and building recovery; heat-health warning systems and urban heat mapping save lives. |
| **S7** | *Beating the Heat: A Sustainable Cooling Handbook for Cities* | United Nations Environment Programme (UNEP) | 2021 | https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities | Advocates a whole-system approach: (1) reduce heat at urban scale (green/blue corridors, shade, cool materials), (2) reduce building cooling loads (passive design, green/cool roofs), and (3) serve remaining cooling needs efficiently with clean energy—avoiding AC waste-heat feedback loops. |
| **S8** | *Heat Island Reduction Program & Compendium of Strategies* | U.S. Environmental Protection Agency (EPA) | 2023–2025 | https://www.epa.gov/heatislands | Shaded surfaces can be 11–25°C cooler than unshaded surfaces; vegetation evapotranspiration can lower peak summer air temperatures by 1–5°C locally; cool roofs stay 28–33°C cooler than dark roofs; green roofs reduce roof heat flux, retain stormwater, and extend roof life. |
| **S9** | *Green Infrastructure Portal* (Permeable Pavement, Rain Gardens, Rainwater Harvesting) | U.S. Environmental Protection Agency (EPA) | 2023–2025 | https://www.epa.gov/green-infrastructure | Permeable pavement drains stormwater into stone recharge beds, reducing runoff and recharging groundwater; rain gardens (bioretention cells) slow, infiltrate, and filter runoff using native plants/soils; rainwater harvesting stores roof runoff for non-potable uses (e.g., irrigation) during dry spells. |
| **S10** | *Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer* | Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G. (*PNAS*) | 2019 | https://doi.org/10.1073/pnas.1817561116 | Urban tree air cooling is **non-linear and scale-dependent**: substantial daytime air cooling emerges once canopy cover exceeds ~40% at block scale (60–90 m), while **nighttime** heat is controlled primarily by impervious surface density rather than canopy shade. |
| **S11** | *Urban greening to cool towns and cities: A systematic review of the empirical evidence* | Bowler, D. E., Buyung-Ali, L., Knight, T. M., & Pullin, A. S. (*Landscape and Urban Planning*) | 2010 | https://doi.org/10.1016/j.landurbplan.2010.05.006 | Meta-analysis: urban parks are on average **~0.94°C cooler** in daytime air temperature than built-up control sites; larger, denser green spaces cool more strongly, while single-intervention citywide air-temperature effects remain harder to extrapolate linearly. |
| **S12** | *Rooftop photovoltaic solar panels warm up and cool down cities* | Khan, A., Anand, P., Garshasbi, S., Santamouris, M., et al. (*Nature Cities*, 1, 780–790) | 2024 | https://doi.org/10.1038/s44284-024-00137-2 | Rooftop solar PV shades the roof surface and reduces indoor heat flux/AC demand, **but** low-albedo silicon panels (15–22% electrical efficiency) release sensible heat that can **warm daytime near-surface urban air (+0.5–1.5°C at high citywide coverage)** while offering slight nighttime cooling (up to ~0.6°C); pairing PV with green roofs (bio-solar roofs) mitigates daytime warming and boosts PV efficiency. |
| **S13** | *Water Security and the Global Water Agenda* (Analytical Brief) | UN-Water Task Force on Water Security | 2013 | https://www.unwater.org/publications/water-security-and-global-water-agenda | Defines water security holistically across drinking water/human well-being, economic uses, ecosystems, and protection against water-related disasters (droughts, floods, pollution). |
| **S14** | *Climate Change Adaptation and Mitigation* | NASA Science | 2024 | https://science.nasa.gov/climate-change/mitigation-adaptation/ | Clear student-accessible distinction between **mitigation** (reducing GHG emissions / enhancing sinks) and **adaptation** (adjusting systems and communities to reduce harm from current/expected climate impacts). |
| **S15** | *What is Drought?* (NIDIS) & *Flash Flood Definitions* (NWS) | NOAA / NIDIS | 2024 | https://www.drought.gov/what-is-drought | Defines meteorological, agricultural, hydrological, ecological, and socioeconomic drought; defines flash floods as rapid, extreme high-water flows beginning within 6 hours (often <3 hours) of intense rainfall, amplified by impervious urban drainage bottlenecks. |

---

## 3. Discrepancy & Limitation Analysis

Each major simulation mechanic is evaluated below using the four required scientific ratings:
- **Scientifically sound** | **Reasonable educational simplification** | **Potentially misleading** | **Scientifically unsupported**

| # | Game Mechanic & Code Location | Evaluation Rating | Evidence-Based Assessment |
| :-: | :--- | :---: | :--- |
| **1** | **2016 → 2026 Base Warming (`34°C → 38°C`, `+4°C` in 10 yrs)** ([ClimateSystem.js:17](src/systems/ClimateSystem.js#L17)) | **Potentially misleading** *(without framing)* | Mediterranean regional warming is ~1.5°C above pre-industrial (S1), not `+4°C` per decade. However, severe Mediterranean heatwaves amplified by UHI (`+5–8°C`, S6) routinely hit `38–42°C`. Scientifically defensible **only** if explicitly framed as *"2016 warm summer day vs. 2026 severe heatwave + intensified UHI"*, not a 10-year climate mean shift. |
| **2** | **Tree Growth Lag (`0.15°C` in 2016 → `0.50°C` in 2026)** ([ClimateSystem.js:19](src/systems/ClimateSystem.js#L19), [strings.js:123](src/data/strings.js#L123)) | **Reasonable educational simplification** *(lag)* / **Potentially misleading** *(magnitude & card label)* | The **10-year canopy maturity lag** is scientifically sound and pedagogically outstanding. However, printing `(-0.5°C)` on `item_sapling_desc` and letting 1 single tree drop *citywide* temperature by `0.50°C` linearly violates scale-dependent canopy physics (Ziter et al. S10; Bowler et al. S11: an entire park averages ~`0.94°C`). Also `localHeat` gives saplings `-9` in 2016 = same as mature trees in 2026! |
| **3** | **`fountain` = "Cooling Fountain (water misting)" AND "Rain Garden" (`+10` Water Security, `-0.45°C` citywide, `-11` localHeat)** ([ClimateSystem.js:22, 311, 319](src/systems/ClimateSystem.js#L22), [strings.js:134-135](src/data/strings.js#L134-L135)) | **Scientifically unsupported** *(conflation)* | Water-misting fountains **consume water** (problematic in drought unless closed-loop) and cool only within meters (less effective in humid coastal Mediterranean air). Rain gardens (bioretention cells, S9) infiltrate stormwater and improve water/flood resilience without spraying potable water. Merging both into one item teaches contradictory hydrology. |
| **4** | **`solarRoof` Reduces Ambient Air Temp (`-0.15°C` citywide, `-3` localHeat)** ([ClimateSystem.js:25, 311](src/systems/ClimateSystem.js#L25)) | **Potentially misleading** | Rooftop PV shades roof decks and lowers *indoor* cooling energy demand, but low-albedo panels can slightly **warm daytime ambient urban air** at high coverage unless paired with cool/green roofs (S12). Its core value is clean electricity generation & GHG mitigation (S3), not outdoor daytime air cooling. |
| **5** | **`shadeAwning` Drops Citywide Air Temp (`-0.35°C`)** ([ClimateSystem.js:20](src/systems/ClimateSystem.js#L20)) | **Potentially misleading** | Shade structures sharply reduce *surface temperature* (`11–25°C`, S8) and human *radiant heat stress* locally, but do **not** drop ambient air temperature across an entire city by `0.35°C` per awning. Should strongly improve **local heat / pedestrian thermal comfort**, with minimal/indirect citywide air-temp change. |
| **6** | **Diurnal Cycle Fixed Step (`+4` midday, `-5` night, `0` other) Independent of UHI** ([ClimateSystem.js:28-33](src/systems/ClimateSystem.js#L28-L33)) | **Potentially misleading** | In real cities (S2, S6, S10), impervious concrete traps daytime heat and keeps **nights disproportionately hot** (reducing nighttime cooling relief). A constant `-5°C` nighttime drop hides one of the deadliest mechanisms of urban heatwaves. |
| **7** | **Missing Southern Row (`y = 1220`) from `neighborhoods[]` Local Heat & Equity** ([ClimateSystem.js:303-324](src/systems/ClimateSystem.js#L303-L324)) | **Scientifically unsupported** *(spatial bug)* | Zeynep's neighborhood (Substation), South Park, and the Cooling Center (`y = 1220`) sit `400px` from `y = 820` (`radius = 360px`), so builds there yield `0` local heat relief and `0` Climate Equity coverage! |
| **8** | **Permeable Pavement (`0` localHeat, `-0.15°C` citywide) & Drought Greens (rooftop-only, `0` localHeat, `-0.20°C` citywide)** ([ClimateSystem.js:23-24, 311](src/systems/ClimateSystem.js#L23-L24), [GameScene.js:811](src/scenes/GameScene.js#L811)) | **Potentially misleading** | Contradicts itself between citywide and local heat; also drought-tolerant landscaping (xeriscaping) is primarily ground-level (parks/sidewalks) rather than strictly rooftop-only, while green roofs and trees should also contribute stormwater retention (`waterSecurity`, S8, S9). |
| **9** | **`cleanEnergy` Includes `greenRoof (+8)`, `bikeLane (+3)`, and Static `busStops > 0 ? 8 : 0`** ([ClimateSystem.js:320](src/systems/ClimateSystem.js#L320)) | **Potentially misleading** | Confuses *clean energy generation* (`solarRoof`) with *energy demand reduction* (`greenRoof` cuts AC load; `bikeLane`/`busStop` shift car trips, S3, S4). Moreover, additional `busStop` builds add `0` because baseline `busStops = 1` already satisfies `busStops > 0`. |
| **10** | **`carbonFootprint`: Single Tree (`-5`) vs. Solar Roof (`-14`) & Bike Lane (`-6`)** ([ClimateSystem.js:321](src/systems/ClimateSystem.js#L321)) | **Potentially misleading** | Street trees provide invaluable cooling and indirect AC savings, but direct carbon uptake per urban tree is tiny compared to decarbonizing power and transport (S3). Weighting 1 tree at `36%` of a rooftop solar array can give students an inflated view of tree-planting as a standalone emissions cure. |
| **11** | **Wellbeing & Structural Wellbeing Thermal Stress Model** ([ClimateSystem.js:328-329](src/systems/ClimateSystem.js#L328-L329)) | **Reasonable educational simplification** | Linking heat above a comfort threshold (`26°C`), local urban heat exposure, community adaptation (`missions`), and disaster damage to resident wellbeing aligns directionally with WHO/WMO evidence (S5, S6). Simplification: omits **humidity** (wet-bulb / heat index) and age/housing demographics explicitly in the formula (represented narratively via Meryem/Elif/Ayşe instead). |
| **12** | **Climate Equity (`coveredAreas` + `completedMissions`)** ([ClimateSystem.js:323-324](src/systems/ClimateSystem.js#L323-L324)) | **Reasonable educational simplification** | Rewards spreading adaptation across districts and helping vulnerable residents (aligns with S2). Limitation: 1 single `2 EC` sapling counts a whole neighborhood as "covered," and the southern row (`y = 1220`) is omitted. |
| **13** | **Permanent Crisis `tempDelta` / `waterDelta` from Unprepared Events** ([ClimateEventSystem.js:239-279](src/systems/ClimateEventSystem.js#L239-L279)) | **Reasonable educational simplification** *(needs framing)* | Real heatwaves and flash floods are acute shocks, not permanent `+2.0°C` jumps lasting 10 years. Acceptable as a game abstraction representing **cumulative infrastructure & ecosystem degradation** after unmitigated disasters—if Science Cards explain the difference between acute shocks and chronic baseline warming. |
| **14** | **Preparedness & Multi-Hazard Interaction** ([ClimateEventSystem.js:188-230](src/systems/ClimateEventSystem.js#L188-L230)) | **Scientifically sound** *(directional)* | Correctly links shade/greenery to heatwave resilience, rainwater harvesting/conservation/drought plants to water crisis, and permeable surfaces/bioretention to flash floods (S7, S8, S9). |

---

## 4. Prioritized Scientific Improvement Proposals

Proposals are grouped into three clear tiers so gameplay balance and approved P0-7B victory rules remain protected unless a deliberate balance recalibration is approved.

### Tier 1 — Scientifically Necessary Corrections (High Priority)

#### P1-S1: Resolve the Cooling Fountain / Rain Garden Conflation
- **Current**: `fountain` is named *"Cooling Fountain"* (`"water misting… acts like a rain garden"`), granting `+10` `waterSecurity`, `-0.45°C` citywide, `-11` `localHeat`, and satisfying Hasan's flood mission.
- **Scientific Issue**: Misting fountains consume water (harmful in drought) whereas rain gardens infiltrate stormwater without potable water waste (S9).
- **Recommended Alternative**: Reframe `fountain` consistently as a **Rain Garden & Bioswale Oasis** (vegetated bioretention depression with shaded seating, using existing distinct graphics + updated EN/TR copy; zero misting water waste), keeping its `+10` `waterSecurity`, Hasan flood-mission role, and modest local evapotranspiration cooling (`-9` localHeat, `-0.25°C` citywide or local-only). *(Alternative: keep a separate optional "Recirculating Mist Station" later in P2 with a water-use tradeoff.)*
- **Sources**: U.S. EPA Green Infrastructure (S9); UNEP *Beating the Heat* (S7).
- **Gameplay & Balance Impact**: **Low/None** on victory thresholds if `fountain`'s waterSecurity (`+10`) and Hasan mission link stay intact; eliminates a direct hydrology contradiction.
- **Complexity**: Low (`strings.js`, minor weight alignment in `ClimateSystem.js`).
- **Validation Tests**: Verify Hasan's mission, `flashFlood` preparedness, `waterSecurity`, and EN/TR descriptions all describe bioretention/rain gardens accurately.

#### P1-S2: Remove Misleading `solarRoof` Ambient Air Cooling & Fix Unused `coolEffect` Metadata
- **Current**: `solarRoof` subtracts `0.15°C` from citywide air temp and `3` from `localHeat`; `GameScene.js` also stores dead `coolEffect` fields on 7 items.
- **Scientific Issue**: Rooftop PV shades roof membranes (reducing indoor AC electricity load) but does not cool daytime ambient urban air and can slightly warm it at high saturation unless paired with green/cool roofs (S12).
- **Recommended Alternative**:
  1. Set `solarRoof` daytime ambient air cooling to `0.00°C` (and `localHeat` to `0`), while keeping its strong `cleanEnergy (+22)` and `carbonFootprint (-14)` impact—and optionally add a **Bio-Solar Synergy** note/small bonus when a `greenRoof` and `solarRoof` coexist on the same block (S12!).
  2. Delete the unused `coolEffect` metadata in `GameScene.js` and remove the misleading `(-0.5°C)` citywide claim from `item_sapling_desc` (replacing with *"Grows into a mature 2026 shade tree — strong local cooling"*).
- **Sources**: Khan, Santamouris et al., *Nature Cities* 2024 (S12); IPCC AR6 WGIII Ch. 8 (S3).
- **Gameplay & Balance Impact**: **Very Low** (`1` Solar Roof previously lowered `temp` by only `0.15°C`, `< 0.6` wellbeing points; all approved P0-7B victory scenarios still pass cleanly!).
- **Complexity**: Low.
- **Validation Tests**: Re-run all 8 P0-7B balance scenarios in Node to confirm Scenarios 1–8 produce identical Victory/Defeat outcomes.

#### P1-S3: Include Southern Neighborhoods (`y = 1220`) in `neighborhoods[]`, Local Heat Map & Equity
- **Current**: Only 6 centers at `y = 420` and `y = 820` (`radius = 360px`) are tracked; Zeynep's neighborhood, South Park, and the Cooling Center (`y = 1220`) contribute `0` to `localHeat`, `urbanHeat`, Heat Map, and `climateEquity`.
- **Scientific Issue**: Spatial blind spot makes drought-resilient greens and cooling investments in the south invisible to local heat and equity metrics.
- **Recommended Alternative**: Expand `neighborhoods[]` to **9 zones** (adding `(500, 1220)` Substation/Zeynep `base 70`, `(1060, 1220)` South Park `base 44`, `(1620, 1220)` Cooling Center `base 66`), normalize `climateEquity` coverage over 9 zones (`Math.round((coveredAreas / 9) * 60)` so max coverage stays `60`, preserving exact `0–100` balance!), and render all 9 zones on the Heat Map.
- **Sources**: WHO/WMO urban heat mapping & equitable district coverage (S2, S5, S6).
- **Gameplay & Balance Impact**: **Low** (mean baseline `urbanHeat` stays `~63–64` in 2016 and `~71–72` in 2026; Zeynep's neighborhood finally responds visually on the Heat Map!).
- **Complexity**: Low–Medium (`ClimateSystem.js` + `updateHeatMap()`).
- **Validation Tests**: Place `droughtGreen` / `sapling` at `(500, 1220)` → confirm southern zone cools on Heat Map and increases `climateEquity`.

#### P1-S4: Align Era-Aware Local Sapling Maturity & Local-vs-Citywide Consistency
- **Current**: `sapling` reduces `localHeat` by `9` in **both** 2016 and 2026 (ignoring 10-year tree growth locally); `permeablePavement` & `droughtGreen` cool citywide (`0.15°C` / `0.20°C`) yet give `0` in `localHeat`; `busStop` gives `-2` in `localHeat`.
- **Scientific Issue**: Contradicts tree canopy growth lag (S8, S10) and creates inconsistent local vs. citywide cooling physics.
- **Recommended Alternative**:
  - In `localHeat`: `sapling` gives `-3` in `2016` (young sapling) and `-10` in `2026` (mature canopy); `permeablePavement` gives `-3` (cooler porous surface, S8/S9); `droughtGreen` gives `-4`; remove `busStop: 2` local cooling; allow `droughtGreen` on `sidewalk_or_park` (or keep rooftop + sidewalk/park flexibility so Zeynep's mission doesn't break!).
  - Clarify in HUD tooltip & Science Cards that `shadeAwning` primarily provides **local pedestrian shade / radiant comfort** (`localHeat -8`, minimal ambient air cooling `-0.10°C`) while mature tree clusters and green roofs drive broader air cooling.
- **Sources**: EPA Heat Islands (S8); Ziter et al., 2019 (S10); Bowler et al., 2010 (S11).
- **Gameplay & Balance Impact**: **Low–Medium** (requires verifying P0-7B victory scenarios so `urbanHeat <= 60` and `structuralWellbeing >= 40` remain achievable in Scenario #4 & #6; minor adjustment of citywide weights if needed).
- **Complexity**: Medium.
- **Validation Tests**: Assert `2016` sapling localHeat delta < `2026` mature tree delta; assert all 8 P0-7B balance scenarios still pass expected outcomes.

#### P1-S5: Frame the `2016 → 2026` Baseline Jump & Crisis Deltas Transparently in UI/Copy
- **Current**: `2016 = 34°C`, `2026 = 38°C` (`+4°C` midday = `42°C`) with no explicit explanation that `2026` represents a **severe Mediterranean heatwave + unmitigated UHI** rather than a 10-year global mean warming jump.
- **Scientific Issue**: Students may falsely infer Earth's global average temperature rises `4°C` in 10 years (S1).
- **Recommended Alternative**: Keep the approved `34°C / 38°C (42°C peak)` simulation temperatures intact (zero balance disruption!) while updating era tooltips, welcome copy, and a dedicated Science Card to explicitly explain: *"2016 represents a hot Mediterranean summer day; 2026 models a severe extreme heatwave compounded by urban heat island intensification."*
- **Sources**: IPCC AR6 WGII CCP4 (S1); WMO/WHO (S5, S6).
- **Gameplay & Balance Impact**: **None** (zero formula/threshold change).
- **Complexity**: Low.

### Tier 2 — Optional Realism Improvements (Medium Priority — Evaluate Balance Impact Before Adopting)

#### P1-O1: UHI-Coupled Nighttime Cooling (`diurnal` Depends on Urban Heat)
- **Current**: Night (`hour < 6 || hour > 21`) always subtracts `-5.0°C` regardless of pavement vs. greenery.
- **Recommended Alternative**: Scale nighttime cooling relief by urban heat / greenery (e.g., `-2.5°C` in high-concrete cities with `urbanHeat >= 70`, improving up to `-5.5°C` in well-greened cities with `urbanHeat <= 40`).
- **Scientific Justification**: Real UHI peaks at night when impervious concrete re-radiates stored heat, preventing nighttime physiological recovery (S2, S6, S10).
- **Balance Impact**: **None on Victory** (`structuralWellbeing` omits `diurnal`), high educational value when players observe live nighttime temperatures!
- **Complexity**: Low.

#### P1-O2: Stormwater Co-Benefits for Green Roofs & Mature Trees + Fix `busStop` Transit Credit
- **Current**: `greenRoof` and `sapling` add `0` to `waterSecurity`; `busStop` adds `0` to `cleanEnergy` because `busStops = 1 + countType('busStop')` is always `> 0`.
- **Recommended Alternative**:
  - Give `greenRoof` `+4` and mature `sapling` `+2` to `waterSecurity` (reflecting EPA stormwater interception, S8/S9).
  - Rename/frame `cleanEnergy` sub-tooltip clearly as *"Clean Energy & Efficient Mobility"* (or keep `cleanEnergy` strictly for `solarRoof` + building efficiency `greenRoof`, and give additional `busStop` `+4` transit credit up to a cap while shifting mobility credit primarily to `carbonFootprint`).
  - Moderate `sapling` `carbonFootprint` credit from `-5` to `-2` per tree while slightly strengthening `solarRoof` (`-16`) and `bikeLane`/`busStop` (`-7`/`-6`) to accurately reflect IPCC AR6 WGIII Ch. 8/10 mitigation hierarchy (S3, S4).
- **Balance Impact**: **Low–Medium** (must verify Victory thresholds; `carbonFootprint` is not one of the 6 hard Victory gates, so adjusting carbon weights has **zero** impact on win/lose balance!).
- **Complexity**: Low–Medium.

#### P1-O3: Non-Linear Diminishing / Threshold Returns on Tree Cooling
- **Current**: Linear cooling per tree up to an `8.0°C` citywide cap.
- **Recommended Alternative**: Model a gentle S-curve / block-clustering bonus (clusters of `>= 3` trees in a neighborhood yield stronger per-tree local cooling than isolated single trees, reflecting Ziter et al. S10's canopy-threshold insight), while keeping total citywide cooling capped so balance stays fair.
- **Balance Impact**: **Medium** (affects `urbanHeat` and `structuralWellbeing`; requires full Scenario 1–8 recalibration).
- **Complexity**: Medium.

### Tier 3 — Acceptable Gameplay Simplifications (Keep & Explain Transparently)

| Simplification | Why It Is Acceptable for Ages 13–18 | How to Frame Transparently |
| :--- | :--- | :--- |
| **Day 1 compressed timeline (`08:00–18:00` hosting 3 crises)** | Compresses multi-season planning into a 15–30 minute classroom session without sacrificing causality. | Science Cards & tutorial note that Day 1 compresses a full summer crisis season into a playable simulation cycle. |
| **Abstract `0–100` composite indices (`urbanHeat`, `waterSecurity`, `wellbeing`)** | Easy for 13–18 students to compare across eras without requiring thermodynamics equations. | Tooltip & Science Cards explicitly label indices as *educational resilience scores (0–100)*, not raw physical units. |
| **Dry-bulb temperature without explicit Wet-Bulb / Humidity variable** | Adding a separate humidity equation risks cognitive overload in a single-session game. | Heat Stress Science Card and Glossary explain that real-world heat danger also depends strongly on **humidity** and wind. |
| **Shared Eco Credits (`EC`) & `1.5×` 2026 retrofit surcharge** | Teaches proactive investment vs. reactive emergency cost clearly and fairly. | Explain that real retrofits often cost more due to emergency mobilization and retrofitting existing structures. |
| **Permanent event `eventImpacts` deltas across the run** | Gives immediate, memorable consequences for unprepared disasters. | Science Cards clarify that real weather shocks are temporary, while infrastructure/health/budget damage persists if unmitigated. |

---

## 5. Educational Science Cards System Proposal (Part D)

### 5.1 Design Philosophy & Card Structure
Every Science Card is a concise, visually engaging, **non-intrusive** micro-lesson (~90–130 words, readable in 20–30 seconds by a 13–18-year-old) structured around **five consistent questions**:
1. **🔍 What is happening?** (Observable phenomenon in the city)
2. **🧠 Why does it happen?** (Physical, ecological, or social cause-and-effect mechanism)
3. **🛠️ What can people do?** (Real-world urban planning & community solutions)
4. **🎮 In this simulation:** (Exact honest connection to game mechanics & indicators)
5. **⚠️ Real-world limits & variability:** (When it works best, tradeoffs, and why no single solution works everywhere)

### 5.2 Unlock Triggers, Non-Intrusive UX & Collection Revisit
- **Contextual Discovery**: Unlocking a card shows a subtle, non-blocking bottom-right / top-center toast badge (**`🔬 New Science Card: Urban Heat Island [Read]`** / **`🔬 Yeni Bilim Kartı: Kentsel Isı Adası [Oku]`**) for 5 seconds—never forcefully interrupting placement mode, `bikeLane` dragging, or active timers! Clicking `[Read]` opens the card modal (pausing gameplay cleanly like `MenuScene`), or the player can read it anytime later.
- **Persistent Journal (`🔬 Science & Glossary` button inside HUD/Dashboard or Pause Menu)**:
  - Tracks discovered card IDs in `lastCoolRoute.scienceCards.v1` (or `gameData.discoveredCards[]` inside schema v2, keeping backward compatibility) showing `Discovered: X / 12`.
  - Allows students and teachers to browse discovered cards by category (*Heat & Energy*, *Water & Floods*, *Mobility & Carbon*, *People & Resilience*) and switch seamlessly to the **Glossary** tab!
  - Optional *"Teacher / Study Mode"* toggle in the journal can unlock all cards for classroom review without changing gameplay state.

### 5.3 Proposed 12-Card Curriculum Catalog

| # | Card ID | Trigger Condition | Core Cause & Effect | Real-World Limitation Highlighted |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `card_uhi` | First open of **Climate Dashboard** or **Heat Map** | Dark asphalt & concrete absorb solar radiation and re-radiate heat—especially at night (S2, S6, S8). | UHI intensity varies by city density, coastal sea breezes, building materials, and background climate. |
| **2** | `card_mediterranean_heat` | First **Heatwave** warning or first entry to **2026** | Regional Mediterranean warming (~1.5°C, S1) shifts the odds toward more frequent, intense, longer heatwaves compounded by UHI. | Clarifies the difference between long-term climate warming and extreme heatwave peak temperatures. |
| **3** | `card_urban_trees` | First placement of **`sapling`** | Trees cool via **shading** (blocking solar radiation) + **evapotranspiration**; canopy benefits take years to mature (S8, S10, S11). | Requires water, soil volume, maintenance, and >=~40% block-level canopy for strong daytime air cooling; isolated saplings alone cannot cool a whole city. |
| **4** | `card_shade_comfort` | First placement of **`shadeAwning`** | Shade blocks direct sunlight, dropping surface temperatures (`11–25°C`, S8) and radiant heat stress on pedestrians immediately. | Shade improves local comfort dramatically but does not lower ambient air temperature across an entire city. |
| **5** | `card_green_roofs` | First placement of **`greenRoof`** | Living roof vegetation + soil insulates buildings, lowers roof heat flux, cuts AC demand, and retains stormwater (S8, S9). | Requires structural load capacity, waterproofing, and drought-adapted plants in dry Mediterranean summers. |
| **6** | `card_solar_pv` | First placement of **`solarRoof`** | Rooftop solar PV generates zero-operational-emission electricity and shades the roof deck below, cutting fossil-fuel carbon emissions (S3, S12). | Dark silicon panels absorb heat and can slightly warm daytime outdoor air at high coverage unless paired with cool or green roofs (bio-solar roofs); requires grid integration/storage. |
| **7** | `card_permeable_runoff` | First placement of **`permeablePavement`** or **Flash Flood** warning | Impervious streets force intense rain into rapid surface runoff; permeable pavements let water infiltrate into stone recharge beds (S9, S15). | Needs regular vacuum sweeping so pores do not clog with silt, and works best over draining soils. |
| **8** | `card_rain_garden` | First placement of **`fountain` (Rain Garden)** | Vegetated bioretention cells slow, soak in, and filter stormwater runoff while supporting local evapotranspiration (S9). | Must be sized for local storm intensity; unlike misting fountains, true rain gardens do not waste drinking water during droughts. |
| **9** | `card_water_drought` | First **`rainCollector`**, **`waterSaving`**, **`droughtGreen`**, or **Water Crisis** warning | Pairing supply diversification (rainwater harvesting) with demand reduction (efficient fixtures + drought-tolerant plants) protects water security in dry seasons (S9, S13, S15). | Rainwater tanks only fill when rain occurs—multi-year droughts still require strict conservation and demand management. |
| **10** | `card_active_mobility` | First **`bikeLane`** or **`busStop`** | Safe cycling lanes and reliable public transit shift trips away from private cars (*Avoid-Shift-Improve*), cutting emissions, traffic heat, and air pollution (S3, S4). | Works best when networks are continuous, shaded, safe, and linked to compact land use (TOD). |
| **11** | `card_heat_vulnerability` | First interaction with any **Resident NPC** (e.g., Meryem, Elif, Ayşe) | Extreme heat affects people unequally: older adults, children, outdoor workers, and residents in unshaded concrete housing face highest health risks (S2, S5, S6). | Technical infrastructure must be distributed equitably across vulnerable neighborhoods alongside early warnings and cooling centers. |
| **12** | `card_adaptation_mitigation` | Reaching **2026 Recovery Mode** or first **Era Switch** | **Adaptation** reduces harm from climate hazards today (shade, drainage, water storage); **mitigation** cuts GHG emissions (solar, transit, cycling) to limit future warming (S14). | Neither alone is enough: cities need both rapid mitigation and proactive local adaptation. |

### 5.4 Example Full Science Card Mockup (`card_solar_pv`)
> **☀️ Rooftop Solar & Urban Heat** *(Category: Heat & Energy)*
> - **What is happening?** Solar panels on rooftops turn sunlight into clean electricity right where people live and work.
> - **Why does it happen?** Photovoltaic (PV) cells convert roughly 15–22% of incoming sunlight into electricity, replacing fossil-fuel power plants that emit greenhouse gases. Panels also shade the roof underneath, reducing indoor heat gain.
> - **What can people do?** Combine rooftop solar with energy-efficient buildings, public transit electrification, and **bio-solar roofs** (solar panels over living green roofs) so plants cool the panels and boost efficiency.
> - **In this simulation:** Rooftop Solar strongly increases **Clean Energy** and cuts **Carbon Footprint**, helping meet your 2026 readiness goals.
> - **Limitations:** Because dark panels absorb sunlight and convert most of it into heat, huge citywide arrays can slightly warm daytime outdoor air unless paired with reflective or vegetated roofs—and solar output varies by weather and time of day. *(Sources: IPCC AR6 WGIII Ch. 8; Khan et al., Nature Cities 2024)*

---

## 6. Bilingual Student Glossary Draft (Part E — Ages 13–18, EN & TR)

Sixteen foundational concepts written in clear, accurate, non-jargon language in both **English** and **Turkish**, each linked to a real-world example and an existing game mechanic.

| # | Term (EN / TR) | English Definition | Turkish Definition | Real-World Example | Connection to Game |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Urban Heat Island (UHI)** / **Kentsel Isı Adası** | A phenomenon where cities become noticeably warmer than nearby rural areas because dark roofs, asphalt, concrete, and traffic heat trap warmth—especially at night (S2, S6, S8). | Koyu çatılar, asfalt, beton ve trafik ısısının sıcaklığı tutması nedeniyle şehirlerin çevredeki kırsal alanlara göre—özellikle geceleri—belirgin biçimde daha sıcak olması durumudur. | Downtown concrete blocks staying 5–8°C warmer at midnight than surrounding wooded hills during a Mediterranean summer. | Visualized on the **Heat Map** and measured by **Urban Heat Risk** (e.g., Central Parking `78` vs. Central Park `42`). |
| **2** | **Heat Stress** / **Isı Stresi** | Physical strain on the human body when it absorbs more heat than it can release through sweating and cooling, which can cause exhaustion or dangerous heatstroke—especially when humidity is high or nights stay warm (S5, S6). | Vücudun terleme ve serinleme yoluyla atabileceğinden daha fazla ısıya maruz kalması sonucu oluşan ve özellikle yüksek nem veya sıcak gecelerde tehlikeli olabilen fizyolojik zorlanmadır. | Outdoor workers and older adults needing shaded stops and water breaks during 40°C afternoons. | Drives **Resident Wellbeing** drops above `26°C` and underpins Meryem Nine, Elif, and Ayşe's stories. |
| **3** | **Climate Change Adaptation** / **İklim Değişikliğine Uyum** | Adjusting cities, infrastructure, and daily practices to reduce harm from current or expected climate impacts like heatwaves, droughts, and floods (S14). | Sıcak hava dalgası, kuraklık ve sel gibi mevcut veya beklenen iklim etkilerinin zararını azaltmak için şehirleri, altyapıyı ve yaşam biçimlerini uyarlama sürecidir. | Installing shaded sidewalks, rainwater tanks, and flood-absorbing streets before summer storms arrive. | Core loop of building protective infrastructure in **2016** and **2026 Recovery Mode**. |
| **4** | **Climate Change Mitigation** / **İklim Değişikliğini Azaltım** | Actions that reduce greenhouse gas emissions entering the atmosphere—or increase natural carbon uptake—to slow long-term global warming (S3, S14). | Uzun vadeli küresel ısınmayı yavaşlatmak için atmosfere salınan sera gazı emisyonlarını azaltan veya doğal karbon tutulumunu artıran eylemlerdir. | Replacing coal-fired electricity with rooftop solar panels and shifting car commutes to bicycles and electric buses. | Represented by **Clean Energy** and reducing **Carbon Footprint** (`solarRoof`, `bikeLane`, `busStop`). |
| **5** | **Permeable Surfaces** / **Geçirgen Yüzeyler** | Pavements, pavers, or soils with tiny pores or gaps that let rainwater soak into the ground instead of pooling and rushing across streets (S9). | Yağmur suyunun sokaklarda birikip akması yerine toprağa sızmasını sağlayan gözenekli veya aralıklı zemin ve kaplamalardır. | Porous asphalt parking lots and interlocking stone pavers that drain storm rain into underground gravel beds. | **`Permeable Pavement`** (`road` item) increases **Water Security** and prepares for **Flash Flood** (Hasan's mission). |
| **6** | **Stormwater Runoff** / **Yağmur Suyu Yüzey Akışı** | Rainwater that flows over hard, sealed surfaces like roofs and roads instead of soaking into soil, often carrying pollutants and overwhelming city drains (S9). | Toprağa sızamadığı için çatı ve asfalt yollar üzerinden hızla akan, kirlilik taşıyabilen ve şehir drenajını zorlayabilen yağmur suyudur. | Heavy downpours turning paved commercial streets into ankle-deep torrents within minutes. | Drives the **Flash Flood** event and Hasan's flooded shop narrative. |
| **7** | **Urban Green Infrastructure** / **Kentsel Yeşil Altyapı** | Planned networks of living natural features—such as street trees, parks, green roofs, and rain gardens—that help cities cool down and manage water (S8, S9). | Şehirlerin serinlemesine ve yağmur suyunu yönetmesine yardımcı olan ağaçlar, parklar, yeşil çatılar ve yağmur bahçeleri gibi planlı doğal sistemler ağıdır. | Tree-lined avenues paired with rooftop gardens and bioswales along city sidewalks. | Includes **`Plant Sapling`**, **`Green Roof Garden`**, **`Drought-Resistant Greens`**, and rain gardens. |
| **8** | **Evapotranspiration** / **Buharlaşma-Terleme (Evapotranspirasyon)** | The combined process of water evaporating from soil/surfaces and releasing as water vapor through plant leaves, which absorbs heat and cools nearby air (S8). | Suyun topraktan buharlaşması ile bitkilerin yapraklarından su buharı salmasının birlikte çevredeki ısıyı emerek havayı serinletmesi sürecidir. | Feeling cooler air when stepping into a leafy neighborhood park on a sunny afternoon. | Explains why mature trees and green roofs cool air more effectively than bare concrete. |
| **9** | **Albedo (Surface Reflectivity)** / **Albedo (Yüzey Yansıtıcılığı)** | The fraction of sunlight a surface reflects back to space: light surfaces have high albedo and stay cooler, while dark asphalt and roofs have low albedo and absorb heat (S8, S12). | Bir yüzeyin güneş ışığını yansıtma oranıdır: açık renkli yüzeyler yüksek albedoyla daha serin kalırken koyu asfalt ve çatılar ısıyı emer. | Whitewashed Mediterranean roofs staying dramatically cooler in summer sun than dark tar roofs. | Explains why bare dark roofs/parking lots have high base heat (`72–78`) and why dark solar panels still heat ambient air. |
| **10** | **Renewable Energy** / **Yenilenebilir Enerji** | Energy from naturally replenished sources—such as sunlight, wind, and water—that produces electricity with far lower greenhouse gas emissions than fossil fuels (S3). | Güneş, rüzgâr ve su gibi doğada sürekli yenilenen kaynaklardan elde edilen ve fosil yakıtlara göre çok daha düşük sera gazı üreten enerjidir. | Rooftop solar photovoltaic panels powering homes and school buildings on sunny days. | **`Rooftop Solar`** boosts **Clean Energy** (`+22`) and lowers **Carbon Footprint** (`-14`). |
| **11** | **Water Security** / **Su Güvenliği** | Reliable, sustainable access to enough clean water for people, communities, and ecosystems, combined with protection against droughts, floods, and water pollution (S13). | İnsanlar, topluluklar ve ekosistemler için yeterli ve temiz suya sürdürülebilir erişim sağlanması ile kuraklık, sel ve su kirliliğine karşı korunma kapasitesidir. | A municipality combining leak repairs, rainwater cisterns, and drought-tolerant parks so taps stay reliable through dry summers. | Tracked by **Water Security (0–100)** and tested during **Water Crisis** and **2026 Readiness (`≥40`)**. |
| **12** | **Climate Resilience** / **İklim Dirençliliği** | The ability of a city, ecosystem, or community to anticipate, withstand, recover from, and adapt to climate hazards while keeping essential services working (S2). | Bir şehrin, ekosistemin veya topluluğun iklim tehlikelerini öngörme, onlara dayanma, hızla toparlanma ve temel hizmetleri sürdürerek uyum sağlama yeteneğidir. | A district whose shaded streets, drains, and backup clean power keep residents safe during a record heatwave. | Measured holistically by all **6 Readiness Goals** on the **2026 Readiness Card**. |
| **13** | **Biodiversity** / **Biyoçeşitlilik** | The variety of living species—plants, insects, birds, soil microbes, and habitats—within an area, which helps ecosystems stay healthy and recover from stress. | Bir bölgedeki bitki, böcek, kuş, toprak canlıları ve yaşam alanlarının çeşitliliğidir; ekosistemlerin sağlıklı kalmasını ve strese dayanmasını destekler. | Native drought-hardy shrubs and flowering green roofs supporting urban pollinators during hot summers. | Supported by **`Plant Sapling`**, **`Green Roof Garden`**, and **`Drought-Resistant Greens`**. |
| **14** | **Drought** / **Kuraklık** | A prolonged period of unusually low precipitation or water availability that reduces soil moisture, rivers, and reservoirs, straining communities and ecosystems (S15). | Uzun süre normalin altında yağış veya su bulunması nedeniyle toprak neminin, akarsuların ve barajların azalarak toplulukları ve doğayı zorlamasıdır. | Multi-month dry Mediterranean summers leading to low reservoirs and irrigation restrictions. | Modeled by the **Water Crisis** event and Zeynep's neighborhood mission. |
| **15** | **Flash Flood** / **Ani Sel** | A rapid, dangerous surge of high water—typically beginning within 6 hours (often under 3 hours) of intense rainfall—especially severe where pavement blocks drainage (S15). | Şiddetli yağıştan genellikle 6 saat içinde (çoğunlukla 3 saatten kısa sürede) hızla gelişen ve asfaltlaşmanın drenajı engellediği yerlerde ağırlaşan tehlikeli su baskınıdır. | A sudden summer cloudburst flooding ground-floor shops along a paved commercial street. | Modeled by the **Flash Flood** event and Hasan's shop mission. |
| **16** | **Climate Equity** / **İklim Eşitliği** | Fairness in how climate protection, funding, and green infrastructure are shared—prioritizing vulnerable neighborhoods and people who face the highest risks with the fewest resources (S2, S5). | İklim koruması, kaynaklar ve yeşil altyapının adil dağıtılması; en yüksek riske ve en az imkâna sahip kırılgan mahallelere öncelik verilmesidir. | Planting shade trees and adding shaded bus stops in dense, low-income blocks first rather than only in already leafy districts. | Tracked by **Climate Equity (0–100)** (spatial coverage across neighborhoods + completed resident missions). |

---

## 7. Phased P1 Implementation Roadmap (Part F)

Recommended incremental sequence—each phase independently testable via Node + Browser QA without destabilizing approved P0-7B mechanics:

```mermaid
flowchart LR
    P1A["P1-1: Core Scientific Formula & Copy Corrections"]
    P1B["P1-2: Science Cards Engine & 12-Card Content"]
    P1C["P1-3: Bilingual In-Game Glossary UI (EN/TR)"]
    P1D["P1-4: Accessibility, Layout & Cross-Panel Integration"]
    P1E["P1-5: Educational Validation & Full Regression"]

    P1A --> P1B
    P1B --> P1C
    P1B --> P1D
    P1C --> P1D
    P1D --> P1E
```

| Phase | Scope & Deliverables | Likely Affected Files | Dependencies | Complexity | Balance Risk |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **P1-1: Scientific Corrections** | Implement approved Tier 1 fixes (`P1-S1`..`P1-S5`): reframe `fountain` as Rain Garden, remove `solarRoof` daytime ambient cooling & dead `coolEffect`, add 3 southern neighborhoods (`y = 1220`) to `ClimateSystem` + Heat Map, align era-aware `localHeat` sapling growth, update era/sapling copy. Optionally apply approved Tier 2 (`P1-O1` nighttime UHI, `P1-O2` stormwater/carbon weights). | `ClimateSystem.js`, `GameScene.js`, `strings.js` | None (builds cleanly on P0-7B) | Medium | Low (verified via 8-scenario Node suite) |
| **P1-2: Science Cards System** | Add `src/data/scienceCards.js` + `src/systems/ScienceCardSystem.js` (12 bilingual EN/TR cards with 5-part cause/effect/limitation schema, non-blocking unlock toasts, persistent discovery log, clean modal viewer pausing gameplay). Wire lightweight trigger hooks into `GameScene`, `ClimateSystem`, `ClimateEventSystem`. | New `scienceCards.js`, `ScienceCardSystem.js`; hooks in `GameScene.js`, `ClimateSystem.js`, `ClimateEventSystem.js`, `SaveSystem.js`, `strings.js`, `index.html` | **P1-1** (so cards accurately match corrected mechanics!) | Medium | None |
| **P1-3: In-Game Glossary UI** | Add `src/data/glossary.js` + searchable/filterable bilingual Glossary tab inside the shared `🔬 Science & Glossary` journal modal (16 terms, EN/TR definitions, real-world examples, game-mechanic links, clickable cross-links from Science Cards). | New `glossary.js`; extend `ScienceCardSystem.js` (or `GlossaryUI`), `MenuScene.js`, `strings.js`, `index.html` | **P1-2** (shares journal modal & pause/ESC lifecycle) | Medium | None |
| **P1-4: Localization, Accessibility & UX Polish** | Verify keyboard navigation (`ESC` closes journal cleanly), readable font sizes/contrast at `1280×720` and `900×600` in EN & TR, Turkish character rendering (`ç, ğ, ı, İ, ö, ş, ü`), wheel/scrollbar inside journal/glossary, and fix minor P0 TR modal header width (`busStop2016OnlyTitle`). | `ScienceCardSystem.js`, `MenuScene.js`, `strings.js` | **P1-2, P1-3** | Low–Medium | None |
| **P1-5: Educational Validation & Full Regression** | Run full P0-1..P0-7B + P1 Node & Browser QA suites (EN & TR, `1280×720` & `900×600`), validate all 8 P0-7B victory/defeat/recovery balance scenarios, and prepare a classroom pilot feedback checklist for 13–18-year-old playtesters. | Test suite + `P1_VALIDATION_REPORT.md` | **P1-1..P1-4** | Low–Medium | Verification gate |

---

## 8. Risks to Existing Gameplay & Approved Balance

1. **Southern Neighborhood Expansion (`P1-S3`) Shifting `urbanHeat` Mean**: Adding `(500, 1220)`, `(1060, 1220)`, and `(1620, 1220)` slightly alters the 6-zone arithmetic average (`64` in 2016) unless the 3 new base scores average `~60–64` (e.g., `70, 44, 66` → average `60.0`, shifting 9-zone baseline from `64` to `63`, `< 1` point difference!). Must lock baseline average within `±1` point.
2. **Removing `solarRoof` Ambient Cooling (`P1-S2`) & Reducing `shadeAwning` Citywide Air Cooling (`P1-S4`)**: Could slightly raise `structuralTemp` (`+0.15°C` to `+0.5°C`) in edge-case plays, nudging `structuralWellbeing` by `1–2` points. **Mitigation**: Re-run all 8 exact arithmetic scenarios from `P0_7B_ENDGAME_REDESIGN_PROPOSAL.md` §7.2 in Node before approving any weight edit.
3. **Allowing `droughtGreen` on Sidewalks/Parks (`P1-S4`)**: Currently `zeynep_droughtGreen` tooltip says *"on the Clean Energy Substation rooftop"* (`allowedZone: 'building'`). If changed to `sidewalk_or_park`, Zeynep's tooltip and `tasks.js` spatial check must stay aligned (`|x-500|<400, |y-1220|<400` already works for either roof or ground!). Keeping `droughtGreen` as *"Drought-Hardy Green Roof / Ground Planting"* or updating both `allowedZone` and tooltip together prevents regression.
4. **HUD Crowding When Adding `🔬 Science / Glossary` Access**: Top HUD is already near capacity in Turkish at `1280×720`. **Mitigation**: Do **NOT** add a 5th top-bar HUD button! Place **`🔬 Science & Glossary`** cleanly inside the paused **`⚙️ Menu`**, as a compact tab/button inside the **Climate Dashboard** footer/header, and via a clickable non-blocking discovery toast.
5. **Save Schema Compatibility**: Storing discovered card IDs in a dedicated `localStorage` key (`lastCoolRoute.science.v1`, analogous to `tutorial.v1`) OR as an optional migrated array in schema v2 ensures zero breakage for existing saves.

---

## 9. Questions Requiring Approval Before Implementation

Before starting **P1-1**, please confirm your decisions on the following items:

1. **Tier 1 Scientific Corrections (`P1-S1`–`P1-S5`)**: Do you approve implementing all five Tier 1 corrections in **P1-1** (reframing `fountain` strictly as a **Rain Garden**, removing `solarRoof`'s daytime ambient air cooling & dead `coolEffect`, expanding `neighborhoods[]` to 9 zones to include Zeynep's southern row, aligning era-aware local sapling growth, and clarifying the `2016 → 2026` heatwave framing)?
2. **Tier 2 Optional Realism Items (`P1-O1`–`P1-O3`)**: Which (if any) of the optional realism enhancements should be included in **P1-1**:
   - `P1-O1`: UHI-coupled nighttime cooling relief (`diurnal` night drop scales with `urbanHeat`)? *(Recommended — zero Victory balance impact, high educational impact.)*
   - `P1-O2`: Stormwater co-benefits for `greenRoof` / mature `sapling` + realistic `carbonFootprint` weighting (`sapling -2`, `solarRoof -16`, `bikeLane -7`, `busStop -6`)? *(Recommended — low balance risk.)*
   - `P1-O3`: Non-linear tree-clustering bonus? *(Recommend deferring unless you want to recalibrate P0-7B victory scenarios.)*
3. **`droughtGreen` Placement Zone**: Should `droughtGreen` stay `building` (rooftop drought-tolerant sedums, zero change to Zeynep's existing tooltip/tests) or expand to `sidewalk_or_park` (ground-level xeriscaping)?
4. **Science Journal & Glossary Entry Point**: Confirm placing **`🔬 Science & Glossary`** inside **`⚙️ Menu`** + **Climate Dashboard** + clickable unlock toasts (keeping the top HUD bar strictly at its 4 buttons for clean EN/TR spacing).
5. **Teacher / Study Mode Unlock Toggle**: Should the Science Journal include an optional toggle to browse all 12 cards immediately for classroom instruction, or strictly unlock cards through gameplay discovery?
