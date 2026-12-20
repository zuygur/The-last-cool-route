# Phase P0-3 Report: Reliable Save/Load and Complete Turkish-English Localization

## Summary

Phase P0-3 implemented backward-compatible save schema v2 persistence (including `climateBaseline`, `climateHistory`, and `timeAccumulator`), strict save validation with Title Screen `Continue` gating, and complete English/Turkish (`en` / `tr`) localization across menus, HUD, map entities, urban planning, characters/missions, Climate Dashboard, Heat Map, Climate Events, Time Machine, and notifications.

---

## Initial Issues Found

1. **Incomplete Save Schema (`v1`)**:
   - `climateBaseline` and `climateHistory` were not persisted in `localStorage` (`lastCoolRoute.save.v1`), so Climate Dashboard era comparison (`2016 → 2026`) and baseline deltas were lost after refresh.
   - `timeAccumulator` was not restored reliably across reloads.
   - No strict schema validator or migration layer separated legacy/malformed payloads from valid saves.
2. **Unreliable Title Screen `Continue` Gating**:
   - `MenuScene` enabled `Continue` based solely on raw key presence (`localStorage.getItem(...) !== null`) without validating JSON structure or required `gameData` fields.
3. **Incomplete / Hardcoded Localization**:
   - `Strings` only provided a small partial dictionary; most UI and world text across `MenuScene.js`, `HUD.js`, `GameScene.js`, and `Location.js` was hardcoded in English.
   - `MenuScene` language selection lacked persistent `localStorage` storage (`lastCoolRoute.lang.v1`) and live refresh of an already-running `GameScene`.
4. **Minor Layout & Input Issues Found During Implementation / QA**:
   - `toggleClimateDashboard(true)` had an extraneous `this.setContainerInputEnabled(this.climatePanel, false)` call.
   - Bottom-left `infoPanel` scroll arrows (`▲`/`▼`) at `panelX + 120` slightly overlapped the right end of wrapped `Story:` / `Hikâye:` text inside the `310px` mask.

---

## Save Schema & Migration Details

- **Storage key**: `lastCoolRoute.save.v1` (`GameScene.getSaveStorageKey()`)
- **Current schema (`version: 2`)**:
  - `version`: `2`
  - `savedAt`: ISO-8601 timestamp string (or `null` when migrated from legacy)
  - `gameData`: Full persistent state (`is2016`, `day`, `hour`, `minute`, `speed`, `ec`, `tmCharges`, `maxTmCharges`, `chargePackCost`, `temperature`, `pastState`, `futureState`, `missions`, `climateMemory`, `economyStats`, `climateEvents`)
  - `timeAccumulator`: Non-negative finite number
  - `placedItems`: Normalized records `{ id, type, x, y, rotation, eraBuilt }` (excludes runtime Phaser sprites/circular references)
  - `camera`: `{ x, y }` (or `null`)
  - `climateBaseline`: `{ past: <object|null>, future: <object|null> }`
  - `climateHistory`: `{ past: <object|null>, future: <object|null> }`
- **Validation & Migration (`GameScene.validateAndMigrateSave(parsed)`)**:
  - Accepts `version === undefined` (legacy unversioned saves, tagged `migratedFrom: 0`), `version === 1` (`migratedFrom: 1`), and `version === 2` (`migratedFrom: 2`).
  - Rejects (`returns null`) non-object/array roots, unsupported versions, missing or non-object `gameData`, invalid `day < 1` or non-finite `ec`, non-array `placedItems`, and corrupt JSON (caught in `readSavedGameFromStorage()`).
  - Normalizes missing `climateBaseline`, `climateHistory`, `timeAccumulator`, `placedItems` coordinates, and `camera` cleanly without discarding valid `v1` or unversioned saves.

---

## Save/Load Improvements

- `saveGame(showFeedback)` in [GameScene.js](src/scenes/GameScene.js#L196-L228) writes version `2` payloads including `climateBaseline`, `climateHistory`, and `timeAccumulator`, guarded by `_isWorldReady` so uninitialized scenes cannot overwrite existing valid saves.
- `init()` and `create()` restore `gameData` (via deep `mergeSavedGameData`), `timeAccumulator`, `climateBaseline`, `climateHistory`, placed items (and registered functional bus stops), and camera position, then refresh the Climate Dashboard after restoring placed items.
- Title Screen `Continue` in [MenuScene.js](src/scenes/MenuScene.js) checks `GameScene.hasValidSavedGame()`, visually dims the button and renders a localized `"No saved game"` / `"Kayıtlı oyun yok"` indicator when absent or invalid, and avoids entering gameplay when disabled.
- Existing P0-1 autosave (`autosaveAccumulator`, milestone saves, `visibilitychange`, and synchronous `pagehide` save) and ESC single-press menu closing remain intact.

---

## Localization Architecture

- **Centralized Dictionary & Persistence** ([strings.js](src/data/strings.js)):
  - Added `Strings.LANG_STORAGE_KEY = 'lastCoolRoute.lang.v1'`.
  - Added `Strings.init()` (loads persisted `'en'` or `'tr'` from `localStorage`), `Strings.setLang(lang)` (persists selection and updates `document.title` and `document.documentElement.lang`), and `{param}` template interpolation in `Strings.get(key, params)`.
  - Populated **312 synchronized translation keys** in both `Strings.data.en` and `Strings.data.tr`, preserving Turkish characters (`ç, ğ, ı, İ, ö, ş, ü`).
- **Dynamic Live Switching** ([MenuScene.js](src/scenes/MenuScene.js), [GameScene.js](src/scenes/GameScene.js#L2864-L2940)):
  - `MenuScene.switchLanguage(lang)` calls `Strings.setLang(lang)`, refreshes the active `GameScene` via `gameScene?.applyLanguage?.()` without resetting gameplay progress, and restarts `MenuScene` cleanly (`_isRestartingForLang` prevents `_onMenuShutdown` from accidentally unpausing `GameScene` mid-restart).
  - `HUD.refreshLanguage(gameData)` and `HUD.layoutLeftGroup()` / `layoutTopActionButtons()` recompute HUD spacing dynamically so longer Turkish labels do not overlap.
  - `Location.setLocalizedInfo(name, description)` updates world location names, descriptions, and label pill widths on language switch.

---

## Screens and Strings Localized

1. **Title Screen & Language Modal**: Game title (`42°C`), subtitle, `Start Game` / `Oyuna Başla`, `Continue` / `Devam Et`, `No saved game` / `Kayıtlı oyun yok`, `Language / Dil`, modal choices, and footer.
2. **In-Game Menu & Modals**: Pause menu, Settings, Help & Controls, Save Game toast confirmations (`✓ Game Saved` / `✓ Oyun Kaydedildi`), and Language picker.
3. **Top HUD**: Era badge (`2016 (Past)` / `2016 (Geçmiş)`, `2026 (Present)` / `2026 (Bugün)`), day/time, temperature, EC, `Events` / `Olaylar`, `Time Machine` / `Zaman Makinesi`, `Climate` / `İklim`, and `Menu` / `Menü`.
4. **Urban Planning & Placement**: Panel header, all 11 buildable items (names, costs, descriptions), pagination counter, `Place` / `Yerleştir` button, top placement banner (`✕ Cancel (ESC)` / `✕ İptal (ESC)`, `[R] Rotate` / `[R] Döndür`), and all placement validation errors.
5. **Time Machine**: Panel status (`Current Era`, `Charges`, temporal state summary, buttons) and travel feedback modal.
6. **City World & Transit**: All 9 city blocks (`Location.js`), 4+ named bus stops, `Line 42` / `Hat 42` bus nameplate, and boarding/en-route status indicators.
7. **Characters & Missions**: All 6 resident characters (`Meryem Nine`, `Elif`, `Deniz`, `Ayşe`, `Hasan`, `Zeynep`) — intros, narratives, mission button, and mission completion/incomplete messages.
8. **Climate Dashboard, Heat Map & Climate Events**: All 6 dashboard indicators, `2016 → 2026` comparison row, Heat Map toggle & legend, and Heatwave / Water Crisis / Flash Flood event cards.
9. **Welcome Panel & Runtime Toasts**: Initial briefing message and all gameplay notifications.

### Remaining Untranslated Strings

- `EC` unit abbreviation (kept consistent as an in-game currency symbol across EN/TR).
- Bilingual button label `Language / Dil` (intentionally keeps both languages visible so players can always recognize the language switcher).
- Zero untranslated player-facing EN strings or missing keys were found across the 8 `src/` files (`0` missing keys out of `312`).

---

## Files Modified

- [strings.js](src/data/strings.js) — Expanded EN/TR dictionary (312 keys each), `{param}` interpolation, `localStorage` language persistence, and `document` metadata sync.
- [HUD.js](src/objects/HUD.js) — Localized HUD labels, dynamic `layoutLeftGroup()` / `layoutTopActionButtons()` spacing, and `refreshLanguage(gameData)`.
- [Location.js](src/objects/Location.js) — Added `setLocalizedInfo(name, description)` for live location label updates.
- [MenuScene.js](src/scenes/MenuScene.js) — Localized menus/modals, validated `Continue` button gating, added Title Screen `🌐 Language / Dil` button, and implemented persistent live `switchLanguage(lang)`.
- [GameScene.js](src/scenes/GameScene.js) — Implemented save v2 schema, `validateAndMigrateSave`, `climateBaseline`/`climateHistory`/`timeAccumulator` persistence, full `Strings.get(...)` coverage, `applyLanguage()`, `climatePanel` input-enable fix, and bottom-left info panel scroll gutter fix (`infoMaskWidth = 272`, scroll buttons at `panelX + 132`).
- [index.html](index.html) — Updated script cache-buster query parameters (`?v=p03` / `?v=p03b`).

---

## Checks & Browser Tests Performed

### 1. Post-Edit Static & Node Unit Checks (Executed after final edit)
- **Syntax checks (`node --check`)**: Passed (`exit code 0`) on `strings.js`, `HUD.js`, `Location.js`, `MenuScene.js`, and `GameScene.js`.
- **String key parity & call-site check**: Passed — `312` EN keys and `312` TR keys with `0` mismatches, and `0` missing `Strings.get(...)` keys across all `8` `.js` files in `src/`.
- **Save validation & migration Node unit check**: Passed (`POST_EDIT_CHECKS_PASSED`) covering empty storage (`hasValidSavedGame() === false`), malformed JSON (`returns null`), missing `gameData` (`false`), unsupported schema version `99` (`false`), invalid `day < 1` (`false`), legacy unversioned save migration to `v2`, `v1` save migration to `v2`, and `v2` round-trip restoration of `climateBaseline`, `climateHistory`, and `timeAccumulator`.

### 2. Real Browser QA at `http://localhost:8080`
- **Network & Console**: All 10 page/script requests (including `GameScene.js?v=p03b`) returned HTTP `200`, with **0 failed network requests** and **0 console errors**.
- **Manual Save -> Refresh -> Continue**: Placed Sapling in 2016 (`298 EC`), travelled to 2026 (`3/4` charges, `41.0°C`), opened Climate Dashboard (`2016 -> 2026: Heat 64 -> 71 | Water 15 -> 15`), clicked `Save Game`, reloaded `http://localhost:8080`, and clicked `Continue`. Era (`2026 (Present)`), `EC`, `Time Machine (3/4)`, placed tree, and Climate Dashboard `2016 -> 2026` comparison restored accurately.
- **Autosave Without Manual Save**: Changed game speed (`4x`) and travelled back to `2016 (Past)` (`2/4` charges), reloaded `http://localhost:8080` without manual save, clicked `Continue`, and confirmed `2016 (Past)`, `4x`, `298 EC`, `33.4°C`, and `2/4` charges persisted.
- **English -> Turkish -> Refresh Persistence**: Switched to `🇹🇷 Türkçe` on Title Screen (`42°C: Son Serin Rota`, `Oyuna Başla`, `Devam Et`), refreshed `http://localhost:8080`, and confirmed Turkish persisted.
- **Turkish Gameplay Screens**: Inspected Welcome panel, Top HUD (no text overlap), Urban Planning pages 1–2 (11 items), Placement Banner + invalid placement warnings, Time Machine (`2016` and `2026`), Character/Mission panels (`Meryem Nine`, `Hasan`), Climate Events, Climate Dashboard + Heat Map, and In-Game Menu. Fixed the minor `▼` scroll button overlap caught during QA (`GameScene.js?v=p03b`) and re-verified `Meryem Nine`'s scrolled Turkish info panel with both `▲` and `▼` cleanly separated in the right gutter.
- **Live Turkish -> English Switch + Refresh Persistence**: Switched back to `🇬🇧 English` inside live gameplay, closed Menu with a single `ESC` press, verified live `GameScene` updated immediately back to English without losing state, and confirmed English persisted across reload.

### Screenshots (Host-Verified Evidence)
- Turkish gameplay + `Meryem Nine` info panel (`▲`/`▼` scroll gutter verified cleanly separated): final_step_506.png (local browser capture)
- English Title Screen persisted after live gameplay switch + reload: final_step_485.png (local browser capture)

---

## Remaining Limitations and Risks

- **Browser `localStorage` Injection/Clear Checks**: Because the browser automation tool (`webview_browser`) restricts `page.evaluate` and direct `localStorage` manipulation, the empty-save disabled `Continue` state and `v1` save migration path were verified in our Node unit test harness (running the exact `GameScene.validateAndMigrateSave` and `hasValidSavedGame` implementations) rather than by injecting/clearing `localStorage` directly inside the live browser session.
- **Save Slot Coverage**: The game uses a single persistent save key (`lastCoolRoute.save.v1`); manual and automatic saves write to the same slot.
- **Dynamic Text Wrapping**: Future strings significantly longer than existing EN/TR copy inside fixed-size panels (such as character story panels) will trigger the existing `▲`/`▼` vertical scroll viewport cleanly now that the right gutter is reserved.
