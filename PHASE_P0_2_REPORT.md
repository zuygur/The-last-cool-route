# Phase P0-2 Report: Visual Distinction and Character/Mission Spatial Alignment

## 1. Initial Inconsistencies Found

1. **Shared Water-Item Texture**: Four water-management items in [GameScene.js](src/scenes/GameScene.js) (`permeablePavement`, `rainCollector`, `waterSaving`, `droughtGreen`) all reused `item_fountain`, making them visually indistinguishable on the map and placement ghost. Additionally, `renderUrbanPlanningCards()` showed only generic emoji icons rather than the items' actual map textures.
2. **Character Placement & Mission Mismatches**:
   - **Ayşe** was placed at `(1060, 420)` dead center inside **Sunrise Central Park**, contradicting her story about living in a densely built, treeless "concrete oven", and `ayseHelp` counted global items rather than checking her neighborhood.
   - **Deniz** was placed at `(1060, 480)` inside **Sunrise Central Park** grass rather than along a busy road/sidewalk fitting his bicycle delivery narrative.
   - **Hasan** (`(500, 820)`) stood directly on parked cars inside **Central District Parking Lot**, and **Zeynep** (`(500, 1220)`) stood inside **Clean Energy Substation**.
   - **Meryem Nine** (`(440, 380)` at Mediterranean Apartments Alpha) and **Elif** (`(1600, 840)` at Apartment Blocks Beta) already matched their narratives.
3. **Click Occlusion Discovered During Browser QA**:
   - Hidden `Container` backdrops (`climatePanel`, `planningPanel`, `eventsPanel`) remained input-enabled when invisible, intercepting pointer events on the right side of the viewport (blocking clicks on Ayşe and Elif's nameplate).
   - Building `Location` sprites (`360×240`) could intercept clicks meant for overlapping `Character` sprites/nameplates (`Meryem Nine`, `Elif`, `Ayşe`), and `Character` nameplates were non-interactive.

## 2. Files Modified

- [src/assets/graphics.js](src/assets/graphics.js)
- [src/scenes/GameScene.js](src/scenes/GameScene.js)
- [src/objects/Character.js](src/objects/Character.js)
- [src/objects/Location.js](src/objects/Location.js)
- [index.html](index.html)

## 3. Visual Changes

Added four distinct procedural pixel-art textures in [graphics.js](src/assets/graphics.js) and registered them in `Graphics.preloadAssets()`:
- **`item_permeablePavement`** (`38×26`): Staggered slate/grey interlocking pavers over a porous cyan-blue drainage base with water infiltration droplets along joints.
- **`item_rainCollector`** (`30×34`): Deep teal rainwater cistern barrel with catchment lid/blue water surface, vertical water-level gauge, and brass tap spout.
- **`item_waterSaving`** (`36×28`): Light-grey rooftop greywater/filtration unit with dual blue tanks, connecting pipe, and green efficiency indicator.
- **`item_droughtGreen`** (`42×24`): Warm terracotta/sand xeriscape planter bed with pebbles and three succulent/agave clusters (contrasting cleanly with `item_greenRoof` and `item_fountain`).

In [GameScene.js](src/scenes/GameScene.js):
- Wired each of the four items in `urbanPlanningItems` to its dedicated texture (`texture2016` and `texture2026`) without altering prices, effects, or `allowedZone` rules.
- Updated `renderUrbanPlanningCards()` to display a framed sprite thumbnail of each item's actual texture so items are visually distinct in the placement menu as well as on the map.
- Added `?v=p02b` query parameters to updated scripts in [index.html](index.html) so browsers fetch updated textures and scripts immediately rather than serving stale cached files.

## 4. Character Placement & Interaction Changes

- **Ayşe**: Moved from Sunrise Central Park `(1060, 420)` to **Apartment Blocks Beta** `(1710, 765)` — a densely built concrete multi-story residential block with no nearby park greenery (`114px` clear of Elif at `(1600, 840)`). Updated `buildMissionProgress('ayseHelp')` so her 3 saplings and shade requirements check her neighborhood (`Math.abs(p.x - 1620) < 420 && Math.abs(p.y - 820) < 420`), while `greenRoof >= 1` still accepts any suitable building per the objective wording.
- **Deniz**: Moved from Sunrise Central Park `(1060, 480)` to the central avenue sidewalk at `(1415, 572)`, clear of Sunrise Central Park and Neighborhood School Campus and directly beside the busy central road corridor.
- **Hasan**: Moved slightly from the parked-car center `(500, 820)` to the commercial block's streetfront sidewalk at `(500, 672)`, keeping his `(500, 820)` mission radius intact.
- **Zeynep**: Moved slightly from inside Clean Energy Substation `(500, 1220)` to the southwest neighborhood sidewalk at `(500, 1074)`, keeping her `(500, 1220)` building and sidewalk mission radius intact.
- **Meryem Nine** `(440, 380)` and **Elif** `(1600, 840)`: Kept in place (already aligned with Mediterranean Apartments Alpha and Apartment Blocks Beta).
- **Character Click Reliability**:
  - In [Character.js](src/objects/Character.js): Raised character depth to `250`/`251`, made character nameplates (`labelBg`) interactive with hover/click handlers, and cleared any selected location before selecting a character.
  - In [Location.js](src/objects/Location.js): Prioritized overlapping character sprites/nameplates over underlying building hitboxes on `pointerdown`.
  - In [GameScene.js](src/scenes/GameScene.js): Added `setContainerInputEnabled()` so hidden `planningPanel`, `climatePanel`, and `eventsPanel` overlays disable input while closed.

## 5. Browser Tests Performed & Evidence (`http://localhost:8080`)

- **Syntax Checks**: `node --check` passed on `graphics.js`, `Character.js`, `Location.js`, and `GameScene.js`.
- **Network & Console (`http://localhost:8080`)**: All 10 scripts/documents loaded with HTTP `200 OK` after `?v=p02b` reload (`0` failed requests, `0` browser console errors).
- **Distinct Water Textures & Placement**: Verified in the built-in browser that `Cooling Fountain` and all 4 water-related items (`Permeable Pavement`, `Rainwater Collector`, `Water-Saving Infrastructure`, `Drought-Resistant Greens`) display distinct pixel-art thumbnails in the Urban Planning menu and render their distinct textures when placed on valid road, sidewalk, and rooftop zones.
- **Hasan Mission**: Placed Cooling Fountain, Permeable Pavement, and Rainwater Collector near Hasan, clicked Hasan, clicked `🤝 Check Mission`, and verified mission completion awarded `+40 EC` (`270 EC` -> `310 EC`).
- **All 6 Characters**:
  - **Deniz** verified at `(1415, 572)` clear of Sunrise Central Park; clicking sprite and nameplate opened Deniz's mission panel (final_step_366.png (local browser capture)).
  - **Ayşe** & **Elif** verified at Apartment Blocks Beta (with Sunrise Central Park clear of both Ayşe and Deniz); toggling Urban Planning and Climate Dashboard left the map clickable underneath, and clicking Ayşe, Elif, Meryem Nine, and Zeynep each opened their respective character panels instead of the buildings behind them (final_step_408.png (local browser capture)).

## 6. Remaining Limitations

- **Untested Mission Completions**: Hasan's mission completion (`hasanHelp`, `+40 EC`) was executed end-to-end; Ayşe, Elif, Meryem Nine, Deniz, and Zeynep were verified to render in their aligned positions and open their character/objective panels, without completing their full build loops in this pass.
- **Older Saved `ayseHelp` Progress**: Existing saves that placed saplings far from Apartment Blocks Beta (`(1620, 820)`) will now only count saplings within Ayşe's neighborhood (`±420px`) toward `ayseHelp`.
- **Non-Error Warnings**: The browser tool surfaces console errors directly; separate non-error `console.warn` output is not independently surfaced.
