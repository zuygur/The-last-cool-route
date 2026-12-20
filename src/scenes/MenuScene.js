// MenuScene.js - Main menu (initial title screen vs in-game menu)

class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    init(data) {
        this.fromGame = data?.fromGame || false;
        this.reopenLanguageModal = data?.reopenLanguageModal || false;
        this.reopenScienceJournal = data?.reopenScienceJournal || false;
        this.scienceCardId = data?.scienceCardId || null;
        this.returnToGlossaryTermId = data?.returnToGlossaryTermId || null;
        this.reopenGlossary = data?.reopenGlossary || false;
        this.glossaryTermId = data?.glossaryTermId || null;
        this.glossaryQuery = data?.glossaryQuery || '';
        this.glossaryReturnToJournal = data?.glossaryReturnToJournal || false;
        this.glossaryReturnCardId = data?.glossaryReturnCardId || null;
        this._isRestartingForLang = false;
    }

    create() {
        const activeRunScene = this.fromGame ? this.scene.get('GameScene') : null;
        this.scienceCardSystem = typeof ScienceCardSystem !== 'undefined'
            ? new ScienceCardSystem(this, { dataScene: activeRunScene })
            : null;
        this.glossarySystem = typeof GlossarySystem !== 'undefined'
            ? new GlossarySystem(this, { dataScene: activeRunScene, scienceCardSystem: this.scienceCardSystem })
            : null;
        this.scienceCardSystem?.setGlossarySystem?.(this.glossarySystem);
        this.modalContainer = null;

        if (this._onMenuShutdown) {
            this.events.off(Phaser.Scenes.Events.SHUTDOWN, this._onMenuShutdown);
        }
        this._onMenuShutdown = () => {
            if (this._onEscKeyDown && this.input?.keyboard) {
                this.input.keyboard.off('keydown-ESC', this._onEscKeyDown, this);
            }
            this._onEscKeyDown = null;
            if (this.modalContainer) {
                this.modalContainer.destroy();
                this.modalContainer = null;
            }
            if (!this._isRestartingForLang && this.fromGame && this.scene.isPaused('GameScene')) {
                this.scene.resume('GameScene');
            }
        };
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this._onMenuShutdown);

        // Unified single-layer ESC handler for both Title Screen and In-Game Menu
        if (this.input?.keyboard) {
            if (this._onEscKeyDown) {
                this.input.keyboard.off('keydown-ESC', this._onEscKeyDown, this);
            }
            this._onEscKeyDown = (event) => {
                if (event?.repeat) return;
                if (!this.scene.isActive('MenuScene')) return;
                if (this._suppressEscUntil && typeof performance !== 'undefined' && performance.now() < this._suppressEscUntil) return;
                if (this.modalContainer) {
                    this.modalContainer.destroy();
                    this.modalContainer = null;
                    if (typeof performance !== 'undefined') {
                        this._suppressEscUntil = performance.now() + 180;
                    }
                    return;
                }
                if (this.glossarySystem?.isOpen()) {
                    this.glossarySystem.closeGlossary();
                    return;
                }
                if (this.scienceCardSystem?.isJournalOpen()) {
                    this.scienceCardSystem.closeJournal();
                    return;
                }
                if (this.fromGame) {
                    this.scene.stop();
                }
            };
            this.input.keyboard.on('keydown-ESC', this._onEscKeyDown, this);
        }

        if (this.fromGame) {
            // --- IN-GAME MENU (Accessed via top-right Menu button during gameplay) ---
            if (this.scene.isActive('GameScene') && !this.scene.isPaused('GameScene')) {
                this.scene.pause('GameScene');
            }

            // Semi-transparent overlay with high depth so it sits above everything
            const overlay = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.75);
            overlay.setDepth(2000);
            overlay.setScrollFactor(0);
            overlay.setInteractive();
            overlay.on('pointerdown', (pointer) => {
                if (pointer && pointer.event) pointer.event.stopPropagation();
            });

            const panel = this.add.rectangle(640, 360, 480, 628, 0x0f172a, 0.98);
            panel.setDepth(2001);
            panel.setScrollFactor(0);
            panel.setStrokeStyle(2, 0x38bdf8);

            this.add.text(640, 90, Strings.get('gameMenuTitle'), {
                fontSize: '25px',
                fontFamily: 'Arial',
                color: '#38bdf8',
                fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(2002).setScrollFactor(0);

            let startY = 140;
            const spacing = 44;

            this.createInGameButton(640, startY, Strings.get('resume'), () => {
                this.scene.stop();
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('scienceJournalBtn'), () => {
                this.scienceCardSystem?.openJournal();
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('glossaryBtn'), () => {
                this.glossarySystem?.openGlossary();
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('settings'), () => {
                this.showPlaceholderModal(Strings.get('settings'), Strings.get('settingsBody'));
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('languageMenu'), () => this.showLanguageModal());
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('replayTutorial'), () => {
                const gameScene = this.scene.get('GameScene');
                this.scene.stop();
                if (gameScene && !gameScene.gameData?.gameEnded) {
                    gameScene.startTutorial({ isReplay: true, startStep: 0 });
                }
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('helpControls'), () => {
                this.showPlaceholderModal(Strings.get('helpControls'), Strings.get('helpControlsBody'));
            });
            startY += spacing;

            this.createInGameButton(640, startY, Strings.get('saveGame'), () => {
                const gameScene = this.scene.get('GameScene');
                const saved = gameScene?.saveGame(true);
                this.showPlaceholderModal(
                    Strings.get('saveGame'),
                    saved ? Strings.get('saveSuccessModal') : Strings.get('saveFailModal')
                );
            });
            startY += spacing + 12;

            const closeBtn = this.add.text(640, startY, Strings.get('closeMenu'), {
                fontSize: '15px',
                fontFamily: 'Arial',
                color: '#ffffff',
                fontStyle: 'bold',
                backgroundColor: '#be123c',
                padding: { x: 22, y: 9 }
            }).setOrigin(0.5).setDepth(2002).setScrollFactor(0);
            closeBtn.setInteractive({ useHandCursor: true });
            closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#e11d48' }));
            closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#be123c' }));
            closeBtn.on('pointerdown', (pointer) => {
                if (pointer && pointer.event) pointer.event.stopPropagation();
                this.scene.stop();
            });

            if (this.reopenGlossary) {
                this.glossarySystem?.openGlossary({
                    termId: this.glossaryTermId,
                    searchQuery: this.glossaryQuery,
                    returnToJournal: this.glossaryReturnToJournal,
                    returnJournalCardId: this.glossaryReturnCardId
                });
            } else if (this.reopenScienceJournal) {
                this.scienceCardSystem?.openJournal(this.scienceCardId, {
                    returnToGlossaryTermId: this.returnToGlossaryTermId
                });
            } else if (this.reopenLanguageModal) {
                this.showLanguageModal();
            }
        } else {
            // --- INITIAL TITLE SCREEN ---
            this.add.rectangle(640, 360, 1280, 720, 0x1a0a00);

            const title = this.add.text(640, 180, Strings.get('titleMain'), {
                fontSize: '96px',
                fontFamily: 'Arial',
                color: '#ff6b6b',
                fontStyle: 'bold'
            });
            title.setOrigin(0.5, 0.5);

            const subtitle = this.add.text(640, 266, Strings.get('titleSub'), {
                fontSize: '32px',
                fontFamily: 'Arial',
                color: '#ffffff'
            });
            subtitle.setOrigin(0.5, 0.5);

            this.tutorialToggleOn = typeof SaveSystem !== 'undefined' && typeof SaveSystem.getEffectiveTutorialPref === 'function'
                ? SaveSystem.getEffectiveTutorialPref()
                : true;

            this.createButton(640, 326, Strings.get('startGame'), () => {
                this.scene.start('GameScene', {
                    loadSaved: false,
                    forceTutorial: this.tutorialToggleOn
                });
            });

            const hasValidSave = typeof GameScene !== 'undefined' && typeof GameScene.hasValidSavedGame === 'function'
                ? GameScene.hasValidSavedGame()
                : false;

            if (hasValidSave) {
                this.createButton(640, 380, Strings.get('continue'), () => {
                    this.scene.start('GameScene', { loadSaved: true });
                });
            } else {
                const disabledContinue = this.add.text(640, 380, Strings.get('continue'), {
                    fontSize: '18px',
                    fontFamily: 'Arial',
                    color: '#64748b',
                    backgroundColor: '#1e293b',
                    padding: { x: 28, y: 10 }
                }).setOrigin(0.5, 0.5);
                disabledContinue.setAlpha(0.7);
                this.add.text(640, 412, Strings.get('noSavedGame'), {
                    fontSize: '12px',
                    fontFamily: 'Arial',
                    color: '#94a3b8'
                }).setOrigin(0.5, 0.5);
            }

            const getToggleStyle = (enabled) => ({
                color: enabled ? '#86efac' : '#cbd5e1',
                backgroundColor: enabled ? '#14532d' : '#1e293b'
            });
            const tutorialToggleBtn = this.add.text(
                640,
                448,
                Strings.get(this.tutorialToggleOn ? 'titleTutorialOn' : 'titleTutorialOff'),
                {
                    fontSize: '16px',
                    fontFamily: 'Arial',
                    ...getToggleStyle(this.tutorialToggleOn),
                    padding: { x: 22, y: 8 }
                }
            ).setOrigin(0.5, 0.5);
            tutorialToggleBtn.setInteractive({ useHandCursor: true });
            tutorialToggleBtn.on('pointerover', () => {
                tutorialToggleBtn.setStyle({
                    backgroundColor: this.tutorialToggleOn ? '#166534' : '#334155'
                });
            });
            tutorialToggleBtn.on('pointerout', () => {
                tutorialToggleBtn.setStyle(getToggleStyle(this.tutorialToggleOn));
            });
            tutorialToggleBtn.on('pointerdown', (pointer) => {
                if (pointer && pointer.event) pointer.event.stopPropagation();
                this.tutorialToggleOn = !this.tutorialToggleOn;
                if (typeof SaveSystem !== 'undefined' && typeof SaveSystem.saveTutorialPrefToStorage === 'function') {
                    SaveSystem.saveTutorialPrefToStorage(this.tutorialToggleOn);
                }
                tutorialToggleBtn.setText(Strings.get(this.tutorialToggleOn ? 'titleTutorialOn' : 'titleTutorialOff'));
                tutorialToggleBtn.setStyle(getToggleStyle(this.tutorialToggleOn));
            });
            this.tutorialToggleBtn = tutorialToggleBtn;

            this.createButton(640, 500, Strings.get('scienceJournalBtn'), () => {
                this.scienceCardSystem?.openJournal();
            });

            this.createButton(640, 554, Strings.get('glossaryBtn'), () => {
                this.glossarySystem?.openGlossary();
            });

            this.createButton(640, 608, `🌐 ${Strings.get('languageMenu')}`, () => {
                this.showLanguageModal();
            });

            // Credits
            this.add.text(640, 668, Strings.get('titleCredits'), {
                fontSize: '14px',
                fontFamily: 'Arial',
                color: '#94a3b8'
            }).setOrigin(0.5, 0.5);

            this.createHeatWaves();

            if (this.reopenGlossary) {
                this.glossarySystem?.openGlossary({
                    termId: this.glossaryTermId,
                    searchQuery: this.glossaryQuery,
                    returnToJournal: this.glossaryReturnToJournal,
                    returnJournalCardId: this.glossaryReturnCardId
                });
            } else if (this.reopenScienceJournal) {
                this.scienceCardSystem?.openJournal(this.scienceCardId, {
                    returnToGlossaryTermId: this.returnToGlossaryTermId
                });
            } else if (this.reopenLanguageModal) {
                this.showLanguageModal();
            }
        }
    }

    createButton(x, y, text, callback) {
        const btn = this.add.text(x, y, text, {
            fontSize: '18px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#334155',
            padding: { x: 28, y: 10 }
        });
        btn.setOrigin(0.5, 0.5);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => {
            btn.setStyle({ backgroundColor: '#0284c7' });
        });

        btn.on('pointerout', () => {
            btn.setStyle({ backgroundColor: '#334155' });
        });

        btn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            callback();
        });

        return btn;
    }

    createInGameButton(x, y, text, callback) {
        const btn = this.add.text(x, y, text, {
            fontSize: '18px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#1e293b',
            padding: { x: 32, y: 10 }
        });
        btn.setOrigin(0.5, 0.5);
        btn.setDepth(2002);
        btn.setScrollFactor(0);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => {
            btn.setStyle({ backgroundColor: '#0284c7' });
        });

        btn.on('pointerout', () => {
            btn.setStyle({ backgroundColor: '#1e293b' });
        });

        btn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            callback();
        });

        return btn;
    }

    showPlaceholderModal(titleText, contentText) {
        if (this.modalContainer) this.modalContainer.destroy();

        const container = this.add.container(640, 360);
        container.setDepth(3000);
        container.setScrollFactor(0);

        const overlay = this.add.rectangle(0, 0, 1280, 720, 0x000000, 0.75);
        overlay.setInteractive();
        overlay.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
        });

        const content = this.add.text(0, 0, contentText, {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#f8fafc',
            align: 'left',
            lineSpacing: 5,
            wordWrap: { width: 492 }
        }).setOrigin(0.5, 0);

        const bodyH = Math.ceil(content.height || 140);
        const boxW = 556;
        const boxH = Math.max(320, Math.min(540, bodyH + 156));
        const topY = -boxH / 2;

        const box = this.add.rectangle(0, 0, boxW, boxH, 0x0f172a, 0.97);
        box.setStrokeStyle(2, 0x38bdf8);

        const title = this.add.text(0, topY + 34, titleText, {
            fontSize: '21px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            fontStyle: 'bold',
            wordWrap: { width: boxW - 48 },
            align: 'center'
        }).setOrigin(0.5);

        const divider = this.add.rectangle(0, topY + 62, boxW - 48, 1, 0x334155, 0.9);
        content.setPosition(0, topY + 78);

        const closeBtn = this.add.text(0, boxH / 2 - 36, Strings.get('closeBtn'), {
            fontSize: '15px',
            fontFamily: 'Arial',
            color: '#0f172a',
            fontStyle: 'bold',
            backgroundColor: '#38bdf8',
            padding: { x: 24, y: 8 }
        }).setOrigin(0.5);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#7dd3fc' }));
        closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#38bdf8' }));
        closeBtn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            container.destroy();
            if (this.modalContainer === container) this.modalContainer = null;
        });

        container.add([overlay, box, title, divider, content, closeBtn]);
        this.modalContainer = container;
    }

    switchLanguage(lang) {
        if (lang !== 'en' && lang !== 'tr') return;
        if (Strings.currentLang === lang) return;
        Strings.setLang(lang);
        if (this.fromGame) {
            const gameScene = this.scene.get('GameScene');
            gameScene?.applyLanguage?.();
        }
        this._isRestartingForLang = true;
        this.scene.restart({ fromGame: this.fromGame, reopenLanguageModal: true });
    }

    showLanguageModal() {
        if (this.modalContainer) this.modalContainer.destroy();

        const isEn = Strings.currentLang === 'en';
        const container = this.add.container(640, 360);
        container.setDepth(3000);
        container.setScrollFactor(0);

        const overlay = this.add.rectangle(0, 0, 1280, 720, 0x000000, 0.75);
        overlay.setInteractive();
        overlay.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
        });

        const box = this.add.rectangle(0, 0, 480, 280, 0x0f172a, 0.95);
        box.setStrokeStyle(2, 0x38bdf8);

        const title = this.add.text(0, -100, Strings.get('languageModalTitle'), {
            fontSize: '20px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const btnEn = this.add.text(0, -35, isEn ? Strings.get('langEnActive') : Strings.get('langEnOption'), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: isEn ? '#0f172a' : '#f8fafc',
            fontStyle: isEn ? 'bold' : 'normal',
            backgroundColor: isEn ? '#34d399' : '#334155',
            padding: { x: 25, y: 8 }
        }).setOrigin(0.5);
        btnEn.setInteractive({ useHandCursor: true });
        if (!isEn) {
            btnEn.on('pointerover', () => btnEn.setStyle({ backgroundColor: '#475569' }));
            btnEn.on('pointerout', () => btnEn.setStyle({ backgroundColor: '#334155' }));
        }
        btnEn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.switchLanguage('en');
        });

        const btnTr = this.add.text(0, 25, !isEn ? Strings.get('langTrActive') : Strings.get('langTrOption'), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: !isEn ? '#0f172a' : '#f8fafc',
            fontStyle: !isEn ? 'bold' : 'normal',
            backgroundColor: !isEn ? '#34d399' : '#334155',
            padding: { x: 25, y: 8 }
        }).setOrigin(0.5);
        btnTr.setInteractive({ useHandCursor: true });
        if (isEn) {
            btnTr.on('pointerover', () => btnTr.setStyle({ backgroundColor: '#475569' }));
            btnTr.on('pointerout', () => btnTr.setStyle({ backgroundColor: '#334155' }));
        }
        btnTr.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.switchLanguage('tr');
        });

        const closeBtn = this.add.text(0, 95, Strings.get('closeBtn'), {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#0f172a',
            fontStyle: 'bold',
            backgroundColor: '#cbd5e1',
            padding: { x: 18, y: 7 }
        }).setOrigin(0.5);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#f1f5f9' }));
        closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#cbd5e1' }));
        closeBtn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            container.destroy();
            if (this.modalContainer === container) this.modalContainer = null;
        });

        container.add([overlay, box, title, btnEn, btnTr, closeBtn]);
        this.modalContainer = container;
    }

    createHeatWaves() {
        for (let i = 0; i < 5; i++) {
            const wave = this.add.text(640 + (i - 2) * 150, 680, '~~~~~', {
                fontSize: '24px',
                color: '#ff6b6b',
                alpha: 0.3
            });

            this.tweens.add({
                targets: wave,
                alpha: 0.1,
                x: wave.x - 20,
                duration: 2000 + i * 300,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }
}
