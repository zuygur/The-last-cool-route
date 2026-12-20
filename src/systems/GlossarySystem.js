// GlossarySystem.js - Interactive bilingual Scientific Glossary UI with alphabetical list, search, draggable scrollbars, and Science Card links

class GlossarySystem {
    static getTerms() {
        return typeof GlossaryData !== 'undefined' && Array.isArray(GlossaryData)
            ? GlossaryData
            : [];
    }

    static getTermById(termId) {
        return GlossarySystem.getTerms().find(entry => entry.id === termId) || null;
    }

    static getSortedTerms(lang = 'en') {
        const locale = lang === 'tr' ? 'tr' : 'en';
        return [...GlossarySystem.getTerms()].sort((a, b) => {
            const nameA = (a[locale] || a.en)?.term || '';
            const nameB = (b[locale] || b.en)?.term || '';
            return nameA.localeCompare(nameB, locale === 'tr' ? 'tr-TR' : 'en-US', { sensitivity: 'base' });
        });
    }

    static filterTerms(lang = 'en', query = '') {
        const sorted = GlossarySystem.getSortedTerms(lang);
        const trimmed = String(query || '').trim();
        if (!trimmed) return sorted;
        const localeTag = lang === 'tr' ? 'tr-TR' : 'en-US';
        const needle = trimmed.toLocaleLowerCase(localeTag);
        return sorted.filter(entry => {
            const name = ((entry[lang] || entry.en)?.term || '').toLocaleLowerCase(localeTag);
            return name.includes(needle);
        });
    }

    static getValidRelatedCards(term, scienceCardSystem) {
        if (!term || !Array.isArray(term.relatedCards) || !term.relatedCards.length) return [];
        const cardGetter = typeof ScienceCardSystem !== 'undefined' && typeof ScienceCardSystem.getCardById === 'function'
            ? (id) => ScienceCardSystem.getCardById(id)
            : (id) => (typeof ScienceCardsData !== 'undefined' ? ScienceCardsData.find(c => c.id === id) || null : null);
        const seen = new Set();
        const cards = [];
        term.relatedCards.forEach(cardId => {
            if (typeof cardId !== 'string' || seen.has(cardId)) return;
            const card = cardGetter(cardId);
            if (!card) return;
            seen.add(cardId);
            cards.push({
                card,
                unlocked: scienceCardSystem?.isUnlocked ? scienceCardSystem.isUnlocked(cardId) : false,
                unlockedInRun: scienceCardSystem?.isUnlockedInRun ? scienceCardSystem.isUnlockedInRun(cardId) : false,
                studyMode: scienceCardSystem?.isStudyMode ? scienceCardSystem.isStudyMode() : false
            });
        });
        return cards;
    }

    constructor(scene, options = {}) {
        this.scene = scene;
        this.dataScene = options.dataScene || scene;
        this.scienceCardSystem = options.scienceCardSystem || scene?.scienceCardSystem || null;
        this.glossaryOpen = false;
        this.container = null;
        this.selectedTermId = GlossarySystem.getSortedTerms(Strings?.currentLang || 'en')[0]?.id || null;
        this.searchQuery = '';
        this.listScrollIndex = 0;
        this.detailScrollY = 0;
        this.detailScrollMax = 0;
        this._maskGraphics = null;
        this._detailContent = null;
        this._detailThumb = null;
        this._detailTrackBounds = null;
        this._listThumb = null;
        this._listTrackBounds = null;
        this._wheelHandler = null;
        this._keyHandler = null;
        this._resizeHandler = null;
        this._searchInput = null;
        this._searchBoxRect = null;
        this._listWheelAccum = 0;
        this._dragTarget = null;
        this._returnToJournal = false;
        this._returnJournalCardId = null;
    }

    isOpen() {
        return this.glossaryOpen === true;
    }

    isSearchFocused() {
        return typeof document !== 'undefined' &&
            this._searchInput &&
            document.activeElement === this._searchInput;
    }

    openGlossary(options = {}) {
        if (!this.scene?.add?.container) return;
        const {
            termId = null,
            searchQuery = null,
            returnToJournal = false,
            returnJournalCardId = null
        } = options;

        this._returnToJournal = !!returnToJournal;
        this._returnJournalCardId = returnJournalCardId || null;
        this.scene.hideTaskTooltip?.();
        if (this.scene.infoPanelBg?.visible) {
            this.scene.hideInfoPanel?.();
        }

        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        if (typeof searchQuery === 'string') {
            this.searchQuery = searchQuery;
        }
        const sorted = typeof searchQuery === 'string'
            ? GlossarySystem.filterTerms(lang, this.searchQuery)
            : GlossarySystem.getSortedTerms(lang);
        if (termId && GlossarySystem.getTermById(termId)) {
            this.selectedTermId = termId;
            if (typeof searchQuery !== 'string') {
                this.searchQuery = '';
            }
            const idx = sorted.findIndex(t => t.id === termId);
            if (idx >= 0) {
                this.listScrollIndex = Math.max(0, Math.min(idx, Math.max(0, sorted.length - 5)));
            }
        } else if (!this.selectedTermId || !GlossarySystem.getTermById(this.selectedTermId)) {
            this.selectedTermId = sorted[0]?.id || GlossarySystem.getSortedTerms(lang)[0]?.id || null;
        }
        this.detailScrollY = 0;
        this.glossaryOpen = true;
        this._attachInputListeners();
        this._ensureSearchInput();
        this.renderGlossary();
    }

    closeGlossary(options = {}) {
        const { suppressReturnToJournal = false } = options;
        const wasOpen = this.glossaryOpen;
        const shouldReturnJournal = !suppressReturnToJournal && this._returnToJournal;
        const returnCardId = this._returnJournalCardId;
        this._returnToJournal = false;
        this._returnJournalCardId = null;

        this.glossaryOpen = false;
        this._detachInputListeners();
        this._destroySearchInput();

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
        if (this.container) {
            this.container.destroy(true);
            this.container = null;
        }
        this._detailContent = null;
        this._detailThumb = null;
        this._listThumb = null;

        if (wasOpen && shouldReturnJournal && this.scienceCardSystem?.openJournal) {
            this.scienceCardSystem.openJournal(returnCardId);
        }
    }

    setSearchQuery(query) {
        const next = String(query || '');
        if (next === this.searchQuery) return;
        this.searchQuery = next;
        this.listScrollIndex = 0;
        this.detailScrollY = 0;
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const filtered = GlossarySystem.filterTerms(lang, this.searchQuery);
        if (filtered.length > 0 && !filtered.some(t => t.id === this.selectedTermId)) {
            this.selectedTermId = filtered[0].id;
        }
        if (this._searchInput && this._searchInput.value !== next) {
            this._searchInput.value = next;
        }
        if (this.glossaryOpen) {
            this.renderGlossary();
        }
    }

    clearSearch() {
        this.setSearchQuery('');
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const sorted = GlossarySystem.getSortedTerms(lang);
        if (this.selectedTermId) {
            const idx = sorted.findIndex(t => t.id === this.selectedTermId);
            if (idx >= 0) {
                this.listScrollIndex = Math.max(0, Math.min(idx, Math.max(0, sorted.length - 5)));
            }
        }
        if (this.glossaryOpen) {
            this.renderGlossary();
            this._searchInput?.focus?.();
        }
    }

    selectTerm(termId) {
        if (!GlossarySystem.getTermById(termId)) return;
        this.selectedTermId = termId;
        this.detailScrollY = 0;
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const filtered = GlossarySystem.filterTerms(lang, this.searchQuery);
        const idx = filtered.findIndex(t => t.id === termId);
        if (idx >= 0) {
            if (idx < this.listScrollIndex) {
                this.listScrollIndex = idx;
            } else if (idx >= this.listScrollIndex + 5) {
                this.listScrollIndex = idx - 4;
            }
        }
        if (this.glossaryOpen) {
            this.renderGlossary();
        }
    }

    selectAdjacentTerm(delta) {
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const filtered = GlossarySystem.filterTerms(lang, this.searchQuery);
        if (!filtered.length) return;
        const curIdx = Math.max(0, filtered.findIndex(t => t.id === this.selectedTermId));
        const nextIdx = Math.max(0, Math.min(filtered.length - 1, curIdx + delta));
        if (nextIdx === curIdx) return;
        this.selectTerm(filtered[nextIdx].id);
    }

    scrollTermList(delta) {
        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const filtered = GlossarySystem.filterTerms(lang, this.searchQuery);
        const maxIdx = Math.max(0, filtered.length - 5);
        const next = Math.max(0, Math.min(maxIdx, this.listScrollIndex + delta));
        if (next !== this.listScrollIndex) {
            this.listScrollIndex = next;
            if (this.glossaryOpen) this.renderGlossary();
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

    openRelatedScienceCard(cardId) {
        const card = typeof ScienceCardSystem !== 'undefined' ? ScienceCardSystem.getCardById(cardId) : null;
        if (!card || !this.scienceCardSystem?.openJournal) return;
        const returnTermId = this.selectedTermId;
        this.closeGlossary({ suppressReturnToJournal: true });
        this.scienceCardSystem.openJournal(card.id, {
            returnToGlossaryTermId: returnTermId
        });
    }

    openScienceJournal() {
        if (!this.scienceCardSystem?.openJournal) return;
        const returnTermId = this.selectedTermId;
        this.closeGlossary({ suppressReturnToJournal: true });
        this.scienceCardSystem.openJournal(null, {
            returnToGlossaryTermId: returnTermId
        });
    }

    toggleLanguageFromGlossary() {
        const nextLang = Strings.currentLang === 'en' ? 'tr' : 'en';
        Strings.setLang(nextLang);
        if (typeof this.scene.applyLanguage === 'function') {
            this.scene.applyLanguage();
        } else if (this.scene.scene?.key === 'MenuScene') {
            const gameScene = this.scene.scene.get('GameScene');
            if (this.scene.fromGame) {
                gameScene?.applyLanguage?.();
            }
            const savedQuery = this.searchQuery;
            const savedTermId = this.selectedTermId;
            const returnToJournal = this._returnToJournal;
            const returnJournalCardId = this._returnJournalCardId;
            this.closeGlossary({ suppressReturnToJournal: true });
            this.scene._isRestartingForLang = true;
            this.scene.scene.restart({
                fromGame: this.scene.fromGame,
                reopenGlossary: true,
                glossaryTermId: savedTermId,
                glossaryQuery: savedQuery,
                glossaryReturnToJournal: returnToJournal,
                glossaryReturnCardId: returnJournalCardId
            });
            return;
        }
        this._syncSearchInputLang();
        this.renderGlossary();
    }

    _ensureSearchInput() {
        if (typeof document === 'undefined' || !document.body) return;
        if (this._searchInput && document.body.contains(this._searchInput)) {
            this._syncSearchInputLang();
            this._positionSearchInput();
            return;
        }
        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 60;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.setAttribute('data-testid', 'glossary-search');
        input.style.position = 'fixed';
        input.style.zIndex = '9999';
        input.style.background = 'transparent';
        input.style.border = 'none';
        input.style.outline = 'none';
        input.style.color = '#f8fafc';
        input.style.fontFamily = 'Arial, sans-serif';
        input.style.fontSize = '13px';
        input.style.padding = '0 6px';
        input.style.margin = '0';
        input.style.boxSizing = 'border-box';
        input.value = this.searchQuery;

        input.addEventListener('input', () => {
            this.setSearchQuery(input.value);
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation?.();
                this.closeGlossary();
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                this.selectAdjacentTerm(1);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                this.selectAdjacentTerm(-1);
                return;
            }
            if (e.key === 'PageDown') {
                e.preventDefault();
                e.stopPropagation();
                this.scrollDetail(160);
                return;
            }
            if (e.key === 'PageUp') {
                e.preventDefault();
                e.stopPropagation();
                this.scrollDetail(-160);
                return;
            }
            // Prevent WASD/R/T/M Phaser key listeners from firing while typing search query
            e.stopPropagation();
        });

        document.body.appendChild(input);
        this._searchInput = input;
        this._syncSearchInputLang();
        this._positionSearchInput();
    }

    _syncSearchInputLang() {
        if (!this._searchInput) return;
        const placeholder = Strings.get('glossarySearchPlaceholder');
        this._searchInput.placeholder = placeholder;
        this._searchInput.setAttribute('aria-label', placeholder);
        if (this._searchInput.value !== this.searchQuery) {
            this._searchInput.value = this.searchQuery;
        }
    }

    _positionSearchInput() {
        if (!this._searchInput || !this._searchBoxRect) return;
        const canvas = this.scene?.sys?.game?.canvas ||
            (typeof document !== 'undefined' ? document.querySelector('#game-container canvas') : null);
        if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const scaleX = rect.width / 1280;
        const scaleY = rect.height / 720;
        const box = this._searchBoxRect;
        this._searchInput.style.left = `${Math.round(rect.left + box.x * scaleX)}px`;
        this._searchInput.style.top = `${Math.round(rect.top + box.y * scaleY)}px`;
        this._searchInput.style.width = `${Math.max(80, Math.round(box.w * scaleX))}px`;
        this._searchInput.style.height = `${Math.max(18, Math.round(box.h * scaleY))}px`;
        this._searchInput.style.fontSize = `${Math.max(11, Math.round(13 * Math.min(scaleX, scaleY)))}px`;
    }

    _destroySearchInput() {
        if (this._searchInput && this._searchInput.parentNode) {
            this._searchInput.parentNode.removeChild(this._searchInput);
        }
        this._searchInput = null;
    }

    _attachInputListeners() {
        this._detachInputListeners();
        const scene = this.scene;
        if (scene.input) {
            this._wheelHandler = (pointer, gameObjects, deltaX, deltaY) => {
                if (!this.glossaryOpen) return;
                if (pointer?.event) {
                    pointer.event.preventDefault?.();
                    pointer.event.stopPropagation?.();
                }
                const px = pointer?.x ?? 640;
                if (px < 490) {
                    this._listWheelAccum += deltaY;
                    while (this._listWheelAccum >= 32) {
                        this._listWheelAccum -= 32;
                        this.scrollTermList(1);
                    }
                    while (this._listWheelAccum <= -32) {
                        this._listWheelAccum += 32;
                        this.scrollTermList(-1);
                    }
                } else {
                    this.scrollDetail(deltaY > 0 ? 44 : -44);
                }
            };
            scene.input.on('wheel', this._wheelHandler);
        }
        if (scene.input?.keyboard) {
            this._keyHandler = (event) => {
                if (!this.glossaryOpen) return;
                if (this.isSearchFocused() && event?.key !== 'Escape') return;
                const code = event?.code || event?.key;
                if (code === 'Escape') {
                    if (event?.repeat) return;
                    if (this.scene?._suppressEscUntil && typeof performance !== 'undefined' && performance.now() < this.scene._suppressEscUntil) return;
                    event?.stopImmediatePropagation?.();
                    this.closeGlossary();
                    return;
                }
                if (code === 'ArrowDown' || code === 'KeyS') {
                    if (this.detailScrollMax > 0) {
                        this.scrollDetail(48);
                    } else {
                        this.selectAdjacentTerm(1);
                    }
                } else if (code === 'ArrowUp' || code === 'KeyW') {
                    if (this.detailScrollMax > 0 && this.detailScrollY > 0) {
                        this.scrollDetail(-48);
                    } else {
                        this.selectAdjacentTerm(-1);
                    }
                } else if (code === 'PageDown') {
                    this.scrollDetail(160);
                } else if (code === 'PageUp') {
                    this.scrollDetail(-160);
                } else if (code === 'BracketRight' || code === 'ArrowRight') {
                    this.selectAdjacentTerm(1);
                } else if (code === 'BracketLeft' || code === 'ArrowLeft') {
                    this.selectAdjacentTerm(-1);
                }
            };
            scene.input.keyboard.on('keydown', this._keyHandler);
        }
        if (scene.scale) {
            this._resizeHandler = () => this._positionSearchInput();
            scene.scale.on('resize', this._resizeHandler);
        }
        if (!this._shutdownBound && scene.events) {
            this._shutdownBound = true;
            scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
                this.closeGlossary({ suppressReturnToJournal: true });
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
        if (this._resizeHandler && scene?.scale) {
            scene.scale.off('resize', this._resizeHandler);
        }
        this._resizeHandler = null;
    }

    renderGlossary() {
        const scene = this.scene;
        if (!this.glossaryOpen || !scene?.add?.container) return;

        if (this._maskGraphics) {
            this._maskGraphics.destroy();
            this._maskGraphics = null;
        }
        if (this.container) {
            this.container.destroy(true);
            this.container = null;
        }

        const lang = Strings.currentLang === 'tr' ? 'tr' : 'en';
        const allSorted = GlossarySystem.getSortedTerms(lang);
        const filtered = GlossarySystem.filterTerms(lang, this.searchQuery);
        const totalCount = allSorted.length;

        const root = scene.add.container(0, 0);
        root.setScrollFactor(0);
        root.setDepth(12100);
        root.ignoreCull = true;
        this.container = root;

        const backdrop = scene.add.rectangle(640, 360, 1280, 720, 0x020617, 0.84);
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
        const titleText = scene.add.text(left + 18, top + 28, Strings.get('glossaryHeader', { count: totalCount }), {
            fontSize: '17px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        }).setOrigin(0, 0.5);

        const closeBtn = scene.add.text(left + modalW - 16, top + 28, Strings.get('closePanelX'), {
            fontSize: '13px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
            backgroundColor: '#be123c', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0.5);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#e11d48' }));
        closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#be123c' }));
        closeBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this.closeGlossary();
        });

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
            this.toggleLanguageFromGlossary();
        });

        const headerEls = [backdrop, panelBg, headerBg, titleText, closeBtn, langBtn];
        if (this.scienceCardSystem?.openJournal) {
            const journalBtnX = langBtn.x - langBtn.displayWidth - 10;
            const journalBtn = scene.add.text(journalBtnX, top + 28, Strings.get('scienceJournalBtn'), {
                fontSize: '12px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
                backgroundColor: '#38bdf8', padding: { x: 10, y: 6 }
            }).setOrigin(1, 0.5);
            journalBtn.setInteractive({ useHandCursor: true });
            journalBtn.on('pointerover', () => journalBtn.setStyle({ backgroundColor: '#0ea5e9' }));
            journalBtn.on('pointerout', () => journalBtn.setStyle({ backgroundColor: '#38bdf8' }));
            journalBtn.on('pointerdown', (pointer) => {
                if (pointer?.event) pointer.event.stopPropagation();
                this.openScienceJournal();
            });
            headerEls.push(journalBtn);
        }
        root.add(headerEls);

        const contentTop = top + 64;
        const contentBottom = top + modalH - 14;
        const contentH = contentBottom - contentTop;

        // --- Left Column: Search + Alphabetical Scrollable Term List ---
        const listLeft = left + 16;
        const listW = 312;
        const listBg = scene.add.rectangle(listLeft + listW / 2, contentTop + contentH / 2, listW, contentH, 0x0b1220, 0.95);
        listBg.setStrokeStyle(1, 0x334155);
        root.add(listBg);

        // Search Bar Box
        const searchBoxX = listLeft + 10;
        const searchBoxY = contentTop + 10;
        const searchBoxW = listW - 20;
        const searchBoxH = 34;
        const searchBg = scene.add.rectangle(searchBoxX + searchBoxW / 2, searchBoxY + searchBoxH / 2, searchBoxW, searchBoxH, 0x1e293b, 1);
        searchBg.setStrokeStyle(1, 0x38bdf8);
        searchBg.setInteractive({ useHandCursor: true });
        searchBg.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this._searchInput?.focus?.();
        });
        const searchIcon = scene.add.text(searchBoxX + 8, searchBoxY + searchBoxH / 2, '🔍', {
            fontSize: '13px', fontFamily: 'Arial'
        }).setOrigin(0, 0.5);

        const clearReserve = this.searchQuery.length > 0 ? 28 : 8;
        this._searchBoxRect = {
            x: searchBoxX + 28,
            y: searchBoxY + 3,
            w: searchBoxW - 28 - clearReserve,
            h: searchBoxH - 6
        };
        this._positionSearchInput();

        root.add([searchBg, searchIcon]);
        if (!this._searchInput) {
            const fallbackPlaceholder = scene.add.text(
                searchBoxX + 32,
                searchBoxY + searchBoxH / 2,
                this.searchQuery || Strings.get('glossarySearchPlaceholder'),
                { fontSize: '12px', fontFamily: 'Arial', color: this.searchQuery ? '#f8fafc' : '#94a3b8' }
            ).setOrigin(0, 0.5);
            root.add(fallbackPlaceholder);
        }

        if (this.searchQuery.length > 0) {
            const clearSearchBtn = scene.add.text(searchBoxX + searchBoxW - 14, searchBoxY + searchBoxH / 2, '✕', {
                fontSize: '12px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
                backgroundColor: '#334155', padding: { x: 5, y: 2 }
            }).setOrigin(0.5);
            clearSearchBtn.setInteractive({ useHandCursor: true });
            clearSearchBtn.on('pointerdown', (pointer) => {
                if (pointer?.event) pointer.event.stopPropagation();
                this.clearSearch();
            });
            root.add(clearSearchBtn);
        }

        const visibleRows = 5;
        const listBodyTop = searchBoxY + searchBoxH + 10;
        const listFooterH = 34;
        const listBodyH = (contentBottom - listFooterH - 6) - listBodyTop;
        const rowH = Math.floor(listBodyH / visibleRows);
        const maxListIdx = Math.max(0, filtered.length - visibleRows);
        const startIdx = Math.max(0, Math.min(this.listScrollIndex, maxListIdx));
        this.listScrollIndex = startIdx;

        // Left-column scrollbar track & draggable thumb
        const listTrackX = listLeft + listW - 10;
        const listTrackBg = scene.add.rectangle(listTrackX, listBodyTop + listBodyH / 2, 8, listBodyH, 0x1e293b, 1);
        listTrackBg.setInteractive({ useHandCursor: maxListIdx > 0 });
        listTrackBg.on('pointerdown', (pointer) => {
            pointer?.event?.stopPropagation();
            if (maxListIdx <= 0) return;
            const ratio = Math.max(0, Math.min(1, (pointer.y - listBodyTop) / listBodyH));
            this.listScrollIndex = Math.round(ratio * maxListIdx);
            this.renderGlossary();
        });
        root.add(listTrackBg);

        if (maxListIdx > 0) {
            const listThumbH = Math.max(30, Math.round((visibleRows / filtered.length) * listBodyH));
            const listThumb = scene.add.rectangle(listTrackX, listBodyTop + listThumbH / 2, 8, listThumbH, 0x38bdf8, 1);
            listThumb.setInteractive({ useHandCursor: true, draggable: true });
            scene.input?.setDraggable?.(listThumb);
            listThumb.on('pointerover', () => listThumb.setFillStyle(0x7dd3fc));
            listThumb.on('pointerout', () => listThumb.setFillStyle(0x38bdf8));
            listThumb.on('pointerdown', p => p?.event?.stopPropagation());
            listThumb.on('drag', (pointer, dragX, dragY) => {
                const minC = listBodyTop + listThumbH / 2;
                const maxC = listBodyTop + listBodyH - listThumbH / 2;
                const clampedY = Math.max(minC, Math.min(maxC, dragY));
                const span = Math.max(1, maxC - minC);
                const nextIdx = Math.round(((clampedY - minC) / span) * maxListIdx);
                if (nextIdx !== this.listScrollIndex) {
                    this.listScrollIndex = nextIdx;
                    this.renderGlossary();
                } else {
                    listThumb.y = clampedY;
                }
            });
            this._listThumb = listThumb;
            this._listTrackBounds = { top: listBodyTop, height: listBodyH, thumbH: listThumbH };
            this._updateListThumb(maxListIdx);
            root.add(listThumb);
        } else {
            this._listThumb = null;
            this._listTrackBounds = null;
        }

        if (filtered.length === 0) {
            const emptyTitle = scene.add.text(listLeft + (listW - 18) / 2, listBodyTop + 70, Strings.get('glossaryEmptyTitle'), {
                fontSize: '14px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold', align: 'center',
                wordWrap: { width: listW - 44 }
            }).setOrigin(0.5);
            const emptyBody = scene.add.text(listLeft + (listW - 18) / 2, listBodyTop + 118, Strings.get('glossaryEmptyBody', { query: this.searchQuery }), {
                fontSize: '12px', fontFamily: 'Arial', color: '#94a3b8', align: 'center',
                wordWrap: { width: listW - 44 }, lineSpacing: 4
            }).setOrigin(0.5);
            const resetBtn = scene.add.text(listLeft + (listW - 18) / 2, listBodyTop + 178, Strings.get('glossaryClearSearchBtn'), {
                fontSize: '12px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
                backgroundColor: '#38bdf8', padding: { x: 14, y: 7 }
            }).setOrigin(0.5);
            resetBtn.setInteractive({ useHandCursor: true });
            resetBtn.on('pointerdown', (pointer) => {
                if (pointer?.event) pointer.event.stopPropagation();
                this.clearSearch();
            });
            root.add([emptyTitle, emptyBody, resetBtn]);
        } else {
            const cardW = listW - 30;
            for (let i = 0; i < visibleRows; i += 1) {
                const idx = startIdx + i;
                if (idx >= filtered.length) break;
                const entry = filtered[idx];
                const entryText = entry[lang] || entry.en;
                const isSelected = entry.id === this.selectedTermId;
                const rowY = listBodyTop + i * rowH + rowH / 2;
                const related = GlossarySystem.getValidRelatedCards(entry, this.scienceCardSystem);

                const rowBg = scene.add.rectangle(listLeft + 10 + cardW / 2, rowY, cardW, rowH - 8, isSelected ? 0x1e3a5f : 0x172538, 1);
                rowBg.setStrokeStyle(isSelected ? 2 : 1, isSelected ? 0x38bdf8 : 0x334155);
                rowBg.setInteractive({ useHandCursor: true });
                rowBg.on('pointerdown', (pointer) => {
                    if (pointer?.event) pointer.event.stopPropagation();
                    this.selectTerm(entry.id);
                });

                const termLabel = scene.add.text(listLeft + 20, rowY, `${entry.icon} ${entryText.term}`, {
                    fontSize: '13px', fontFamily: 'Arial',
                    color: isSelected ? '#ffffff' : '#e2e8f0',
                    fontStyle: isSelected ? 'bold' : 'normal',
                    wordWrap: { width: cardW - (related.length > 0 ? 44 : 20) }
                }).setOrigin(0, 0.5);

                root.add([rowBg, termLabel]);
                if (related.length > 0) {
                    const cardBadge = scene.add.text(listLeft + 10 + cardW - 10, rowY, `🔬${related.length}`, {
                        fontSize: '10px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
                    }).setOrigin(1, 0.5);
                    root.add(cardBadge);
                }
            }
        }

        // Left list footer buttons & count
        const listFooterY = contentBottom - 18;
        const canUp = startIdx > 0;
        const canDown = startIdx + visibleRows < filtered.length;
        const listUpBtn = scene.add.text(listLeft + 14, listFooterY, '▲', {
            fontSize: '12px', fontFamily: 'Arial',
            color: canUp ? '#0f172a' : '#64748b',
            backgroundColor: canUp ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 4 }
        }).setOrigin(0, 0.5);
        if (canUp) {
            listUpBtn.setInteractive({ useHandCursor: true });
            listUpBtn.on('pointerdown', p => { p?.event?.stopPropagation(); this.scrollTermList(-1); });
        }

        const rangeLabel = filtered.length === 0
            ? '0 / 0'
            : Strings.get('scienceListRange', {
                start: startIdx + 1,
                end: Math.min(filtered.length, startIdx + visibleRows),
                total: filtered.length
            });
        const listRangeTxt = scene.add.text(listLeft + listW / 2, listFooterY, rangeLabel, {
            fontSize: '12px', fontFamily: 'Arial', color: '#cbd5e1'
        }).setOrigin(0.5);

        const listDownBtn = scene.add.text(listLeft + listW - 14, listFooterY, '▼', {
            fontSize: '12px', fontFamily: 'Arial',
            color: canDown ? '#0f172a' : '#64748b',
            backgroundColor: canDown ? '#38bdf8' : '#1e293b',
            padding: { x: 10, y: 4 }
        }).setOrigin(1, 0.5);
        if (canDown) {
            listDownBtn.setInteractive({ useHandCursor: true });
            listDownBtn.on('pointerdown', p => { p?.event?.stopPropagation(); this.scrollTermList(1); });
        }
        root.add([listUpBtn, listRangeTxt, listDownBtn]);

        // --- Right Column: Masked Scrollable Term Detail Reader ---
        const detailLeft = listLeft + listW + 14;
        const detailW = (left + modalW - 16) - detailLeft;
        const detailBg = scene.add.rectangle(detailLeft + detailW / 2, contentTop + contentH / 2, detailW, contentH, 0x0b1220, 0.95);
        detailBg.setStrokeStyle(1, 0x334155);
        root.add(detailBg);

        // Top toolbar inside reader (provides explicit "← All Terms" control)
        const readerTopBarH = 34;
        const backToListBtn = scene.add.text(detailLeft + 14, contentTop + 17, Strings.get('glossaryBackToList'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#e2e8f0', fontStyle: 'bold',
            backgroundColor: '#1e293b', padding: { x: 10, y: 4 }
        }).setOrigin(0, 0.5);
        backToListBtn.setInteractive({ useHandCursor: true });
        backToListBtn.on('pointerover', () => backToListBtn.setStyle({ backgroundColor: '#334155' }));
        backToListBtn.on('pointerout', () => backToListBtn.setStyle({ backgroundColor: '#1e293b' }));
        backToListBtn.on('pointerdown', (pointer) => {
            if (pointer?.event) pointer.event.stopPropagation();
            this.clearSearch();
        });
        const topDivider = scene.add.rectangle(detailLeft + detailW / 2, contentTop + readerTopBarH, detailW - 20, 1, 0x1e293b, 1);
        root.add([backToListBtn, topDivider]);

        const viewTop = contentTop + readerTopBarH + 8;
        const viewH = (contentBottom - 40) - viewTop;
        const textWrapW = detailW - 48;

        const detailContent = scene.add.container(detailLeft + 16, viewTop);
        this._detailBaseY = viewTop;
        this._detailContent = detailContent;

        const activeTerm = (filtered.length > 0 && filtered.find(t => t.id === this.selectedTermId)) ||
            (filtered[0] || null);

        let curY = 4;
        if (!activeTerm) {
            const noTermHead = scene.add.text(0, curY, Strings.get('glossaryEmptyTitle'), {
                fontSize: '17px', fontFamily: 'Arial', color: '#94a3b8', fontStyle: 'bold',
                wordWrap: { width: textWrapW }
            });
            curY += noTermHead.height + 12;
            const noTermBody = scene.add.text(0, curY, Strings.get('glossaryEmptyDetail'), {
                fontSize: '13px', fontFamily: 'Arial', color: '#cbd5e1',
                wordWrap: { width: textWrapW }, lineSpacing: 4
            });
            curY += noTermBody.height + 12;
            detailContent.add([noTermHead, noTermBody]);
        } else {
            const tData = activeTerm[lang] || activeTerm.en;
            const headerTitle = scene.add.text(0, curY, `${activeTerm.icon} ${tData.term}`, {
                fontSize: '18px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
                wordWrap: { width: textWrapW }
            });
            curY += headerTitle.height + 12;
            detailContent.add(headerTitle);

            const sections = [
                { key: 'glossarySecDefinition', body: tData.definition, color: '#7dd3fc' },
                { key: 'glossarySecSimple', body: tData.simpleExplanation, color: '#4ade80' },
                { key: 'glossarySecExample', body: tData.urbanExample, color: '#c4b5fd' },
                { key: 'glossarySecGame', body: tData.gameRelevance, color: '#fbbf24' }
            ];

            sections.forEach(sec => {
                if (!sec.body) return;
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

            // Related Science Cards (only rendered when matching cards actually exist)
            const validCards = GlossarySystem.getValidRelatedCards(activeTerm, this.scienceCardSystem);
            if (validCards.length > 0 && this.scienceCardSystem?.openJournal) {
                const relHead = scene.add.text(0, curY, Strings.get('glossarySecRelatedCards'), {
                    fontSize: '13px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold'
                });
                curY += relHead.height + 6;
                detailContent.add(relHead);

                validCards.forEach(({ card, unlocked, studyMode }) => {
                    const cardLoc = card[lang] || card.en;
                    const lockIcon = unlocked ? '✓' : (studyMode ? '📖' : '🔒');
                    const btnLabel = `🔬 ${cardLoc.title}  (${lockIcon})  →`;
                    const cardBtn = scene.add.text(0, curY, btnLabel, {
                        fontSize: '12px', fontFamily: 'Arial', color: '#e0f2fe', fontStyle: 'bold',
                        backgroundColor: '#1e3a5f', padding: { x: 10, y: 6 },
                        wordWrap: { width: textWrapW - 10 }
                    });
                    cardBtn.setInteractive({ useHandCursor: true });
                    cardBtn.on('pointerover', () => cardBtn.setStyle({ backgroundColor: '#0284c7', color: '#ffffff' }));
                    cardBtn.on('pointerout', () => cardBtn.setStyle({ backgroundColor: '#1e3a5f', color: '#e0f2fe' }));
                    cardBtn.on('pointerdown', (pointer) => {
                        if (pointer?.event) pointer.event.stopPropagation();
                        this.openRelatedScienceCard(card.id);
                    });
                    curY += cardBtn.height + 8;
                    detailContent.add(cardBtn);
                });
                curY += 6;
            }

            // Sources
            if (Array.isArray(tData.sources) && tData.sources.length > 0) {
                const srcHead = scene.add.text(0, curY, Strings.get('scienceSecSources'), {
                    fontSize: '14px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold'
                });
                curY += srcHead.height + 6;
                detailContent.add(srcHead);

                tData.sources.forEach((src, idx) => {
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
            }
            curY += 28;
        }

        this.detailScrollMax = Math.max(0, Math.ceil(curY - viewH));
        this.detailScrollY = Math.max(0, Math.min(this.detailScrollY, this.detailScrollMax));
        detailContent.y = viewTop - this.detailScrollY;

        if (typeof scene.make?.graphics === 'function') {
            const maskGfx = scene.make.graphics({ x: 0, y: 0, add: false });
            maskGfx.fillStyle(0xffffff);
            maskGfx.fillRect(detailLeft + 6, viewTop, detailW - 28, viewH);
            const mask = maskGfx.createGeometryMask();
            detailContent.setMask(mask);
            this._maskGraphics = maskGfx;
        }
        root.add(detailContent);

        // Right-edge draggable detail scrollbar
        const trackX = detailLeft + detailW - 12;
        const trackBg = scene.add.rectangle(trackX, viewTop + viewH / 2, 8, viewH, 0x1e293b, 1);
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
            const thumb = scene.add.rectangle(trackX, viewTop + thumbH / 2, 8, thumbH, 0x38bdf8, 1);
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

        const detailFooterY = contentBottom - 16;
        const hintTxt = scene.add.text(detailLeft + 16, detailFooterY, Strings.get('glossaryKeyboardHint'), {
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
            scrollUpBtn.on('pointerdown', p => { p?.event?.stopPropagation(); this.scrollDetail(-90); });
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
            scrollDownBtn.on('pointerdown', p => { p?.event?.stopPropagation(); this.scrollDetail(90); });
        }

        root.add([hintTxt, scrollUpBtn, scrollDownBtn]);
        root.list.forEach(el => {
            if (el?.setScrollFactor) el.setScrollFactor(0);
            if (el) el.ignoreCull = true;
        });
    }

    applyLanguage() {
        if (this.glossaryOpen) {
            this._syncSearchInputLang();
            this.renderGlossary();
        }
    }
}
