# P1-1 Final Review — Scientific Consistency & Edge-Case Audit

**Status:** Strictly Read-Only Audit  
**Source Modification Statement:** **Zero source files, formulas, gameplay balance values, localization strings, or UI files were modified during this review.** All checks were executed in a read-only Node sandbox against the unmodified workspace files.

---

## 1. Water Security vs. Stormwater Retention

### 1.1 Code-Verified Formula
In [ClimateSystem.js:408-419](src/systems/ClimateSystem.js#L408-L419):
```js
const matureTreeWaterBonus = is2016 ? 0 : (saplings * 2);
const waterSecurity = clamp(
    15
    - coolingFountains * 4
    + permeablePavements * 12
    + rainCollectors * 18
    + waterSaving * 14
    + droughtGreens * 8
    + greenRoofs * 5
    + matureTreeWaterBonus
    + (impacts.waterDelta || 0)
);
```

### 1.2 Findings
1. **What `waterSecurity` actually represents in the game:** It is a composite **0–100 urban water resilience index** combining *both* drought/supply conservation (`rainCollector +18`, `waterSaving +14`, `droughtGreen +8`, `fountain -4`) *and* stormwater infiltration/retention (`permeablePavement +12`, `greenRoof +5`, `mature sapling +2`), plus persistent event deltas (`impacts.waterDelta` from both `waterCrisis` and `flashFlood`).
2. **Real-world science of `greenRoof (+5)` and `mature sapling (+2)`:** Green roofs and mature street trees primarily provide **stormwater retention, rainfall interception, and slowed peak runoff** (U.S. EPA Green Infrastructure Portal), **not** municipal potable water supply reliability during a meteorological drought. However, slower runoff and tree-pit infiltration do support urban soil moisture and local groundwater recharge where soils are unsealed.
3. **Overlap with Flash Flood preparedness & double-counting check:**
   - `sapling` is **not** counted in `flashFlood` preparedness ([ClimateEventSystem.js:346-354](src/systems/ClimateEventSystem.js#L346-L354)), so `+2` for mature 2026 trees is **not** double-counted.
   - `greenRoof` **is** counted in `flashFlood` preparedness (`floodUnits = permCount + greenRoof + rainCollector`, which can earn `+6 waterDelta` if prepared) **and** grants `+5` directly in `waterSecurity`—mirroring the exact dual pattern already used for `permeablePavement` (`+12` direct + `flashFlood` credit) and `rainCollector` (`+18` direct + `waterCrisis`/`flashFlood` credit). Within `waterSecurity` itself, neither `greenRoof` nor `sapling` is counted twice.
4. **`fountain` (`-4`) consistency across lifecycle:**
   - **Placement:** `GameScene.tryPlaceItem()` ([GameScene.js:1395-1430](src/scenes/GameScene.js#L1395-L1430)) appends the record to `this.placedItems` and calls `this.refreshClimateDashboard()`, applying `-4` immediately and once per fountain.
   - **Removal:** Confirmed across `src/`—there is **no** infrastructure removal or demolition mechanic in the game.
   - **Save/Load:** [SaveSystem.js](src/systems/SaveSystem.js) stores `placedItems` and restores them into `scene.placedItems`; `ClimateSystem.refreshDashboard()` recomputes `waterSecurity` from scratch rather than mutating a persistent counter, so `-4` is never duplicated across reloads.
   - **Era transitions:** `getActiveEraPlacedItems(is2016)` ([GameScene.js:277-283](src/scenes/GameScene.js#L277-L283)) includes only `(eraBuilt || 2016) === 2016` in `2016` and all items in `2026`. A fountain built in `2016` applies `-4` in both eras; a fountain built in `2026` applies `-4` only in `2026`.

### 1.3 Recommendation (Not Implemented)
- **Keep** `greenRoof (+5)`, `mature sapling (+2)`, and `fountain (-4)` as implemented, and **reinterpret/label** the indicator clearly in P1-2 Science Cards and Glossary as **"Water Security & Stormwater Retention"** so students understand why green roofs and trees raise the score (runoff capture/infiltration) while `fountain` lowers it (potable water draw).

---

## 2. Complete Spatial Coverage

### 2.1 Code-Verified Geometry
- **Playable world bounds (`checkPlacementValidity`):** `worldX ∈ [100, 2460]`, `worldY ∈ [100, 1360]` ([GameScene.js:1537](src/scenes/GameScene.js#L1537)).
- **Road grid:** `roadY = [220, 620, 1020]`, `roadX = [220, 780, 1340, 1900]` ([GameScene.js:422-423](src/scenes/GameScene.js#L422-L423)).
- **9 Neighborhood centers (`getNeighborhoodDefinitions()`):** Grid `{500, 1060, 1620} × {420, 820, 1220}` ([ClimateSystem.js:8-20](src/systems/ClimateSystem.js#L8-L20)).
- **Catchment & Tie-Breaking (`computeUrbanHeatProfile()`):** Assigns each item to the nearest neighborhood using `if (dist < bestDist)` and `bestDist <= 480` ([ClimateSystem.js:34-49](src/systems/ClimateSystem.js#L34-L49)).

### 2.2 Edge-Case Scan Results (5px Grid Across `[100..2460] × [100..1360]`)

| Placement Zone | Valid Sampled Points | Points `> 480px` (Unmapped) | Unmapped % | Max Distance to Nearest Center |
| :--- | :---: | :---: | :---: | :--- |
| `building` (all 6 rooftops) | `15,990` | `0` | **`0.00%`** | `188.68 px` at `(340, 320)` |
| `sidewalk` | `17,048` | `1,895` | **`11.12%`** | `877.85 px` at `(2460, 165)` |
| `sidewalk_or_park` | `22,378` | `1,895` | **`8.47%`** | `877.85 px` at `(2460, 165)` |
| `road` | `29,625` | `3,611` | **`12.19%`** | `872.25 px` at `(2460, 185)` |

#### Representative Coordinate Checks
- **Western & Southern boundaries (100% captured):** `(100, 170)` → Zone 1 (`471.70 px <= 480`); `(1900, 1360)` → Zone 9 (`313.05 px <= 480`); Substation corner `(340, 1120)` → Zone 7 (`188.68 px`); Cooling Center corner `(1780, 1320)` → Zone 9 (`188.68 px`).
- **Eastern road/sidewalk overhang (`x > ~2055` along `y = 220, 620, 1020`) — Confirmed Exclusion:**
  - `(2060, 220)` → `483.32 px` from Zone 3 (`captured: false`).
  - `(2460, 220)` → `863.48 px` from Zone 3 (`captured: false`).
  - `(2460, 1020)` → `863.48 px` from Zone 6 (`captured: false`).
  - **Impact:** Structures placed on the eastern road/sidewalk extension (`x ≈ 2060..2460`) still count toward citywide `rawInfra`, `waterSecurity`, `cleanEnergy`, and `carbonFootprint`, **but are silently excluded** from `localHeat`, `urbanHeat`, Heat Map, and `climateEquity`.
- **Voronoi Tie-Breaking on Exact Borders:**
  - Example: `(500, 620)` (road between Zone 1 `(500, 420)` and Zone 4 `(500, 820)`, both `200.00 px` away) or `(780, 420)` (road between Zone 1 and Zone 2, both `280.00 px` away).
  - Strict `<` (`dist < bestDist`) deterministically assigns exact ties to the lower-index (northern/western) zone (`Zone 1`), ensuring zero double-counting, though a `permeablePavement` placed on `y = 620` right above Central District Parking Lot (`Zone 4`) cools `Zone 1` instead of `Zone 4`.
- **Consistency across systems:** `localHeat`, `urbanHeat`, `climateEquity`, and `updateHeatMap()` all read from the same `getNeighborhoodDefinitions()` and `computeUrbanHeatProfile()` pipeline ([ClimateSystem.js:333-346, 400-435](src/systems/ClimateSystem.js#L333-L346)).

### 2.3 Recommendations (Not Implemented)
1. **Unmapped Eastern Strip (`8.47%–12.19%` of road/sidewalk area):** In a future cleanup, either remove the `480px` cutoff in `computeUrbanHeatProfile()` (pure Voronoi partition over all 9 zones so 100% of playable map coordinates map to their nearest eastern block) OR clamp eastern road/sidewalk placement to `worldX <= 2050`.
2. **Optional:** Document border tie-breaking (`y = 620` / `x = 780`) or keep pure Voronoi as an acceptable spatial simplification.

---

## 3. Carbon Footprint Formula

### 3.1 Code-Verified Formula & Rationale
In [ClimateSystem.js:423-431](src/systems/ClimateSystem.js#L423-L431):
```js
const treeCarbonCredit = saplings * (is2016 ? 1 : 2);
const carbonFootprint = clamp(100 - (
    treeCarbonCredit +
    busStops * 6 +
    bikeLanes * 7 +
    solarRoofs * 16 +
    greenRoofs * 6 +
    droughtGreens * 2
));
```
*Note: All values are **relative 0–100 game-model scores** (lower is better), not measured tonnes of CO₂e.*

- **`sapling` (`5 → 1` in 2016 / `2` in 2026):** Prevents cheap `2 EC` street trees from outperforming dedicated energy/transport decarbonization; reflects modest per-tree sequestration & indirect shade savings (IPCC AR6 WGIII Ch. 8).
- **`busStop` (`4 → 6`) & `bikeLane` (`6 → 7`):** Reflects modal-shift transport emissions reductions (IPCC AR6 WGIII Ch. 10 Avoid-Shift-Improve).
- **`solarRoof` (`14 → 16`):** Reinforces clean electricity generation as the primary urban carbon mitigation lever.
- **`greenRoof` (`6`, unchanged):** Captures building thermal insulation / HVAC electricity savings.
- **`droughtGreen` (`0 → 2`, new):** Modest vegetated roof insulation & carbon uptake co-benefit.

### 3.2 Double-Counting & Strategy Comparison (2026)

| Strategy Build | Carbon Footprint | Clean Energy | Urban Heat | Water Security |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline (`0` builds)** | `94` | `18` | `72` | `15` |
| **Tree-heavy (`10` saplings, `20 EC`)** | `74` (`-20`) | `18` | `64` | `35` |
| **Green Roof + Drought (`4` greenRoof, `2` drought, `50 EC`)** | `66` (`-28`) | `50` | `64` | `51` |
| **Transit + Solar (`2` busStops, `2` solar, `50 EC`)** | `50` (`-44`) | `62` | `72` | `15` |
| **Solar + Bike (`2` solar, `4` bikes, `40 EC`)** | `34` (`-60`) | `74` | `72` | `15` |

- **Double-counting check:** `cleanEnergy` and `carbonFootprint` are computed independently ([ClimateSystem.js:420-431](src/systems/ClimateSystem.js#L420-L431)); neither feeds into the other, and missions do not add carbon points.
- **Balance check:** `Solar + Bike` is now appropriately the top decarbonization strategy (`Carbon 34`), whereas `Tree-heavy` (`Carbon 74`) no longer eclipses power/transit investments, while still remaining essential for `urbanHeat` and `structuralWellbeing`.

---

## 4. Nighttime UHI Formula

### 4.1 Code-Verified Formula
In [ClimateSystem.js:101-124](src/systems/ClimateSystem.js#L101-L124):
```js
if (hour >= 12 && hour <= 17) {
    diurnal = 4;
} else if (hour < 6 || hour > 21) {
    const urbanHeatVal = Number.isFinite(urbanHeatOverride)
        ? urbanHeatOverride
        : this.computeUrbanHeatProfile(activePlaced).urbanHeat;
    const clampedUhi = Phaser.Math.Clamp(urbanHeatVal, 35, 75);
    const uhiFactor = (clampedUhi - 35) / 40;
    diurnal = Number((-5.5 + uhiFactor * 3.5).toFixed(1));
}
```

### 4.2 Continuity & Boundary Verification (2026)

| Hour | Unadapted (`urbanHeat = 72`) `diurnal` / `liveTemp` / `structuralTemp` | Moderately Adapted (`urbanHeat = 63`) `diurnal` / `liveTemp` / `structuralTemp` |
| :---: | :---: | :---: |
| `05:00` | `-2.3°C` / `35.7°C` / `38.0°C` | `-3.1°C` / `32.4°C` / `35.5°C` |
| `06:00` | `0.0°C` / `38.0°C` / `38.0°C` | `0.0°C` / `35.5°C` / `35.5°C` |
| `11:00` | `0.0°C` / `38.0°C` / `38.0°C` | `0.0°C` / `35.5°C` / `35.5°C` |
| `12:00`–`17:00` | `+4.0°C` / `42.0°C` / `38.0°C` | `+4.0°C` / `39.5°C` / `35.5°C` |
| `18:00`–`21:00` | `0.0°C` / `38.0°C` / `38.0°C` | `0.0°C` / `35.5°C` / `35.5°C` |
| `22:00`–`23:00` | `-2.3°C` / `35.7°C` / `38.0°C` | `-3.1°C` / `32.4°C` / `35.5°C` |

- **Within nighttime window (`22:00..05:59`):** Smooth, continuous linear function of `urbanHeat ∈ [35, 75]` mapping `35 → -5.5°C` and `75 → -2.0°C`.
- **Day/Night boundary transitions (`05:59→06:00` and `21:59→22:00`):** As with the existing `11:59→12:00` (`+4.0°C`) and `17:59→18:00` (`-4.0°C`) diurnal bands, temperature updates hourly (`GameScene.js:3194-3197`), producing an intentional step transition when entering (`-2.3°C` to `-5.5°C`) or leaving (`+2.3°C` to `+5.5°C`) the nighttime band.
- **Victory / Structural Independence:** `structuralTemp` (`computeBaseTemperature(false)`) and `structuralWellbeing` remain **100% invariant** across all 24 hours (`38.0°C / 32` unadapted, `35.5°C / 44` adapted).

---

## 5. Hasan Mission Cost Consistency

### 5.1 Objective Breakdown & Cost Reconciliation
- **Objective 1 (`hasan_greenRoof`):** `greenRoof` on an adjacent building (`|x - 500| <= 750 && |y - 820| <= 520`: Apartments Alpha `(500, 420)`, Metropolitan Hospital `(1060, 820)`, or Clean Energy Substation `(500, 1220)`). Cost: **`10 EC`** in 2016 / **`15 EC`** in 2026 (`Math.ceil(10 * 1.5)`).
- **Objective 2 (`hasan_pavement`):** `permeablePavement` within `|x - 500| < 400 && |y - 820| < 400`. Cost: **`5 EC`** in 2016 / **`8 EC`** in 2026 (`Math.ceil(5 * 1.5)`).
- **Objective 3 (`hasan_collector`):** `rainCollector` within `|x - 500| < 400 && |y - 820| < 400`. Cost: **`5 EC`** in 2016 / **`8 EC`** in 2026 (`Math.ceil(5 * 1.5)`).
- **Total Hasan Mission Cost:** **`10 + 5 + 5 = 20 EC` (2016)** and **`15 + 8 + 8 = 31 EC` (2026)** — explaining why the single Green Roof objective is `10 / 15 EC` while the full 3-part mission totals `20 / 31 EC`.

### 5.2 Cross-System Consistency Check
- [tasks.js:88-116](src/data/tasks.js#L88-L116): Defines `hasan_greenRoof`, `hasan_pavement`, `hasan_collector`.
- [GameScene.js:1869](src/scenes/GameScene.js#L1869): `completeMission('hasanHelp')` evaluates `TaskRegistry` directly.
- [ClimateEventSystem.js:346-354](src/systems/ClimateEventSystem.js#L346-L354): `evaluatePreparedness('flashFlood')` uses `permCount + countType('greenRoof') + countType('rainCollector')` (note: Flash Flood preparedness is citywide, whereas Hasan's mission checks neighborhood adjacency—documented as intentional).
- [EndgameSystem.js:102-118](src/systems/EndgameSystem.js#L102-L118): `computePureEraBuildCost('hasanHelp', is2016)` uses the exact same `|x - 500| <= 750 && |y - 820| <= 520` and `< 400` bounds and `getItemCostForEra()` (`20 EC` / `31 EC`), so Collapse and 2016 Soft-Lock affordability checks match `TaskRegistry` 100%.
- **Achievability in both eras:** `greenRoof`, `permeablePavement`, and `rainCollector` are all eligible in both 2016 and 2026 Recovery Mode (`isItemEligibleInEra`).

---

## 6. Additional Balance Regression Results

Tested deterministically in Node against the unmodified P1-1 codebase (`2026`, `08:00`):

| Scenario | `urbanHeat` | `waterSecurity` | `cleanEnergy` | `carbonFootprint` | `climateEquity` | `sWb` | Result |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **A. Green Roof + Mature Trees** (`3` greenRoofs, `3` saplings, flood/water prep, `1` solar, `3` missions) | `58` | `95` | `64` | `54` | `74` | `77` | **Victory (6/6)** |
| **B. Fountain-Heavy City** (`6` fountains, `0` collectors/waterSaving, `dmg 2`) | `61❌` | `0❌` | `40` | `76` | `57` | `23❌` | **Defeat (1/6)** *(no Collapse while `ec=200`)* |
| **C. Solar Roof + Bike Lane Only** (`3` solar, `4` bikes, `dmg 3`) | `84❌` | `0❌` | `96` | `18` | `37` | `0❌` | **Collapse Defeat (`damageCount >= 3`)** |
| **D. High-Density, Little Vegetation** (`3` awnings, `1` perm, `1` col, `1` waterSav, `1` solar, `0` missions) | `73❌` | `54` | `40` | `78` | `45` | `25❌` | **Defeat (3/6)** |
| **E. All 9 Neighborhoods Adapted** (`3` missions, all `3` events prepared) | `56` | `99` | `64` | `52` | `87` | `79` | **Victory (6/6)** |
| **F. Boundary Placements** (`x=2400` east roads + Substation/Cooling Center corners) | `69❌` | `40` | `29❌` | `79` | `25` | `36❌` | **Defeat (2/6)** *(Zones 7 & 9 cool cleanly; `x=2400` items affect citywide metrics without crashing)* |

All approved P0-7B Victory, Defeat, Collapse, 2016 Soft-Lock, and 2026 Recovery rules remain intact and balanced.

---

## 7. Summary of Confirmed Findings & Non-Blocking Recommendations

1. **Confirmed Spatial Edge Case (Non-Blocking):** `8.47%–12.19%` of valid road/sidewalk points on the eastern stub (`worldX > ~2055` along `y = 220, 620, 1020`) exceed `maxCatchmentRadius = 480px` and are excluded from `localHeat`, `urbanHeat`, Heat Map, and `climateEquity` (all `building` rooftops are `100%` covered).
2. **Confirmed Tie-Breaking Behavior (Design Note):** Exact equidistant border placements (e.g., `y = 620` between Rows 1 & 2) deterministically assign to the lower-index northern/western zone (`<`).
3. **Recommendations for Future Polish (Not Implemented):**
   - Remove the `480px` cutoff in `computeUrbanHeatProfile()` (pure Voronoi over 9 zones) so even far-east road/sidewalk placements (`x = 2060..2460`) map to their nearest eastern neighborhood.
   - Frame `waterSecurity` in P1-2 Science Cards/Glossary as *"Water Security & Stormwater Retention"* to make green-roof/mature-tree stormwater benefits and fountain water draw explicit to students.
