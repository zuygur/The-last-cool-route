// ScienceCardSystem.js - Deterministic Science Card unlocks, Study Mode, non-blocking toasts, and Science Journal modal UI

class ScienceCardSystem {
    static getStorageKey() {
        return 'lastCoolRoute.science.v1';
    }

    static getCards() {
        return typeof ScienceCardsData !== 'undefined' && Array.isArray(ScienceCardsData)
            ? ScienceCardsData
            : [];
    }

    static getValidCardIds() {
        return new Set(ScienceCardSystem.getCards().map(card => card.id));
    }

    static getCardById(cardId) {
        return ScienceCardSystem.getCards().find(card => card.id === cardId) || null;
    }

    static normalizeState(raw) {
        const validIds = ScienceCardSystem.getValidCardIds();
        const unlocked = [];
        const seen = new Set();
        if (raw && Array.isArray(raw.unlocked)) {
            raw.unlocked.forEach(id => {
                if (typeof id === 'string' && validIds.has(id) && !seen.has(id)) {
                    seen.add(id);
                    unlocked.push(id);
                }
            });
        }
        return {
            unlocked,
            studyMode: raw?.studyMode === true,
            updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : null
        };
    }

    static readStateFromStorage() {
        try {
            const raw = window.localStorage.getItem(ScienceCardSystem.getStorageKey());
            if (!raw) return ScienceCardSystem.normalizeState(null);
            return ScienceCardSystem.normalizeState(JSON.parse(raw));
        } catch (error) {
            return ScienceCardSystem.normalizeState(null);
        }
    }

    static saveStateToStorage(state) {
        try {
            const normalized = ScienceCardSystem.normalizeState(state);
            normalized.updatedAt = new Date().toISOString();
            window.localStorage.setItem(ScienceCardSystem.getStorageKey(), JSON.stringify(normalized));
            return true;
        } catch (error) {
            return false;
        }
    }

    constructor(scene, options = {}) {
        this.scene = scene;
        this.dataScene = options.dataScene || scene;
        this.glossarySystem = options.glossarySystem || null;
        this._returnToGlossaryTermId = null;
        this.state = ScienceCardSystem.readStateFromStorage();
        this.journalOpen = false;
        this.journalContainer = null;
        this.selectedCardId = ScienceCardSystem.getCards()[0]?.id || null;
        this.listScrollIndex = 0;
        this.detailScrollY = 0;
        this.detailScrollMax = 0;
        this.toastQueue = [];
        this.toastActive = false;
        this.toastContainer = null;
        this.toastTimer = null;
        this._wheelHandler = null;
        this._keyHandler = null;
        this._maskGraphics = null;
        this._listWheelAccum = 0;
        this._ensureRunScienceProgress();
        this._mergeFromSceneGameData();
    }

    _ensureRunScienceProgress() {
        const gd = this.dataScene?.gameData;
        if (!gd) return null;
        const validIds = ScienceCardSystem.getValidCardIds();
        const existing = gd.scienceProgress?.unlocked;
        const clean = [];
        if (Array.isArray(existing)) {
            existing.forEach(id => {
                if (typeof id === 'string' && validIds.has(id) && !clean.includes(id)) {
                    clean.push(id);
                }
            });
        }
        gd.scienceProgress = { unlocked: clean };
        return gd.scienceProgress.unlocked;
    }

    refreshStateFromStorage() {
        this.state = ScienceCardSystem.readStateFromStorage();
        this._mergeFromSceneGameData();
        return this.state;
    }

    _mergeFromSceneGameData() {
        // Merge current/loaded run discoveries upward into global educational reading history ONLY.
        // Never copy global history downward into a new run's scienceProgress.
        const savedList = this.dataScene?.gameData?.scienceProgress?.unlocked;
        if (!Array.isArray(savedList) || !savedList.length) return;
        const validIds = ScienceCardSystem.getValidCardIds();
        let changed = false;
        savedList.forEach(id => {
            if (typeof id === 'string' && validIds.has(id) && !this.state.unlocked.includes(id)) {
                this.state.unlocked.push(id);
                changed = true;
            }
        });
        if (changed) {
            ScienceCardSystem.saveStateToStorage(this.state);
        }
    }

    hasActiveRun() {
        return !!(this.dataScene?.gameData && Array.isArray(this.dataScene.gameData.scienceProgress?.unlocked));
    }

    isUnlockedInRun(cardId) {
        if (!this.hasActiveRun()) return false;
        return this.dataScene.gameData.scienceProgress.unlocked.includes(cardId);
    }

    isUnlockedGlobally(cardId) {
        return this.state.unlocked.includes(cardId);
    }

    isUnlocked(cardId) {
        return this.isUnlockedInRun(cardId) || this.isUnlockedGlobally(cardId);
    }

    isStudyMode() {
        return this.state.studyMode === true;
    }

    canReadCard(cardId) {
        return this.isStudyMode() || this.isUnlocked(cardId);
    }

    getRunUnlockedCount() {
        if (!this.hasActiveRun()) return 0;
        const validIds = ScienceCardSystem.getValidCardIds();
        return this.dataScene.gameData.scienceProgress.unlocked.filter(id => validIds.has(id)).length;
    }

    getGlobalUnlockedCount() {
        return this.state.unlocked.length;
    }

    getUnlockedCount() {
        return this.hasActiveRun() ? this.getRunUnlockedCount() : this.getGlobalUnlockedCount();
    }

    setStudyMode(enabled) {
        const next = !!enabled;
        this.state.studyMode = next;
        ScienceCardSystem.saveStateToStorage(this.state);
        if (this.dataScene && this.dataScene !== this.scene && this.dataScene.scienceCardSystem) {
            this.dataScene.scienceCardSystem.state.studyMode = next;
        }
        if (this.journalOpen) {
            this.renderJournal();
        }
        return this.state.studyMode;
    }

    unlockCard(cardId, options = {}) {
        const { silent = false } = options;
        const card = ScienceCardSystem.getCardById(cardId);
        if (!card) return false;

        if (this.hasActiveRun()) {
            const runList = this._ensureRunScienceProgress();
            if (runList.includes(cardId)) {
                return false; // Idempotent within active run
            }
            runList.push(cardId);
            if (!this.state.unlocked.includes(cardId)) {
                this.state.unlocked.push(cardId);
                ScienceCardSystem.saveStateToStorage(this.state);
            }
        } else {
            if (this.state.unlocked.includes(cardId)) {
                return false; // Idempotent globally
            }
            this.state.unlocked.push(cardId);
            ScienceCardSystem.saveStateToStorage(this.state);
        }

        if (!silent) {
            this.enqueueUnlockToast(cardId);
        }
        if (this.journalOpen) {
            this.renderJournal();
        }
        return true;
    }

    isUnlockConditionMet(card, sceneArg, triggerMeta = {}) {
        const scene = sceneArg || this.scene;
        const rule = card?.unlockRule;
        if (!rule || !scene) return false;
        const placed = scene.placedItems || [];
        const missions = scene.gameData?.missions || {};
        const events = scene.gameData?.climateEvents || {};

        if (rule.type === 'placedItem') {
            return placed.some(p => rule.itemIds.includes(p.type));
        }
        if (rule.type === 'placedOrMission') {
            const hasPlaced = placed.some(p => rule.itemIds.includes(p.type));
            const hasMission = (rule.missionKeys || []).some(key => !!missions[key]);
            return hasPlaced || hasMission;
        }
        if (rule.type === 'dashboardOrEvent') {
            if (triggerMeta.dashboardOpened || scene.climateDashboardVisible || scene.heatMapVisible) {
                return true;
            }
            return (rule.eventIds || []).some(id => {
                const ev = events[id];
                return !!(ev && (ev.warnSent || ev.consequenceApplied || ev.prepared));
            });
        }
        if (rule.type === 'eventOrMission') {
            const hasEvent = (rule.eventIds || []).some(id => {
                const ev = events[id];
                return !!(ev && (ev.warnSent || ev.consequenceApplied || ev.prepared));
            });
            const hasMission = (rule.missionKeys || []).some(key => !!missions[key]);
            return hasEvent || hasMission;
        }
        if (rule.type === 'anyMissionOr2026') {
            const hasAnyMission = Object.values(missions).some(Boolean);
            const visited2026 = scene.gameData?.is2016 === false ||
                scene.gameData?.eraClocks?.future?.visited === true ||
                !!triggerMeta.traveledTo2026;
            return hasAnyMission || visited2026;
        }
        return false;
    }

    evaluateUnlocks(triggerMeta = {}, options = {}) {
        const { silent = false } = options;
        this._mergeFromSceneGameData();
        const newlyUnlocked = [];
        ScienceCardSystem.getCards().forEach(card => {
            const alreadyDone = this.hasActiveRun()
                ? this.isUnlockedInRun(card.id)
                : this.isUnlockedGlobally(card.id);
            if (alreadyDone) return;
            if (this.isUnlockConditionMet(card, this.scene, triggerMeta)) {
                if (this.unlockCard(card.id, { silent })) {
                    newlyUnlocked.push(card.id);
                }
            }
        });
        return newlyUnlocked;
    }

    // --- NON-BLOCKING UNLOCK TOAST (GameScene only; never pauses clock or climate events) ---
    enqueueUnlockToast(cardId) {
        if (!this.scene?.add?.container || !this.scene?.time?.delayedCall) return;
        if (this.toastQueue.includes(cardId)) return;
        this.toastQueue.push(cardId);
        this._showNextUnlockToast();
    }

    _ensureToastUI() {
        if (this.toastContainer && this.toastContainer.scene) return;
        const scene = this.scene;
        const container = scene.add.container(16, 636);
        container.setScrollFactor(0);
        container.setDepth(3150);
        container.ignoreCull = true;
        container.setVisible(false);

        const bg = scene.add.rectangle(192, 0, 384, 66, 0x0f172a, 0.96);
        bg.setStrokeStyle(2, 0x38bdf8);
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
            const cid = this._activeToastCardId;
            this.dismissUnlockToast(true);
            if (cid) this.openJournal(cid);
        });

        const heading = scene.add.text(12, -19, Strings.get('scienceToastTitle'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        }).setOrigin(0, 0.5);

        const cardTitle = scene.add.text(12, 7, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
            wordWrap: { width: 258 }
        }).setOrigin(0, 0.5);

        const openBtn = scene.add.text(312, 8, Strings.get('scienceToastOpen'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
            backgroundColor: '#38bdf8', padding: { x: 8, y: 4 }
        }).setOrigin(0.5);
        openBtn.setInteractive({ useHandCursor: true });
        openBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
            const cid = this._activeToastCardId;
            this.dismissUnlockToast(true);
            if (cid) this.openJournal(cid);
        });

        const dismissBtn = scene.add.text(370, -18, '✕', {
            fontSize: '13px', fontFamily: 'Arial', color: '#cbd5e1',
            backgroundColor: '#1e293b', padding: { x: 4, y: 1 }
        }).setOrigin(0.5);
        dismissBtn.setInteractive({ useHandCursor: true });
        dismissBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
            this.dismissUnlockToast(false);
        });

        [bg, heading, cardTitle, openBtn, dismissBtn].forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });
        container.add([bg, heading, cardTitle, openBtn, dismissBtn]);
        this.toastContainer = container;
        this._toastParts = { bg, heading, cardTitle, openBtn, dismissBtn };
    }

    _showNextUnlockToast() {
        if (this.toastActive || !this.toastQueue.length) return;
        const cardId = this.toastQueue.shift();
        const card = ScienceCardSystem.getCardById(cardId);
        if (!card) {
            this._showNextUnlockToast();
            return;
        }
        this._ensureToastUI();
        this.toastActive = true;
        this._activeToastCardId = cardId;
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const content = card[lang] || card.en;
        this._toastParts.heading.setText(Strings.get('scienceToastTitle'));
        this._toastParts.cardTitle.setText(`${card.icon} ${content.title}`);
        this._toastParts.openBtn.setText(Strings.get('scienceToastOpen'));
        this.toastContainer.setVisible(true);
        if (this.toastTimer) this.toastTimer.remove(false);
        this.toastTimer = this.scene.time.delayedCall(6000, () => this.dismissUnlockToast(false));
    }

    dismissUnlockToast(clearQueue = false) {
        if (this.toastTimer) {
            this.toastTimer.remove(false);
            this.toastTimer = null;
        }
        if (clearQueue) {
            this.toastQueue = [];
        }
        this._activeToastCardId = null;
        this.toastActive = false;
        if (this.toastContainer) {
            this.toastContainer.setVisible(false);
        }
        if (!clearQueue && this.toastQueue.length > 0) {
            this._showNextUnlockToast();
        }
    }

    // --- SCIENCE JOURNAL MODAL UI (Works in both MenuScene and GameScene) ---
    isJournalOpen() {
        return this.journalOpen === true;
    }

    setGlossarySystem(glossarySystem) {
        this.glossarySystem = glossarySystem || null;
    }

    openJournal(initialCardId, options = {}) {
        if (!this.scene?.add?.container) return;
        this._returnToGlossaryTermId = (typeof options?.returnToGlossaryTermId === 'string')
            ? options.returnToGlossaryTermId
            : null;
        if (this.glossarySystem?.isOpen?.()) {
            this.glossarySystem.closeGlossary({ suppressReturnToJournal: true });
        }
        this.scene.hideTaskTooltip?.();
        if (this.scene.infoPanelBg?.visible) {
            this.scene.hideInfoPanel?.();
        }
        this.refreshStateFromStorage();
        const cards = ScienceCardSystem.getCards();
        if (initialCardId && ScienceCardSystem.getCardById(initialCardId)) {
            this.selectedCardId = initialCardId;
            const idx = cards.findIndex(c => c.id === initialCardId);
            if (idx >= 0) {
                this.listScrollIndex = Math.max(0, Math.min(idx, Math.max(0, cards.length - 6)));
            }
        } else if (!this.selectedCardId && cards.length > 0) {
            this.selectedCardId = cards[0].id;
        }
        this.detailScrollY = 0;
        this.journalOpen = true;
        this.dismissUnlockToast(true);
        this._attachInputListeners();
        this.renderJournal();
    }

    closeJournal(options = {}) {
        const wasOpen = this.journalOpen;
        const returnGlossaryTermId = this._returnToGlossaryTermId;
        this._returnToGlossaryTermId = null;
        this.journalOpen = false;
        this._detachInputListeners();
        if (wasOpen && this.scene) {
            if (typeof performance !== 'undefined') {
                this.scene._suppressEscUntil = performance.now() + 180;
            }
            this.scene.escKey?.reset?.();
        }
        if (this._maskGraphics) {
            this._maskGraphics.destroy();
            this._maskGraphics = null;
        }
        if (this.journalContainer) {
            this.journalContainer.destroy(true);
            this.journalContainer = null;
        }
        this._detailContent = null;
        this._detailThumb = null;
        this._listThumb = null;
        this._listTrackBounds = null;
        if (wasOpen && options?.returnToGlossary && returnGlossaryTermId && this.glossarySystem?.openGlossary) {
            this.glossarySystem.openGlossary({ termId: returnGlossaryTermId });
        }
    }

    _attachInputListeners() {
        this._detachInputListeners();
        const scene = this.scene;
        if (scene.input) {
            this._wheelHandler = (pointer, gameObjects, deltaX, deltaY) => {
                if (!this.journalOpen) return;
                if (pointer?.event) {
                    pointer.event.preventDefault?.();
                    pointer.event.stopPropagation?.();
                }
                const px = pointer?.x ?? 640;
                if (px < 486) {
                    this._listWheelAccum += deltaY;
                    while (this._listWheelAccum >= 32) {
                        this._listWheelAccum -= 32;
                        this.scrollCardList(1);
                    }
                    while (this._listWheelAccum <= -32) {
                        this._listWheelAccum += 32;
                        this.scrollCardList(-1);
                    }
                } else {
                    this.scrollDetail(deltaY > 0 ? 44 : -44);
                }
            };
            scene.input.on('wheel', this._wheelHandler);
        }
        if (scene.input?.keyboard) {
            this._keyHandler = (event) => {
                if (!this.journalOpen) return;
                const code = event?.code || event?.key;
                if (code === 'Escape') {
                    if (event?.repeat) return;
                    if (this.scene?._suppressEscUntil && typeof performance !== 'undefined' && performance.now() < this.scene._suppressEscUntil) return;
                    event?.stopImmediatePropagation?.();
                    this.closeJournal();
                    return;
                }
                if (code === 'ArrowDown' || code === 'KeyS') {
                    if (this.detailScrollMax > 0) {
                        this.scrollDetail(48);
                    } else {
                        this.selectAdjacentCard(1);
                    }
                } else if (code === 'ArrowUp' || code === 'KeyW') {
                    if (this.detailScrollMax > 0 && this.detailScrollY > 0) {
                        this.scrollDetail(-48);
                    } else {
                        this.selectAdjacentCard(-1);
                    }
                } else if (code === 'PageDown') {
                    this.scrollDetail(160);
                } else if (code === 'PageUp') {
                    this.scrollDetail(-160);
                } else if (code === 'BracketRight' || code === 'ArrowRight') {
                    this.selectAdjacentCard(1);
                } else if (code === 'BracketLeft' || code === 'ArrowLeft') {
                    this.selectAdjacentCard(-1);
                }
            };
            scene.input.keyboard.on('keydown', this._keyHandler);
        }
        if (!this._shutdownBound && scene.events) {
            this._shutdownBound = true;
            scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
                this.closeJournal();
                this.dismissUnlockToast(true);
                this._shutdownBound = false;
            });
        }
    }

    _detachInputListeners() {
        const scene = this.scene;
        if (this._wheelHandler && scene?.input) {
            scene.input.off('wheel', this._wheelHandler);
        }
        this._wheelHandler = null;
        if (this._keyHandler && scene?.input?.keyboard) {
            scene.input.keyboard.off('keydown', this._keyHandler);
        }
        this._keyHandler = null;
    }

    selectAdjacentCard(delta) {
        const cards = ScienceCardSystem.getCards();
        if (!cards.length) return;
        const curIdx = Math.max(0, cards.findIndex(c => c.id === this.selectedCardId));
        const nextIdx = Math.max(0, Math.min(cards.length - 1, curIdx + delta));
        if (nextIdx === curIdx) return;
        this.selectedCardId = cards[nextIdx].id;
        this.detailScrollY = 0;
        if (nextIdx < this.listScrollIndex) {
            this.listScrollIndex = nextIdx;
        } else if (nextIdx >= this.listScrollIndex + 6) {
            this.listScrollIndex = nextIdx - 5;
        }
        this.renderJournal();
    }

    scrollCardList(delta) {
        const cards = ScienceCardSystem.getCards();
        const maxIdx = Math.max(0, cards.length - 6);
        const next = Math.max(0, Math.min(maxIdx, this.listScrollIndex + delta));
        if (next !== this.listScrollIndex) {
            this.listScrollIndex = next;
            this.renderJournal();
        }
    }

    scrollDetail(deltaPx) {
        if (!this._detailContent || this.detailScrollMax <= 0) return;
        const next = Math.max(0, Math.min(this.detailScrollMax, this.detailScrollY + deltaPx));
        if (next === this.detailScrollY) return;
        this.detailScrollY = next;
        this._detailContent.y = this._detailBaseY - this.detailScrollY;
        this._updateDetailThumb();
    }

    _updateDetailThumb() {
        if (!this._detailThumb || !this._detailTrackBounds) return;
        const { top, height, thumbH } = this._detailTrackBounds;
        const ratio = this.detailScrollMax > 0 ? (this.detailScrollY / this.detailScrollMax) : 0;
        this._detailThumb.y = top + thumbH / 2 + ratio * Math.max(0, height - thumbH);
    }

    _updateListThumb(maxIdx) {
        if (!this._listThumb || !this._listTrackBounds) return;
        const { top, height, thumbH } = this._listTrackBounds;
        const ratio = maxIdx > 0 ? (this.listScrollIndex / maxIdx) : 0;
        this._listThumb.y = top + thumbH / 2 + ratio * Math.max(0, height - thumbH);
    }

    toggleLanguageFromJournal() {
        const nextLang = Strings.currentLang === 'en' ? 'tr' : 'en';
        Strings.setLang(nextLang);
        if (typeof this.scene.applyLanguage === 'function') {
            this.scene.applyLanguage();
        } else if (this.scene.scene?.key === 'MenuScene') {
            const gameScene = this.scene.scene.get('GameScene');
            if (this.scene.fromGame) {
                gameScene?.applyLanguage?.();
            }
            // Refresh underlying MenuScene cleanly while keeping Science Journal reopened
            const savedReturnTermId = this._returnToGlossaryTermId;
            this.closeJournal();
            this.scene._isRestartingForLang = true;
            this.scene.scene.restart({
                fromGame: this.scene.fromGame,
                reopenScienceJournal: true,
                scienceCardId: this.selectedCardId,
                returnToGlossaryTermId: savedReturnTermId
            });
            return;
        }
        this.renderJournal();
    }

    renderJournal() {
        const scene = this.scene;
        if (!this.journalOpen || !scene?.add?.container) return;

        if (this._maskGraphics) {
            this._maskGraphics.destroy();
            this._maskGraphics = null;
        }
        if (this.journalContainer) {
            this.journalContainer.destroy(true);
            this.journalContainer = null;
        }

        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const cards = ScienceCardSystem.getCards();
        const studyOn = this.isStudyMode();
        const activeRun = this.hasActiveRun();
        const runCount = this.getRunUnlockedCount();
        const globalCount = this.getGlobalUnlockedCount();

        const root = scene.add.container(0, 0);
        root.setScrollFactor(0);
        root.setDepth(12000);
        root.ignoreCull = true;
        this.journalContainer = root;

        // Dimmed backdrop blocks underlying clicks safely
        const backdrop = scene.add.rectangle(640, 360, 1280, 720, 0x020617, 0.82);
        backdrop.setInteractive();
        backdrop.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
        });

        const modalW = 960;
        const modalH = 592;
        const left = 640 - modalW / 2; // 160
        const top = 360 - modalH / 2;  // 64

        const panelBg = scene.add.rectangle(640, 360, modalW, modalH, 0x0f172a, 0.98);
        panelBg.setStrokeStyle(2, 0x38bdf8);
        panelBg.setInteractive();
        panelBg.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
        });

        // --- Header Bar ---
        const headerBg = scene.add.rectangle(640, top + 28, modalW - 4, 54, 0x1e293b, 1);
        const headerStr = activeRun
            ? Strings.get('scienceJournalHeaderRun', { run: runCount, saved: globalCount, total: cards.length })
            : Strings.get('scienceJournalHeader', { unlocked: globalCount, total: cards.length });
        const titleText = scene.add.text(left + 18, top + 28, headerStr, {
            fontSize: '16px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        }).setOrigin(0, 0.5);

        // Close button (far right)
        const closeBtn = scene.add.text(left + modalW - 16, top + 28, Strings.get('closePanelX'), {
            fontSize: '13px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
            backgroundColor: '#be123c', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0.5);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#e11d48' }));
        closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#be123c' }));
        closeBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this.closeJournal();
        });

        // Live EN/TR switch button
        const langBtnX = closeBtn.x - closeBtn.displayWidth - 10;
        const langBtn = scene.add.text(langBtnX, top + 28, Strings.get('scienceLangSwitch'), {
            fontSize: '12px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
            backgroundColor: '#334155', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0.5);
        langBtn.setInteractive({ useHandCursor: true });
        langBtn.on('pointerover', () => langBtn.setStyle({ backgroundColor: '#475569' }));
        langBtn.on('pointerout', () => langBtn.setStyle({ backgroundColor: '#334155' }));
        langBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this.toggleLanguageFromJournal();
        });

        // Study Mode ON/OFF toggle button
        const studyBtnX = langBtn.x - langBtn.displayWidth - 10;
        const studyBtn = scene.add.text(
            studyBtnX,
            top + 28,
            Strings.get(studyOn ? 'scienceStudyModeOn' : 'scienceStudyModeOff'),
            {
                fontSize: '12px', fontFamily: 'Arial',
                color: studyOn ? '#0f172a' : '#e2e8f0',
                fontStyle: 'bold',
                backgroundColor: studyOn ? '#fbbf24' : '#334155',
                padding: { x: 10, y: 6 }
            }
        ).setOrigin(1, 0.5);
        studyBtn.setInteractive({ useHandCursor: true });
        studyBtn.on('pointerover', () => studyBtn.setStyle({ backgroundColor: studyOn ? '#fde047' : '#475569' }));
        studyBtn.on('pointerout', () => studyBtn.setStyle({ backgroundColor: studyOn ? '#fbbf24' : '#334155' }));
        studyBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this.setStudyMode(!studyOn);
        });

        root.add([backdrop, panelBg, headerBg, titleText, closeBtn, langBtn, studyBtn]);

        // Glossary entry or Return-to-Glossary button
        if (this.glossarySystem) {
            const hasReturnTerm = !!this._returnToGlossaryTermId;
            const glossaryBtnX = studyBtn.x - studyBtn.displayWidth - 10;
            const glossaryBtn = scene.add.text(
                glossaryBtnX,
                top + 28,
                Strings.get(hasReturnTerm ? 'glossaryBackFromJournal' : 'glossaryShortBtn'),
                {
                    fontSize: '12px', fontFamily: 'Arial',
                    color: hasReturnTerm ? '#0f172a' : '#e0f2fe',
                    fontStyle: 'bold',
                    backgroundColor: hasReturnTerm ? '#38bdf8' : '#0369a1',
                    padding: { x: 10, y: 6 }
                }
            ).setOrigin(1, 0.5);
            glossaryBtn.setInteractive({ useHandCursor: true });
            glossaryBtn.on('pointerover', () => glossaryBtn.setStyle({ backgroundColor: hasReturnTerm ? '#7dd3fc' : '#0284c7' }));
            glossaryBtn.on('pointerout', () => glossaryBtn.setStyle({ backgroundColor: hasReturnTerm ? '#38bdf8' : '#0369a1' }));
            glossaryBtn.on('pointerdown', (pointer) => {
                if (pointer?.event) pointer.event.stopPropagation();
                if (hasReturnTerm) {
                    this.closeJournal({ returnToGlossary: true });
                } else {
                    const currentCardId = this.selectedCardId;
                    this.closeJournal();
                    this.glossarySystem.openGlossary({
                        returnToJournal: true,
                        returnJournalCardId: currentCardId
                    });
                }
            });
            root.add(glossaryBtn);
        }

        // Optional Study Mode educational-access notice bar
        let contentTop = top + 64;
        if (studyOn) {
            const bannerH = 26;
            const studyBannerBg = scene.add.rectangle(640, top + 68, modalW - 24, bannerH, 0x451a03, 0.95);
            studyBannerBg.setStrokeStyle(1, 0xf59e0b);
            const studyBannerText = scene.add.text(640, top + 68, Strings.get('scienceStudyModeNotice'), {
                fontSize: '11px', fontFamily: 'Arial', color: '#fde68a', fontStyle: 'bold'
            }).setOrigin(0.5);
            root.add([studyBannerBg, studyBannerText]);
            contentTop = top + 90;
        }

        const contentBottom = top + modalH - 14;
        const contentH = contentBottom - contentTop;

        // --- Left Column: 12-Card Scrollable List ---
        const listLeft = left + 16;
        const listW = 304;
        const listBg = scene.add.rectangle(listLeft + listW / 2, contentTop + contentH / 2, listW, contentH, 0x0b1220, 0.95);
        listBg.setStrokeStyle(1, 0x334155);
        root.add(listBg);

        const visibleRows = 6;
        const footerH = 34;
        const listBodyTop = contentTop + 8;
        const rowAreaH = contentH - footerH - 12;
        const rowH = Math.floor(rowAreaH / visibleRows);
        const maxListIdx = Math.max(0, cards.length - visibleRows);
        const startIdx = Math.max(0, Math.min(this.listScrollIndex, maxListIdx));
        this.listScrollIndex = startIdx;

        // Left-column draggable scrollbar track & thumb
        const listTrackX = listLeft + listW - 10;
        const listTrackBg = scene.add.rectangle(listTrackX, listBodyTop + rowAreaH / 2, 8, rowAreaH, 0x1e293b, 1);
        listTrackBg.setInteractive({ useHandCursor: maxListIdx > 0 });
        listTrackBg.on('pointerdown', (pointer) => {
            pointer?.event?.stopPropagation();
            if (maxListIdx <= 0) return;
            const ratio = Math.max(0, Math.min(1, (pointer.y - listBodyTop) / rowAreaH));
            this.listScrollIndex = Math.round(ratio * maxListIdx);
            this.renderJournal();
        });
        root.add(listTrackBg);

        if (maxListIdx > 0) {
            const listThumbH = Math.max(30, Math.round((visibleRows / cards.length) * rowAreaH));
            const listThumb = scene.add.rectangle(listTrackX, listBodyTop + listThumbH / 2, 8, listThumbH, 0x38bdf8, 1);
            listThumb.setInteractive({ useHandCursor: true, draggable: true });
            scene.input?.setDraggable?.(listThumb);
            listThumb.on('pointerover', () => listThumb.setFillStyle(0x7dd3fc));
            listThumb.on('pointerout', () => listThumb.setFillStyle(0x38bdf8));
            listThumb.on('pointerdown', p => p?.event?.stopPropagation());
            listThumb.on('drag', (pointer, dragX, dragY) => {
                const minC = listBodyTop + listThumbH / 2;
                const maxC = listBodyTop + rowAreaH - listThumbH / 2;
                const clampedY = Math.max(minC, Math.min(maxC, dragY));
                const span = Math.max(1, maxC - minC);
                const nextIdx = Math.round(((clampedY - minC) / span) * maxListIdx);
                if (nextIdx !== this.listScrollIndex) {
                    this.listScrollIndex = nextIdx;
                    this.renderJournal();
                } else {
                    listThumb.y = clampedY;
                }
            });
            this._listThumb = listThumb;
            this._listTrackBounds = { top: listBodyTop, height: rowAreaH, thumbH: listThumbH };
            this._updateListThumb(maxListIdx);
            root.add(listThumb);
        } else {
            this._listThumb = null;
            this._listTrackBounds = null;
        }

        const cardW = listW - 28;
        for (let i = 0; i < visibleRows; i += 1) {
            const cardIdx = startIdx + i;
            if (cardIdx >= cards.length) break;
            const card = cards[cardIdx];
            const cardText = card[lang] || card.en;
            const isInRun = this.isUnlockedInRun(card.id);
            const isPrior = !isInRun && this.isUnlockedGlobally(card.id);
            const isEarned = activeRun ? isInRun : this.isUnlockedGlobally(card.id);
            const isReadable = this.canReadCard(card.id);
            const isSelected = card.id === this.selectedCardId;
            const rowY = listBodyTop + i * rowH + rowH / 2;

            const fillCol = isSelected ? 0x1e3a5f : (isReadable ? 0x172538 : 0x111827);
            const strokeCol = isSelected ? 0x38bdf8 : (isEarned ? 0x22c55e : (isPrior ? 0x0ea5e9 : 0x334155));
            const rowBg = scene.add.rectangle(listLeft + 8 + cardW / 2, rowY, cardW, rowH - 6, fillCol, 1);
            rowBg.setStrokeStyle(isSelected ? 2 : 1, strokeCol);
            rowBg.setInteractive({ useHandCursor: true });
            rowBg.on('pointerdown', (pointer) => {
                if (pointer?.event) pointer.event.stopPropagation();
                this.selectedCardId = card.id;
                this.detailScrollY = 0;
                this.renderJournal();
            });

            const numBadge = `${cardIdx + 1}.`;
            const iconStr = isReadable ? card.icon : '🔒';
            const iconTxt = scene.add.text(listLeft + 16, rowY - 10, `${numBadge} ${iconStr}`, {
                fontSize: '13px', fontFamily: 'Arial', color: isReadable ? '#f8fafc' : '#64748b', fontStyle: 'bold'
            }).setOrigin(0, 0.5);

            const statusStr = isEarned
                ? Strings.get('scienceBadgeUnlocked')
                : (isPrior
                    ? Strings.get('scienceBadgePriorRun')
                    : (studyOn ? Strings.get('scienceBadgeStudy') : Strings.get('scienceBadgeLocked')));
            const statusCol = isEarned ? '#4ade80' : (isPrior ? '#7dd3fc' : (studyOn ? '#fbbf24' : '#94a3b8'));
            const statusTxt = scene.add.text(listLeft + 8 + cardW - 8, rowY - 10, statusStr, {
                fontSize: '11px', fontFamily: 'Arial', color: statusCol, fontStyle: 'bold'
            }).setOrigin(1, 0.5);

            const nameTxt = scene.add.text(listLeft + 16, rowY + 12, cardText.title, {
                fontSize: '12px', fontFamily: 'Arial',
                color: isReadable ? '#f1f5f9' : '#94a3b8',
                fontStyle: isSelected ? 'bold' : 'normal',
                wordWrap: { width: cardW - 18 }
            }).setOrigin(0, 0.5);

            root.add([rowBg, iconTxt, statusTxt, nameTxt]);
        }

        // List scroll controls (footer of left column)
        const listFooterY = contentBottom - 18;
        const canScrollUp = startIdx > 0;
        const canScrollDown = startIdx + visibleRows < cards.length;
        const listUpBtn = scene.add.text(listLeft + 16, listFooterY, '▲', {
            fontSize: '12px', fontFamily: 'Arial',
            color: canScrollUp ? '#0f172a' : '#64748b',
            backgroundColor: canScrollUp ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 4 }
        }).setOrigin(0, 0.5);
        if (canScrollUp) {
            listUpBtn.setInteractive({ useHandCursor: true });
            listUpBtn.on('pointerdown', (p) => { p?.event?.stopPropagation(); this.scrollCardList(-1); });
        }

        const listRangeTxt = scene.add.text(listLeft + listW / 2, listFooterY, Strings.get('scienceListRange', {
            start: startIdx + 1,
            end: Math.min(cards.length, startIdx + visibleRows),
            total: cards.length
        }), {
            fontSize: '11px', fontFamily: 'Arial', color: '#94a3b8'
        }).setOrigin(0.5);

        const listDownBtn = scene.add.text(listLeft + listW - 16, listFooterY, '▼', {
            fontSize: '12px', fontFamily: 'Arial',
            color: canScrollDown ? '#0f172a' : '#64748b',
            backgroundColor: canScrollDown ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 4 }
        }).setOrigin(1, 0.5);
        if (canScrollDown) {
            listDownBtn.setInteractive({ useHandCursor: true });
            listDownBtn.on('pointerdown', (p) => { p?.event?.stopPropagation(); this.scrollCardList(1); });
        }
        root.add([listUpBtn, listRangeTxt, listDownBtn]);

        // --- Right Column: Masked Scrollable Card Detail Reader ---
        const detailLeft = listLeft + listW + 14;
        const detailW = (left + modalW - 16) - detailLeft;
        const detailBg = scene.add.rectangle(detailLeft + detailW / 2, contentTop + contentH / 2, detailW, contentH, 0x0b1220, 0.95);
        detailBg.setStrokeStyle(1, 0x334155);
        root.add(detailBg);

        const selectedCard = ScienceCardSystem.getCardById(this.selectedCardId) || cards[0];
        if (!selectedCard) return;

        const selInRun = this.isUnlockedInRun(selectedCard.id);
        const selPrior = !selInRun && this.isUnlockedGlobally(selectedCard.id);
        const isEarned = activeRun ? selInRun : this.isUnlockedGlobally(selectedCard.id);
        const isReadable = this.canReadCard(selectedCard.id);
        const cardData = selectedCard[lang] || selectedCard.en;

        const viewTop = contentTop + 10;
        const viewH = contentH - 50;
        const textWrapW = detailW - 48;

        // Scrollable inner container clipped to reader viewport
        const detailContent = scene.add.container(detailLeft + 16, viewTop);
        this._detailBaseY = viewTop;
        this._detailContent = detailContent;

        let curY = 4;
        if (!isReadable) {
            const lockHeader = scene.add.text(0, curY, `🔒 ${cardData.title}`, {
                fontSize: '18px', fontFamily: 'Arial', color: '#94a3b8', fontStyle: 'bold',
                wordWrap: { width: textWrapW }
            });
            curY += lockHeader.height + 16;

            const lockNotice = scene.add.text(0, curY, Strings.get('scienceLockedHeadline'), {
                fontSize: '13px', fontFamily: 'Arial', color: '#cbd5e1',
                wordWrap: { width: textWrapW }, lineSpacing: 4
            });
            curY += lockNotice.height + 18;

            const reqTitle = scene.add.text(0, curY, Strings.get('scienceLockedHowTo'), {
                fontSize: '13px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold'
            });
            curY += reqTitle.height + 6;

            const reqBody = scene.add.text(0, curY, cardData.unlockHint, {
                fontSize: '13px', fontFamily: 'Arial', color: '#f8fafc',
                backgroundColor: '#1e293b', padding: { x: 10, y: 8 },
                wordWrap: { width: textWrapW - 20 }, lineSpacing: 4
            });
            curY += reqBody.height + 20;

            const studyTip = scene.add.text(0, curY, Strings.get('scienceLockedStudyTip'), {
                fontSize: '12px', fontFamily: 'Arial', color: '#fbbf24',
                wordWrap: { width: textWrapW }, lineSpacing: 4
            });
            curY += studyTip.height + 12;

            detailContent.add([lockHeader, lockNotice, reqTitle, reqBody, studyTip]);
        } else {
            const headerTitle = scene.add.text(0, curY, `${selectedCard.icon} ${cardData.title}`, {
                fontSize: '17px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
                wordWrap: { width: textWrapW }
            });
            curY += headerTitle.height + 6;

            const statusStrKey = isEarned
                ? 'scienceStatusEarned'
                : (selPrior ? 'scienceStatusPriorRun' : 'scienceStatusStudyOnly');
            const statusColor = isEarned ? '#86efac' : (selPrior ? '#7dd3fc' : '#fde68a');
            const statusBadge = scene.add.text(
                0, curY,
                Strings.get(statusStrKey, { hint: cardData.unlockHint }),
                {
                    fontSize: '11px', fontFamily: 'Arial',
                    color: statusColor, fontStyle: 'bold',
                    wordWrap: { width: textWrapW }
                }
            );
            curY += statusBadge.height + 12;
            detailContent.add([headerTitle, statusBadge]);

            const sections = [
                { key: 'scienceSecWhat', body: cardData.whatItDoes, color: '#7dd3fc' },
                { key: 'scienceSecHow', body: cardData.howItWorks, color: '#4ade80' },
                { key: 'scienceSecScale', body: cardData.scaleOfImpact, color: '#c4b5fd' },
                { key: 'scienceSecLimits', body: cardData.limitations, color: '#fbbf24' }
            ];

            sections.forEach(sec => {
                const secHead = scene.add.text(0, curY, Strings.get(sec.key), {
                    fontSize: '14px', fontFamily: 'Arial', color: sec.color, fontStyle: 'bold'
                });
                curY += secHead.height + 5;

                const secBody = scene.add.text(0, curY, sec.body, {
                    fontSize: '13px', fontFamily: 'Arial', color: '#f1f5f9',
                    wordWrap: { width: textWrapW }, lineSpacing: 5
                });
                curY += secBody.height + 14;
                detailContent.add([secHead, secBody]);
            });

            // 5. Evidence and Sources
            const srcHead = scene.add.text(0, curY, Strings.get('scienceSecSources'), {
                fontSize: '14px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold'
            });
            curY += srcHead.height + 6;
            detailContent.add(srcHead);

            (cardData.sources || []).forEach((src, idx) => {
                const citationLine = `${idx + 1}. ${src.title} — ${src.org}${src.year ? ` (${src.year})` : ''}`;
                const citeTxt = scene.add.text(0, curY, citationLine, {
                    fontSize: '12px', fontFamily: 'Arial', color: '#cbd5e1',
                    wordWrap: { width: textWrapW }, lineSpacing: 4
                });
                curY += citeTxt.height + 4;

                const linkTxt = scene.add.text(12, curY, `🔗 ${src.url}`, {
                    fontSize: '12px', fontFamily: 'Arial', color: '#38bdf8',
                    wordWrap: { width: textWrapW - 12 }
                });
                linkTxt.setInteractive({ useHandCursor: true });
                linkTxt.on('pointerover', () => linkTxt.setColor('#7dd3fc'));
                linkTxt.on('pointerout', () => linkTxt.setColor('#38bdf8'));
                linkTxt.on('pointerdown', (pointer) => {
                    if (pointer?.event) pointer.event.stopPropagation();
                    if (typeof window !== 'undefined' && typeof window.open === 'function') {
                        window.open(src.url, '_blank', 'noopener,noreferrer');
                    }
                });
                curY += linkTxt.height + 10;
                detailContent.add([citeTxt, linkTxt]);
            });
            curY += 28;
        }

        this.detailScrollMax = Math.max(0, Math.ceil(curY - viewH));
        this.detailScrollY = Math.max(0, Math.min(this.detailScrollY, this.detailScrollMax));
        detailContent.y = viewTop - this.detailScrollY;

        // Geometry mask clips scrollable detail content cleanly inside reader area
        if (typeof scene.make?.graphics === 'function') {
            const maskGfx = scene.make.graphics({ x: 0, y: 0, add: false });
            maskGfx.fillStyle(0xffffff);
            maskGfx.fillRect(detailLeft + 6, viewTop, detailW - 28, viewH);
            const mask = maskGfx.createGeometryMask();
            detailContent.setMask(mask);
            this._maskGraphics = maskGfx;
        }
        root.add(detailContent);

        // Right-edge interactive & draggable detail scrollbar
        const trackX = detailLeft + detailW - 12;
        const trackBg = scene.add.rectangle(trackX, viewTop + viewH / 2, 10, viewH, 0x1e293b, 1);
        trackBg.setInteractive({ useHandCursor: this.detailScrollMax > 0 });
        trackBg.on('pointerdown', (pointer) => {
            pointer?.event?.stopPropagation();
            if (this.detailScrollMax <= 0) return;
            const ratio = Math.max(0, Math.min(1, (pointer.y - viewTop) / viewH));
            this.detailScrollY = Math.round(ratio * this.detailScrollMax);
            detailContent.y = viewTop - this.detailScrollY;
            this._updateDetailThumb();
        });
        root.add(trackBg);
        if (this.detailScrollMax > 0) {
            const thumbH = Math.max(32, Math.round((viewH / (viewH + this.detailScrollMax)) * viewH));
            const thumb = scene.add.rectangle(trackX, viewTop + thumbH / 2, 10, thumbH, 0x38bdf8, 1);
            thumb.setInteractive({ useHandCursor: true, draggable: true });
            scene.input?.setDraggable?.(thumb);
            thumb.on('pointerover', () => thumb.setFillStyle(0x7dd3fc));
            thumb.on('pointerout', () => thumb.setFillStyle(0x38bdf8));
            thumb.on('pointerdown', p => p?.event?.stopPropagation());
            thumb.on('drag', (pointer, dragX, dragY) => {
                const minC = viewTop + thumbH / 2;
                const maxC = viewTop + viewH - thumbH / 2;
                const clampedY = Math.max(minC, Math.min(maxC, dragY));
                const span = Math.max(1, maxC - minC);
                this.detailScrollY = Math.round(((clampedY - minC) / span) * this.detailScrollMax);
                detailContent.y = viewTop - this.detailScrollY;
                thumb.y = clampedY;
            });
            this._detailThumb = thumb;
            this._detailTrackBounds = { top: viewTop, height: viewH, thumbH };
            this._updateDetailThumb();
            root.add(thumb);
        } else {
            this._detailThumb = null;
            this._detailTrackBounds = null;
        }

        // Detail reader bottom scroll controls & keyboard hint
        const detailFooterY = contentBottom - 16;
        const hintTxt = scene.add.text(detailLeft + 16, detailFooterY, Strings.get('scienceKeyboardHint'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1'
        }).setOrigin(0, 0.5);

        const scrollUpBtn = scene.add.text(detailLeft + detailW - 86, detailFooterY, '▲', {
            fontSize: '12px', fontFamily: 'Arial',
            color: this.detailScrollMax > 0 ? '#0f172a' : '#64748b',
            backgroundColor: this.detailScrollMax > 0 ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);
        if (this.detailScrollMax > 0) {
            scrollUpBtn.setInteractive({ useHandCursor: true });
            scrollUpBtn.on('pointerover', () => scrollUpBtn.setStyle({ backgroundColor: '#7dd3fc' }));
            scrollUpBtn.on('pointerout', () => scrollUpBtn.setStyle({ backgroundColor: '#38bdf8' }));
            scrollUpBtn.on('pointerdown', (p) => { p?.event?.stopPropagation(); this.scrollDetail(-90); });
        }

        const scrollDownBtn = scene.add.text(detailLeft + detailW - 44, detailFooterY, '▼', {
            fontSize: '12px', fontFamily: 'Arial',
            color: this.detailScrollMax > 0 ? '#0f172a' : '#64748b',
            backgroundColor: this.detailScrollMax > 0 ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);
        if (this.detailScrollMax > 0) {
            scrollDownBtn.setInteractive({ useHandCursor: true });
            scrollDownBtn.on('pointerover', () => scrollDownBtn.setStyle({ backgroundColor: '#7dd3fc' }));
            scrollDownBtn.on('pointerout', () => scrollDownBtn.setStyle({ backgroundColor: '#38bdf8' }));
            scrollDownBtn.on('pointerdown', (p) => { p?.event?.stopPropagation(); this.scrollDetail(90); });
        }

        root.add([hintTxt, scrollUpBtn, scrollDownBtn]);

        root.list.forEach(el => {
            if (el?.setScrollFactor) el.setScrollFactor(0);
            if (el) el.ignoreCull = true;
        });
    }

    applyLanguage() {
        if (this.toastActive && this._activeToastCardId && this._toastParts) {
            const card = ScienceCardSystem.getCardById(this._activeToastCardId);
            const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
            const content = card?.[lang] || card?.en;
            this._toastParts.heading.setText(Strings.get('scienceToastTitle'));
            if (content) this._toastParts.cardTitle.setText(`${card.icon} ${content.title}`);
            this._toastParts.openBtn.setText(Strings.get('scienceToastOpen'));
        }
        if (this.journalOpen) {
            this.renderJournal();
        }
    }
}
