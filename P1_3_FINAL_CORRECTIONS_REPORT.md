# P1-3 — Final Scientific Content Corrections Report

**Scope:** Narrow content-and-source correction pass on [`src/data/glossary.js`](src/data/glossary.js). No redesign, refactoring, UI changes, `strings.js` edits, Science Journal edits, gameplay formula edits, or `SaveSystem` changes were performed.

---

## 1. Exact Wording Changes Applied (`src/data/glossary.js`)

### 1.1 `urban_canopy` — Canopy Cover vs. Instantaneous Ground Shade
- **Before (EN `definition` / `simpleExplanation`):** Equated canopy measurement with *"percentage of neighborhood ground shaded when viewed from above"* and compared urban canopy solely as a living umbrella casting shadow.
- **After (EN `definition` / `simpleExplanation` / `urbanExample`):** Defines urban canopy as the collective overhead layer formed by tree crowns, branches, and leaves, and defines **tree canopy cover** as *"the proportion or percentage of neighborhood land area covered by tree crowns when viewed from above"*, explicitly noting that ground shade moves across the street as sun angle changes through the day and therefore is not the same measurement as overhead canopy cover.
- **Turkish parity (`Kentsel Ağaç Örtüsü`):** Updated `definition`, `simpleExplanation`, and `urbanExample` cleanly (*"güneş açısına ve saate göre yerde sürekli yer değiştiren anlık gölgeden farklı olarak, ağaç örtüsü ölçümü hava görüntüsünde mahalle alanının yüzde kaçının ağaç taçlarıyla kaplı olduğunu gösterir"*). Preserves `relatedCards: ['urban_trees']` and 2016 → 2026 maturation `gameRelevance`.

### 1.2 `carbon_footprint` — Matching Definition Scope & Direct Evidence
- **Before:** Kept a multi-scale definition (*individual, household, product, organization, or city*) backed only by EPA's household-focused `Carbon Footprint Calculator`.
- **After:** Preserved the clear multi-scale attribution definition (distinguishing entity/lifecycle GHG accounting from ambient atmospheric GHG concentrations) and `gameRelevance` disclaimer (relative educational score, not measured tonnes CO₂e or full construction LCA), while replacing the single household-only reference with matched institutional standards across every named scope (see Section 2).

### 1.3 `climate_resilience` — Direct Institutional Definition Source
- **Before:** `definition` listed *"anticipate, prepare for, withstand, recover from, and adapt to"* and cited only the WHO heat-and-health fact sheet.
- **After (EN/TR):** Aligned `definition` and `simpleExplanation` directly with UNDRR's verified Sendai Framework terminology: *"The ability of communities, cities, and systems exposed to climate hazards to resist, absorb, accommodate, adapt to, transform, and recover from hazard effects in a timely and efficient manner—including preserving and restoring essential structures and functions through risk management."* Keeps the explicit distinction between narrower hazard **climate adaptation** and systemic **climate resilience** (risk preparedness, early warning, health protection, and equity), mirrored identically in Turkish (`İklim Dayanıklılığı`). Preserves `relatedCards: ['adaptation_equity']`.

### 1.4 `permeable_pavement` — Infiltration Mechanics Without Implied Purification
- **Before:** EN `simpleExplanation` stated *"so water soaks down cleanly where it falls"* (implying automatic purification); TR said *"çakıl tabakası üzerindeki bir süzgeç gibi"*.
- **After (EN/TR):** Replaced with exact mechanics: permeable pavement allows rain and snowmelt to infiltrate through surface pores/joints into underlying gravel storage and soil. Explicitly states that while underlying layers can trap sediment and some pollutants, pollutant-removal effectiveness depends on pavement design, subbase materials, local soil conditions, and regular maintenance—and that stormwater infiltration does not produce drinking water. Preserves `relatedCards: ['permeable_pavement']` and `+12` index distinction.

### 1.5 `cool_roof` — Solar Reflection Mechanics
- **Before (EN):** Said reflective cool roofs *"bounces sunlight back into space instead of turning it into trapped building heat"*.
- **After (EN/TR):** Updated to *"reflects a larger share of incoming solar radiation (higher albedo) instead of turning it into trapped building heat, while high thermal emittance helps it shed heat it does absorb"* (TR: *"gelen güneş ışınımının daha büyük bir kısmını geri yansıtarak (yüksek albedo) binada ısı birikmesini azaltır; yüksek ısıl yayıcılık da emilen ısının atılmasına yardımcı olur"*). Preserves Green Roof contrast (no stormwater storage) and cold-winter heating-demand caveat. Preserves `relatedCards: []`.

---

## 2. Source Additions, Replacements & Content Validation

| Entry | Source Action | URL & Organization | Live Check & Supported Statement |
| --- | --- | --- | --- |
| `urban_canopy` | **Added** (primary open tool) | `https://canopy.itreetools.org/` — USDA Forest Service & i-Tree Cooperative (`i-Tree Canopy`) | **HTTP 200 direct.** Explains estimating tree canopy and land cover proportions within project boundaries using aerial imagery. |
| `urban_canopy` | **Retained** | `https://doi.org/10.1073/pnas.1817561116` — Ziter et al. (2019), *PNAS* | Headless Python returned `HTTP 403` (publisher bot filter); paper title, authors, and year corroborated via PubMed `https://pubmed.ncbi.nlm.nih.gov/30910972/` (`PMID 30910972`). Supports canopy cover vs. impervious cover daytime urban heat reduction. |
| `carbon_footprint` | **Retained** (scoped clearly as household) | `https://www.epa.gov/ghgemissions/carbon-footprint-calculator` — U.S. EPA (`Carbon Footprint Calculator (Household Emissions)`) | **HTTP 200 direct.** Explicitly supports household emissions attributed across home energy, transportation, and waste. |
| `carbon_footprint` | **Added** (organizations) | `https://ghgprotocol.org/corporate-standard` — GHG Protocol / WRI & WBCSD (`Corporate Accounting and Reporting Standard`) | **HTTP 200 direct.** Explicitly provides requirements and guidance for companies and organizations preparing corporate-level GHG inventories across Kyoto gases. |
| `carbon_footprint` | **Added** (products) | `https://ghgprotocol.org/product-standard` — GHG Protocol / WRI & WBCSD (`Product Life Cycle Accounting and Reporting Standard`) | **HTTP 200 direct.** Explicitly covers full life-cycle GHG emissions of individual products. |
| `carbon_footprint` | **Added** (cities) | `https://ghgprotocol.org/ghg-protocol-cities` — GHG Protocol / WRI & WBCSD (`GHG Protocol for Cities`) | **HTTP 200 direct.** Explicitly provides community-scale GHG inventory accounting standards for cities. |
| `climate_resilience` | **Added** (primary direct definition) | `https://www.undrr.org/terminology/resilience` — UNDRR (`Sendai Framework Terminology: Resilience`) | **HTTP 200 direct.** Directly supports defining resilience as the ability of a system, community, or society exposed to hazards to *resist, absorb, accommodate, adapt to, transform, and recover* in a timely/efficient manner, preserving essential structures and functions through risk management. |
| `climate_resilience` | **Retained** (scoped as heat-health example) | `https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health` — WHO (`Heat and health (Heat-Health Action Plans)`) | **HTTP 200 direct.** Supports early alerts, cooling-health protection, and vulnerable populations in `urbanExample`. |
| `permeable_pavement` | **Retained** | `https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement` — U.S. EPA (`Soak Up the Rain: Permeable Pavement`) | **HTTP 200 direct.** Supports rainwater/snowmelt seeping down into soil and gravel layers to reduce runoff and help filter pollutants (with EPA notice noting general archival status). |
| `cool_roof` | **Retained** | `https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands` — U.S. EPA (`Using Cool Roofs to Reduce Heat Islands`) | **HTTP 200 direct.** Supports high solar reflectance (albedo) reflecting solar radiation and high thermal emittance shedding absorbed heat. |
| All other 11 entries | **Unchanged** | All retained URLs checked live in this pass | **HTTP 200 direct** on all remaining EPA, USGS, and NASA URLs; UN-Water brief returned `HTTP 403` to headless `urllib` (corroborated via earlier UN-Water publication index search). |

---

## 3. EN/TR Parity & Registry Integrity Check

- **16/16 Terms & IDs Preserved:** Verified via Node/Python inspection of `GlossaryData`: exact `COUNT: 16` and unchanged IDs (`urban_heat_island` through `climate_resilience`).
- **Exact `relatedCards` Preserved:** Confirmed byte-for-byte unchanged across all 16 entries (`cool_roof: []`, `albedo: []`, `biodiversity: []`, and all 13 valid card-linked entries).
- **EN/TR Source Array & Meaning Parity:** Confirmed identical URL arrays and equivalent scientific statements, caveats, and disclaimers in both EN and TR across all five corrected terms.

---

## 4. Final Verification & Test Results

Executed **after the final edit** to [`src/data/glossary.js`](src/data/glossary.js):

- **JavaScript Syntax Checks (`node --check` on all `.js` files in `src/`):** PASS (0 errors).
- **Node Automated Test Suites:**
  - `node tests/p1_3_glossary.test.js`: **8/8 PASS**
  - `node tests/p1_2_science_cards.test.js`: **8/8 PASS**
  - `p1_1_tests.js`: **13/13 PASS**
  - `p1_1_1_tests.js`: **5/5 PASS**
  - `p1_1_2_tests.js`: **4/4 PASS**
- **Live URL Verification Check:** **17/19 unique URLs returned `HTTP 200 | direct:True`** directly; `2/19` (`doi.org/10.1073/pnas.1817561116` and `unwater.org/...`) returned `403` due to automated HTTP bot protection and are corroborated independently as documented above.

---

## 5. Strict Scope Confirmation

Only [`src/data/glossary.js`](src/data/glossary.js) and [`P1_3_FINAL_CORRECTIONS_REPORT.md`](P1_3_FINAL_CORRECTIONS_REPORT.md) were modified/created in this pass. Glossary UI, search/sorting/scrolling, [`strings.js`](src/data/strings.js), Science Journal, Study Mode, unlock rules, gameplay formulas, mission/event/endgame behavior, and `SaveSystem` remain completely untouched. Stopped here prior to P1-4.
