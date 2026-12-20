# Phase P1-1.2 Report — Midday Diurnal Continuity

**Project:** 42°C: The Last Cool Route (Phaser 3.55.2, Vanilla JS)  
**Scope:** Smooth the midday `+4.0°C` diurnal transitions (`11:00–12:00` warm-up and `17:00–18:00` cool-down) using the same raised-cosine formulation as sunrise/sunset while preserving the full `+4.0°C` midday plateau (`12:00–17:00`, exact `42.0°C` unadapted 2026 peak), sunrise/sunset curves, `structuralTemp`, `structuralWellbeing`, spatial assignment, all infrastructure weights, missions, events, costs, save schema, tutorial, and approved P0-7B Victory/Defeat conditions. Science Cards and Glossary remain deferred.

---

## 1. Exact Old vs. New Diurnal Formula (`ClimateSystem.js:getTemperatureBreakdown()`)

### Old (P1-1.1)
```js
if (timeOfDay >= 12 && timeOfDay < 18) {
    diurnal = 4;
} else {
    // Sunrise (05:00-07:00) & Sunset (21:00-23:00) raised-cosine twilight ramps
}
```
- Caused abrupt `±4.0°C` jumps at `11:59 → 12:00` (`0.0°C → +4.0°C`) and `17:59 → 18:00` (`+4.0°C → 0.0°C`).

### New (P1-1.2)
```js
const hour = Number.isFinite(scene.gameData?.hour) ? scene.gameData.hour : 8;
const minute = Number.isFinite(scene.gameData?.minute) ? scene.gameData.minute : 0;
const timeOfDay = ((hour + minute / 60) % 24 + 24) % 24;
if (timeOfDay >= 12 && timeOfDay <= 17) {
    diurnal = 4;
} else if (timeOfDay > 11 && timeOfDay < 12) {
    // Smooth raised-cosine midday warm-up ramp (11:00 -> 12:00: 0.0°C -> +4.0°C)
    const u = timeOfDay - 11;
    const scaled = Number((4 * 0.5 * (1 - Math.cos(Math.PI * u))).toFixed(1));
    diurnal = Object.is(scaled, -0) ? 0 : scaled;
} else if (timeOfDay > 17 && timeOfDay < 18) {
    // Smooth raised-cosine late-afternoon cool-down ramp (17:00 -> 18:00: +4.0°C -> 0.0°C)
    const u = timeOfDay - 17;
    const scaled = Number((4 * 0.5 * (1 + Math.cos(Math.PI * u))).toFixed(1));
    diurnal = Object.is(scaled, -0) ? 0 : scaled;
} else {
    // Unchanged P1-1.1 raised-cosine sunrise (05:00-07:00) and sunset (21:00-23:00) UHI ramps
}
```

### Modified Files
- [ClimateSystem.js](src/systems/ClimateSystem.js) (`getTemperatureBreakdown()`)
- [index.html](index.html) (`?v=p111` → `?v=p112`)

---

## 2. Maximum Per-Minute Temperature Change & Boundary Continuity

- **Analytical peak slope (midday 1-hour raised-cosine ramp, `4.0°C` over `60` min):**
  $$
  \max \left|\frac{dT}{dt}\right| = \frac{4.0 \cdot \pi}{2 \cdot 60} \approx 0.1047^\circ\text{C/min}
  $$
  occurring at `u = 0.5` (`11:30` and `17:30`), with zero slope (`C¹` continuity) at `11:00`, `12:00`, `17:00`, and `18:00`.
- **Empirical 1,440-minute 24-hour verification (after `0.1°C` display rounding):**
  - `2016 Baseline`: max 1-minute step across all 1,440 minutes = **`0.10°C`**
  - `2026 Unadapted`: max 1-minute step across all 1,440 minutes = **`0.10°C`**
  - `2026 Adapted (Scenario 6, infra = 2.7°C, urbanHeat = 57)`: max 1-minute step across all 1,440 minutes = **`0.10°C`**
  - `2026 Lush Green (urbanHeat <= 35, fullNight = -5.5°C)`: max 1-minute step across all 1,440 minutes = **`0.10°C`**
- Every single minute boundary across sunrise (`05:00–07:00`), midday warm-up (`11:00–12:00`), midday peak (`12:00–17:00`), afternoon cool-down (`17:00–18:00`), sunset (`21:00–23:00`), and midnight wrap (`23:59 → 00:00`) is strictly continuous with `<= 0.1°C` per-minute change and zero `-0.0` artifacts.
- `structuralTemp` (`computeBaseTemperature(false)`) and `structuralWellbeing` remain **100% invariant** across all 1,440 minutes.

---

## 3. Before / After Midday Temperature Comparison Tables

*(Representative Adapted City = Balanced All-Prepared 2026 run: `base = 38.0°C`, `infra = 2.7°C`, `sTemp = 35.3°C`, `urbanHeat = 57`.)*

| Time | Old Diurnal | New Diurnal | 2016 Baseline (Old → New) | 2026 Unadapted (Old → New) | 2026 Adapted (Old → New) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `10:59` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |
| `11:00` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |
| `11:15` | `0.0°C` | `+0.6°C` | `34.0°C → 34.6°C` | `38.0°C → 38.6°C` | `35.3°C → 35.9°C` |
| `11:30` | `0.0°C` | `+2.0°C` | `34.0°C → 36.0°C` | `38.0°C → 40.0°C` | `35.3°C → 37.3°C` |
| `11:45` | `0.0°C` | `+3.4°C` | `34.0°C → 37.4°C` | `38.0°C → 41.4°C` | `35.3°C → 38.7°C` |
| `11:59` | `0.0°C` | `+4.0°C` | `34.0°C → 38.0°C` | `38.0°C → 42.0°C` | `35.3°C → 39.3°C` |
| `12:00` | `+4.0°C` | `+4.0°C` | `38.0°C → 38.0°C` | **`42.0°C → 42.0°C`** | `39.3°C → 39.3°C` |
| `12:30` | `+4.0°C` | `+4.0°C` | `38.0°C → 38.0°C` | **`42.0°C → 42.0°C`** | `39.3°C → 39.3°C` |
| `17:00` | `+4.0°C` | `+4.0°C` | `38.0°C → 38.0°C` | **`42.0°C → 42.0°C`** | `39.3°C → 39.3°C` |
| `17:15` | `+4.0°C` | `+3.4°C` | `38.0°C → 37.4°C` | `42.0°C → 41.4°C` | `39.3°C → 38.7°C` |
| `17:30` | `+4.0°C` | `+2.0°C` | `38.0°C → 36.0°C` | `42.0°C → 40.0°C` | `39.3°C → 37.3°C` |
| `17:45` | `+4.0°C` | `+0.6°C` | `38.0°C → 34.6°C` | `42.0°C → 38.6°C` | `39.3°C → 35.9°C` |
| `17:59` | `+4.0°C` | `0.0°C` | `38.0°C → 34.0°C` | `42.0°C → 38.0°C` | `39.3°C → 35.3°C` |
| `18:00` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |
| `18:15` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |
| `18:30` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |
| `19:00` | `0.0°C` | `0.0°C` | `34.0°C → 34.0°C` | `38.0°C → 38.0°C` | `35.3°C → 35.3°C` |

---

## 4. Automated & Live Browser Regression Results

### 4.1 Static & Automated Node Verification (`22/22` PASS)
- **JS Syntax Checks (`node --check` on all 14 `src/` files):** **PASS** (0 errors).
- **Existing P1-1 Suite:** **13/13 PASS** (including all 8 P0-7B balance scenarios, 9 neighborhoods, Hasan/Flash Flood, Collapse, 2016 Soft-Lock, SaveSystem v2, EN/TR parity).
- **Existing P1-1.1 Suite:** **5/5 PASS** (100% spatial grid coverage across all 4 zone types, eastern overhang, sunrise/sunset continuity, twilight save/load, all 6 additional final-review balance scenarios `A`–`F`).
- **New P1-1.2 Suite:** **4/4 PASS**:
  1. Full 1,440-minute 24-hour continuity across `2016 baseline`, `2026 unadapted`, `2026 adapted`, and `2026 lush green` (`maxStep === 0.10°C` for all 4; `structuralTemp` & `structuralWellbeing` invariant).
  2. Exact `42.0°C` unadapted 2026 peak across every minute from `12:00` through `17:00`, plus exact milestone checks at all 17 timestamps (`10:59`–`19:00`).
  3. Identical sunrise (`05:00–07:00`) and sunset (`21:00–23:00`) raised-cosine values preserved.
  4. Save/load and era transitions during all 4 transition windows (`05:30`, `11:30`, `17:30`, `22:15`) in both 2016 and 2026 restore exact temperatures without spikes.

### 4.2 Live Browser QA (`http://localhost:8080/?cb=p112qa`, 1280×720, EN & TR)
- **Console errors:** `0` | **Failed network requests:** `0` (`50/50` HTTP `200`, Phaser 3.55.2 + all 14 `?v=p112` scripts).
- **Midday Warm-Up Ramp (`11:00 → 12:00`, EN):** Observed smooth live progression (`10:22: 0.0°C` → `11:10: +0.1°C` → `11:23: +1.1°C` → `11:32: +2.0°C` → `11:38: +2.7°C` → `11:51: +3.7°C` → `12:10/12:25: +4.0°C`) with zero abrupt jump at `12:00`.
- **Save / Reload Continuity During Ramp:** Saved in Game Menu at `Day 1 — 11:41` (`39.1°C`, `275 EC`), reloaded `?cb=p112qa`, clicked `Continue`, and resumed smoothly on the same ramp (`11:45`, `39.4°C`, `Time-of-Day/UHI +3.3°C`, zero spike).
- **Afternoon Cool-Down Ramp (`17:00 → 18:00`, EN):** Observed smooth live ramp down (`17:14: +3.7°C` → `17:41: +1.1°C` → `17:57: +0.1°C` → `18:01: 0.0°C`) with zero abrupt drop at `18:00`.
- **2026 Midday Peak & Turkish (TR) Check:** Verified live in `TR Türkçe` (`Saat/Kentsel Isı +2.3°C` at `11:37`, `+4.0°C` at `12:56`, confirming `38.0°C + 4.0°C = 42.0°C` peak + `2.0°C` carried crisis), clean `İklim Paneli` rendering, zero clipping, and zero broken Turkish characters.
