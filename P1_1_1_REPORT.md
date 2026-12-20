# Phase P1-1.1 Report — Spatial Coverage & Diurnal Continuity Corrections

**Project:** 42°C: The Last Cool Route (Phaser 3.55.2, Vanilla JS)  
**Scope:** Fix the two confirmed issues from `P1_1_FINAL_REVIEW.md` (eastern map overhang exclusion and abrupt 06:00 / 22:00 diurnal jumps), plus a read-only rationale and uncertainty assessment of carbon scoring. Zero changes were made to neighborhood coordinates, baseline values, cooling/carbon weights, event penalties, infrastructure costs, mission requirements, or Victory/Defeat criteria. Science Cards and Glossary remain deferred to later phases.

---

## 1. Exact Old vs. New Formulas

### 1.1 Spatial Assignment (`ClimateSystem.js:computeUrbanHeatProfile()`)

| Component | Old (P1-1) | New (P1-1.1) |
| :--- | :--- | :--- |
| **Zone Assignment Rule** | Nearest of 9 neighborhoods **only if** `bestDist <= 480` (`maxCatchmentRadius = 480`) | Pure 9-zone Voronoi partition over all valid items (`Number.isFinite(item.x) && Number.isFinite(item.y)`): always assigns to single nearest neighborhood `bestIdx` (`0..8`) |
| **Valid Eastern Overhang Coverage (`x ≈ 2060..2460`)** | Excluded (`8.47%–12.19%` of valid road/sidewalk area dropped from `localHeat`, `urbanHeat`, Heat Map, `climateEquity`) | **100.00% covered** — assigned to nearest eastern neighborhood (Zone 3, 6, or 9) with zero double-counting |
| **Neighborhood Coordinates, Baselines & Weights** | 9 blocks `{500, 1060, 1620} × {420, 820, 1220}`, baselines `[72, 42, 64, 78, 58, 70, 74, 46, 68]` | **Unchanged** |

### 1.2 Diurnal & Nighttime UHI Cooling (`ClimateSystem.js:getTemperatureBreakdown()` & `GameScene.js:update()`)

- **Old (P1-1):**
  ```js
  const hour = scene.gameData?.hour ?? 8;
  if (hour >= 12 && hour <= 17) {
      diurnal = 4;
  } else if (hour < 6 || hour > 21) {
      const clampedUhi = Phaser.Math.Clamp(urbanHeatVal, 35, 75);
      const uhiFactor = (clampedUhi - 35) / 40;
      diurnal = Number((-5.5 + uhiFactor * 3.5).toFixed(1));
  }
  ```
  - Refreshed only when `activeClock.hour !== prevHour` ([GameScene.js:3194](src/scenes/GameScene.js#L3194)), creating abrupt `2.3°C–5.5°C` jumps at `05:59→06:00` and `21:59→22:00`.

- **New (P1-1.1):**
  ```js
  const hour = Number.isFinite(scene.gameData?.hour) ? scene.gameData.hour : 8;
  const minute = Number.isFinite(scene.gameData?.minute) ? scene.gameData.minute : 0;
  const timeOfDay = ((hour + minute / 60) % 24 + 24) % 24;
  if (timeOfDay >= 12 && timeOfDay < 18) {
      diurnal = 4;
  } else {
      let nightWeight = 0;
      if (timeOfDay <= 5 || timeOfDay >= 23) {
          nightWeight = 1;
      } else if (timeOfDay > 5 && timeOfDay < 7) {
          const u = (timeOfDay - 5) / 2;
          nightWeight = 0.5 * (1 + Math.cos(Math.PI * u));
      } else if (timeOfDay > 21 && timeOfDay < 23) {
          const u = (timeOfDay - 21) / 2;
          nightWeight = 0.5 * (1 - Math.cos(Math.PI * u));
      }
      if (nightWeight > 0) {
          const clampedUhi = Phaser.Math.Clamp(urbanHeatVal, 35, 75);
          const uhiFactor = (clampedUhi - 35) / 40;
          const fullNightCooling = -5.5 + uhiFactor * 3.5;
          const scaled = Number((fullNightCooling * nightWeight).toFixed(1));
          diurnal = Object.is(scaled, -0) ? 0 : scaled;
      }
  }
  ```
  - In [GameScene.js:3194-3201](src/scenes/GameScene.js#L3194-L3201), whenever game minutes advance, `updateLiveTemperature()` evaluates smoothly (using the existing `_lastHudTempKey` dirty guard so HUD text redraws **only** when the displayed `0.1°C` value changes) and refreshes the Climate Dashboard only on hour change or displayed `0.1°C` temperature change.
  - `computeBaseTemperature(false)` (`structuralTemp`) and `structuralWellbeing` remain **100% independent of `hour` and `minute`**.

### 1.3 Changed Files
- [ClimateSystem.js](src/systems/ClimateSystem.js) (`computeUrbanHeatProfile()`, `getTemperatureBreakdown()`)
- [GameScene.js](src/scenes/GameScene.js) (`update()` clock-tick temperature sync)
- [index.html](index.html) (`?v=p11` → `?v=p111`)

---

## 2. Explanation of the Transition Function

A **raised-cosine (half-cosine) ramp** (`0.5 * (1 ± cos(π * u))`) over two symmetric 2-hour twilight windows centered at `06:00` (`[05:00, 07:00]`) and `22:00` (`[21:00, 23:00]`) was selected because:
1. **`C¹` smooth at both endpoints:** Its slope is `0` at `05:00`, `07:00`, `21:00`, and `23:00`, preventing sudden slope kinks or temperature spikes.
2. **Bounded minute-by-minute rate:** Even at maximum nighttime cooling (`urbanHeat <= 35`, `-5.5°C`), peak rate of change is `5.5 * (π / 4) / 60 = 0.072°C/min` (`<= 0.1°C` per game minute).
3. **Zero impact outside transition windows:** Temperatures at `00:00–05:00`, `07:00–11:59` (including `08:00` start), `12:00–17:59` (`42.0°C` unadapted 2026 peak), `18:00–21:00`, and `23:00–23:59` are **100% identical** (`0.0°C` delta) to P1-1.
4. **Preserves UHI physics:** High-UHI paved cities (`urbanHeat >= 75`) cool gently toward `-2.0°C` across sunset, while vegetated low-UHI cities (`urbanHeat <= 35`) cool steadily toward `-5.5°C`.

---

## 3. Before / After Temperature Tables

### 3.1 2016 Baseline (`base = 34.0°C`, `urbanHeat = 64`, `fullNight = -3.0°C`)

| Time | Old Diurnal | Old Temp | New Diurnal | New Temp | Delta (New − Old) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `05:00` | `-3.0°C` | `31.0°C` | `-3.0°C` | `31.0°C` | `0.0°C` |
| `05:30` | `-3.0°C` | `31.0°C` | `-2.5°C` | `31.5°C` | `+0.5°C` |
| `05:59` | `-3.0°C` | `31.0°C` | `-1.5°C` | `32.5°C` | `+1.5°C` |
| `06:00` | `0.0°C` | `34.0°C` | `-1.5°C` | `32.5°C` | `-1.5°C` |
| `06:15` | `0.0°C` | `34.0°C` | `-0.9°C` | `33.1°C` | `-0.9°C` |
| `06:30` | `0.0°C` | `34.0°C` | `-0.4°C` | `33.6°C` | `-0.4°C` |
| `07:00` | `0.0°C` | `34.0°C` | `0.0°C` | `34.0°C` | `0.0°C` |
| `20:00` | `0.0°C` | `34.0°C` | `0.0°C` | `34.0°C` | `0.0°C` |
| `21:00` | `0.0°C` | `34.0°C` | `0.0°C` | `34.0°C` | `0.0°C` |
| `21:30` | `0.0°C` | `34.0°C` | `-0.4°C` | `33.6°C` | `-0.4°C` |
| `21:59` | `0.0°C` | `34.0°C` | `-1.4°C` | `32.6°C` | `-1.4°C` |
| `22:00` | `-3.0°C` | `31.0°C` | `-1.5°C` | `32.5°C` | `+1.5°C` |
| `22:15` | `-3.0°C` | `31.0°C` | `-2.0°C` | `32.0°C` | `+1.0°C` |
| `22:30` | `-3.0°C` | `31.0°C` | `-2.5°C` | `31.5°C` | `+0.5°C` |
| `23:00` | `-3.0°C` | `31.0°C` | `-3.0°C` | `31.0°C` | `0.0°C` |
| `00:00` | `-3.0°C` | `31.0°C` | `-3.0°C` | `31.0°C` | `0.0°C` |

### 3.2 2026 Unadapted (`base = 38.0°C`, `urbanHeat = 72`, `fullNight = -2.3°C`) & 2026 Green City (`base = 38.0°C`, `urbanHeat = 35`, `fullNight = -5.5°C`)

| Time | 2026 Unadapted (Old → New) | 2026 Green City (Old → New) |
| :---: | :---: | :---: |
| `05:00` | `35.7°C → 35.7°C` (`0.0`) | `32.5°C → 32.5°C` (`0.0`) |
| `05:30` | `35.7°C → 36.1°C` (`+0.4`) | `32.5°C → 33.3°C` (`+0.8`) |
| `05:59` | `35.7°C → 36.8°C` (`+1.1`) | `32.5°C → 35.2°C` (`+2.7`) |
| `06:00` | `38.0°C → 36.9°C` (`-1.1`) | `38.0°C → 35.2°C` (`-2.8`) |
| `06:15` | `38.0°C → 37.3°C` (`-0.7`) | `38.0°C → 36.3°C` (`-1.7`) |
| `06:30` | `38.0°C → 37.7°C` (`-0.3`) | `38.0°C → 37.2°C` (`-0.8`) |
| `07:00` | `38.0°C → 38.0°C` (`0.0`) | `38.0°C → 38.0°C` (`0.0`) |
| `20:00` | `38.0°C → 38.0°C` (`0.0`) | `38.0°C → 38.0°C` (`0.0`) |
| `21:00` | `38.0°C → 38.0°C` (`0.0`) | `38.0°C → 38.0°C` (`0.0`) |
| `21:30` | `38.0°C → 37.7°C` (`-0.3`) | `38.0°C → 37.2°C` (`-0.8`) |
| `21:59` | `38.0°C → 36.9°C` (`-1.1`) | `38.0°C → 35.3°C` (`-2.7`) |
| `22:00` | `35.7°C → 36.9°C` (`+1.2`) | `32.5°C → 35.3°C` (`+2.8`) |
| `22:15` | `35.7°C → 36.4°C` (`+0.7`) | `32.5°C → 34.2°C` (`+1.7`) |
| `22:30` | `35.7°C → 36.1°C` (`+0.4`) | `32.5°C → 33.3°C` (`+0.8`) |
| `23:00` | `35.7°C → 35.7°C` (`0.0`) | `32.5°C → 32.5°C` (`0.0`) |
| `00:00` | `35.7°C → 35.7°C` (`0.0`) | `32.5°C → 32.5°C` (`0.0`) |

*(Midday `12:00–17:59` remains `+4.0°C` → `42.0°C` in unadapted 2026.)*

---

## 4. Spatial Coverage & Assignment Results

Scanned across the entire playable coordinate box `[100..2460] × [100..1360]` (10px step across all 4 valid placement zone types):
- **`building`:** **100.00%** assigned to exactly 1 neighborhood (`0` unmapped, `0` double-counted).
- **`sidewalk`:** **100.00%** assigned to exactly 1 neighborhood (`0` unmapped — previously `11.12%` unmapped).
- **`sidewalk_or_park`:** **100.00%** assigned to exactly 1 neighborhood (`0` unmapped — previously `8.47%` unmapped).
- **`road`:** **100.00%** assigned to exactly 1 neighborhood (`0` unmapped — previously `12.19%` unmapped).
- **Eastern overhang spot checks:** `(2460, 220)` → Zone 3 (`localHeat[2] -5`), `(2460, 675)` → Zone 6 (`localHeat[5] -10`), `(2460, 1068)` → Zone 9 (`localHeat[8] -14`), `coveredAreas = 3/9`, `climateEquity = 32/100`.
- **Consistency:** `localHeat`, `urbanHeat`, `climateEquity`, and the 9-zone Heat Map all read from `computeUrbanHeatProfile()`.

---

## 5. Carbon Footprint Scoring — Read-Only Rationale & Uncertainty Assessment

*(No carbon weights were modified.)*

All `carbonFootprint` values ([ClimateSystem.js:423-431](src/systems/ClimateSystem.js#L423-L431)) are **relative 0–100 educational game-model scores** (lower is better), **not** measured tonnes of CO₂e or full lifecycle carbon inventories (LCA):

| Item | Game Score Delta | Rationale | Key Real-World Uncertainties |
| :--- | :---: | :--- | :--- |
| **`solarRoof`** | **`-16`** | Primary urban mitigation lever displacing fossil-fuel grid power (IPCC AR6 WGIII Ch. 8). | Actual abatement depends heavily on local grid carbon intensity, panel capacity, solar irradiance, and embodied manufacturing emissions (not modeled). |
| **`bikeLane`** | **`-7`** | Active-mobility modal shift replacing short car trips (IPCC AR6 WGIII Ch. 10). | Real reduction depends on network connectivity, ridership adoption, and which trips are replaced (car vs. walking/transit). |
| **`busStop`** | **`-6`** | Public transit access reducing private car dependence (IPCC AR6 WGIII Ch. 10). | Depends on bus fuel type (diesel vs. electric), occupancy, and service frequency. |
| **`greenRoof`** | **`-6`** | Building thermal insulation reducing summer AC electricity demand + modest biomass uptake (U.S. EPA; UNEP). | Strongly varies by building insulation baseline, substrate depth, climate zone, and grid mix; embodied materials are omitted. |
| **`droughtGreen`** | **`-2`** | Lightweight xeriscaped rooftop vegetation providing smaller building insulation & carbon uptake than deep green roofs. | Highly uncertain/small direct carbon effect; primarily a low-water adaptation measure. |
| **`sapling`** | **`-1` (2016) / `-2` (2026)** | Reflects minimal carbon uptake of newly planted saplings vs. modest direct sequestration + indirect shade cooling savings of mature urban trees (IPCC AR6 WGIII Ch. 8). | Species, growth rate, mortality, maintenance emissions, and whether shade actually offsets fossil-powered AC vary widely. |

- **Double-Counting Check:** `carbonFootprint` and `cleanEnergy` are independent formulas in `ClimateSystem.js`; neither reads the other, and completed missions do not add carbon points. Shared infrastructure (`solarRoof`, `greenRoof`, `bikeLane`, `busStop`) improves both indicators because clean energy and low-carbon mobility simultaneously increase clean-energy share and reduce emissions (aligned co-benefits, not mathematical double-counting).
- **Educational Suitability Recommendation:** **Suitable for ages 13–18** as a directional comparative model (teaching that power and transport decarbonization outweigh single-tree planting for emissions), **provided** P1-2 Science Cards / Glossary include an explicit simplification disclaimer stating these are relative game scores rather than lifecycle CO₂ measurements.

---

## 6. Automated & Browser Test Results

### 6.1 Static Syntax & Automated Node Verification
- **JS Syntax Checks (`node --check` on all 14 `src/` files):** **PASS** (0 errors).
- **Existing P1-1 Suite:** **13/13 PASS** (including all 8 P0-7B balance scenarios, 9 neighborhoods, Hasan/Flash Flood, Collapse, 2016 Soft-Lock, SaveSystem v2, EN/TR parity).
- **New P1-1.1 Suite:** **5/5 PASS**:
  1. 100% spatial assignment across all 4 valid zone types (`building`, `sidewalk`, `sidewalk_or_park`, `road`) with zero exclusions and zero duplicate IDs.
  2. Eastern overhang (`x = 2060..2460`), map edges, and corners update `localHeat`, `urbanHeat`, and `climateEquity`; non-finite coordinates safely ignored.
  3. Minute-by-minute continuity check across all 120 sunrise minutes (`05:00–07:00`) and 120 sunset minutes (`21:00–23:00`) for 2016 baseline, 2026 unadapted, and 2026 green cities: max 1-minute step `<= 0.1°C`, zero `-0.0`, `42.0°C` unadapted 2026 midday peak preserved, and `structuralTemp` / `structuralWellbeing` invariant across all hours.
  4. Save/load during twilight (`05:30` and `22:15`) restores identical temperature with zero spike.
  5. All 6 additional P1-1 final-review scenarios (`A`–`F`) pass expected Victory/Defeat/Collapse rules, with Scenario `F` now mapping east-edge `x = 2400` infrastructure to Zone 3 (`localHeat[2] = 59`, `climateEquity = 32`).

### 6.2 Live Browser QA (`http://localhost:8080/?cb=p111qa`, 1280×720, EN & TR)
- **Console errors:** `0` | **Failed network requests:** `0` (`50/50` HTTP `200`, Phaser 3.55.2 + all 14 `?v=p111` scripts).
- **Eastern Overhang Verification (EN):** Placed `Shade Awning` on far-east horizontal sidewalk (`x ≈ 2235 > 2150`, past `x = 1900` road). `Climate Equity` immediately rose `12/100 → 19/100` (`+7`) and nearest eastern Heat Map badge (`Apartment Blocks Beta`) immediately dropped `70/100 → 60/100` (`-10`).
- **Live Sunset Continuity (`21:00 → 22:00 → 23:00`):**
  - `20:59`: `34.2°C` (`Time-of-Day/UHI 0.0°C`)
  - `21:46`: `33.3°C` (`-0.8°C`)
  - `22:06`: `32.6°C` (`-1.5°C`)
  - `22:22`: `32.0°C` (`-2.0°C`)
  - `22:42`: `31.6°C` (`-2.6°C`)
  - `22:50`: `31.5°C` (saved) → Reload → Continue → `23:00`: `31.4°C` (`-2.8°C`), confirming smooth `0.1°C` steps across `22:00` and spike-free Save/Reload persistence.
- **Turkish (TR) Localization:** Live language switch verified cleanly (`42°C: Son Serin Rota`, `Saat/Kentsel Isı -2.9°C`, `İklim Paneli`, `Isı Haritası: Açık`, `Isı riski XX/100` badges, zero clipping or broken Turkish diacritics).

---

## 7. Remaining Limitations
- **Midday Diurnal Plateau (`12:00` / `18:00`):** Only sunrise (`05:00–07:00`) and sunset (`21:00–23:00`) nighttime transitions were smoothed in P1-1.1 per scope; the midday `+4.0°C` band (`12:00–17:59`) remains a step plateau to keep daytime temperatures unchanged outside twilight windows.
- **Voronoi Tie-Breaking on Exact Borders:** Items placed at mathematically equidistant border lines (e.g. `y = 620`, `x = 780`) deterministically assign to the lower-index (north/west) zone via `<` comparison, preventing double-counting.
- **Educational Framing (`P1-2` / `P1-3`):** Carbon simplification disclaimers, water-security/stormwater framing, and cause-and-effect explanations will be surfaced to students in P1-2 Science Cards and P1-3 Glossary.
