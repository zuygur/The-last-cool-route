// SaveSystem.js - Persistent game save (schema v2), migration, and tutorial progress storage

class SaveSystem {
    static getSaveStorageKey() {
        return 'lastCoolRoute.save.v1';
    }

    static getTutorialStorageKey() {
        return 'lastCoolRoute.tutorial.v1';
    }

    static getTutorialPrefStorageKey() {
        return 'lastCoolRoute.tutorialPref.v1';
    }

    static normalizeEraClock(raw, fallback) {
        const base = fallback || {
            day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: false
        };
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
            return { ...base };
        }
        const day = Number.isFinite(raw.day) && raw.day >= 1 ? Math.floor(raw.day) : base.day;
        const hour = Number.isFinite(raw.hour) && raw.hour >= 0 && raw.hour < 24 ? Math.floor(raw.hour) : base.hour;
        const minute = Number.isFinite(raw.minute) && raw.minute >= 0 && raw.minute < 60 ? Math.floor(raw.minute) : base.minute;
        const computedElapsed = Math.max(0, (day - 1) * 1440 + (hour - 8) * 60 + minute);
        const elapsedMinutes = Number.isFinite(raw.elapsedMinutes) && raw.elapsedMinutes >= 0
            ? Math.floor(raw.elapsedMinutes)
            : computedElapsed;
        const timeAccumulator = Number.isFinite(raw.timeAccumulator) && raw.timeAccumulator >= 0
            ? raw.timeAccumulator
            : base.timeAccumulator;
        const visited = typeof raw.visited === 'boolean' ? raw.visited : base.visited;
        return { day, hour, minute, elapsedMinutes, timeAccumulator, visited };
    }

    static validateAndMigrateSave(parsed) {
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
        if (parsed.version !== undefined && parsed.version !== 1 && parsed.version !== 2) return null;
        if (!parsed.gameData || typeof parsed.gameData !== 'object' || Array.isArray(parsed.gameData)) return null;

        const gd = parsed.gameData;
        if (gd.day !== undefined && (!Number.isFinite(gd.day) || gd.day < 1)) return null;
        if (gd.ec !== undefined && !Number.isFinite(gd.ec)) return null;
        if (parsed.placedItems !== undefined && !Array.isArray(parsed.placedItems)) return null;

        const normalizedPlaced = (parsed.placedItems || [])
            .filter(entry => entry && typeof entry === 'object' && typeof entry.type === 'string' &&
                Number.isFinite(entry.x) && Number.isFinite(entry.y))
            .map(entry => ({
                id: entry.id !== undefined ? entry.id : (Date.now() + Math.random()),
                type: entry.type,
                x: Math.round(entry.x),
                y: Math.round(entry.y),
                rotation: Number.isFinite(entry.rotation) ? entry.rotation : 0,
                eraBuilt: Number.isFinite(entry.eraBuilt) ? entry.eraBuilt : 2016
            }));

        const isObj = (val) => !!val && typeof val === 'object' && !Array.isArray(val);
        const normalizeEraMap = (map) => isObj(map)
            ? { past: isObj(map.past) ? map.past : null, future: isObj(map.future) ? map.future : null }
            : { past: null, future: null };

        const camera = isObj(parsed.camera) && Number.isFinite(parsed.camera.x) && Number.isFinite(parsed.camera.y)
            ? { x: parsed.camera.x, y: parsed.camera.y }
            : null;

        const normalizedGameData = { ...gd };
        const legacyDay = Number.isFinite(normalizedGameData.day) && normalizedGameData.day >= 1
            ? Math.floor(normalizedGameData.day) : 1;
        const legacyHour = Number.isFinite(normalizedGameData.hour) && normalizedGameData.hour >= 0 && normalizedGameData.hour < 24
            ? Math.floor(normalizedGameData.hour) : 8;
        const legacyMinute = Number.isFinite(normalizedGameData.minute) && normalizedGameData.minute >= 0 && normalizedGameData.minute < 60
            ? Math.floor(normalizedGameData.minute) : 0;
        const legacyElapsed = Number.isFinite(normalizedGameData.elapsedMinutes) && normalizedGameData.elapsedMinutes >= 0
            ? Math.floor(normalizedGameData.elapsedMinutes)
            : Math.max(0, (legacyDay - 1) * 1440 + (legacyHour - 8) * 60 + legacyMinute);
        const legacyAcc = Number.isFinite(parsed.timeAccumulator) && parsed.timeAccumulator >= 0
            ? parsed.timeAccumulator : 0;
        const savedIn2026 = normalizedGameData.is2016 === false;

        let pastClock;
        let futureClock;
        if (isObj(normalizedGameData.eraClocks)) {
            pastClock = SaveSystem.normalizeEraClock(normalizedGameData.eraClocks.past, {
                day: legacyDay,
                hour: legacyHour,
                minute: legacyMinute,
                elapsedMinutes: legacyElapsed,
                timeAccumulator: savedIn2026 ? 0 : legacyAcc,
                visited: true
            });
            futureClock = SaveSystem.normalizeEraClock(normalizedGameData.eraClocks.future, {
                day: 1,
                hour: 8,
                minute: 0,
                elapsedMinutes: 0,
                timeAccumulator: 0,
                visited: savedIn2026
            });
        } else if (savedIn2026) {
            // Legacy save already in 2026: preserve exact 2026 clock and keep 2016 progress intact
            pastClock = {
                day: legacyDay,
                hour: legacyHour,
                minute: legacyMinute,
                elapsedMinutes: legacyElapsed,
                timeAccumulator: 0,
                visited: true
            };
            futureClock = {
                day: legacyDay,
                hour: legacyHour,
                minute: legacyMinute,
                elapsedMinutes: legacyElapsed,
                timeAccumulator: legacyAcc,
                visited: true
            };
        } else {
            // Legacy save in 2016: preserve 2016 clock; start 2026 cleanly at Day 1, 08:00 on entry
            // without inventing a historical 2026 timestamp even if climateHistory.future exists.
            pastClock = {
                day: legacyDay,
                hour: legacyHour,
                minute: legacyMinute,
                elapsedMinutes: legacyElapsed,
                timeAccumulator: legacyAcc,
                visited: true
            };
            futureClock = {
                day: 1,
                hour: 8,
                minute: 0,
                elapsedMinutes: 0,
                timeAccumulator: 0,
                visited: false
            };
        }

        normalizedGameData.eraClocks = { past: pastClock, future: futureClock };
        const activeClock = savedIn2026 ? futureClock : pastClock;
        normalizedGameData.day = activeClock.day;
        normalizedGameData.hour = activeClock.hour;
        normalizedGameData.minute = activeClock.minute;
        normalizedGameData.elapsedMinutes = activeClock.elapsedMinutes;

        if (isObj(normalizedGameData.climateEvents)) {
            const ce = { ...normalizedGameData.climateEvents };
            const validEvents = ['heatwave', 'waterCrisis', 'flashFlood'];
            const activeFallback = validEvents.includes(ce.active) ? ce.active : 'heatwave';
            if (!validEvents.includes(ce.viewedEvent)) {
                ce.viewedEvent = activeFallback;
            }
            normalizedGameData.climateEvents = ce;
        }

        if (normalizedGameData.gameEnded !== undefined && normalizedGameData.gameEnded !== null) {
            const ge = normalizedGameData.gameEnded;
            if (!isObj(ge) || (ge.status !== 'victory' && ge.status !== 'defeat')) {
                normalizedGameData.gameEnded = null;
            }
        }

        const ceForAssessment = isObj(normalizedGameData.climateEvents) ? normalizedGameData.climateEvents : {};
        const allResolvedForAssessment = ['heatwave', 'waterCrisis', 'flashFlood'].every(
            id => !!ceForAssessment[id]?.consequenceApplied
        );
        if (isObj(normalizedGameData.futureAssessment)) {
            const fa = normalizedGameData.futureAssessment;
            normalizedGameData.futureAssessment = {
                active: typeof fa.active === 'boolean' ? fa.active : (savedIn2026 && allResolvedForAssessment && !normalizedGameData.gameEnded),
                finalized: typeof fa.finalized === 'boolean' ? fa.finalized : !!normalizedGameData.gameEnded,
                collapsed: !!fa.collapsed,
                readyToastSent: !!fa.readyToastSent
            };
        } else {
            normalizedGameData.futureAssessment = {
                active: savedIn2026 && allResolvedForAssessment && !normalizedGameData.gameEnded,
                finalized: !!normalizedGameData.gameEnded,
                collapsed: false,
                readyToastSent: false
            };
        }

        if (isObj(normalizedGameData.scienceProgress) && Array.isArray(normalizedGameData.scienceProgress.unlocked)) {
            const cleaned = [];
            normalizedGameData.scienceProgress.unlocked.forEach(id => {
                if (typeof id === 'string' && !cleaned.includes(id)) cleaned.push(id);
            });
            normalizedGameData.scienceProgress = { unlocked: cleaned };
        } else {
            normalizedGameData.scienceProgress = { unlocked: [] };
        }

        return {
            version: 2,
            migratedFrom: parsed.version ?? 0,
            savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
            gameData: normalizedGameData,
            placedItems: normalizedPlaced,
            camera,
            climateBaseline: normalizeEraMap(parsed.climateBaseline),
            climateHistory: normalizeEraMap(parsed.climateHistory),
            timeAccumulator: activeClock.timeAccumulator
        };
    }

    static readSavedGameFromStorage() {
        try {
            const raw = window.localStorage.getItem(SaveSystem.getSaveStorageKey());
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return SaveSystem.validateAndMigrateSave(parsed);
        } catch (error) {
            console.warn('Saved game could not be read:', error);
            return null;
        }
    }

    static hasValidSavedGame() {
        return SaveSystem.readSavedGameFromStorage() !== null;
    }

    static clearSavedGame() {
        try {
            window.localStorage.removeItem(SaveSystem.getSaveStorageKey());
            return true;
        } catch (error) {
            console.warn('Saved game could not be cleared:', error);
            return false;
        }
    }

    static mergeSavedGameData(defaultData, savedData) {
        const merge = (base, incoming) => {
            if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return base;
            Object.keys(incoming).forEach(key => {
                if (incoming[key] && typeof incoming[key] === 'object' && !Array.isArray(incoming[key]) && base[key]) {
                    base[key] = merge(base[key], incoming[key]);
                } else if (incoming[key] !== undefined) {
                    base[key] = incoming[key];
                }
            });
            return base;
        };
        return merge(defaultData, savedData);
    }

    static writeSceneSave(scene) {
        if (typeof scene.flushActiveEraClockAccumulator === 'function') {
            scene.flushActiveEraClockAccumulator();
        }
        const placedItems = (scene.placedItems || []).map(record => ({
            id: record.id,
            type: record.type,
            x: record.x,
            y: record.y,
            rotation: Number.isFinite(record.rotation) ? record.rotation : 0,
            eraBuilt: Number.isFinite(record.eraBuilt) ? record.eraBuilt : 2016
        }));
        const payload = {
            version: 2,
            savedAt: new Date().toISOString(),
            gameData: scene.gameData,
            timeAccumulator: scene.timeAccumulator || 0,
            placedItems,
            camera: { x: scene.cameras.main.scrollX, y: scene.cameras.main.scrollY },
            climateBaseline: scene.climateBaseline || { past: null, future: null },
            climateHistory: scene.climateHistory || { past: null, future: null }
        };
        window.localStorage.setItem(SaveSystem.getSaveStorageKey(), JSON.stringify(payload));
        return true;
    }

    static readTutorialStateFromStorage() {
        try {
            const raw = window.localStorage.getItem(SaveSystem.getTutorialStorageKey());
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
            if (!['in_progress', 'completed', 'skipped'].includes(parsed.status)) return null;
            const step = Number.isInteger(parsed.step) ? Math.max(0, Math.min(9, parsed.step)) : 0;
            return {
                status: parsed.status,
                step,
                updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
            };
        } catch (error) {
            return null;
        }
    }

    static saveTutorialStateToStorage(status, step = 0) {
        try {
            const payload = {
                status,
                step: Math.max(0, Math.min(9, Math.round(step || 0))),
                updatedAt: new Date().toISOString()
            };
            window.localStorage.setItem(SaveSystem.getTutorialStorageKey(), JSON.stringify(payload));
            return true;
        } catch (error) {
            return false;
        }
    }

    static readTutorialPrefFromStorage() {
        try {
            const raw = window.localStorage.getItem(SaveSystem.getTutorialPrefStorageKey());
            if (raw === 'on') return true;
            if (raw === 'off') return false;
            return null;
        } catch (error) {
            return null;
        }
    }

    static saveTutorialPrefToStorage(enabled) {
        try {
            window.localStorage.setItem(SaveSystem.getTutorialPrefStorageKey(), enabled ? 'on' : 'off');
            return true;
        } catch (error) {
            return false;
        }
    }

    static getEffectiveTutorialPref() {
        const stored = SaveSystem.readTutorialPrefFromStorage();
        if (stored !== null) return stored;
        const savedTut = SaveSystem.readTutorialStateFromStorage();
        if (savedTut && (savedTut.status === 'completed' || savedTut.status === 'skipped')) {
            return false;
        }
        return true;
    }
}
