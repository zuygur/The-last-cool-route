// GameScene.js - Step 1: Accurate two-way road traffic following right-hand drive rules

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    init(data) {
        this._isWorldReady = false;
        this._suppressEscUntil = 0;
        this._loadedFromSave = !!data?.loadSaved;
        this._forceTutorial = (typeof data?.forceTutorial === 'boolean') ? data.forceTutorial : null;
        this.selectedLocation = null;
        this.selectedCharacter = null;

        this.gameData = {
            is2016: true,
            day: 1,
            hour: 8,
            minute: 0,
            speed: 1,
            ec: 300,
            tmCharges: 4,
            maxTmCharges: 4,
            chargePackCost: 40,
            temperature: 34.0,

            pastState: {
                saplingsPlanted: 0,
                busStopsAdded: 0,
                parkingLotsOpened: 0,
                bikeLanesAdded: 0,
                // Water management preparedness built in 2016
                rainGardensAdded: 0,
                permeablePavementsAdded: 0,
                rainCollectorsAdded: 0,
                waterSavingAdded: 0,
                droughtGreensAdded: 0
            },
            futureState: {
                matureTrees: 0,
                busStops: 1,
                parkingLots: 0,
                bikeLanes: false,
                // Water management preparedness carried into 2026
                rainGardens: 0,
                permeablePavements: 0,
                rainCollectors: 0,
                waterSaving: 0,
                droughtGreens: 0
            },

            missions: {
                meryemHelp: false,
                denizHelp: false,
                elifHelp: false,
                ayseHelp: false,
                hasanHelp: false,
                zeynepHelp: false
            },
            climateMemory: {},
            economyStats: { spent: 0, builds: 0 },
            climateEvents: {
                heatwave: { status: 'pending', warnSent: false, announced: false, prepared: false, outcome: null, consequenceApplied: false, resolvedAt: null },
                waterCrisis: { status: 'locked', warnSent: false, announced: false, prepared: false, outcome: null, consequenceApplied: false, resolvedAt: null },
                flashFlood: { status: 'locked', warnSent: false, announced: false, prepared: false, outcome: null, consequenceApplied: false, resolvedAt: null },
                active: 'heatwave',
                viewedEvent: 'heatwave',
                lastResolved: null,
                futureReadyNotified: false
            },
            elapsedMinutes: 0,
            eraClocks: {
                past: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: true },
                future: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: false }
            },
            eventImpacts: {
                tempDelta: 0,
                heatDelta: 0,
                waterDelta: 0,
                wellbeingDelta: 0,
                ecNet: 0,
                damageCount: 0,
                preparedCount: 0
            },
            futureAssessment: {
                active: false,
                finalized: false,
                collapsed: false,
                readyToastSent: false
            },
            scienceProgress: {
                unlocked: []
            },
            gameEnded: null
        };

        const saved = data?.loadSaved ? this.readSavedGame() : null;
        this.pendingSavedPlacedItems = saved?.placedItems || [];
        this.pendingSavedCamera = saved?.camera || null;
        if (saved?.gameData) {
            this.gameData = this.mergeSavedGameData(this.gameData, saved.gameData);
        }

        this.ensureEraClocks();
        this.syncActiveEraClockToGameData();
        if (saved && Number.isFinite(saved.timeAccumulator) && saved.timeAccumulator >= 0 &&
            !(saved.gameData && saved.gameData.eraClocks)) {
            const activeClock = this.gameData.eraClocks[this.getActiveEraKey()];
            activeClock.timeAccumulator = saved.timeAccumulator;
            this.timeAccumulator = saved.timeAccumulator;
        }
        this.autosaveAccumulator = 0;
        this.ignorePlacementPointerUp = false;
        this.placedItems = [];
        this._legacyUnclaimedByEra = { past: new Set(), future: new Set() };
        this.placementMode = null;
        this.relocationTarget = null;
        this.urbanPlanningPanelVisible = false;
        this.planningScrollIndex = 0;

        // Phase 4: Shared climate simulation state. Values are fictional game scores (0-100).
        this.climateDashboardVisible = false;
        this.climatePanel = null;
        this.climateIndicatorRows = null;
        this.climateDashboardNextRefreshAt = 0;
        this.climateState = null;
        this.climateHistory = saved?.climateHistory
            ? { past: saved.climateHistory.past || null, future: saved.climateHistory.future || null }
            : { past: null, future: null };
        this.climateBaseline = saved?.climateBaseline
            ? { past: saved.climateBaseline.past || null, future: saved.climateBaseline.future || null }
            : { past: null, future: null };
        this.heatMapVisible = false;
        this.heatMapOverlay = null;
        this.heatMapLabelsOverlay = null;
        this.eventsPanelVisible = false;
        this.eventsPanel = null;
        this._infoPanelState = null;
        this.resultsOverlay = null;
        this.tutorialState = null;
        this.tutorialCard = null;
        this.tutorialHighlight = null;
        this.tutorialWorldHighlight = null;
        this._tutorialCamOrigin = null;

        this.climateSystem = new ClimateSystem(this);
        this.climateEventSystem = new ClimateEventSystem(this);
        this.endgameSystem = new EndgameSystem(this);
        this.tutorialSystem = new TutorialSystem(this);
        this.scienceCardSystem = typeof ScienceCardSystem !== 'undefined'
            ? new ScienceCardSystem(this)
            : null;
        this.glossarySystem = typeof GlossarySystem !== 'undefined'
            ? new GlossarySystem(this, { dataScene: this, scienceCardSystem: this.scienceCardSystem })
            : null;
        this.scienceCardSystem?.setGlossarySystem?.(this.glossarySystem);
    }

    preload() {
        Graphics.preloadAssets(this);
    }

    static getSaveStorageKey() {
        return SaveSystem.getSaveStorageKey();
    }

    static validateAndMigrateSave(parsed) {
        return SaveSystem.validateAndMigrateSave(parsed);
    }

    static readSavedGameFromStorage() {
        return SaveSystem.readSavedGameFromStorage();
    }

    static hasValidSavedGame() {
        return SaveSystem.hasValidSavedGame();
    }

    static getTutorialStorageKey() {
        return SaveSystem.getTutorialStorageKey();
    }

    static readTutorialStateFromStorage() {
        return SaveSystem.readTutorialStateFromStorage();
    }

    static saveTutorialStateToStorage(status, step = 0) {
        return SaveSystem.saveTutorialStateToStorage(status, step);
    }

    getSaveStorageKey() {
        return SaveSystem.getSaveStorageKey();
    }

    mergeSavedGameData(defaultData, savedData) {
        return SaveSystem.mergeSavedGameData(defaultData, savedData);
    }

    readSavedGame() {
        return SaveSystem.readSavedGameFromStorage();
    }

    saveGame(showFeedback = false) {
        if (!this._isWorldReady || !this.gameData || !this.cameras?.main) {
            return false;
        }
        try {
            SaveSystem.writeSceneSave(this);
            this.autosaveAccumulator = 0;
            if (showFeedback) this.notify(Strings.get('saveToastSuccess'), 'success');
            return true;
        } catch (error) {
            console.warn('Game could not be saved:', error);
            if (showFeedback) this.notify(Strings.get('saveToastFail'), 'warning');
            return false;
        }
    }

    restoreSavedPlacedItems() {
        (this.pendingSavedPlacedItems || []).forEach(savedItem => {
            const item = this.urbanPlanningItems.find(candidate => candidate.id === savedItem.type);
            if (!item || !Number.isFinite(savedItem.x) || !Number.isFinite(savedItem.y)) return;
            const eraBuilt = Number.isFinite(savedItem.eraBuilt) ? savedItem.eraBuilt : 2016;
            const sprite = this.add.sprite(savedItem.x, savedItem.y, (!this.gameData.is2016 && item.texture2026) ? item.texture2026 : item.texture2016);
            if (Number.isFinite(savedItem.rotation)) sprite.setRotation(savedItem.rotation);
            const depth = item.allowedZone === 'road' ? 85 : (item.allowedZone === 'building' ? 120 : 180);
            sprite.setDepth(depth);
            const restoredRecord = { ...savedItem, eraBuilt, item, type: item.id, sprite };
            this.placedItems.push(restoredRecord);
            if (item.id === 'busStop') this.registerFunctionalBusStop(restoredRecord);
        });
        this.pendingSavedPlacedItems = [];
        this.syncEraVisuals();
        this.syncEraCountersFromPlacedItems();
        this.detectLegacyUnclaimedMissions();
        this.scienceCardSystem?.evaluateUnlocks({}, { silent: true });
    }

    detectLegacyUnclaimedMissions() {
        this._legacyUnclaimedByEra = { past: new Set(), future: new Set() };
        if (typeof TaskRegistry === 'undefined' || !this.gameData?.missions) return;
        const pastPlaced = this.getActiveEraPlacedItems(true);
        const futurePlaced = this.getActiveEraPlacedItems(false);
        Object.entries(TaskRegistry.missionMap).forEach(([missionKey, defs]) => {
            if (this.gameData.missions[missionKey]) return;
            if (!defs || !defs.length) return;
            if (defs.every(def => !!def.check(pastPlaced))) {
                this._legacyUnclaimedByEra.past.add(missionKey);
            }
            if (defs.every(def => !!def.check(futurePlaced))) {
                this._legacyUnclaimedByEra.future.add(missionKey);
            }
        });
    }

    areAllClimateEventsResolved() {
        const events = this.gameData?.climateEvents || {};
        return ['heatwave', 'waterCrisis', 'flashFlood'].every(id => !!events[id]?.consequenceApplied);
    }

    get2026Mode() {
        if (!this.gameData || this.gameData.is2016 !== false) return 'none';
        return this.areAllClimateEventsResolved() ? 'recovery' : 'preview';
    }

    is2026Preview() {
        return this.get2026Mode() === 'preview';
    }

    is2026Recovery() {
        return this.get2026Mode() === 'recovery';
    }

    getItemCost(item, is2016 = this.gameData?.is2016 !== false) {
        if (!item || !Number.isFinite(item.cost)) return 0;
        if (is2016) return item.cost;
        return Math.ceil(item.cost * 1.5);
    }

    isItemEligibleInEra(item, is2016 = this.gameData?.is2016 !== false) {
        if (!item) return false;
        if (is2016) return true;
        // Early 2026 Preview is strictly read-only until all 3 Day 1 climate events resolve.
        if (!this.areAllClimateEventsResolved()) return false;
        return item.id !== 'sapling' && item.id !== 'busStop';
    }

    getActiveEraPlacedItems(is2016 = this.gameData?.is2016 !== false) {
        const all = this.placedItems || [];
        if (is2016) {
            return all.filter(p => (p.eraBuilt || 2016) === 2016);
        }
        return all;
    }

    syncEraVisuals() {
        const is2016 = this.gameData?.is2016 !== false;
        (this.placedItems || []).forEach(record => {
            if (!record.sprite) return;
            const visibleInEra = is2016 ? ((record.eraBuilt || 2016) === 2016) : true;
            record.sprite.setVisible(visibleInEra);
            if (record.type === 'sapling' && record.item) {
                record.sprite.setTexture(is2016 ? record.item.texture2016 : record.item.texture2026);
            }
        });
    }

    syncEraCountersFromPlacedItems() {
        if (!this.gameData) return;
        const pastItems = this.getActiveEraPlacedItems(true);
        const futureItems = this.getActiveEraPlacedItems(false);
        const count = (arr, type) => arr.filter(p => p.type === type).length;
        this.gameData.pastState = {
            ...this.gameData.pastState,
            saplingsPlanted: count(pastItems, 'sapling'),
            busStopsAdded: count(pastItems, 'busStop'),
            bikeLanesAdded: count(pastItems, 'bikeLane'),
            rainGardensAdded: count(pastItems, 'fountain'),
            permeablePavementsAdded: count(pastItems, 'permeablePavement'),
            rainCollectorsAdded: count(pastItems, 'rainCollector'),
            waterSavingAdded: count(pastItems, 'waterSaving'),
            droughtGreensAdded: count(pastItems, 'droughtGreen')
        };
        this.gameData.futureState = {
            ...this.gameData.futureState,
            matureTrees: count(futureItems, 'sapling'),
            busStops: 1 + count(futureItems, 'busStop'),
            bikeLanes: count(futureItems, 'bikeLane') > 0,
            rainGardens: count(futureItems, 'fountain'),
            permeablePavements: count(futureItems, 'permeablePavement'),
            rainCollectors: count(futureItems, 'rainCollector'),
            waterSaving: count(futureItems, 'waterSaving'),
            droughtGreens: count(futureItems, 'droughtGreen')
        };
    }

    registerFunctionalBusStop(placedRecord) {
        if (!placedRecord || placedRecord.type !== 'busStop' || !this.busStopsData) return;
        const alreadyRegistered = this.busStopsData.some(stop =>
            stop.placedId === placedRecord.id || (Math.abs(stop.x - placedRecord.x) < 1 && Math.abs(stop.y - placedRecord.y) < 1)
        );
        if (alreadyRegistered) return;

        const nearestHorizontal = this.roadY.reduce((best, y) =>
            Math.abs(y - placedRecord.y) < Math.abs(best - placedRecord.y) ? y : best, this.roadY[0]);
        const nearestVertical = this.roadX.reduce((best, x) =>
            Math.abs(x - placedRecord.x) < Math.abs(best - placedRecord.x) ? x : best, this.roadX[0]);
        const horizontalDistance = Math.abs(nearestHorizontal - placedRecord.y);
        const verticalDistance = Math.abs(nearestVertical - placedRecord.x);
        const routePoint = horizontalDistance <= verticalDistance
            ? { x: placedRecord.x, y: nearestHorizontal }
            : { x: nearestVertical, y: placedRecord.y };
        const stopId = `placed-${placedRecord.id}`;
        const stop = {
            id: stopId,
            placedId: placedRecord.id,
            nameKey: 'loc_newlyBuiltStop_name',
            name: Strings.get('loc_newlyBuiltStop_name'),
            x: placedRecord.x,
            y: placedRecord.y,
            waitingPassengers: []
        };
        this.busStopsData.push(stop);
        [-14, 14].forEach(offset => {
            const ped = this.add.sprite(stop.x + offset, stop.y, 'ped_general');
            ped.setDepth(210);
            stop.waitingPassengers.push(ped);
        });
        this.busRoute.push({
            x: routePoint.x,
            y: routePoint.y,
            stopId,
            stopNameKey: 'loc_newlyBuiltStop_name',
            stopName: stop.name
        });
    }

    getActiveEraKey() {
        return this.gameData?.is2016 === false ? 'future' : 'past';
    }

    ensureEraClocks() {
        if (!this.gameData) return;
        const d = Number.isFinite(this.gameData.day) && this.gameData.day >= 1 ? Math.floor(this.gameData.day) : 1;
        const h = Number.isFinite(this.gameData.hour) && this.gameData.hour >= 0 && this.gameData.hour < 24 ? Math.floor(this.gameData.hour) : 8;
        const m = Number.isFinite(this.gameData.minute) && this.gameData.minute >= 0 && this.gameData.minute < 60 ? Math.floor(this.gameData.minute) : 0;
        const el = Number.isFinite(this.gameData.elapsedMinutes) && this.gameData.elapsedMinutes >= 0
            ? Math.floor(this.gameData.elapsedMinutes)
            : Math.max(0, (d - 1) * 1440 + (h - 8) * 60 + m);
        const existing = this.gameData.eraClocks || {};
        this.gameData.eraClocks = {
            past: SaveSystem.normalizeEraClock(existing.past, {
                day: d, hour: h, minute: m, elapsedMinutes: el, timeAccumulator: 0, visited: true
            }),
            future: SaveSystem.normalizeEraClock(existing.future, {
                day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: this.gameData.is2016 === false
            })
        };
    }

    flushActiveEraClockAccumulator() {
        if (!this.gameData?.eraClocks) return;
        const activeClock = this.gameData.eraClocks[this.getActiveEraKey()];
        if (activeClock && Number.isFinite(this.timeAccumulator) && this.timeAccumulator >= 0) {
            activeClock.timeAccumulator = this.timeAccumulator;
        }
    }

    syncActiveEraClockToGameData() {
        this.ensureEraClocks();
        const activeClock = this.gameData.eraClocks[this.getActiveEraKey()];
        this.gameData.day = activeClock.day;
        this.gameData.hour = activeClock.hour;
        this.gameData.minute = activeClock.minute;
        this.gameData.elapsedMinutes = activeClock.elapsedMinutes;
        this.timeAccumulator = Number.isFinite(activeClock.timeAccumulator) && activeClock.timeAccumulator >= 0
            ? activeClock.timeAccumulator
            : 0;
        return activeClock;
    }

    clearSavedGame() {
        return SaveSystem.clearSavedGame();
    }

    create() {
        // Expand world bounds (2560x1440)
        this.cameras.main.setBounds(0, 0, 2560, 1440);
        this.physics?.world?.setBounds(0, 0, 2560, 1440);

        // Grid road coordinates
        this.roadY = [220, 620, 1020];
        this.roadX = [220, 780, 1340, 1900];

        this.createRoadsAndCrosswalks();
        this.createPlannedCityBlocks();
        this.createBusStops();
        this.createTwoWayTraffic();
        this.createTransitBus();
        this.createSidewalkPedestrians();
        this.createCharacters();
        this.setupPassengerSpawnTimer();

        // HUD (Fixed to camera view)
        this.hud = new HUD(this);
        this.hud.create();
        this._lastHudTempKey = null;
        this.hud.updateClock(this.gameData.day, this.gameData.hour, this.gameData.minute);
        this.hud.updateSpeedDisplay(this.gameData.speed);
        this.syncHudTemperature(this.gameData.temperature);
        this.hud.updateEC(this.gameData.ec);
        this.hud.updateTimeMachineCharges(this.gameData.tmCharges, this.gameData.maxTmCharges);
        this.hud.updateEra(this.gameData.is2016);

        this.createInfoPanel();
        this.hideInfoPanel();
        this.createClimateDashboard();
        this.createClimateEventsPanel();
        this.endgameSystem.create2026ReadinessUI();
        this.createNotificationBanner();
        this.createTaskTooltip();
        this.createUrbanPlanningMenu();
        this.createPlacementBanner();
        this.restoreSavedPlacedItems();
        if (!this.gameData.is2016 && this.locations) {
            this.locations.forEach(loc => loc.updateEraVisual(false));
        }
        if (this.pendingSavedCamera) {
            this.cameras.main.scrollX = Phaser.Math.Clamp(this.pendingSavedCamera.x || 0, 0, 1280);
            this.cameras.main.scrollY = Phaser.Math.Clamp(this.pendingSavedCamera.y || 0, 0, 720);
        }
        this.refreshClimateDashboard();
        this.updateLiveTemperature();
        this._isWorldReady = true;
        this._lastClockTimestamp = performance.now();

        const activeEvId = this.gameData.climateEvents?.active;
        const activeEvWarn = !!(activeEvId && this.gameData.climateEvents?.[activeEvId]?.status === 'warning');
        this.hud.setEventsWarning(activeEvWarn);

        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        if (this._onGameEscKeyDown) {
            this.input.keyboard.off('keydown-ESC', this._onGameEscKeyDown, this);
        }
        this._onGameEscKeyDown = (event) => {
            if (event?.repeat) return;
            if (!this.scene.isActive('GameScene') || this.gameData?.gameEnded) return;
            if (this._suppressEscUntil && performance.now() < this._suppressEscUntil) return;
            this.handleGameEsc();
        };
        this.input.keyboard.on('keydown-ESC', this._onGameEscKeyDown, this);
        this.rotateKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
        this.rotateKey.on('down', () => {
            if (!this.scene.isActive()) return;
            if (this.glossarySystem?.isOpen() || this.scienceCardSystem?.isJournalOpen()) return;
            this.rotatePlacement();
        });
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        // Mouse Drag Pan Mechanism & Click-to-Place
        this.isDragging = false;
        let startX = 0;
        let startY = 0;
        let dragDist = 0;

        const resetInputState = () => {
            this.isDragging = false;
            this.escKey?.reset();
            this.cursors?.left?.reset();
            this.cursors?.right?.reset();
            this.cursors?.up?.reset();
            this.cursors?.down?.reset();
            this.wasd?.left?.reset();
            this.wasd?.right?.reset();
            this.wasd?.up?.reset();
            this.wasd?.down?.reset();
        };

        this.onPageHideSave = () => {
            if (this._isWorldReady && (this.scene.isActive() || this.scene.isPaused())) {
                this.saveGame(false);
            }
        };
        this.onVisibilityChangeSave = () => {
            if (document.visibilityState === 'hidden') {
                this.onPageHideSave();
            } else {
                this._lastClockTimestamp = performance.now();
            }
        };
        this.onWindowBlur = () => {
            resetInputState();
        };

        this.onScenePause = () => {
            resetInputState();
            this.saveGame(false);
        };
        this.onSceneResume = () => {
            this.isDragging = false;
            this.escKey?.reset();
            this._suppressEscUntil = performance.now() + 80;
            this._lastClockTimestamp = performance.now();
        };
        this.onSceneShutdown = () => {
            this._isWorldReady = false;
            this.destroyTutorialUI?.();
            if (this._onGameEscKeyDown && this.input?.keyboard) {
                this.input.keyboard.off('keydown-ESC', this._onGameEscKeyDown, this);
            }
            this._onGameEscKeyDown = null;
            this.events.off(Phaser.Scenes.Events.PAUSE, this.onScenePause);
            this.events.off(Phaser.Scenes.Events.RESUME, this.onSceneResume);
            if (this.handleScaleResize) {
                this.scale.off('resize', this.handleScaleResize);
            }
            window.removeEventListener('pagehide', this.onPageHideSave);
            window.removeEventListener('beforeunload', this.onPageHideSave);
            document.removeEventListener('visibilitychange', this.onVisibilityChangeSave);
            window.removeEventListener('blur', this.onWindowBlur);
        };
        window.addEventListener('pagehide', this.onPageHideSave);
        window.addEventListener('beforeunload', this.onPageHideSave);
        document.addEventListener('visibilitychange', this.onVisibilityChangeSave);
        window.addEventListener('blur', this.onWindowBlur);
        this.events.on(Phaser.Scenes.Events.PAUSE, this.onScenePause);
        this.events.on(Phaser.Scenes.Events.RESUME, this.onSceneResume);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
        this.events.once(Phaser.Scenes.Events.DESTROY, this.onSceneShutdown);

        this.input.on('pointerdown', (pointer, gameObjects) => {
            if (this.glossarySystem?.isOpen() || this.scienceCardSystem?.isJournalOpen()) {
                this.ignorePlacementPointerUp = true;
                return;
            }
            this.ignorePlacementPointerUp = false;
            this.placementDragStart = null;
            // Only fixed panels consume pointer-down events. The Heat Map itself is
            // world-space and intentionally remains transparent to camera dragging.
            const insideClimate = this.climateDashboardVisible && this.climatePanel?.visible &&
                pointer.x >= this.climatePanel.x && pointer.x <= this.climatePanel.x + 520 &&
                pointer.y >= this.climatePanel.y && pointer.y <= this.climatePanel.y + 520;
            const insideEvents = this.eventsPanelVisible && this.eventsPanel?.visible &&
                pointer.x >= this.eventsPanel.x && pointer.x <= this.eventsPanel.x + 520 &&
                pointer.y >= this.eventsPanel.y && pointer.y <= this.eventsPanel.y + 436;
            if (insideClimate || insideEvents) return;

            // Other fixed UI objects must not start map dragging or trigger a map placement.
            if (gameObjects && gameObjects.length > 0 && gameObjects.some(go => go.scrollFactorX === 0)) {
                this.ignorePlacementPointerUp = true;
                return;
            }

            this.isDragging = true;
            startX = pointer.x;
            startY = pointer.y;
            dragDist = 0;
            if (this.placementMode && this.placementMode.active && this.placementMode.item.id === 'bikeLane') {
                this.placementDragStart = { x: pointer.worldX, y: pointer.worldY };
            }
        });

        this.input.on('pointermove', (pointer) => {
            if (this.isDragging) {
                const dx = pointer.x - startX;
                const dy = pointer.y - startY;
                dragDist += Math.hypot(dx, dy);
                this.cameras.main.scrollX -= dx / this.cameras.main.zoom;
                this.cameras.main.scrollY -= dy / this.cameras.main.zoom;
                startX = pointer.x;
                startY = pointer.y;
            }
            if (this.placementMode && this.placementMode.active) {
                this.updatePlacementGhost(pointer);
            }
        });

        this.input.on('pointerup', (pointer) => {
            this.isDragging = false;
            // If in placement mode and user clicked rather than dragged
            if (this.placementMode && this.placementMode.active && dragDist >= 10 && this.placementMode.item.id === 'bikeLane' && !this.ignorePlacementPointerUp) {
                const start = this.placementDragStart;
                const end = { x: pointer.worldX, y: pointer.worldY };
                if (start) {
                    const horizontal = Math.abs(end.y - start.y) <= 24;
                    const vertical = Math.abs(end.x - start.x) <= 24;
                    if (horizontal || vertical) {
                        const distance = Math.hypot(end.x - start.x, end.y - start.y);
                        const segments = Math.max(1, Math.ceil(distance / 80));
                        const dx = (end.x - start.x) / segments;
                        const dy = (end.y - start.y) / segments;
                        for (let i = 1; i <= segments; i += 1) {
                            const segmentPointer = { worldX: start.x + dx * i, worldY: start.y + dy * i };
                            this.tryPlaceItem(segmentPointer);
                            if (!this.placementMode || !this.placementMode.active) break;
                        }
                    }
                }
                this.placementDragStart = null;
                return;
            }

            if (this.placementMode && this.placementMode.active && dragDist < 10 && !this.ignorePlacementPointerUp) {
                // Ignore clicks on top HUD / overlays
                const climateOpen = !!(this.climateDashboardVisible && this.climatePanel && this.climatePanel.visible);
                const infoOpen = !!(this.infoPanelBg && this.infoPanelBg.visible);
                const planningOpen = !!this.urbanPlanningPanelVisible;

                if (this.glossarySystem?.isOpen() || this.scienceCardSystem?.isJournalOpen()) return;
                if (pointer.y > 115 && !climateOpen && !infoOpen && !planningOpen) {
                    this.tryPlaceItem(pointer);
                }
            }
        });

        this._planningWheelAccum = 0;
        this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
            if (!this.scene.isActive('GameScene') || this.gameData?.gameEnded) return;
            if (this.glossarySystem?.isOpen() || this.scienceCardSystem?.isJournalOpen()) return;
            if (this.urbanPlanningPanelVisible && this.planningPanel) {
                const insidePlanning =
                    Math.abs(pointer.x - this.planningPanel.x) <= 180 &&
                    Math.abs(pointer.y - this.planningPanel.y) <= 270;
                if (insidePlanning) {
                    pointer?.event?.preventDefault?.();
                    pointer?.event?.stopPropagation?.();
                    this._planningWheelAccum += deltaY;
                    while (this._planningWheelAccum >= 36) {
                        this._planningWheelAccum -= 36;
                        this.scrollPlanningList(1);
                    }
                    while (this._planningWheelAccum <= -36) {
                        this._planningWheelAccum += 36;
                        this.scrollPlanningList(-1);
                    }
                    return;
                }
            }
            if (this.infoPanelBg?.visible && this.infoScrollMax > 0) {
                const insideInfo =
                    Math.abs(pointer.x - this.panelX) <= 192 &&
                    Math.abs(pointer.y - this.panelY) <= 138;
                if (insideInfo) {
                    pointer?.event?.preventDefault?.();
                    pointer?.event?.stopPropagation?.();
                    const step = deltaY > 0 ? 32 : -32;
                    this.scrollInfo(step);
                }
            }
        });

        // Start results overlay, first-run tutorial, or welcome panel ONLY after all
        // keyboard, pointer, wheel, and lifecycle handlers are registered.
        if (this.gameData.gameEnded) {
            this.showResultsScreen(this.gameData.gameEnded);
        } else {
            const autoTutorial = this.shouldAutoStartTutorial();
            if (autoTutorial) {
                this.startTutorial(autoTutorial);
            } else {
                this.showWelcomePanel();
            }
        }
    }

    setGameSpeed(speed) {
        this.gameData.speed = speed;
        this.hud.updateSpeedDisplay(speed);
        this.saveGame(false);
    }

    refreshUrbanPlanningItemTexts() {
        if (!this.urbanPlanningItems) return;
        this.urbanPlanningItems.forEach(item => {
            item.name = Strings.get(`item_${item.id}_name`);
            item.desc = Strings.get(`item_${item.id}_desc`);
        });
    }

    // 4. Urban Planning Menu System (Decoupled on Bottom-Right Corner opening upwards)
    createUrbanPlanningMenu() {
        this.urbanPlanningItems = [
            {
                id: 'sapling',
                name: Strings.get('item_sapling_name'),
                icon: '🌱',
                cost: 2,
                desc: Strings.get('item_sapling_desc'),
                texture2016: 'item_sapling',
                texture2026: 'item_tree_mature',
                allowedZone: 'sidewalk_or_park'
            },
            {
                id: 'busStop',
                name: Strings.get('item_busStop_name'),
                icon: '🚏',
                cost: 15,
                desc: Strings.get('item_busStop_desc'),
                texture2016: 'loc_busStop',
                texture2026: 'loc_busStop',
                allowedZone: 'sidewalk_or_park'
            },
            {
                id: 'bikeLane',
                name: Strings.get('item_bikeLane_name'),
                icon: '🚲',
                cost: 5,
                desc: Strings.get('item_bikeLane_desc'),
                texture2016: 'item_bikeLane',
                texture2026: 'item_bikeLane',
                allowedZone: 'road'
            },
            {
                id: 'shadeAwning',
                name: Strings.get('item_shadeAwning_name'),
                icon: '⛱️',
                cost: 10,
                desc: Strings.get('item_shadeAwning_desc'),
                texture2016: 'item_awning',
                texture2026: 'item_awning',
                allowedZone: 'sidewalk'
            },
            {
                id: 'solarRoof',
                name: Strings.get('item_solarRoof_name'),
                icon: '☀️',
                cost: 10,
                desc: Strings.get('item_solarRoof_desc'),
                texture2016: 'item_solarRoof',
                texture2026: 'item_solarRoof',
                allowedZone: 'building'
            },
            {
                id: 'greenRoof',
                name: Strings.get('item_greenRoof_name'),
                icon: '🌿',
                cost: 10,
                desc: Strings.get('item_greenRoof_desc'),
                texture2016: 'item_greenRoof',
                texture2026: 'item_greenRoof',
                allowedZone: 'building'
            },
            {
                id: 'fountain',
                name: Strings.get('item_fountain_name'),
                icon: '⛲',
                cost: 10,
                desc: Strings.get('item_fountain_desc'),
                texture2016: 'item_fountain',
                texture2026: 'item_fountain',
                allowedZone: 'sidewalk_or_park'
            },
            {
                id: 'permeablePavement',
                name: Strings.get('item_permeablePavement_name'),
                icon: '🧱',
                cost: 5,
                desc: Strings.get('item_permeablePavement_desc'),
                texture2016: 'item_permeablePavement',
                texture2026: 'item_permeablePavement',
                allowedZone: 'road'
            },
            {
                id: 'rainCollector',
                name: Strings.get('item_rainCollector_name'),
                icon: '🪣',
                cost: 5,
                desc: Strings.get('item_rainCollector_desc'),
                texture2016: 'item_rainCollector',
                texture2026: 'item_rainCollector',
                allowedZone: 'sidewalk_or_park'
            },
            {
                id: 'waterSaving',
                name: Strings.get('item_waterSaving_name'),
                icon: '🚰',
                cost: 5,
                desc: Strings.get('item_waterSaving_desc'),
                texture2016: 'item_waterSaving',
                texture2026: 'item_waterSaving',
                allowedZone: 'building'
            },
            {
                id: 'droughtGreen',
                name: Strings.get('item_droughtGreen_name'),
                icon: '🌵',
                cost: 5,
                desc: Strings.get('item_droughtGreen_desc'),
                texture2016: 'item_droughtGreen',
                texture2026: 'item_droughtGreen',
                allowedZone: 'building'
            }
        ];

        // Dedicated Plus Button at Bottom-Right Corner (x: 1230, y: 680)
        const btn = this.add.text(1230, 680, Strings.get('urbanPlanningBtn'), {
            fontSize: '15px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#0284c7',
            padding: { x: 14, y: 9 }
        });
        btn.setOrigin(1, 1);
        btn.setScrollFactor(0);
        btn.setDepth(2500);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#0ea5e9' }));
        btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#0284c7' }));
        btn.on('pointerdown', () => this.toggleUrbanPlanningPanel());
        this.plusBtn = btn;

        // Slide-Out Panel positioned at Bottom-Right opening upwards (x: 1094, y: 412)
        this.planningPanel = this.add.container(1094, 412);
        this.planningPanel.setScrollFactor(0);
        this.planningPanel.setDepth(2600);
        this.planningPanel.setVisible(false);
        this.planningPanel.ignoreCull = true;

        const bg = this.add.rectangle(0, 0, 348, 524, 0x0f172a, 0.97);
        bg.setScrollFactor(0);
        bg.ignoreCull = true;
        bg.setInteractive();
        bg.on('pointerdown', pointer => pointer?.event?.stopPropagation());
        const border = this.add.rectangle(0, 0, 352, 528, 0x38bdf8, 1);
        border.setScrollFactor(0);
        border.ignoreCull = true;
        border.setDepth(-1);
        this.planningPanel.add([border, bg]);

        this.planningTitle = this.add.text(-160, -244, Strings.get('urbanPlanningTitle2016'), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#7dd3fc',
            fontStyle: 'bold'
        });
        this.planningSubtitle = this.add.text(-160, -222, Strings.get('urbanPlanningSub2016'), {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#cbd5e1',
            wordWrap: { width: 282 }
        });

        // Phase 3: update list-size hint when we add new infrastructure categories
        const closeBtn = this.add.text(160, -246, '✕', {
            fontSize: '15px',
            fontFamily: 'Arial',
            color: '#f43f5e',
            backgroundColor: '#1e293b',
            padding: { x: 6, y: 2 }
        }).setOrigin(1, 0);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#334155', color: '#fda4af' }));
        closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#1e293b', color: '#f43f5e' }));
        closeBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.toggleUrbanPlanningPanel(false);
        });

        this.scrollUpBtn = this.add.text(92, 232, '▲', {
            fontSize: '13px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            backgroundColor: '#1e293b',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);
        this.scrollUpBtn.setInteractive({ useHandCursor: true });
        this.scrollUpBtn.on('pointerover', () => this.scrollUpBtn.setStyle({ backgroundColor: '#334155' }));
        this.scrollUpBtn.on('pointerout', () => this.scrollUpBtn.setStyle({ backgroundColor: '#1e293b' }));
        this.scrollUpBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.scrollPlanningList(-1);
        });

        this.scrollDownBtn = this.add.text(132, 232, '▼', {
            fontSize: '13px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            backgroundColor: '#1e293b',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);
        this.scrollDownBtn.setInteractive({ useHandCursor: true });
        this.scrollDownBtn.on('pointerover', () => this.scrollDownBtn.setStyle({ backgroundColor: '#334155' }));
        this.scrollDownBtn.on('pointerout', () => this.scrollDownBtn.setStyle({ backgroundColor: '#1e293b' }));
        this.scrollDownBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.scrollPlanningList(1);
        });

        this.scrollPageText = this.add.text(-160, 232, 'Showing 1-5 of 7 items', {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#94a3b8'
        }).setOrigin(0, 0.5);

        // Right-side draggable scrollbar track + thumb
        this._planningScrollTrackTop = -176;
        this._planningScrollTrackH = 382;
        this.planningScrollTrack = this.add.rectangle(160, this._planningScrollTrackTop + this._planningScrollTrackH / 2, 10, this._planningScrollTrackH, 0x1e293b, 1);
        this.planningScrollTrack.setStrokeStyle(1, 0x334155);
        this.planningScrollTrack.setInteractive({ useHandCursor: true });
        this.planningScrollTrack.on('pointerdown', (pointer) => {
            pointer?.event?.stopPropagation();
            const maxScroll = Math.max(0, this.urbanPlanningItems.length - 5);
            if (maxScroll <= 0) return;
            const localY = pointer.y - this.planningPanel.y;
            const ratio = Phaser.Math.Clamp((localY - this._planningScrollTrackTop) / this._planningScrollTrackH, 0, 1);
            this.planningScrollIndex = Math.round(ratio * maxScroll);
            this.renderUrbanPlanningCards();
        });

        this.planningScrollThumb = this.add.rectangle(160, this._planningScrollTrackTop + 40, 10, 80, 0x38bdf8, 1);
        this.planningScrollThumb.setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(this.planningScrollThumb);
        this.planningScrollThumb.on('pointerover', () => this.planningScrollThumb?.setFillStyle(0x7dd3fc));
        this.planningScrollThumb.on('pointerout', () => this.planningScrollThumb?.setFillStyle(0x38bdf8));
        this.planningScrollThumb.on('pointerdown', pointer => pointer?.event?.stopPropagation());
        this.planningScrollThumb.on('drag', (pointer, dragX, dragY) => {
            const maxScroll = Math.max(0, this.urbanPlanningItems.length - 5);
            if (maxScroll <= 0) return;
            const thumbH = this.planningScrollThumb.height || 80;
            const minCenterY = this._planningScrollTrackTop + thumbH / 2;
            const maxCenterY = this._planningScrollTrackTop + this._planningScrollTrackH - thumbH / 2;
            const clampedY = Phaser.Math.Clamp(dragY, minCenterY, maxCenterY);
            const span = Math.max(1, maxCenterY - minCenterY);
            const nextIdx = Math.round(((clampedY - minCenterY) / span) * maxScroll);
            if (nextIdx !== this.planningScrollIndex) {
                this.planningScrollIndex = nextIdx;
                this.renderUrbanPlanningCards();
            } else {
                this.planningScrollThumb.y = clampedY;
            }
        });

        [
            this.planningTitle, this.planningSubtitle, closeBtn,
            this.scrollUpBtn, this.scrollDownBtn, this.scrollPageText,
            this.planningScrollTrack, this.planningScrollThumb
        ].forEach(element => {
            element.setScrollFactor(0);
            element.ignoreCull = true;
        });
        this.cardsContainer = this.add.container(-10, 0);
        this.cardsContainer.setScrollFactor(0);
        this.cardsContainer.ignoreCull = true;
        this.planningPanel.add([
            this.planningTitle, this.planningSubtitle, closeBtn,
            this.scrollUpBtn, this.scrollDownBtn, this.scrollPageText,
            this.planningScrollTrack, this.planningScrollThumb, this.cardsContainer
        ]);

        this.renderUrbanPlanningCards();
        this.setContainerInputEnabled(this.planningPanel, false);
    }

    setContainerInputEnabled(container, enabled) {
        if (!container || !container.list) return;
        container.list.forEach(child => {
            if (child.input) {
                child.input.enabled = enabled;
            }
            if (child.list) {
                this.setContainerInputEnabled(child, enabled);
            }
        });
    }

    toggleUrbanPlanningPanel(forceState) {
        this.urbanPlanningPanelVisible = (forceState !== undefined) ? forceState : !this.urbanPlanningPanelVisible;
        this.planningPanel.setVisible(this.urbanPlanningPanelVisible);
        this.setContainerInputEnabled(this.planningPanel, this.urbanPlanningPanelVisible);
        if (this.plusBtn) {
            this.plusBtn.setVisible(!this.urbanPlanningPanelVisible);
        }

        if (!this.urbanPlanningPanelVisible) {
            this.hideTaskTooltip?.();
        } else {
            this.renderUrbanPlanningCards();
            this.notifyTutorialAction('planningOpened');
        }
        if (this.tutorialState?.active) {
            this.updateTutorialHighlight();
        }
    }

    scrollPlanningList(direction) {
        const maxScroll = Math.max(0, this.urbanPlanningItems.length - 5);
        this.planningScrollIndex = Phaser.Math.Clamp(this.planningScrollIndex + direction, 0, maxScroll);
        this.renderUrbanPlanningCards();
    }

    renderUrbanPlanningCards() {
        this.cardsContainer.removeAll(true);
        this.refreshUrbanPlanningItemTexts();

        const previewLocked = this.is2026Preview();
        if (previewLocked) {
            this.planningTitle.setText(Strings.get('urbanPlanningTitlePreview'));
            this.planningTitle.setColor('#f59e0b');
            this.planningSubtitle.setText(Strings.get('urbanPlanningSubPreview'));
            this.planningSubtitle.setColor('#fde68a');
        } else if (!this.gameData.is2016) {
            this.planningTitle.setText(Strings.get('urbanPlanningTitle2026'));
            this.planningTitle.setColor('#fbbf24');
            this.planningSubtitle.setText(Strings.get('urbanPlanningSub2026'));
            this.planningSubtitle.setColor('#fde68a');
        } else {
            this.planningTitle.setText(Strings.get('urbanPlanningTitle2016'));
            this.planningTitle.setColor('#38bdf8');
            this.planningSubtitle.setText(Strings.get('urbanPlanningSub2016'));
            this.planningSubtitle.setColor('#94a3b8');
        }

        const visibleItems = this.urbanPlanningItems.slice(this.planningScrollIndex, this.planningScrollIndex + 5);
        this.scrollPageText.setText(Strings.get('urbanPlanningShowing', {
            start: this.planningScrollIndex + 1,
            end: this.planningScrollIndex + visibleItems.length,
            total: this.urbanPlanningItems.length
        }));
        this.updatePlanningScrollbar();

        visibleItems.forEach((item, index) => {
            const cardY = -142 + (index * 74);
            const card = this.add.container(0, cardY);
            card.setScrollFactor(0);
            card.ignoreCull = true;
            card.setDepth(1);

            const eligibleInEra = this.isItemEligibleInEra(item);
            const cardBg = this.add.rectangle(0, 0, 298, 68, eligibleInEra ? 0x1e293b : 0x111827, 1);
            cardBg.setScrollFactor(0);
            cardBg.ignoreCull = true;
            cardBg.setDepth(1);
            cardBg.setStrokeStyle(1, eligibleInEra ? 0x334155 : 0x1f2937);
            cardBg.setInteractive({ useHandCursor: eligibleInEra });

            cardBg.on('pointerover', () => {
                if (eligibleInEra) {
                    cardBg.setFillStyle(0x334155);
                    cardBg.setStrokeStyle(2, 0x38bdf8);
                }
            });
            cardBg.on('pointerout', () => {
                cardBg.setFillStyle(eligibleInEra ? 0x1e293b : 0x111827);
                cardBg.setStrokeStyle(1, eligibleInEra ? 0x334155 : 0x1f2937);
            });
            cardBg.on('pointerdown', pointer => {
                pointer?.event?.stopPropagation();
                this.ignorePlacementPointerUp = true;
                this.enterPlacementMode(item);
            });

            const previewBg = this.add.rectangle(-122, 0, 38, 38, 0x0f172a, 0.95);
            previewBg.setStrokeStyle(1, 0x334155);
            const previewTex = (!this.gameData.is2016 && item.texture2026) ? item.texture2026 : item.texture2016;
            const icon = this.add.sprite(-122, 0, previewTex);
            const previewScale = Math.min(30 / Math.max(1, icon.width), 30 / Math.max(1, icon.height), 1.5);
            icon.setScale(previewScale);
            if (!eligibleInEra) icon.setAlpha(0.45);

            const title = this.add.text(-96, -24, item.name, {
                fontSize: '12px',
                fontFamily: 'Arial',
                color: eligibleInEra ? '#f8fafc' : '#94a3b8',
                fontStyle: 'bold',
                wordWrap: { width: 158 }
            });

            const desc = this.add.text(-96, -5, item.desc, {
                fontSize: '11px',
                fontFamily: 'Arial',
                color: eligibleInEra ? '#cbd5e1' : '#64748b',
                wordWrap: { width: 158 }
            });

            const effectiveCost = this.getItemCost(item);
            const costBadge = this.add.text(140, -24, Strings.get('costEcBadge', { cost: effectiveCost }), {
                fontSize: '12px',
                fontFamily: 'Arial',
                color: !eligibleInEra ? '#64748b' : (this.gameData.ec >= effectiveCost ? '#facc15' : '#f87171'),
                fontStyle: 'bold'
            }).setOrigin(1, 0);

            [previewBg, icon, title, desc, costBadge].forEach(element => {
                element.setScrollFactor(0);
                element.ignoreCull = true;
                element.setDepth(2);
            });

            const placeLabel = eligibleInEra
                ? Strings.get('placeBtn')
                : (previewLocked ? Strings.get('itemPreviewLockedBadge') : Strings.get('item2016OnlyBadge'));
            const placeBtn = this.add.text(140, 14, placeLabel, {
                fontSize: '11px',
                fontFamily: 'Arial',
                color: eligibleInEra && this.gameData.ec >= effectiveCost ? '#0f172a' : '#cbd5e1',
                fontStyle: 'bold',
                backgroundColor: eligibleInEra && this.gameData.ec >= effectiveCost ? '#38bdf8' : '#334155',
                padding: { x: 7, y: 3 }
            });
            placeBtn.setOrigin(1, 0.5);
            placeBtn.setScrollFactor(0);
            placeBtn.ignoreCull = true;
            placeBtn.setDepth(3);
            placeBtn.setInteractive({ useHandCursor: eligibleInEra });
            placeBtn.on('pointerdown', pointer => {
                pointer?.event?.stopPropagation();
                this.ignorePlacementPointerUp = true;
                this.enterPlacementMode(item);
            });

            card.add([cardBg, previewBg, icon, title, desc, costBadge, placeBtn]);
            this.cardsContainer.add(card);
        });
    }

    // 5. Click-to-Place Mode & Cursor Ghost Preview
    createPlacementBanner() {
        this.placementBanner = this.add.container(640, 94);
        this.placementBanner.setScrollFactor(0);
        this.placementBanner.setDepth(3000);
        this.placementBanner.ignoreCull = true;
        this.placementBanner.setVisible(false);

        const bannerBorder = this.add.rectangle(0, 0, 864, 44, 0x38bdf8, 1);
        const bannerBg = this.add.rectangle(0, 0, 860, 40, 0x0f172a, 0.96);
        bannerBg.setInteractive();
        bannerBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.ignorePlacementPointerUp = true;
        });

        this.placementBannerText = this.add.text(-414, 0, '', {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#f8fafc',
            fontStyle: 'bold'
        });
        this.placementBannerText.setOrigin(0, 0.5);

        const cancelBg = this.add.rectangle(362, 0, 120, 28, 0x1e293b, 1);
        cancelBg.setStrokeStyle(1, 0xf43f5e);
        cancelBg.setInteractive({ useHandCursor: true });
        cancelBg.on('pointerover', () => cancelBg.setFillStyle(0x334155));
        cancelBg.on('pointerout', () => cancelBg.setFillStyle(0x1e293b));
        cancelBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.ignorePlacementPointerUp = true;
            this.cancelPlacementMode();
        });
        this.cancelPlacementBg = cancelBg;

        const cancelBtn = this.add.text(362, 0, Strings.get('cancelEsc'), {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#f43f5e',
            fontStyle: 'bold'
        });
        cancelBtn.setOrigin(0.5);
        this.cancelPlacementBtn = cancelBtn;

        [bannerBorder, bannerBg, this.placementBannerText, cancelBg, cancelBtn].forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });

        this.placementBanner.add([bannerBorder, bannerBg, this.placementBannerText, cancelBg, cancelBtn]);
    }

    updatePlanningScrollbar() {
        if (!this.planningScrollThumb || !this.planningScrollTrack) return;
        const total = this.urbanPlanningItems.length || 1;
        const maxScroll = Math.max(0, total - 5);
        const trackTop = this._planningScrollTrackTop ?? -176;
        const trackH = this._planningScrollTrackH ?? 382;
        const thumbH = Math.max(44, Math.round(trackH * Math.min(1, 5 / total)));
        this.planningScrollThumb.setSize(10, thumbH);
        this.planningScrollThumb.setDisplaySize?.(10, thumbH);
        this.planningScrollThumb.updateDisplayOrigin?.();
        this.planningScrollThumb.height = thumbH;
        const travel = Math.max(0, trackH - thumbH);
        const ratio = maxScroll > 0 ? (this.planningScrollIndex / maxScroll) : 0;
        this.planningScrollThumb.y = trackTop + thumbH / 2 + ratio * travel;
        const show = maxScroll > 0;
        this.planningScrollTrack.setVisible(show);
        this.planningScrollThumb.setVisible(show);
    }

    enterPlacementMode(item) {
        if (this.is2026Preview()) {
            this.showInfoPanel(Strings.get('previewLockedTitle'), Strings.get('previewLockedBody'), 'info');
            return;
        }

        if (item.id === 'sapling' && !this.gameData.is2016) {
            this.showInfoPanel(Strings.get('trees2016OnlyTitle'), Strings.get('trees2016OnlyBody'), 'info');
            return;
        }

        if (item.id === 'busStop' && !this.gameData.is2016) {
            this.showInfoPanel(Strings.get('busStop2016OnlyTitle'), Strings.get('busStop2016OnlyBody'), 'info');
            return;
        }

        if (!this.isItemEligibleInEra(item)) {
            this.showInfoPanel(Strings.get('futureLockedTitle'), Strings.get('futureLockedBody'), 'info');
            return;
        }

        const itemCost = this.getItemCost(item);
        if (this.gameData.ec < itemCost) {
            this.showInfoPanel(
                Strings.get('insufficientEcTitle'),
                Strings.get('insufficientEcBody', { ec: this.gameData.ec, cost: itemCost, name: item.name }),
                'info'
            );
            return;
        }

        this.toggleUrbanPlanningPanel(false);
        this.hideInfoPanel();

        this.placementMode = {
            active: true,
            item: item,
            valid: false,
            rotation: 0,
            lastWorldX: null,
            lastWorldY: null
        };

        this.placementBanner.setVisible(true);
        this.placementBannerText.setText(Strings.get('placingPrompt', {
            icon: item.icon,
            name: item.name,
            cost: itemCost,
            hint: this.getPlacementRotationHint(item)
        }));
        this.placementBannerText.setColor('#f8fafc');
        this.endgameSystem?.refresh2026ReadinessUI?.();

        if (this.placementGhost) this.placementGhost.destroy();
        const pointer = this.input.activePointer;
        this.placementGhost = this.add.sprite(pointer.worldX, pointer.worldY, item.texture2016);
        this.placementGhost.setScrollFactor(1);
        this.placementGhost.ignoreCull = true;
        this.placementGhost.setDepth(2500);
        this.placementGhost.setAlpha(0.75);
        this.placementGhost.setRotation(this.placementMode.rotation);
        if (this.tutorialState?.active) this.updateTutorialHighlight();
    }

    getPlacementRotationHint(item) {
        const rotatable = ['busStop', 'bikeLane', 'shadeAwning', 'solarRoof', 'greenRoof', 'permeablePavement'];
        return rotatable.includes(item?.id) ? Strings.get('rotateHint') : '';
    }

    rotatePlacement() {
        if (!this.placementMode?.active || !this.placementGhost) return;
        const item = this.placementMode.item;
        const rotatable = ['busStop', 'bikeLane', 'shadeAwning', 'solarRoof', 'greenRoof', 'permeablePavement'];
        if (!rotatable.includes(item.id)) return;
        this.placementMode.rotation = (this.placementMode.rotation + Math.PI / 2) % (Math.PI * 2);
        this.placementGhost.setRotation(this.placementMode.rotation);
        this.placementBannerText.setText(Strings.get('placingRotated', {
            icon: item.icon,
            name: item.name,
            cost: this.getItemCost(item),
            deg: Math.round(this.placementMode.rotation * 180 / Math.PI),
            hint: this.getPlacementRotationHint(item)
        }));
    }

    updatePlacementGhost(pointer) {
        if (!this.placementMode || !this.placementMode.active || !this.placementGhost) return;

        const worldX = pointer.worldX;
        const worldY = pointer.worldY;
        this.placementMode.lastWorldX = worldX;
        this.placementMode.lastWorldY = worldY;

        this.placementGhost.x = worldX;
        this.placementGhost.y = worldY;

        const item = this.placementMode.item;
        const itemCost = this.getItemCost(item);
        const validity = this.checkPlacementValidity(item, worldX, worldY);
        this.placementMode.valid = validity.valid;

        if (validity.valid) {
            this.placementGhost.setTint(0x22c55e); // Green
            this.placementBannerText.setText(Strings.get('placingValid', {
                icon: item.icon,
                name: item.name,
                cost: itemCost,
                hint: this.getPlacementRotationHint(item)
            }));
            this.placementBannerText.setColor('#4ade80');
        } else {
            this.placementGhost.setTint(0xef4444); // Red
            this.placementBannerText.setText(Strings.get('placingInvalid', {
                icon: item.icon,
                name: item.name,
                cost: itemCost,
                reason: validity.reason,
                hint: this.getPlacementRotationHint(item)
            }));
            this.placementBannerText.setColor('#f87171');
        }
    }

    tryPlaceItem(pointer) {
        if (!this.placementMode || !this.placementMode.active) return;
        const item = this.placementMode.item;
        if (this.is2026Preview()) {
            this.showInfoPanel(Strings.get('previewLockedTitle'), Strings.get('previewLockedBody'), 'info');
            this.cancelPlacementMode();
            return;
        }
        if (item.id === 'sapling' && !this.gameData.is2016) {
            this.showInfoPanel(Strings.get('trees2016OnlyTitle'), Strings.get('trees2016OnlyPlaceBody'), 'info');
            this.cancelPlacementMode();
            return;
        }
        if (item.id === 'busStop' && !this.gameData.is2016) {
            this.showInfoPanel(Strings.get('busStop2016OnlyTitle'), Strings.get('busStop2016OnlyBody'), 'info');
            this.cancelPlacementMode();
            return;
        }
        const worldX = Math.round(pointer.worldX);
        const worldY = Math.round(pointer.worldY);

        if (!this.isItemEligibleInEra(item)) {
            this.showInfoPanel(Strings.get('futureLockedTitle'), Strings.get('futureLockedPlaceBody'), 'info');
            this.cancelPlacementMode();
            return;
        }

        const itemCost = this.getItemCost(item);
        if (this.gameData.ec < itemCost) {
            this.showInfoPanel(
                Strings.get('insufficientEcShortTitle'),
                Strings.get('insufficientEcShortBody', { cost: itemCost }),
                'info'
            );
            this.cancelPlacementMode();
            return;
        }

        const validity = this.checkPlacementValidity(item, worldX, worldY);
        if (!validity.valid) {
            this.cameras.main.shake(120, 0.003);
            this.placementBannerText.setText(Strings.get('cannotBuildHere', { reason: validity.reason }));
            this.placementBannerText.setColor('#ef4444');
            return;
        }

        // Capture mission state before construction so completed objectives can
        // produce immediate, truthful feedback after the placement succeeds.
        const missionKeys = (typeof TaskRegistry !== 'undefined')
            ? Object.keys(TaskRegistry.missionMap)
            : ['meryemHelp', 'elifHelp', 'denizHelp', 'ayseHelp', 'hasanHelp', 'zeynepHelp'];
        const progressBefore = Object.fromEntries(missionKeys.map(key => [
            key, this.buildMissionProgress(key).map(objective => objective.done)
        ]));

        // Deduct EC (1x in 2016; 1.5x rounded up in 2026 Recovery Mode)
        this.gameData.ec -= itemCost;
        this.hud.updateEC(this.gameData.ec);
        this.gameData.economyStats = this.gameData.economyStats || { spent: 0, builds: 0 };
        this.gameData.economyStats.spent += itemCost;
        this.gameData.economyStats.builds += 1;

        // Instantiate the permanent sprite at the exact valid point selected by
        // the player. Rooftop items must stay where they were clicked instead
        // of being snapped to the building's center.
        const placementX = worldX;
        const placementY = worldY;
        const eraBuilt = this.gameData.is2016 ? 2016 : 2026;
        const spriteTex = (!this.gameData.is2016 && item.texture2026) ? item.texture2026 : item.texture2016;
        const sprite = this.add.sprite(placementX, placementY, spriteTex);
        sprite.setRotation(this.placementMode.rotation || 0);
        const depth = item.allowedZone === 'road' ? 85 : (item.allowedZone === 'building' ? 120 : 180);
        sprite.setDepth(depth);

        this.tweens.add({
            targets: sprite,
            scale: { from: 0.3, to: 1.0 },
            duration: 250,
            ease: 'Back.easeOut'
        });

        const placedRecord = {
            id: Date.now() + Math.random(),
            item: item,
            type: item.id,
            x: placementX,
            y: placementY,
            rotation: this.placementMode.rotation || 0,
            eraBuilt,
            sprite: sprite
        };
        this.placedItems.push(placedRecord);
        if (item.id === 'busStop') this.registerFunctionalBusStop(placedRecord);

        // Sync era counters from active placed items and refresh live temperature
        this.syncEraCountersFromPlacedItems();
        this.updateLiveTemperature();

        // Keep the ghost attached to the cursor after a successful placement.
        // The same item remains selected until the player cancels or presses ESC.
        if (this.placementGhost) {
            this.placementGhost.clearTint();
        }

        const toast = this.add.text(worldX, worldY - 22, Strings.get('placedToast', { name: item.name, cost: itemCost }), {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#4ade80',
            backgroundColor: '#0f172a',
            padding: { x: 5, y: 3 }
        });
        toast.setOrigin(0.5);
        toast.setDepth(2700);
        this.tweens.add({
            targets: toast,
            y: toast.y - 30,
            alpha: 0,
            duration: 1400,
            onComplete: () => toast.destroy()
        });

        // Keep the selected infrastructure active so the player can place another
        // instance without reopening Urban Planning. The player can leave this
        // mode with Escape or the banner's Cancel button.
        this.placementMode.valid = false;
        const autoCompletedMissions = this.checkAndCompleteMissions();
        this.refreshClimateDashboard();
        this.scienceCardSystem?.evaluateUnlocks();
        this.showPlanningFeedback(item, worldX, worldY, progressBefore, autoCompletedMissions);
        if (this.eventsPanelVisible) this.refreshClimateEventsPanel();
        this.notifyTutorialAction('itemPlaced');
        this.saveGame(false);
    }

    showPlanningFeedback(item, x, y, progressBefore = {}, autoCompletedMissions = []) {
        const progress = this.characters
            .map(character => {
                const key = character.storyData?.missionKey || `${character.type}Help`;
                const before = progressBefore[key] || [];
                const after = this.buildMissionProgress(key).map(objective => objective.done);
                const newlyCompleted = after.some((done, index) => done && !before[index]);
                return { character, newlyCompleted };
            })
            .filter(entry => entry.newlyCompleted);
        const affected = progress.map(entry => entry.character.name).join(', ');
        const message = affected
            ? Strings.get('feedbackCompleted', { name: item.name, affected })
            : Strings.get('feedbackAdded', { name: item.name });
        const toast = this.add.text(x, y - 45, `✓ ${message}`, {
            fontSize: '11px', fontFamily: 'Arial', color: '#bbf7d0',
            backgroundColor: '#14532d', padding: { x: 6, y: 4 },
            wordWrap: { width: 260 }
        }).setOrigin(0.5);
        toast.setScrollFactor(1);
        toast.ignoreCull = true;
        toast.setDepth(2701);
        this.tweens.add({ targets: toast, y: toast.y - 18, alpha: 0, duration: 1800, onComplete: () => toast.destroy() });

        if (this.selectedCharacter) {
            this.showCharacterInfo(this.selectedCharacter);
        }
        if (!autoCompletedMissions || autoCompletedMissions.length === 0) {
            this.notify(`✓ ${message}`, affected ? 'success' : 'info');
        }
        if (this.climateDashboardVisible) this.refreshClimateDashboard();
        if (this.heatMapVisible) this.updateHeatMap();
    }

    updateEraFeedback() {
        if (this.eventsPanelVisible) this.refreshClimateEventsPanel();
        if (this.climateDashboardVisible) this.refreshClimateDashboard();
        if (this.selectedCharacter) this.showCharacterInfo(this.selectedCharacter);
    }

    cancelPlacementMode() {
        this.ignorePlacementPointerUp = true;
        this.placementDragStart = null;
        if (this.placementGhost) {
            this.placementGhost.destroy();
            this.placementGhost = null;
        }
        if (this.placementBanner) {
            this.placementBanner.setVisible(false);
        }
        this.placementMode = null;
        this.endgameSystem?.refresh2026ReadinessUI?.();
        if (this.tutorialState?.active) this.updateTutorialHighlight();
    }

    getPlacementRadius(type) {
        switch (type) {
            case 'sapling':
                return 11;
            case 'shadeAwning':
                return 14;
            case 'bikeLane':
                return 15;
            case 'rainCollector':
                return 15;
            case 'fountain':
            case 'permeablePavement':
                return 16;
            case 'waterSaving':
                return 17;
            case 'droughtGreen':
                return 18;
            case 'solarRoof':
            case 'greenRoof':
                return 19;
            case 'busStop':
                return 20;
            default:
                return 16;
        }
    }

    getBuildingRoofCenter(worldX, worldY) {
        const buildings = [
            { x: 500, y: 420 },
            { x: 1620, y: 420 },
            { x: 1060, y: 820 },
            { x: 1620, y: 820 },
            { x: 500, y: 1220 },
            { x: 1620, y: 1220 }
        ];
        return buildings.reduce((closest, building) => {
            if (!closest) return building;
            return Math.hypot(building.x - worldX, building.y - worldY) < Math.hypot(closest.x - worldX, closest.y - worldY)
                ? building
                : closest;
        }, null);
    }

    checkPlacementValidity(item, worldX, worldY) {
        if (worldX < 100 || worldX > 2460 || worldY < 100 || worldY > 1360) {
            return { valid: false, reason: Strings.get('reasonOutsideBorder') };
        }

        // Check road intersections
        let inIntersection = false;
        this.roadX.forEach(rx => {
            this.roadY.forEach(ry => {
                if (Math.abs(worldX - rx) < 48 && Math.abs(worldY - ry) < 48) {
                    inIntersection = true;
                }
            });
        });
        if (inIntersection) {
            return { valid: false, reason: Strings.get('reasonIntersection') };
        }

        // Check road segments
        let onRoad = false;
        this.roadY.forEach(ry => {
            if (Math.abs(worldY - ry) <= 36) onRoad = true;
        });
        this.roadX.forEach(rx => {
            if (Math.abs(worldX - rx) <= 36) onRoad = true;
        });

        // Check sidewalks
        let onSidewalk = false;
        this.roadY.forEach(ry => {
            const distY = Math.abs(worldY - ry);
            if (distY > 36 && distY <= 58) onSidewalk = true;
        });
        this.roadX.forEach(rx => {
            const distX = Math.abs(worldX - rx);
            if (distX > 36 && distX <= 58) onSidewalk = true;
        });

        // Check park blocks
        const inCentralPark = (worldX >= 900 && worldX <= 1220 && worldY >= 320 && worldY <= 520);
        const inSouthPark = (worldX >= 900 && worldX <= 1220 && worldY >= 1120 && worldY <= 1320);
        const inPark = inCentralPark || inSouthPark;

        // Check building rooftops
        const inBuilding = (
            (worldX >= 340 && worldX <= 660 && worldY >= 320 && worldY <= 520) || // Res Alpha
            (worldX >= 1460 && worldX <= 1780 && worldY >= 320 && worldY <= 520) || // School
            (worldX >= 900 && worldX <= 1220 && worldY >= 720 && worldY <= 920) || // Hospital
            (worldX >= 1460 && worldX <= 1780 && worldY >= 720 && worldY <= 920) || // Res Beta
            (worldX >= 340 && worldX <= 660 && worldY >= 1120 && worldY <= 1320) || // Energy Substation
            (worldX >= 1460 && worldX <= 1780 && worldY >= 1120 && worldY <= 1320) // Cooling Center
        );

        // Prevent overlapping/stacking within the active era only (2026 retrofits do not
        // reserve coordinates in 2016; 2016 structures carry into 2026 and occupy their spots).
        const newRadius = this.getPlacementRadius(item.id);
        const activePlaced = this.getActiveEraPlacedItems();
        const hasOverlap = activePlaced.some(p => {
            const dx = worldX - p.x;
            const dy = worldY - p.y;
            const dist = Math.hypot(dx, dy);
            const existingRadius = this.getPlacementRadius(p.type);
            const overlaps = dist < (newRadius + existingRadius);

            if (!overlaps) return false;
            if (item.id !== 'bikeLane' || p.type !== 'bikeLane') return true;
            if (dist < 12 || dist > 110) return true;

            const sameHorizontalRoad = Math.abs(worldY - p.y) <= 12;
            const sameVerticalRoad = Math.abs(worldX - p.x) <= 12;
            return !(sameHorizontalRoad || sameVerticalRoad);
        });

        if (hasOverlap) {
            return { valid: false, reason: Strings.get('reasonOverlap') };
        }

        // Validation by allowedZone
        if (item.allowedZone === 'sidewalk') {
            if (onSidewalk) return { valid: true };
            return { valid: false, reason: Strings.get('reasonSidewalk') };
        }

        if (item.allowedZone === 'sidewalk_or_park') {
            if (onSidewalk || inPark) return { valid: true };
            return { valid: false, reason: Strings.get('reasonSidewalkOrPark') };
        }

        if (item.allowedZone === 'road') {
            if (onRoad && !inIntersection) return { valid: true };
            return { valid: false, reason: Strings.get('reasonRoad') };
        }

        if (item.allowedZone === 'building') {
            if (inBuilding) {
                const roofCenter = this.getBuildingRoofCenter(worldX, worldY);
                return {
                    valid: true,
                    roofCenter,
                    reason: Strings.get('reasonBuildingValid')
                };
            }
            return { valid: false, reason: Strings.get('reasonBuilding') };
        }

        if (item.allowedZone === 'park') {
            if (inPark) return { valid: true };
            return { valid: false, reason: Strings.get('reasonPark') };
        }

        return { valid: true };
    }

    openTimeMachinePanel() {
        this.closeMapOverlayPanels();
        const eraName = this.gameData.is2016 ? Strings.get('era2016') : Strings.get('era2026');
        const economy = this.gameData.economyStats || { spent: 0, builds: 0, missionRewards: 0 };
        const text = Strings.get('tmBody', {
            era: eraName,
            charges: this.gameData.tmCharges,
            max: this.gameData.maxTmCharges,
            trees: this.gameData.futureState.matureTrees,
            stops: this.gameData.futureState.busStops,
            lots: this.gameData.futureState.parkingLots,
            ec: this.gameData.ec,
            builds: economy.builds || 0,
            spent: economy.spent || 0,
            rewards: economy.missionRewards || 0
        });

        this.showInfoPanel(Strings.get('tmTitle'), text, 'timeMachine', { kind: 'timeMachine' });
        this.notifyTutorialAction('timeMachineOpened');
    }

    travelEra() {
        // Keep one charge reserved for the return journey when leaving 2016.
        const requiredCharges = this.gameData.is2016
            ? Math.max(2, this.gameData.climateEvents?.active ? 2 : 1)
            : 1;
        if (this.gameData.tmCharges < requiredCharges) {
            const message = this.gameData.is2016
                ? Strings.get('tmLocked2016')
                : Strings.get('tmLockedZero');
            this.showInfoPanel(Strings.get('tmLockedTitle'), message, 'info');
            return;
        }

        if (this.placementMode && this.placementMode.active) {
            this.cancelPlacementMode();
        }

        // Preserve departing era's exact fractional clock before switching eras.
        this.ensureEraClocks();
        this.flushActiveEraClockAccumulator();

        this.gameData.tmCharges -= 1;
        this.gameData.is2016 = !this.gameData.is2016;

        if (!this.gameData.is2016) {
            // First-ever entry to 2026 starts cleanly at Day 1, 08:00; revisits resume paused clock.
            if (!this.gameData.eraClocks.future.visited) {
                this.gameData.eraClocks.future = {
                    day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: true
                };
            }
        } else {
            this.gameData.eraClocks.past.visited = true;
        }

        this.syncActiveEraClockToGameData();
        this._lastClockTimestamp = performance.now();

        this.hud.updateTimeMachineCharges(this.gameData.tmCharges, this.gameData.maxTmCharges);
        this.hud.updateEra(this.gameData.is2016);
        this.hud.updateClock(this.gameData.day, this.gameData.hour, this.gameData.minute);

        this.cameras.main.flash(400, 56, 189, 248);
        this.locations.forEach(loc => loc.updateEraVisual(this.gameData.is2016));

        // 6. Temporal Persistence & Era Isolation: show only active era structures and mature saplings in 2026
        this.syncEraVisuals();
        this.syncEraCountersFromPlacedItems();

        // If urban planning panel is open, refresh lock status
        if (this.urbanPlanningPanelVisible) {
            this.renderUrbanPlanningCards();
        }

        const eraName = this.gameData.is2016 ? Strings.get('era2016') : Strings.get('era2026');
        if (this.is2026Preview()) {
            this.showInfoPanel(
                Strings.get('previewEnteredTitle'),
                Strings.get('previewEnteredBody', { charges: this.gameData.tmCharges, max: this.gameData.maxTmCharges }),
                'info'
            );
        } else if (this.is2026Recovery()) {
            this.showInfoPanel(
                Strings.get('recoveryEnteredTitle'),
                Strings.get('recoveryEnteredBody', { charges: this.gameData.tmCharges, max: this.gameData.maxTmCharges }),
                'info'
            );
        } else {
            this.showInfoPanel(
                Strings.get('tmSuccessTitle'),
                Strings.get('tmSuccessBody', { era: eraName, charges: this.gameData.tmCharges, max: this.gameData.maxTmCharges }),
                'info'
            );
        }
        if (this.eventsPanelVisible) this.refreshClimateEventsPanel();
        this.updateLiveTemperature();
        this.refreshClimateDashboard();
        this.scienceCardSystem?.evaluateUnlocks({ traveledTo2026: !this.gameData.is2016 });
        this.updateEraFeedback();
        this.checkEndgameConditions();
        this.endgameSystem?.refresh2026ReadinessUI?.();
        if (this.gameData.gameEnded && this.infoPanelBg?.visible) {
            this.hideInfoPanel();
        }
        this.saveGame(false);
    }

    buyChargePack() {
        if (this.gameData.tmCharges >= this.gameData.maxTmCharges) {
            this.showInfoPanel(
                Strings.get('tmBuyFullTitle'),
                Strings.get('tmBuyFullBody', { max: this.gameData.maxTmCharges }),
                'info'
            );
            return;
        }
        if (this.gameData.ec >= this.gameData.chargePackCost) {
            const beforeCharges = this.gameData.tmCharges;
            this.gameData.ec -= this.gameData.chargePackCost;
            this.gameData.economyStats = this.gameData.economyStats || { spent: 0, builds: 0 };
            this.gameData.economyStats.spent += this.gameData.chargePackCost;
            this.gameData.tmCharges = Math.min(this.gameData.maxTmCharges, this.gameData.tmCharges + 4);
            this.hud.updateEC(this.gameData.ec);
            this.gameData.economyStats.lastChargePack = {
                purchasedAt: Date.now(),
                chargesBefore: beforeCharges,
                chargesAfter: this.gameData.tmCharges
            };
            this.hud.updateTimeMachineCharges(this.gameData.tmCharges, this.gameData.maxTmCharges);
            this.showInfoPanel(Strings.get('tmBuySuccessTitle'), Strings.get('tmBuySuccessBody'), 'info');
            this.saveGame(false);
        } else {
            this.showInfoPanel(Strings.get('tmBuyFailTitle'), Strings.get('tmBuyFailBody', { cost: this.gameData.chargePackCost }), 'info');
        }
    }

    getMissionGuidance(missionKey) {
        if (typeof TaskRegistry !== 'undefined') {
            return TaskRegistry.getTasksForMission(this, missionKey).map(task => task.tooltip);
        }
        return [];
    }

    getMissionReward(missionKey) {
        const rewards = {
            meryemHelp: 35, denizHelp: 40, elifHelp: 45,
            ayseHelp: 50, hasanHelp: 40, zeynepHelp: 45
        };
        return rewards[missionKey] || 0;
    }

    getMissionCharacterName(missionKey) {
        const keyMap = {
            meryemHelp: 'char_meryem_name',
            elifHelp: 'char_elif_name',
            denizHelp: 'char_deniz_name',
            ayseHelp: 'char_ayse_name',
            hasanHelp: 'char_hasan_name',
            zeynepHelp: 'char_zeynep_name'
        };
        const match = (this.characters || []).find(
            character => (character.storyData?.missionKey || `${character.type}Help`) === missionKey
        );
        if (match?.name) return match.name;
        return keyMap[missionKey] ? Strings.get(keyMap[missionKey]) : missionKey;
    }

    canCompleteMissionInCurrentEra(progressLines = []) {
        if (this.gameData?.is2016 !== false) return true;
        return (progressLines || [])
            .filter(task => !task.done)
            .every(task => this.isItemEligibleInEra({ id: task.itemId }, false));
    }

    checkAndCompleteMissions() {
        if (typeof TaskRegistry === 'undefined' || !this.gameData?.missions) return [];
        const eraKey = this.getActiveEraKey();
        const legacyUnclaimed = this._legacyUnclaimedByEra?.[eraKey];
        const completed = [];

        Object.keys(TaskRegistry.missionMap).forEach(missionKey => {
            if (this.gameData.missions[missionKey]) return;
            // Do not silently auto-claim pre-satisfied legacy missions on unrelated placements.
            if (legacyUnclaimed && legacyUnclaimed.has(missionKey)) return;
            const ok = this.completeMission(missionKey, {
                silentModal: true,
                isAuto: true,
                skipSave: true
            });
            if (ok) {
                completed.push({
                    missionKey,
                    name: this.getMissionCharacterName(missionKey),
                    reward: this.getMissionReward(missionKey)
                });
            }
        });

        if (completed.length > 0) {
            if (this.selectedCharacter) {
                this.showCharacterInfo(this.selectedCharacter);
            }
            this.checkEndgameConditions();
        }
        return completed;
    }

    completeMission(missionKey, options = {}) {
        const { silentModal = false, isAuto = false, skipSave = false } = options;
        if (!this.gameData?.missions) return false;
        const reward = this.getMissionReward(missionKey);
        if (!reward) return false;

        if (this.gameData.missions[missionKey]) {
            if (!silentModal) {
                this.showInfoPanel(Strings.get('missionCompleteTitle'), Strings.get('missionCompleteAlready'), 'info');
            }
            return false;
        }

        // Verify the actual mission requirements via TaskRegistry against active-era infrastructure.
        const progress = this.buildMissionProgress(missionKey);
        if (!progress.length || !progress.every(p => p.done)) {
            if (!silentModal) {
                const remaining = progress.filter(p => !p.done).length;
                const guidance = this.getMissionGuidance(missionKey)
                    .filter((step, index) => !progress[index]?.done)
                    .map(step => `• ${step}`)
                    .join('\n');
                this.showInfoPanel(
                    Strings.get('missionNotReadyTitle'),
                    Strings.get('missionNotReadyBody', { remaining, guidance }),
                    'info'
                );
            }
            return false;
        }

        const activePlacedCount = this.getActiveEraPlacedItems().length;
        this.gameData.missions[missionKey] = true;
        this._legacyUnclaimedByEra?.past?.delete(missionKey);
        this._legacyUnclaimedByEra?.future?.delete(missionKey);
        this.gameData.climateMemory = this.gameData.climateMemory || {};
        this.gameData.climateMemory[missionKey] = {
            completedAt: Date.now(),
            era: this.gameData.is2016 ? 2016 : 2026,
            infrastructureCount: activePlacedCount
        };
        this.gameData.ec += reward;
        this.gameData.economyStats = this.gameData.economyStats || { spent: 0, builds: 0 };
        this.gameData.economyStats.missionRewards = (this.gameData.economyStats.missionRewards || 0) + reward;
        this.hud?.updateEC(this.gameData.ec);

        const residentName = this.getMissionCharacterName(missionKey);
        this.notify(Strings.get('missionAutoCompleteToast', { name: residentName, reward }), 'success', 3600);

        if (!isAuto) {
            const selectedKey = this.selectedCharacter
                ? (this.selectedCharacter.storyData?.missionKey || `${this.selectedCharacter.type}Help`)
                : null;
            if (selectedKey === missionKey) {
                this.showCharacterInfo(this.selectedCharacter);
            } else if (!silentModal) {
                this.showInfoPanel(
                    Strings.get('missionAccomplishedTitle'),
                    Strings.get('missionAccomplishedBody', { reward }),
                    'info'
                );
            }
        }

        this.refreshClimateDashboard();
        this.scienceCardSystem?.evaluateUnlocks();
        if (this.eventsPanelVisible) this.refreshClimateEventsPanel();
        if (!isAuto) {
            this.checkEndgameConditions();
        }
        if (!skipSave) {
            this.saveGame(false);
        }
        return true;
    }

    createRoadsAndCrosswalks() {
        const bg = this.add.rectangle(1280, 720, 2560, 1440, 0x1e293b);
        bg.setDepth(-10);

        // Horizontal roads & sidewalks
        this.roadY.forEach(y => {
            const road = this.add.rectangle(1280, y, 2560, 80, 0x334155);
            road.setDepth(-5);
            // Center yellow dividing line
            for (let x = 10; x < 2560; x += 40) {
                this.add.rectangle(x, y, 20, 3, 0xfacc15, 0.7).setDepth(-4);
            }
            // Sidewalks
            this.add.rectangle(1280, y - 48, 2560, 16, 0x94a3b8, 0.7).setDepth(-6);
            this.add.rectangle(1280, y + 48, 2560, 16, 0x94a3b8, 0.7).setDepth(-6);
        });

        // Vertical roads & sidewalks
        this.roadX.forEach(x => {
            const road = this.add.rectangle(x, 720, 80, 1440, 0x334155);
            road.setDepth(-5);
            for (let y = 10; y < 1440; y += 40) {
                this.add.rectangle(x, y, 3, 20, 0xfacc15, 0.7).setDepth(-4);
            }
            this.add.rectangle(x - 48, 720, 16, 1440, 0x94a3b8, 0.7).setDepth(-6);
            this.add.rectangle(x + 48, 720, 16, 1440, 0x94a3b8, 0.7).setDepth(-6);
        });

        // Zebra Pedestrian Crosswalks at all intersections
        this.roadX.forEach(cx => {
            this.roadY.forEach(cy => {
                for (let i = -36; i <= 36; i += 12) {
                    this.add.rectangle(cx + i, cy - 48, 6, 16, 0xffffff, 0.9).setDepth(-3);
                    this.add.rectangle(cx + i, cy + 48, 6, 16, 0xffffff, 0.9).setDepth(-3);
                    this.add.rectangle(cx - 48, cy + i, 16, 6, 0xffffff, 0.9).setDepth(-3);
                    this.add.rectangle(cx + 48, cy + i, 16, 6, 0xffffff, 0.9).setDepth(-3);
                }
            });
        });
    }

    createPlannedCityBlocks() {
        this.locations = [];

        const cityBlocks = [
            { id: 1, nameKey: 'loc_1_name', descKey: 'loc_1_desc', x: 500, y: 420, type: 'residential' },
            { id: 2, nameKey: 'loc_2_name', descKey: 'loc_2_desc', x: 1060, y: 420, type: 'park' },
            { id: 3, nameKey: 'loc_3_name', descKey: 'loc_3_desc', x: 1620, y: 420, type: 'school' },

            { id: 4, nameKey: 'loc_4_name', descKey: 'loc_4_desc', x: 500, y: 820, type: 'parkingLot' },
            { id: 5, nameKey: 'loc_5_name', descKey: 'loc_5_desc', x: 1060, y: 820, type: 'hospital' },
            { id: 6, nameKey: 'loc_6_name', descKey: 'loc_6_desc', x: 1620, y: 820, type: 'residential' },

            { id: 7, nameKey: 'loc_7_name', descKey: 'loc_7_desc', x: 500, y: 1220, type: 'energyStation' },
            { id: 8, nameKey: 'loc_8_name', descKey: 'loc_8_desc', x: 1060, y: 1220, type: 'park' },
            { id: 9, nameKey: 'loc_9_name', descKey: 'loc_9_desc', x: 1620, y: 1220, type: 'coolingCenter' }
        ];

        cityBlocks.forEach(blk => {
            const location = new Location(this, blk.id, Strings.get(blk.nameKey), blk.x, blk.y, blk.type, Strings.get(blk.descKey));
            location.nameKey = blk.nameKey;
            location.descKey = blk.descKey;
            location.create();
            this.locations.push(location);
        });
    }

    // 2. Bus Stops: Reduced number (4 stops serving the 9 blocks along sidewalks)
    createBusStops() {
        this.busStopsData = [
            { id: 101, nameKey: 'loc_101_name', name: Strings.get('loc_101_name'), x: 600, y: 268 },
            { id: 102, nameKey: 'loc_102_name', name: Strings.get('loc_102_name'), x: 1600, y: 268 },
            { id: 103, nameKey: 'loc_103_name', name: Strings.get('loc_103_name'), x: 1040, y: 572 },
            { id: 104, nameKey: 'loc_104_name', name: Strings.get('loc_104_name'), x: 1040, y: 1068 }
        ];

        this.busStopsData.forEach(stop => {
            const loc = new Location(this, stop.id, stop.name, stop.x, stop.y, 'busStop', Strings.get('loc_busStop_desc'));
            loc.nameKey = stop.nameKey;
            loc.descKey = 'loc_busStop_desc';
            loc.create();
            this.locations.push(loc);

            // Spawn 2 waiting passengers on sidewalk beside bus shelter
            stop.waitingPassengers = [];
            [-14, 14].forEach(offsetX => {
                const ped = this.add.sprite(stop.x + offsetX, stop.y, 'ped_general');
                ped.setDepth(210);
                stop.waitingPassengers.push(ped);
            });
        });
    }

    // 3. Working Public Transit Bus System (Line 42)
    createTransitBus() {
        // Designated route adhering strictly to right-hand traffic lanes connecting all stops
        this.busRoute = [
            { x: 600, y: 240, stopId: 101, stopNameKey: 'loc_101_name', stopName: Strings.get('loc_101_name') },
            { x: 1600, y: 240, stopId: 102, stopNameKey: 'loc_102_name', stopName: Strings.get('loc_102_name') },
            { x: 1880, y: 240 },
            { x: 1880, y: 600 },
            { x: 1040, y: 600, stopId: 103, stopNameKey: 'loc_103_name', stopName: Strings.get('loc_103_name') },
            { x: 760, y: 600 },
            { x: 760, y: 1040 },
            { x: 1040, y: 1040, stopId: 104, stopNameKey: 'loc_104_name', stopName: Strings.get('loc_104_name') },
            { x: 1920, y: 1040 },
            { x: 1920, y: 200 },
            { x: 240, y: 200 },
            { x: 240, y: 240 }
        ];

        const startWp = this.busRoute[0];
        const sprite = this.add.sprite(startWp.x, startWp.y, 'bus_transit');
        sprite.setDepth(240);
        sprite.setAngle(0);

        const statusText = this.add.text(startWp.x, startWp.y - 22, Strings.get('busLineLabel'), {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            backgroundColor: '#0f172a',
            padding: { x: 4, y: 2 }
        });
        statusText.setOrigin(0.5);
        statusText.setDepth(241);

        this.transitBus = {
            sprite: sprite,
            statusText: statusText,
            currentWaypointIndex: 0,
            nextWaypointIndex: 1,
            speed: 1.25,
            state: 'driving', // 'driving', 'boarding'
            stopTimer: 0,
            passengerCount: 3,
            axis: 'h',
            dir: 1
        };
    }

    handleBusArrivalAtStop(bus, waypoint) {
        bus.state = 'boarding';
        bus.stopTimer = 3.0; // Dwell time at stop
        bus.currentStopNameKey = waypoint.stopNameKey || null;
        const stopName = waypoint.stopNameKey ? Strings.get(waypoint.stopNameKey) : waypoint.stopName;
        bus.statusText.setText(Strings.get('busBoarding', { stopName }));
        bus.statusText.setColor('#facc15');

        // Find the bus stop
        const stop = this.busStopsData?.find(s => s.id === waypoint.stopId);
        if (stop && stop.waitingPassengers && stop.waitingPassengers.length > 0) {
            // Board waiting passengers into bus
            stop.waitingPassengers.forEach((pedSprite, idx) => {
                this.tweens.add({
                    targets: pedSprite,
                    x: bus.sprite.x,
                    y: bus.sprite.y,
                    alpha: 0,
                    duration: 500 + (idx * 200),
                    onComplete: () => {
                        pedSprite.destroy();
                        bus.passengerCount += 1;
                    }
                });
            });
            stop.waitingPassengers = [];
        }

        // Disembark 1-2 passengers onto the sidewalk
        if (bus.passengerCount > 1) {
            const disembarkCount = Phaser.Math.Between(1, 2);
            for (let i = 0; i < disembarkCount; i++) {
                bus.passengerCount = Math.max(0, bus.passengerCount - 1);
                const disembarkPed = this.add.sprite(bus.sprite.x, bus.sprite.y, 'ped_general');
                disembarkPed.setDepth(220);

                        const targetSidewalkY = stop ? stop.y : (bus.sprite.y + 24);
                this.tweens.add({
                    targets: disembarkPed,
                    x: bus.sprite.x + Phaser.Math.Between(-25, 25),
                    y: targetSidewalkY,
                    duration: 600,
                    onComplete: () => {
                        if (this.pedestrians) {
                            this.pedestrians.push({
                                sprite: disembarkPed,
                                vx: Phaser.Math.RND.pick([-1, 1]) * 0.6,
                                vy: 0,
                                speed: 0.6,
                                axis: 'h',
                                sideOffset: 48
                            });
                        }
                    }
                });
            }
        }
    }

    setupPassengerSpawnTimer() {
        this.time.addEvent({
            delay: 15000,
            loop: true,
            callback: () => {
                if (this.gameData?.gameEnded || !this.busStopsData) return;
                const emptyStop = this.busStopsData.find(s => !s.waitingPassengers || s.waitingPassengers.length === 0);
                if (emptyStop) {
                    const ped = this.add.sprite(emptyStop.x + Phaser.Math.Between(-14, 14), emptyStop.y, 'ped_general');
                    ped.setDepth(210);
                    if (!emptyStop.waitingPassengers) emptyStop.waitingPassengers = [];
                    emptyStop.waitingPassengers.push(ped);
                }
            }
        });
    }

    // 1. Two-Way Traffic with Right-Hand Drive Rule
    createTwoWayTraffic() {
        this.cars = [];
        const carTextures = ['car_red', 'car_blue', 'car_yellow'];
        const numCars = 12;

        for (let i = 0; i < numCars; i++) {
            const isHorizontal = i % 2 === 0;
            const currentRoadY = Phaser.Math.RND.pick(this.roadY);
            const currentRoadX = Phaser.Math.RND.pick(this.roadX);

            // Direction: 1 or -1
            const dir = Phaser.Math.RND.pick([1, -1]);
            const speed = 1.5;

            // Lane offset from road center:
            // For Right-Hand Traffic:
            // Moving East (+X, dir=1): right lane is South (Y + 20)
            // Moving West (-X, dir=-1): right lane is North (Y - 20)
            // Moving South (+Y, dir=1): right lane is West (X - 20)
            // Moving North (-Y, dir=-1): right lane is East (X + 20)
            let x, y, vx, vy, angle;

            if (isHorizontal) {
                y = currentRoadY + (dir === 1 ? 20 : -20);
                x = Phaser.Math.Between(250, 2200);
                vx = dir * speed;
                vy = 0;
                angle = dir === 1 ? 0 : 180;
            } else {
                x = currentRoadX + (dir === 1 ? -20 : 20);
                y = Phaser.Math.Between(250, 1200);
                vx = 0;
                vy = dir * speed;
                angle = dir === 1 ? 90 : 270;
            }

            const carSprite = this.add.sprite(x, y, Phaser.Math.RND.pick(carTextures));
            carSprite.setDepth(200);
            carSprite.setAngle(angle);

            this.cars.push({
                sprite: carSprite,
                roadY: currentRoadY,
                roadX: currentRoadX,
                axis: isHorizontal ? 'h' : 'v',
                dir: dir,
                speed: speed,
                vx: vx,
                vy: vy
            });
        }
    }

    createSidewalkPedestrians() {
        this.pedestrians = [];

        for (let i = 0; i < 20; i++) {
            const isHorizontal = i % 2 === 0;
            const roadY = Phaser.Math.RND.pick(this.roadY);
            const roadX = Phaser.Math.RND.pick(this.roadX);
            const sideOffset = Phaser.Math.RND.pick([-48, 48]);

            const x = isHorizontal ? Phaser.Math.Between(250, 2100) : (roadX + sideOffset);
            const y = isHorizontal ? (roadY + sideOffset) : Phaser.Math.Between(250, 1200);

            const pedSprite = this.add.sprite(x, y, 'ped_general');
            pedSprite.setDepth(220);

            const speed = 0.6;
            const dir = Phaser.Math.RND.pick([-1, 1]);

            this.pedestrians.push({
                sprite: pedSprite,
                vx: isHorizontal ? dir * speed : 0,
                vy: !isHorizontal ? dir * speed : 0,
                speed: speed,
                axis: isHorizontal ? 'h' : 'v',
                sideOffset: sideOffset
            });
        }
    }

    getLocalizedCharacterStory(type) {
        const meta = {
            meryem: { missionKey: 'meryemHelp' },
            elif: { missionKey: 'elifHelp' },
            deniz: { missionKey: 'denizHelp' },
            ayse: { missionKey: 'ayseHelp', humanIcon: '👤' },
            hasan: { missionKey: 'hasanHelp', humanIcon: '👤' },
            zeynep: { missionKey: 'zeynepHelp', humanIcon: '👤' }
        }[type] || { missionKey: `${type}Help` };

        const objectives = (typeof TaskRegistry !== 'undefined')
            ? TaskRegistry.getTasksForMission(this, meta.missionKey).map(task => task.title)
            : [];
        return {
            name: Strings.get(`char_${type}_name`),
            intro: Strings.get(`char_${type}_intro`),
            story: Strings.get(`char_${type}_story`),
            problem2026: Strings.get(`char_${type}_problem`),
            cause: Strings.get(`char_${type}_cause`),
            objectives,
            outcome: Strings.get(`char_${type}_outcome`),
            improvedDialogue: Strings.get(`char_${type}_improved`),
            missionKey: meta.missionKey,
            humanIcon: meta.humanIcon
        };
    }

    createCharacters() {
        this.characters = [];
        const baseCharacters = [
            { id: 1, x: 440, y: 380, type: 'meryem' },
            { id: 2, x: 1600, y: 840, type: 'elif' },
            { id: 3, x: 1415, y: 572, type: 'deniz' },
            { id: 4, x: 1710, y: 765, type: 'ayse' },
            { id: 5, x: 500, y: 672, type: 'hasan' },
            { id: 6, x: 500, y: 1074, type: 'zeynep' }
        ];

        baseCharacters.forEach(chr => {
            const story = this.getLocalizedCharacterStory(chr.type);
            const character = new Character(this, chr.id, story.name, chr.x, chr.y, chr.type, story.intro, story);
            character.create();
            this.characters.push(character);
        });
    }

    createInfoPanel() {
        this.panelX = 196;
        this.panelY = 576;

        this.infoPanelBg = this.add.rectangle(this.panelX, this.panelY, 372, 264, 0x0f172a, 0.96);
        this.infoPanelBg.setOrigin(0.5);
        this.infoPanelBg.setScrollFactor(0);
        this.infoPanelBg.ignoreCull = true;
        this.infoPanelBg.setDepth(10000);
        this.infoPanelBg.setInteractive();
        this.infoPanelBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.ignorePlacementPointerUp = true;
        });

        this.infoPanelBorder = this.add.rectangle(this.panelX, this.panelY, 376, 268, 0x38bdf8, 1);
        this.infoPanelBorder.setOrigin(0.5);
        this.infoPanelBorder.setScrollFactor(0);
        this.infoPanelBorder.ignoreCull = true;
        // The border is a larger rectangle behind the dark panel, not a fill above it.
        this.infoPanelBorder.setDepth(9999);

        this.infoTitle = this.add.text(this.panelX - 168, this.panelY - 118, '', {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#7dd3fc',
            fontStyle: 'bold',
            wordWrap: { width: 294 }
        });
        this.infoTitle.setScrollFactor(0);
        this.infoTitle.ignoreCull = true;
        this.infoTitle.setDepth(10002);

        this.infoMaskWidth = 304;
        this.infoMaskHeight = 148;
        this.infoBodyTop = this.panelY - 72;

        this.infoBodyContainer = this.add.container(this.panelX - 168, this.infoBodyTop);
        this.infoBodyContainer.setDepth(10002);
        this.infoBodyContainer.setScrollFactor(0);
        this.infoBodyContainer.ignoreCull = true;

        this.infoScrollInner = this.add.container(0, 0);
        this.infoScrollInner.setScrollFactor(0);
        this.infoScrollInner.ignoreCull = true;

        this.infoBody = this.add.text(0, 0, '', {
            fontSize: '13px',
            fontFamily: 'Arial',
            color: '#f1f5f9',
            lineSpacing: 4,
            wordWrap: { width: this.infoMaskWidth }
        });
        this.infoBody.setScrollFactor(0);
        this.infoBody.ignoreCull = true;
        this.infoBody.setDepth(10003);

        this.infoTasksContainer = this.add.container(0, 0);
        this.infoTasksContainer.setScrollFactor(0);
        this.infoTasksContainer.ignoreCull = true;

        this.infoFooterText = this.add.text(0, 0, '', {
            fontSize: '13px',
            fontFamily: 'Arial',
            color: '#f1f5f9',
            lineSpacing: 4,
            wordWrap: { width: this.infoMaskWidth }
        });
        this.infoFooterText.setScrollFactor(0);
        this.infoFooterText.ignoreCull = true;
        this.infoFooterText.setVisible(false);

        this._infoTaskIconEntries = [];
        this._infoContentHeight = 0;

        this.infoScrollInner.add([this.infoBody, this.infoTasksContainer, this.infoFooterText]);
        this.infoBodyContainer.add(this.infoScrollInner);

        // Mask (clipping) so text stays inside a scrollable viewport
        const maskGfx = this.make.graphics({ x: this.panelX - 168, y: this.infoBodyTop, add: false });
        maskGfx.setScrollFactor(0);
        maskGfx.ignoreCull = true;
        maskGfx.fillStyle(0xffffff, 1);
        maskGfx.fillRect(0, 0, this.infoMaskWidth, this.infoMaskHeight);
        const infoGeometryMask = maskGfx.createGeometryMask();
        infoGeometryMask.camera = this.cameras.main;
        this.infoBodyContainer.setMask(infoGeometryMask);
        this.infoBodyContainer.ignoreCull = true;

        // Scroll state, compact draggable track/thumb, and step buttons
        this.infoScrollOffset = 0;
        this.infoScrollMax = 0;
        this._infoScrollTrackTop = this.infoBodyTop + 26;
        this._infoScrollTrackH = this.infoMaskHeight - 52;
        const scrollX = this.panelX + 158;

        this.infoScrollTrack = this.add.rectangle(scrollX, this._infoScrollTrackTop + this._infoScrollTrackH / 2, 8, this._infoScrollTrackH, 0x1e293b, 1);
        this.infoScrollTrack.setScrollFactor(0);
        this.infoScrollTrack.ignoreCull = true;
        this.infoScrollTrack.setDepth(10004);
        this.infoScrollTrack.setInteractive({ useHandCursor: true });
        this.infoScrollTrack.on('pointerdown', (pointer) => {
            pointer?.event?.stopPropagation();
            if (this.infoScrollMax <= 0) return;
            const ratio = Phaser.Math.Clamp((pointer.y - this._infoScrollTrackTop) / this._infoScrollTrackH, 0, 1);
            this.scrollInfo(Math.round(ratio * this.infoScrollMax) - this.infoScrollOffset);
        });
        this.infoScrollTrack.setVisible(false);

        this.infoScrollThumb = this.add.rectangle(scrollX, this._infoScrollTrackTop + 16, 8, 28, 0x38bdf8, 1);
        this.infoScrollThumb.setScrollFactor(0);
        this.infoScrollThumb.ignoreCull = true;
        this.infoScrollThumb.setDepth(10005);
        this.infoScrollThumb.setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(this.infoScrollThumb);
        this.infoScrollThumb.on('pointerover', () => this.infoScrollThumb.setFillStyle(0x7dd3fc));
        this.infoScrollThumb.on('pointerout', () => this.infoScrollThumb.setFillStyle(0x38bdf8));
        this.infoScrollThumb.on('pointerdown', pointer => pointer?.event?.stopPropagation());
        this.infoScrollThumb.on('drag', (pointer, dragX, dragY) => {
            if (this.infoScrollMax <= 0) return;
            const thumbH = this.infoScrollThumb.height || 28;
            const minC = this._infoScrollTrackTop + thumbH / 2;
            const maxC = this._infoScrollTrackTop + this._infoScrollTrackH - thumbH / 2;
            const clampedY = Phaser.Math.Clamp(dragY, minC, maxC);
            const span = Math.max(1, maxC - minC);
            const targetOffset = Math.round(((clampedY - minC) / span) * this.infoScrollMax);
            this.scrollInfo(targetOffset - this.infoScrollOffset);
        });
        this.infoScrollThumb.setVisible(false);

        this.infoScrollUpBtn = this.add.text(scrollX, this.infoBodyTop + 10, '▲', {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            backgroundColor: '#1e293b',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5);
        this.infoScrollUpBtn.setScrollFactor(0);
        this.infoScrollUpBtn.setDepth(10004);
        this.infoScrollUpBtn.setInteractive({ useHandCursor: true });
        this.infoScrollUpBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.scrollInfo(-40);
        });
        this.infoScrollUpBtn.setVisible(false);

        this.infoScrollDownBtn = this.add.text(scrollX, this.infoBodyTop + this.infoMaskHeight - 10, '▼', {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            backgroundColor: '#1e293b',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5);
        this.infoScrollDownBtn.setScrollFactor(0);
        this.infoScrollDownBtn.setDepth(10004);
        this.infoScrollDownBtn.setInteractive({ useHandCursor: true });
        this.infoScrollDownBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.scrollInfo(40);
        });
        this.infoScrollDownBtn.setVisible(false);

        this.actionBtn1 = this.createActionButton(this.panelX - 168, this.panelY + 92, Strings.get('tmBtnTravel'), '#38bdf8', () => this.travelEra());
        this.actionBtn2 = this.createActionButton(this.panelX - 24, this.panelY + 92, Strings.get('tmBtnBuy'), '#facc15', () => this.buyChargePack());
        this.actionBtnMission = this.createActionButton(this.panelX - 168, this.panelY + 92, Strings.get('missionBtnCheck'), '#a855f7', () => this.completeMission('meryemHelp'));

        this.closeBtn = this.add.text(this.panelX + 168, this.panelY - 120, '✕', {
            fontSize: '15px',
            fontFamily: 'Arial',
            color: '#f43f5e',
            backgroundColor: '#1e293b',
            padding: { x: 6, y: 2 }
        }).setOrigin(1, 0);
        this.closeBtn.setScrollFactor(0);
        this.closeBtn.setDepth(10004);
        this.closeBtn.setInteractive({ useHandCursor: true });
        this.closeBtn.on('pointerover', () => this.closeBtn.setStyle({ backgroundColor: '#334155', color: '#fda4af' }));
        this.closeBtn.on('pointerout', () => this.closeBtn.setStyle({ backgroundColor: '#1e293b', color: '#f43f5e' }));
        this.closeBtn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.hideInfoPanel();
        });
    }

    // 6. Climate Dashboard (Phase 4)
    createClimateDashboard() {
        this.climateSystem.createDashboard();
    }

    createTaskTooltip() {
        this.taskTooltip = this.add.container(0, 0);
        this.taskTooltip.setScrollFactor(0);
        this.taskTooltip.setDepth(20050);
        this.taskTooltip.ignoreCull = true;
        this.taskTooltip.setVisible(false);

        this.taskTooltipBg = this.add.rectangle(0, 0, 260, 56, 0x020617, 0.97).setOrigin(0, 0);
        this.taskTooltipBg.setStrokeStyle(1.5, 0x38bdf8);
        this.taskTooltipText = this.add.text(10, 8, '', {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#e2e8f0',
            lineSpacing: 3,
            wordWrap: { width: 244 }
        }).setOrigin(0, 0);

        [this.taskTooltipBg, this.taskTooltipText].forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });
        this.taskTooltip.add([this.taskTooltipBg, this.taskTooltipText]);
    }

    showTaskTooltip(text, screenX, screenY) {
        if (!this.taskTooltip || !text) return;
        this.taskTooltipText.setText(String(text));
        const boxW = Math.min(276, Math.max(170, Math.ceil(this.taskTooltipText.width) + 20));
        const boxH = Math.max(36, Math.ceil(this.taskTooltipText.height) + 16);
        this.taskTooltipBg.setSize(boxW, boxH);

        const camW = this.cameras?.main?.width || 1280;
        const camH = this.cameras?.main?.height || 720;

        let x = (screenX + 16 + boxW <= camW - 8) ? (screenX + 16) : (screenX - boxW - 14);
        x = Phaser.Math.Clamp(x, 8, Math.max(8, camW - boxW - 8));

        let y = screenY - boxH - 12;
        if (y < 72 || screenY < 100) {
            y = screenY + 14;
        }
        y = Phaser.Math.Clamp(y, 8, Math.max(8, camH - boxH - 8));

        this.taskTooltip.setPosition(Math.round(x), Math.round(y));
        this.taskTooltip.setVisible(true);
    }

    hideTaskTooltip() {
        if (this.taskTooltip) {
            this.taskTooltip.setVisible(false);
        }
    }

    createTaskInfoIcon(x, y, tooltipText, getScreenPos) {
        const bg = this.add.circle(x, y, 9, 0x1e293b, 0.96);
        bg.setStrokeStyle(1, 0x38bdf8);
        const label = this.add.text(x, y, 'i', {
            fontSize: '11px',
            fontFamily: 'Georgia',
            fontStyle: 'bold italic',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        [bg, label].forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });

        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => {
            bg.setFillStyle(0x0284c7, 1);
            bg.setStrokeStyle(1, 0xe0f2fe);
            label.setColor('#ffffff');
            const pos = typeof getScreenPos === 'function' ? getScreenPos() : { x, y };
            this.showTaskTooltip(tooltipText, pos.x, pos.y);
        });
        bg.on('pointerout', () => {
            bg.setFillStyle(0x1e293b, 0.96);
            bg.setStrokeStyle(1, 0x38bdf8);
            label.setColor('#7dd3fc');
            this.hideTaskTooltip();
        });
        bg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.ignorePlacementPointerUp = true;
        });
        return { bg, label };
    }

    createNotificationBanner() {
        this.notificationQueue = [];
        this.notificationActive = false;
        this.notificationPanel = this.add.container(640, 108);
        this.notificationPanel.setScrollFactor(0);
        this.notificationPanel.setDepth(3200);
        this.notificationPanel.setVisible(false);

        const bg = this.add.rectangle(0, 0, 520, 60, 0x14532d, 0.96);
        bg.setStrokeStyle(1, 0x4ade80);
        const text = this.add.text(-242, 0, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#dcfce7',
            wordWrap: { width: 435 }
        }).setOrigin(0, 0.5);
        const close = this.add.text(248, 0, '✕', {
            fontSize: '14px', color: '#bbf7d0', backgroundColor: '#166534', padding: { x: 5, y: 2 }
        }).setOrigin(1, 0.5);
        close.setInteractive({ useHandCursor: true });
        close.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.dismissNotification();
        });
        this.notificationText = text;
        this.notificationPanel.add([bg, text, close]);
    }

    notify(message, tone = 'success', duration = 2600) {
        this.notificationQueue.push({ message, tone, duration });
        this.showNextNotification();
    }

    showNextNotification() {
        if (this.notificationActive || !this.notificationQueue.length) return;
        const next = this.notificationQueue.shift();
        this.notificationActive = true;
        this.notificationText.setText(next.message);
        this.notificationPanel.setVisible(true);
        const color = next.tone === 'warning' ? 0x78350f : next.tone === 'info' ? 0x0c4a6e : 0x14532d;
        this.notificationPanel.first.setFillStyle(color, 0.96);
        this.notificationTimer = this.time.delayedCall(next.duration, () => this.dismissNotification());
    }

    dismissNotification() {
        if (!this.notificationActive) return;
        if (this.notificationTimer) this.notificationTimer.remove(false);
        this.notificationPanel.setVisible(false);
        this.notificationActive = false;
        this.showNextNotification();
    }

    createClimateEventsPanel() {
        this.climateEventSystem.createEventsPanel();
    }

    onEventActionClick() {
        this.climateEventSystem.onActionClick();
    }

    toggleClimateEvents(forceState) {
        this.climateEventSystem.toggleEventsPanel(forceState);
    }

    getClimateEventSchedule() {
        return this.climateEventSystem.getSchedule();
    }

    evaluateClimateEventProgression() {
        this.climateEventSystem.evaluateProgression();
    }

    evaluateEventPreparedness(eventId) {
        return this.climateEventSystem.evaluatePreparedness(eventId);
    }

    resolveClimateEvent(eventId) {
        return this.climateEventSystem.resolveEvent(eventId);
    }

    maybeAnnounceActiveClimateEvent() {
        this.climateEventSystem.maybeAnnounceActive();
    }

    advanceClimateEvent() {
        this.climateEventSystem.advanceEvent();
    }

    refreshClimateEventsPanel() {
        this.climateEventSystem.refreshEventsPanel();
    }

    prepareActiveClimateEvent() {
        this.climateEventSystem.prepareActiveEvent();
    }

    checkEndgameConditions() {
        return this.endgameSystem.checkConditions();
    }

    triggerEndgame(status, reasonKey) {
        return this.endgameSystem.triggerEndgame(status, reasonKey);
    }

    hideResultsScreen() {
        this.endgameSystem.hideResultsScreen();
    }

    showResultsScreen(summaryData) {
        this.endgameSystem.showResultsScreen(summaryData);
    }

    getTutorialSteps() {
        return this.tutorialSystem.getSteps();
    }

    shouldAutoStartTutorial() {
        return this.tutorialSystem.shouldAutoStart();
    }

    startTutorial(options) {
        this.tutorialSystem.start(options);
    }

    enterTutorialStep(stepIndex) {
        this.tutorialSystem.enterStep(stepIndex);
    }

    notifyTutorialAction(actionName) {
        this.tutorialSystem.notifyAction(actionName);
    }

    advanceTutorialStep() {
        this.tutorialSystem.advanceStep();
    }

    finishTutorial(reason = 'completed') {
        this.tutorialSystem.finish(reason);
    }

    createTutorialUI() {
        this.tutorialSystem.createUI();
    }

    repositionTutorialUI() {
        this.tutorialSystem.repositionUI();
    }

    refreshTutorialUI() {
        this.tutorialSystem.refreshUI();
    }

    updateTutorialHighlight() {
        this.tutorialSystem.updateHighlight();
    }

    destroyTutorialUI() {
        this.tutorialSystem.destroyUI();
    }

    toggleHeatMap(forceState) {
        this.climateSystem.toggleHeatMap(forceState);
    }

    updateHeatMap() {
        this.climateSystem.updateHeatMap();
    }

    toggleClimateDashboard(forceState) {
        this.climateSystem.toggleDashboard(forceState);
    }

    refreshClimateDashboardIfVisible() {
        this.climateSystem.refreshIfVisible();
    }

    refreshClimateDashboard() {
        this.climateSystem.refreshDashboard();
    }

    createActionButton(x, y, label, bgColor, callback) {
        const btn = this.add.text(x, y, label, {
            fontSize: '12px',
            fontFamily: 'Arial',
            color: '#0f172a',
            backgroundColor: bgColor,
            padding: { x: 7, y: 5 }
        });
        btn.setScrollFactor(0);
        btn.ignoreCull = true;
        btn.setDepth(10004);
        btn.setInteractive({ useHandCursor: true });
        btn.setVisible(false);
        btn.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            callback();
        });
        return btn;
    }

    closeMapOverlayPanels() {
        if (this.climateDashboardVisible) this.toggleClimateDashboard(false);
        if (this.eventsPanelVisible) this.toggleClimateEvents(false);
        if (this.heatMapVisible) this.toggleHeatMap(false);
    }

    showLocationInfo(location) {
        this.closeMapOverlayPanels();
        const info = location.getInfo();
        this.showInfoPanel(info.name, info.description, 'info', { kind: 'location', location });
    }

    showWelcomePanel() {
        this.showInfoPanel(
            Strings.get('welcomeTitle'),
            `${Strings.get('welcomeDesc')}\n\n${Strings.get('welcomeTip')}`,
            'info',
            { kind: 'welcome' }
        );
    }

    clearInfoPanelContent() {
        if (this.infoTitle) this.infoTitle.setText('');
        if (this.infoBody) this.infoBody.setText('');
        this.resetInfoScroll();
    }

    getClimateMemoryDialogue(character, story, missionKey, progressLines) {
        const completed = !!this.gameData.missions[missionKey];
        const progressCount = progressLines.filter(item => item.done).length;
        const hasProgress = progressCount > 0;
        const event = this.gameData.climateEvents || {};
        const preparedEvent = Object.keys(event).find(key => event[key]?.prepared);

        if (completed) return story.outcome || Strings.get('dialogueDefaultOutcome');
        if (this.gameData.is2016) {
            if (hasProgress) {
                return progressCount === 1
                    ? Strings.get('dialogueStartedOne')
                    : Strings.get('dialogueStartedMany', { count: progressCount });
            }
            return Strings.get('dialogueTravelBack');
        }

        if (hasProgress) return story.improvedDialogue || Strings.get('dialogueDefaultImproved');
        if (preparedEvent) {
            const eventName = Strings.get(`eventName_${preparedEvent}`);
            return Strings.get('dialogueEventPrepared', { event: eventName });
        }
        return story.problem2026 || Strings.get('dialogueDefaultProblem');
    }

    showCharacterInfo(character) {
        this.closeMapOverlayPanels();
        const info = character.getInfo();
        const story = info.story || {};
        const missionKey = story.missionKey || character.type + 'Help';
        const isCompleted = this.gameData.missions[missionKey];
        const is2016 = this.gameData.is2016;

        // Build objective progress based on actual placed infrastructure
        const progressLines = this.buildMissionProgress(missionKey);

        // Dialogue is derived from persistent mission progress and era state.
        const dialogue = this.getClimateMemoryDialogue(character, story, missionKey, progressLines);

        const statusLabel = isCompleted
            ? Strings.get('missionStatusCompleted')
            : (progressLines.some(item => item.done)
                ? Strings.get('missionStatusInProgress')
                : (is2016 ? Strings.get('missionStatusPlanning') : Strings.get('missionStatusAvailable')));

        const headerLines = [];
        headerLines.push(Strings.get('missionLabelIntro', { text: story.intro || info.description || '' }));
        headerLines.push('');
        headerLines.push(Strings.get('missionLabelStory', { text: story.story || '' }));
        headerLines.push('');
        if (!is2016 || isCompleted) {
            headerLines.push(Strings.get('missionLabelProblem', { text: story.problem2026 || '' }));
            headerLines.push('');
            headerLines.push(Strings.get('missionLabelCause', { text: story.cause || '' }));
            headerLines.push('');
        }
        headerLines.push(Strings.get('missionLabelObjectives'));

        const footerLines = [];
        footerLines.push('');
        footerLines.push(Strings.get('missionLabelOutcome', { text: story.outcome || '' }));
        footerLines.push('');
        footerLines.push(`💬 "${dialogue}"`);
        footerLines.push('');
        footerLines.push(Strings.get('missionLabelStatus', { status: statusLabel }));

        const guidance = this.getMissionGuidance(missionKey);
        const doneCount = progressLines.filter(item => item.done).length;
        const totalCount = progressLines.length;
        const allObjectivesDone = totalCount > 0 && doneCount === totalCount;
        const reward = this.getMissionReward(missionKey);
        const canClaimReward = !isCompleted && allObjectivesDone;

        footerLines.push('');
        footerLines.push(Strings.get('missionLabelNextStep'));
        if (isCompleted) {
            footerLines.push(Strings.get('missionNextCompleted'));
        } else if (canClaimReward) {
            footerLines.push(Strings.get('missionNextClaim', { reward }));
        } else if (!this.canCompleteMissionInCurrentEra(progressLines)) {
            footerLines.push(Strings.get('missionNextTravel'));
        } else {
            footerLines.push(...guidance.map((step, index) => {
                const done = progressLines[index] && progressLines[index].done;
                return `   ${done ? '✅' : '•'} ${step}`;
            }));
        }

        this.showInfoPanel(info.name, headerLines.join('\n'), 'mission', { kind: 'character', character });
        this.renderCharacterTaskRows(progressLines, footerLines.join('\n'));

        this.actionBtnMission.removeAllListeners('pointerdown');
        this.actionBtnMission.removeAllListeners('pointerover');
        this.actionBtnMission.removeAllListeners('pointerout');
        if (isCompleted) {
            this.actionBtnMission.setText(Strings.get('missionBtnCompleteReward', { reward }));
            this.actionBtnMission.setStyle({
                backgroundColor: '#14532d',
                color: '#86efac',
                fontStyle: 'bold'
            });
            this.actionBtnMission.setAlpha(0.92);
            if (this.actionBtnMission.input) this.actionBtnMission.input.enabled = false;
        } else if (canClaimReward) {
            this.actionBtnMission.setText(Strings.get('missionBtnClaimReward', { reward }));
            this.actionBtnMission.setStyle({
                backgroundColor: '#22c55e',
                color: '#0f172a',
                fontStyle: 'bold'
            });
            this.actionBtnMission.setAlpha(1);
            if (this.actionBtnMission.input) this.actionBtnMission.input.enabled = true;
            this.actionBtnMission.on('pointerover', () => this.actionBtnMission.setStyle({ backgroundColor: '#4ade80' }));
            this.actionBtnMission.on('pointerout', () => this.actionBtnMission.setStyle({ backgroundColor: '#22c55e' }));
            this.actionBtnMission.on('pointerdown', (pointer) => {
                pointer?.event?.stopPropagation();
                this.completeMission(missionKey, { isAuto: false });
            });
        } else {
            this.actionBtnMission.setText(Strings.get('missionAutoProgressBadge', {
                done: doneCount,
                total: totalCount,
                reward
            }));
            this.actionBtnMission.setStyle({
                backgroundColor: '#1e293b',
                color: '#94a3b8',
                fontStyle: 'normal'
            });
            this.actionBtnMission.setAlpha(0.85);
            if (this.actionBtnMission.input) this.actionBtnMission.input.enabled = false;
        }
        this.actionBtnMission.setVisible(true);
        this.notifyTutorialAction('characterOpened');
    }

    renderCharacterTaskRows(tasks, footerText) {
        if (!this.infoTasksContainer || !this.infoFooterText) return;
        this.infoTasksContainer.removeAll(true);
        this._infoTaskIconEntries = [];

        let curY = Math.ceil(this.infoBody?.height || 0) + 4;
        (tasks || []).forEach(task => {
            const mark = task.done ? '✅' : '⬜';
            const rowText = this.add.text(6, curY, `${mark} ${task.title}`, {
                fontSize: '13px',
                fontFamily: 'Arial',
                color: task.done ? '#86efac' : '#f1f5f9',
                lineSpacing: 3,
                wordWrap: { width: this.infoMaskWidth - 36 }
            }).setOrigin(0, 0);
            rowText.setScrollFactor(0);
            rowText.ignoreCull = true;

            const rowH = Math.max(22, Math.ceil(rowText.height || 18));
            const iconY = curY + Math.min(10, Math.floor(rowH / 2));
            const infoBtn = this.createTaskInfoIcon(
                this.infoMaskWidth - 12,
                iconY,
                task.tooltip,
                () => ({
                    x: (this.panelX - 168) + (this.infoMaskWidth - 12),
                    y: (this.infoBodyTop ?? (this.panelY - 72)) + (this.infoScrollInner?.y || 0) + iconY
                })
            );
            this.infoTasksContainer.add([rowText, infoBtn.bg, infoBtn.label]);
            this._infoTaskIconEntries.push({ bg: infoBtn.bg, relY: iconY });
            curY += rowH + 6;
        });

        this.infoFooterText.setText(footerText || '');
        this.infoFooterText.setPosition(0, curY + 2);
        this.infoFooterText.setLineSpacing(5);
        this.infoFooterText.setVisible(true);

        this._infoContentHeight = curY + 2 + Math.ceil(this.infoFooterText.height || 0);
        this.refreshInfoScroll();
    }

    // Build per-objective progress based on actual placed infrastructure in shared game state.
    buildMissionProgress(missionKey) {
        if (typeof TaskRegistry !== 'undefined') {
            return TaskRegistry.getTasksForMission(this, missionKey);
        }
        return [];
    }

    resetInfoScroll() {
        this.infoScrollOffset = 0;
        if (this.infoScrollInner) this.infoScrollInner.y = 0;
    }

    syncInfoTaskIconInputs() {
        if (!this._infoTaskIconEntries) return;
        const visibleHeight = this.infoMaskHeight || 120;
        const panelVisible = !!this.infoPanelBg?.visible;
        this._infoTaskIconEntries.forEach(entry => {
            if (!entry.bg?.input) return;
            const visY = entry.relY - this.infoScrollOffset;
            entry.bg.input.enabled = panelVisible && visY >= 4 && visY <= visibleHeight - 4;
        });
    }

    updateInfoScrollbar() {
        if (!this.infoScrollTrack || !this.infoScrollThumb) return;
        const hasScroll = this.infoScrollMax > 1 && !!this.infoPanelBg?.visible;
        this.infoScrollTrack.setVisible(hasScroll);
        this.infoScrollThumb.setVisible(hasScroll);
        if (!hasScroll) return;
        const trackTop = this._infoScrollTrackTop ?? (this.infoBodyTop + 26);
        const trackH = this._infoScrollTrackH ?? 96;
        const visibleH = this.infoMaskHeight || 148;
        const totalH = visibleH + this.infoScrollMax;
        const thumbH = Math.max(22, Math.round((visibleH / Math.max(1, totalH)) * trackH));
        this.infoScrollThumb.setSize(8, thumbH);
        this.infoScrollThumb.setDisplaySize?.(8, thumbH);
        this.infoScrollThumb.updateDisplayOrigin?.();
        const travel = Math.max(0, trackH - thumbH);
        const ratio = this.infoScrollMax > 0 ? (this.infoScrollOffset / this.infoScrollMax) : 0;
        this.infoScrollThumb.y = trackTop + thumbH / 2 + ratio * travel;
    }

    refreshInfoScroll() {
        if (!this.infoBody) return;

        const baseHeight = Math.max(this.infoBody.height || 0, this._infoContentHeight || 0);
        const visibleHeight = this.infoMaskHeight || 148;
        const totalHeight = baseHeight > visibleHeight ? (baseHeight + 18) : baseHeight;
        this.infoScrollMax = Math.max(0, totalHeight - visibleHeight);

        // Clamp current offset after text reflow
        this.infoScrollOffset = Phaser.Math.Clamp(this.infoScrollOffset, 0, this.infoScrollMax);
        if (this.infoScrollInner) {
            this.infoScrollInner.y = -this.infoScrollOffset;
        }
        this.syncInfoTaskIconInputs();

        const hasScroll = this.infoScrollMax > 1;
        if (this.infoScrollUpBtn) this.infoScrollUpBtn.setVisible(hasScroll && this.infoScrollOffset > 0);
        if (this.infoScrollDownBtn) this.infoScrollDownBtn.setVisible(hasScroll && this.infoScrollOffset < this.infoScrollMax);
        this.updateInfoScrollbar();
    }

    scrollInfo(deltaY) {
        if (this.infoScrollMax <= 0) return;

        this.hideTaskTooltip();
        this.infoScrollOffset = Phaser.Math.Clamp(this.infoScrollOffset + deltaY, 0, this.infoScrollMax);
        if (this.infoScrollInner) {
            this.infoScrollInner.y = -this.infoScrollOffset;
        }
        this.syncInfoTaskIconInputs();

        if (this.infoScrollUpBtn) this.infoScrollUpBtn.setVisible(this.infoScrollOffset > 0);
        if (this.infoScrollDownBtn) this.infoScrollDownBtn.setVisible(this.infoScrollOffset < this.infoScrollMax);
        this.updateInfoScrollbar();
    }

    showInfoPanel(title, text, mode = 'info', meta = null) {
        this.hideTaskTooltip();
        this._infoPanelState = meta || { kind: mode };
        this.infoPanelBg.setVisible(true);
        this.infoPanelBorder.setVisible(true);
        this.infoTitle.setVisible(true);
        this.infoBody.setVisible(true);
        this.closeBtn.setVisible(true);

        if (this.infoTasksContainer) this.infoTasksContainer.removeAll(true);
        this._infoTaskIconEntries = [];
        if (this.infoFooterText) {
            this.infoFooterText.setText('');
            this.infoFooterText.setVisible(false);
        }

        this.infoTitle.setText(String(title || ''));
        this.infoTitle.setFontSize('16px');

        // Reset and refresh scroll viewport before/after text is set
        this.resetInfoScroll();
        this.infoBody.setText(String(text || ''));
        this.infoBody.setLineSpacing(mode === 'mission' ? 5 : 4);
        this._infoContentHeight = Math.ceil(this.infoBody.height || 0);
        this.refreshInfoScroll();

        [this.actionBtn1, this.actionBtn2, this.actionBtnMission].forEach(b => b.setVisible(false));

        if (mode === 'timeMachine') {
            const chargesFull = (this.gameData?.tmCharges || 0) >= (this.gameData?.maxTmCharges || 4);
            this.actionBtn1.setText(Strings.get('tmBtnTravel'));
            this.actionBtn2.setText(chargesFull
                ? Strings.get('tmBtnBuyFull', { max: this.gameData?.maxTmCharges || 4 })
                : Strings.get('tmBtnBuy'));
            this.actionBtn2.setStyle({
                backgroundColor: chargesFull ? '#334155' : '#facc15',
                color: chargesFull ? '#94a3b8' : '#0f172a',
                fontStyle: chargesFull ? 'normal' : 'bold'
            });
            this.actionBtn2.setAlpha(chargesFull ? 0.85 : 1);
            this.actionBtn1.setStyle({ fontStyle: 'bold', color: '#0f172a' });
            this.actionBtn1.setVisible(true);
            this.actionBtn2.setVisible(true);
        } else if (mode === 'mission') {
            this.actionBtnMission.setVisible(true);
        }
    }

    hideInfoPanel() {
        this.hideTaskTooltip();
        this._infoPanelState = null;
        this.infoPanelBg.setVisible(false);
        this.infoPanelBorder.setVisible(false);
        this.infoTitle.setVisible(false);
        this.infoBody.setVisible(false);
        this.closeBtn.setVisible(false);
        if (this.infoTasksContainer) this.infoTasksContainer.removeAll(true);
        this._infoTaskIconEntries = [];
        if (this.infoFooterText) this.infoFooterText.setVisible(false);
        [this.actionBtn1, this.actionBtn2, this.actionBtnMission].forEach(b => b.setVisible(false));

        if (this.infoScrollUpBtn) this.infoScrollUpBtn.setVisible(false);
        if (this.infoScrollDownBtn) this.infoScrollDownBtn.setVisible(false);
        if (this.infoScrollTrack) this.infoScrollTrack.setVisible(false);
        if (this.infoScrollThumb) this.infoScrollThumb.setVisible(false);

        this.deselectAll();
    }

    applyLanguage() {
        this.hideTaskTooltip();
        if (Array.isArray(this.notificationQueue)) {
            this.notificationQueue = [];
        }
        this.dismissNotification?.();
        this.hud?.refreshLanguage(this.gameData);

        if (this.plusBtn) {
            this.plusBtn.setText(Strings.get('urbanPlanningBtn'));
        }
        this.refreshUrbanPlanningItemTexts();
        this.renderUrbanPlanningCards();
        if (!this.urbanPlanningPanelVisible) {
            this.setContainerInputEnabled(this.planningPanel, false);
        }

        if (this.cancelPlacementBtn) {
            this.cancelPlacementBtn.setText(Strings.get('cancelEsc'));
        }
        if (this.placementMode?.active && this.placementMode.item) {
            const pointer = this.input.activePointer;
            if (pointer) this.updatePlacementGhost(pointer);
        }

        if (this.locations) {
            this.locations.forEach(loc => {
                if (loc.nameKey && loc.descKey) {
                    loc.setLocalizedInfo(Strings.get(loc.nameKey), Strings.get(loc.descKey));
                }
            });
        }
        if (this.busStopsData) {
            this.busStopsData.forEach(stop => {
                if (stop.nameKey) stop.name = Strings.get(stop.nameKey);
            });
        }
        if (this.busRoute) {
            this.busRoute.forEach(wp => {
                if (wp.stopNameKey) wp.stopName = Strings.get(wp.stopNameKey);
            });
        }
        if (this.transitBus?.statusText) {
            if (this.transitBus.state === 'boarding') {
                const stopName = this.transitBus.currentStopNameKey
                    ? Strings.get(this.transitBus.currentStopNameKey)
                    : '';
                this.transitBus.statusText.setText(Strings.get('busBoarding', { stopName }));
            } else {
                this.transitBus.statusText.setText(Strings.get('busEnRoute'));
            }
        }

        if (this.characters) {
            this.characters.forEach(chr => {
                const localized = this.getLocalizedCharacterStory(chr.type);
                chr.name = localized.name;
                chr.description = localized.intro;
                chr.storyData = localized;
            });
        }

        this.climateSystem.applyLanguage();

        this.climateEventSystem.applyLanguage();

        if (this.infoPanelBg?.visible && this._infoPanelState) {
            const state = this._infoPanelState;
            if (state.kind === 'character' && state.character) {
                this.showCharacterInfo(state.character);
            } else if (state.kind === 'location' && state.location) {
                this.showLocationInfo(state.location);
            } else if (state.kind === 'timeMachine') {
                this.openTimeMachinePanel();
            } else if (state.kind === 'welcome') {
                this.showWelcomePanel();
            }
        }

        this.endgameSystem.applyLanguage();
        this.tutorialSystem.applyLanguage();
        this.scienceCardSystem?.applyLanguage();
        this.glossarySystem?.applyLanguage();
    }

    deselectAll() {
        if (this.selectedLocation) {
            this.selectedLocation.deselect();
            this.selectedLocation = null;
        }
        if (this.selectedCharacter) {
            this.selectedCharacter.deselect();
            this.selectedCharacter = null;
        }
    }

    syncHudTemperature(temp) {
        if (!this.hud) return;
        const threshold = temp >= 40 ? 'h' : temp >= 35 ? 'w' : 'c';
        const tempKey = `${temp.toFixed(1)}_${threshold}_${this.gameData.is2016 ? 1 : 0}`;
        if (tempKey !== this._lastHudTempKey) {
            this._lastHudTempKey = tempKey;
            this.hud.updateTemperature(temp, this.gameData.is2016);
        }
    }

    computeBaseTemperature(includeDiurnal = true) {
        return this.climateSystem.computeBaseTemperature(includeDiurnal);
    }

    updateLiveTemperature() {
        const temp = this.computeBaseTemperature(true);
        this.gameData.temperature = temp;
        this.syncHudTemperature(temp);
        return temp;
    }

    handleGameEsc() {
        if (this.glossarySystem?.isOpen()) {
            this.glossarySystem.closeGlossary();
            return true;
        }
        if (this.scienceCardSystem?.isJournalOpen()) {
            this.scienceCardSystem.closeJournal();
            return true;
        }
        if (this.placementMode && this.placementMode.active) {
            this.cancelPlacementMode();
            this._suppressEscUntil = performance.now() + 140;
            return true;
        }
        if (this.eventsPanelVisible) {
            this.toggleClimateEvents(false);
            this._suppressEscUntil = performance.now() + 140;
            return true;
        }
        if (this.climateDashboardVisible) {
            this.toggleClimateDashboard(false);
            this._suppressEscUntil = performance.now() + 140;
            return true;
        }
        if (this.urbanPlanningPanelVisible) {
            this.toggleUrbanPlanningPanel(false);
            this._suppressEscUntil = performance.now() + 140;
            return true;
        }
        if (this.infoPanelBg?.visible) {
            this.hideInfoPanel();
            this._suppressEscUntil = performance.now() + 140;
            return true;
        }
        return false;
    }

    update(time, delta) {
        if (this.gameData?.gameEnded) return;
        const clampedDelta = Math.min(delta, 100);
        const frameFactor = clampedDelta / (1000 / 60);

        if (this.placementMode && this.placementMode.active) {
            this.updatePlacementGhost(this.input.activePointer);
        }

        const cam = this.cameras.main;
        const camSpeed = 10 * this.gameData.speed * frameFactor;
        const modalBlockingKeys = this.glossarySystem?.isOpen() || this.scienceCardSystem?.isJournalOpen();
        if (!modalBlockingKeys) {
            if (this.cursors.left.isDown || this.wasd.left.isDown) cam.scrollX -= camSpeed;
            if (this.cursors.right.isDown || this.wasd.right.isDown) cam.scrollX += camSpeed;
            if (this.cursors.up.isDown || this.wasd.up.isDown) cam.scrollY -= camSpeed;
            if (this.cursors.down.isDown || this.wasd.down.isDown) cam.scrollY += camSpeed;
        }

        const now = performance.now();
        const tutorialActive = !!(this.tutorialState && this.tutorialState.active);
        if (tutorialActive) {
            // Freeze game clock, autosave accumulation, and event schedule during tutorial
            this._lastClockTimestamp = now;
            this.tutorialSystem.checkCameraPan();
        } else {
            const rawClockDelta = this._lastClockTimestamp
                ? Math.max(0, Math.min(now - this._lastClockTimestamp, 2500))
                : delta;
            this._lastClockTimestamp = now;
            const activeClock = this.gameData.eraClocks[this.getActiveEraKey()];
            const realSecondsPassed = (rawClockDelta / 1000) * this.gameData.speed;
            activeClock.timeAccumulator = (activeClock.timeAccumulator || 0) + realSecondsPassed;
            this.timeAccumulator = activeClock.timeAccumulator;
            this.autosaveAccumulator += rawClockDelta;
            if (this.autosaveAccumulator >= 15000) {
                this.autosaveAccumulator = 0;
                this.saveGame();
            }

            if (activeClock.timeAccumulator >= 1.0) {
                const prevHour = activeClock.hour;
                const minutesPassed = Math.floor(activeClock.timeAccumulator);
                activeClock.timeAccumulator -= minutesPassed;
                activeClock.elapsedMinutes = (activeClock.elapsedMinutes || 0) + minutesPassed;
                activeClock.minute += minutesPassed;

                if (activeClock.minute >= 60) {
                    const hoursPassed = Math.floor(activeClock.minute / 60);
                    activeClock.minute %= 60;
                    activeClock.hour += hoursPassed;

                    if (activeClock.hour >= 24) {
                        const daysPassed = Math.floor(activeClock.hour / 24);
                        activeClock.hour %= 24;
                        activeClock.day += daysPassed;
                    }
                }

                this.syncActiveEraClockToGameData();
                this.hud.updateClock(this.gameData.day, this.gameData.hour, this.gameData.minute);
                const prevTempDisplay = Number.isFinite(this.gameData.temperature)
                    ? this.gameData.temperature.toFixed(1)
                    : null;
                const liveTempNow = this.updateLiveTemperature();
                const tempDisplayChanged = liveTempNow.toFixed(1) !== prevTempDisplay;
                if (activeClock.hour !== prevHour || tempDisplayChanged) {
                    this.refreshClimateDashboard();
                }
                if (this.gameData.is2016) {
                    this.evaluateClimateEventProgression();
                    if (this.gameData.gameEnded) return;
                }
            }
        }

        // 1. Two-way traffic right-hand movement & smooth intersection turning
        if (this.cars) {
            const carTurnChance = 1 - Math.pow(1 - 0.08, frameFactor);
            this.cars.forEach(car => {
                // Safe following distance (anti-bunching)
                let isBlocked = false;
                for (let other of this.cars) {
                    if (other === car) continue;
                    if (other.axis === car.axis && other.dir === car.dir) {
                        if (car.axis === 'h' && Math.abs(other.sprite.y - car.sprite.y) < 10) {
                            const dist = (other.sprite.x - car.sprite.x) * car.dir;
                            if (dist > 0 && dist < 42) {
                                isBlocked = true;
                                break;
                            }
                        } else if (car.axis === 'v' && Math.abs(other.sprite.x - car.sprite.x) < 10) {
                            const dist = (other.sprite.y - car.sprite.y) * car.dir;
                            if (dist > 0 && dist < 42) {
                                isBlocked = true;
                                break;
                            }
                        }
                    }
                }

                // Also check if transit bus is ahead in the same lane
                if (this.transitBus && this.transitBus.sprite) {
                    const bus = this.transitBus;
                    if (bus.axis === car.axis && bus.dir === car.dir) {
                        if (car.axis === 'h' && Math.abs(bus.sprite.y - car.sprite.y) < 14) {
                            const dist = (bus.sprite.x - car.sprite.x) * car.dir;
                            if (dist > 0 && dist < 58) {
                                isBlocked = true;
                            }
                        } else if (car.axis === 'v' && Math.abs(bus.sprite.x - car.sprite.x) < 14) {
                            const dist = (bus.sprite.y - car.sprite.y) * car.dir;
                            if (dist > 0 && dist < 58) {
                                isBlocked = true;
                            }
                        }
                    }
                }

                const actualSpeed = isBlocked ? (car.speed * 0.25) : car.speed;
                const step = actualSpeed * this.gameData.speed * frameFactor;
                const carTurnTolerance = Math.max(3, step * 0.6);
                car.sprite.x += (car.vx / car.speed) * step;
                car.sprite.y += (car.vy / car.speed) * step;

                // Intersection turning logic preserving correct right-hand lanes
                this.roadX.forEach(rx => {
                    this.roadY.forEach(ry => {
                        // Check if car reaches intersection center
                        if (car.axis === 'h') {
                            if (Math.abs(car.sprite.x - rx) < carTurnTolerance && Math.random() < carTurnChance) {
                                // Turn to vertical road
                                car.axis = 'v';
                                car.roadX = rx;
                                car.dir = Phaser.Math.RND.pick([1, -1]);
                                car.vx = 0;
                                car.vy = car.dir * car.speed;
                                // Align to right lane of vertical road: dir=1 (South) -> X - 20, dir=-1 (North) -> X + 20
                                car.sprite.x = rx + (car.dir === 1 ? -20 : 20);
                                car.sprite.setAngle(car.dir === 1 ? 90 : 270);
                            }
                        } else {
                            if (Math.abs(car.sprite.y - ry) < carTurnTolerance && Math.random() < carTurnChance) {
                                // Turn to horizontal road
                                car.axis = 'h';
                                car.roadY = ry;
                                car.dir = Phaser.Math.RND.pick([1, -1]);
                                car.vy = 0;
                                car.vx = car.dir * car.speed;
                                // Align to right lane of horizontal road: dir=1 (East) -> Y + 20, dir=-1 (West) -> Y - 20
                                car.sprite.y = ry + (car.dir === 1 ? 20 : -20);
                                car.sprite.setAngle(car.dir === 1 ? 0 : 180);
                            }
                        }
                    });
                });

                // Wrap around map bounds
                if (car.sprite.x > 2520) car.sprite.x = 40;
                else if (car.sprite.x < 40) car.sprite.x = 2520;
                if (car.sprite.y > 1420) car.sprite.y = 40;
                else if (car.sprite.y < 40) car.sprite.y = 1420;
            });
        }

        // Sidewalk Pedestrian Movement
        if (this.pedestrians) {
            const pedTurnChance = 1 - Math.pow(1 - 0.05, frameFactor);
            this.pedestrians.forEach(ped => {
                const pedStep = ped.speed * this.gameData.speed * frameFactor;
                const pedTurnTolerance = Math.max(4, pedStep * 0.6);
                ped.sprite.x += ped.vx * this.gameData.speed * frameFactor;
                ped.sprite.y += ped.vy * this.gameData.speed * frameFactor;

                // Turn corners at crosswalk intersections
                this.roadX.forEach(rx => {
                    this.roadY.forEach(ry => {
                        const targetX = rx + ped.sideOffset;
                        const targetY = ry + ped.sideOffset;
                        if (Math.abs(ped.sprite.x - targetX) < pedTurnTolerance && Math.abs(ped.sprite.y - targetY) < pedTurnTolerance && Math.random() < pedTurnChance) {
                            if (ped.axis === 'h') {
                                ped.axis = 'v';
                                ped.vx = 0;
                                ped.vy = Phaser.Math.RND.pick([-1, 1]) * ped.speed;
                            } else {
                                ped.axis = 'h';
                                ped.vy = 0;
                                ped.vx = Phaser.Math.RND.pick([-1, 1]) * ped.speed;
                            }
                        }
                    });
                });

                // Wrap around
                if (ped.sprite.x > 2500) ped.sprite.x = 50;
                else if (ped.sprite.x < 50) ped.sprite.x = 2500;
                if (ped.sprite.y > 1400) ped.sprite.y = 50;
                else if (ped.sprite.y < 50) ped.sprite.y = 1400;
            });
        }

        // 3. Update Working Public Transit Bus
        this.updateTransitBus(delta);

        // Keep the HUD temperature connected to the same infrastructure state as the dashboard.
        this.updateLiveTemperature();

        // Keep wellbeing indicator responsive while the dashboard is open.
        if (this.eventsPanelVisible && time >= (this.climateEventsNextRefreshAt || 0)) {
            this.refreshClimateEventsPanel();
            this.climateEventsNextRefreshAt = time + 800;
        }

        if (this.climateDashboardVisible && this.climatePanel && this.climatePanel.visible) {
            if (time >= this.climateDashboardNextRefreshAt) {
                this.refreshClimateDashboard();
                this.climateDashboardNextRefreshAt = time + 800;
            }
        }
    }

    updateTransitBus(delta) {
        if (!this.transitBus || !this.transitBus.sprite) return;
        const bus = this.transitBus;
        const clampedDelta = Math.min(delta, 100);
        const frameFactor = clampedDelta / (1000 / 60);
        const speed = bus.speed * this.gameData.speed * frameFactor;

        // If currently stopped at a bus stop
        if (bus.state === 'boarding') {
            bus.stopTimer -= (delta / 1000) * this.gameData.speed;
            if (bus.stopTimer <= 0) {
                bus.state = 'driving';
                bus.statusText.setText(Strings.get('busEnRoute'));
                bus.statusText.setColor('#38bdf8');
            }
            return;
        }

        // Drive towards next waypoint along the transit route
        const target = this.busRoute[bus.nextWaypointIndex];
        const dx = target.x - bus.sprite.x;
        const dy = target.y - bus.sprite.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= (speed * 1.5)) {
            // Reached target waypoint
            bus.sprite.x = target.x;
            bus.sprite.y = target.y;
            bus.currentWaypointIndex = bus.nextWaypointIndex;
            bus.nextWaypointIndex = (bus.nextWaypointIndex + 1) % this.busRoute.length;

            // Check if this waypoint is a designated bus stop
            if (target.stopId) {
                this.handleBusArrivalAtStop(bus, target);
            } else {
                // Adjust heading angle for new segment
                const nextTarget = this.busRoute[bus.nextWaypointIndex];
                const angle = Phaser.Math.RadToDeg(Math.atan2(nextTarget.y - bus.sprite.y, nextTarget.x - bus.sprite.x));
                bus.sprite.setAngle(angle);
                bus.axis = Math.abs(nextTarget.x - bus.sprite.x) > Math.abs(nextTarget.y - bus.sprite.y) ? 'h' : 'v';
                bus.dir = (bus.axis === 'h') ? (nextTarget.x >= bus.sprite.x ? 1 : -1) : (nextTarget.y >= bus.sprite.y ? 1 : -1);
            }
        } else {
            // Move bus forward
            const vx = (dx / dist) * speed;
            const vy = (dy / dist) * speed;
            bus.sprite.x += vx;
            bus.sprite.y += vy;

            // Update angle to face heading
            const angle = Phaser.Math.RadToDeg(Math.atan2(dy, dx));
            bus.sprite.setAngle(angle);
            bus.axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
            bus.dir = (bus.axis === 'h') ? (dx >= 0 ? 1 : -1) : (dy >= 0 ? 1 : -1);
        }

        // Keep status text anchored above bus
        bus.statusText.x = bus.sprite.x;
        bus.statusText.y = bus.sprite.y - 20;
    }
}
