// TutorialSystem.js - Interactive 10-step first-run tutorial, replay, highlights, and persistence

class TutorialSystem {
    constructor(scene) {
        this.scene = scene;
    }

    getSteps() {
        return [
            { num: 1, id: 'welcome', informational: true, highlight: null },
            { num: 2, id: 'camera', informational: false, action: 'cameraPanned', highlight: null },
            { num: 3, id: 'openPlanning', informational: false, action: 'planningOpened', highlight: 'plusBtn' },
            { num: 4, id: 'placeItem', informational: false, action: 'itemPlaced', highlight: 'planningOrMap' },
            { num: 5, id: 'ecResources', informational: true, highlight: 'hudEc' },
            { num: 6, id: 'openClimate', informational: false, action: 'climateOpened', highlight: 'hudClimate' },
            { num: 7, id: 'interactChar', informational: false, action: 'characterOpened', highlight: 'character' },
            { num: 8, id: 'openEvents', informational: false, action: 'eventsOpened', highlight: 'hudEvents' },
            { num: 9, id: 'openTimeMachine', informational: false, action: 'timeMachineOpened', highlight: 'hudTm' },
            { num: 10, id: 'complete', informational: true, isFinal: true, highlight: null }
        ];
    }

    shouldAutoStart() {
        const scene = this.scene;
        const savedTut = SaveSystem.readTutorialStateFromStorage();
        const forceTut = (typeof scene._forceTutorial === 'boolean') ? scene._forceTutorial : null;

        // 1. Continue (loaded from existing save): preserve progress/completion; never force returning players.
        if (scene._loadedFromSave) {
            if (savedTut && (savedTut.status === 'completed' || savedTut.status === 'skipped')) {
                return null;
            }
            if (savedTut && savedTut.status === 'in_progress') {
                return { startStep: savedTut.step || 0, isReplay: false };
            }
            const hasPriorPlay = (scene.placedItems?.length || 0) > 0 ||
                (scene.gameData?.elapsedMinutes || 0) > 0 ||
                (scene.gameData?.eraClocks?.past?.elapsedMinutes || 0) > 0 ||
                Object.values(scene.gameData?.missions || {}).some(Boolean);
            if (hasPriorPlay) return null;
            const pref = SaveSystem.readTutorialPrefFromStorage();
            return pref === false ? null : { startStep: 0, isReplay: false };
        }

        // 2. New Game launched from Title Screen with explicit Tutorial ON/OFF toggle.
        if (forceTut === false) {
            return null;
        }
        if (forceTut === true) {
            const alreadyFinished = !!(savedTut && (savedTut.status === 'completed' || savedTut.status === 'skipped'));
            return { startStep: 0, isReplay: alreadyFinished };
        }

        // 3. New Game launched without explicit toggle (e.g., Results Screen -> Start New Game).
        const pref = SaveSystem.readTutorialPrefFromStorage();
        if (pref === false) return null;
        if (savedTut && (savedTut.status === 'completed' || savedTut.status === 'skipped')) {
            return null;
        }
        return { startStep: 0, isReplay: false };
    }

    start({ isReplay = false, startStep = 0 } = {}) {
        const scene = this.scene;
        if (!scene.gameData || scene.gameData.gameEnded) return;
        const steps = this.getSteps();
        const clampedStep = Math.max(0, Math.min(steps.length - 1, startStep || 0));
        scene.tutorialState = {
            active: true,
            isReplay: !!isReplay,
            stepIndex: clampedStep
        };
        if (!isReplay) {
            SaveSystem.saveTutorialStateToStorage('in_progress', clampedStep);
            if (!SaveSystem.hasValidSavedGame()) {
                scene.saveGame?.(false);
            }
        }
        scene._lastClockTimestamp = performance.now();
        scene.createTutorialUI();
        this.enterStep(clampedStep);
    }

    enterStep(stepIndex) {
        const scene = this.scene;
        if (!scene.tutorialState?.active) return;
        const steps = this.getSteps();
        const idx = Math.max(0, Math.min(steps.length - 1, stepIndex));
        scene.tutorialState.stepIndex = idx;
        const step = steps[idx];

        if (!scene.tutorialState.isReplay) {
            SaveSystem.saveTutorialStateToStorage('in_progress', idx);
        }

        if (step.action === 'cameraPanned' && scene.cameras?.main) {
            scene._tutorialCamOrigin = { x: scene.cameras.main.scrollX, y: scene.cameras.main.scrollY };
        } else {
            scene._tutorialCamOrigin = null;
        }

        if (step.id === 'welcome' && scene.infoPanelBg?.visible) {
            scene.hideInfoPanel();
        }
        if (step.id === 'openPlanning' && scene.urbanPlanningPanelVisible) {
            scene.toggleUrbanPlanningPanel(false);
        }
        if (step.id === 'openClimate' && scene.climateDashboardVisible) {
            scene.toggleClimateDashboard(false);
        }
        if (step.id === 'interactChar') {
            if (scene.climateDashboardVisible) scene.toggleClimateDashboard(false);
            if (scene.urbanPlanningPanelVisible) scene.toggleUrbanPlanningPanel(false);
            if (scene.eventsPanelVisible) scene.toggleClimateEvents(false);
        }
        if (step.id === 'openEvents' && scene.eventsPanelVisible) {
            scene.toggleClimateEvents(false);
        }
        if (step.id === 'openTimeMachine' && scene.eventsPanelVisible) {
            scene.toggleClimateEvents(false);
        }

        scene.refreshTutorialUI();
    }

    notifyAction(actionName) {
        const scene = this.scene;
        if (!scene.tutorialState?.active) return;
        const steps = this.getSteps();
        const current = steps[scene.tutorialState.stepIndex];
        if (!current || current.action !== actionName) return;
        this.advanceStep();
    }

    advanceStep() {
        const scene = this.scene;
        if (!scene.tutorialState?.active) return;
        const steps = this.getSteps();
        const nextIdx = scene.tutorialState.stepIndex + 1;
        if (nextIdx >= steps.length) {
            this.finish('completed');
            return;
        }
        this.enterStep(nextIdx);
    }

    finish(reason = 'completed') {
        const scene = this.scene;
        if (!scene.tutorialState) return;
        const isReplay = scene.tutorialState.isReplay;
        scene.tutorialState = {
            active: false,
            isReplay,
            stepIndex: scene.tutorialState.stepIndex
        };
        scene.destroyTutorialUI();

        if (!isReplay) {
            SaveSystem.saveTutorialStateToStorage(reason === 'skipped' ? 'skipped' : 'completed', 9);
        }
        scene._lastClockTimestamp = performance.now();
        scene.notify(
            Strings.get(reason === 'skipped' ? 'tutorialSkippedToast' : 'tutorialCompletedToast'),
            reason === 'skipped' ? 'info' : 'success',
            3600
        );
        scene.saveGame(false);
    }

    checkCameraPan() {
        const scene = this.scene;
        const cam = scene.cameras?.main;
        const currentStep = this.getSteps()?.[scene.tutorialState?.stepIndex];
        if (currentStep?.action === 'cameraPanned' && scene._tutorialCamOrigin && cam) {
            const dist = Math.hypot(cam.scrollX - scene._tutorialCamOrigin.x, cam.scrollY - scene._tutorialCamOrigin.y);
            if (dist >= 60) {
                this.notifyAction('cameraPanned');
            }
        }
    }

    createUI() {
        const scene = this.scene;
        this.destroyUI();

        scene.tutorialHighlight = scene.add.graphics();
        scene.tutorialHighlight.setScrollFactor(0);
        scene.tutorialHighlight.setDepth(9400);
        scene.tutorialHighlight.ignoreCull = true;
        scene.tutorialHighlight.setVisible(false);

        scene._tutorialHighlightTween = scene.tweens.add({
            targets: scene.tutorialHighlight,
            alpha: { from: 1.0, to: 0.35 },
            duration: 700,
            yoyo: true,
            repeat: -1
        });

        scene.tutorialWorldHighlight = scene.add.circle(0, 0, 32, 0xfbbf24, 0.14);
        scene.tutorialWorldHighlight.setScrollFactor(1);
        scene.tutorialWorldHighlight.setDepth(260);
        scene.tutorialWorldHighlight.ignoreCull = true;
        scene.tutorialWorldHighlight.setStrokeStyle(3, 0xfbbf24, 1);
        scene.tutorialWorldHighlight.setVisible(false);

        scene._tutorialWorldTween = scene.tweens.add({
            targets: scene.tutorialWorldHighlight,
            alpha: { from: 1.0, to: 0.35 },
            duration: 700,
            yoyo: true,
            repeat: -1
        });

        const cardW = 440;
        const cardH = 178;
        const card = scene.add.container(236, 206);
        card.setScrollFactor(0);
        card.setDepth(9500);
        card.ignoreCull = true;
        scene.tutorialCard = card;

        const bg = scene.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.97);
        bg.setStrokeStyle(2, 0xfbbf24);
        bg.setInteractive();
        bg.on('pointerdown', p => {
            p?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
        });

        const stepBadge = scene.add.text(-cardW / 2 + 16, -cardH / 2 + 12, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#fbbf24', fontStyle: 'bold'
        }).setOrigin(0, 0);

        const skipBg = scene.add.rectangle(cardW / 2 - 64, -cardH / 2 + 20, 108, 24, 0x1e293b, 1);
        skipBg.setStrokeStyle(1, 0x475569);
        skipBg.setInteractive({ useHandCursor: true });
        skipBg.on('pointerover', () => skipBg.setFillStyle(0x334155));
        skipBg.on('pointerout', () => skipBg.setFillStyle(0x1e293b));
        skipBg.on('pointerdown', p => {
            p?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
            this.finish('skipped');
        });
        const skipLabel = scene.add.text(cardW / 2 - 64, -cardH / 2 + 20, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1', fontStyle: 'bold'
        }).setOrigin(0.5);

        const title = scene.add.text(-cardW / 2 + 16, -cardH / 2 + 34, '', {
            fontSize: '15px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold',
            wordWrap: { width: cardW - 32 }
        }).setOrigin(0, 0);

        const body = scene.add.text(-cardW / 2 + 16, -cardH / 2 + 58, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#f1f5f9',
            wordWrap: { width: cardW - 32 }, lineSpacing: 4
        }).setOrigin(0, 0);

        const footerHint = scene.add.text(-cardW / 2 + 16, cardH / 2 - 22, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#94a3b8',
            wordWrap: { width: 280 }
        }).setOrigin(0, 0.5);

        const nextBg = scene.add.rectangle(cardW / 2 - 74, cardH / 2 - 24, 124, 30, 0x0284c7, 1);
        nextBg.setStrokeStyle(1, 0x38bdf8);
        nextBg.setInteractive({ useHandCursor: true });
        nextBg.on('pointerover', () => nextBg.setFillStyle(0x0ea5e9));
        nextBg.on('pointerout', () => nextBg.setFillStyle(0x0284c7));
        nextBg.on('pointerdown', p => {
            p?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
            this.advanceStep();
        });
        const nextLabel = scene.add.text(cardW / 2 - 74, cardH / 2 - 24, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        [bg, stepBadge, skipBg, skipLabel, title, body, footerHint, nextBg, nextLabel].forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });

        card.add([bg, stepBadge, skipBg, skipLabel, title, body, footerHint, nextBg, nextLabel]);
        scene._tutorialEls = { stepBadge, skipBg, skipLabel, title, body, footerHint, nextBg, nextLabel };
        this.repositionUI();
        scene.endgameSystem?.refresh2026ReadinessUI?.();
    }

    repositionUI() {
        const scene = this.scene;
        if (!scene.tutorialCard || !scene.cameras?.main) return;
        const camW = scene.cameras.main.width;
        const camH = scene.cameras.main.height;
        scene.tutorialCard.x = Phaser.Math.Clamp(236, 224, camW - 224);
        scene.tutorialCard.y = Phaser.Math.Clamp(206, 180, camH - 105);
        this.updateHighlight();
    }

    refreshUI() {
        const scene = this.scene;
        if (!scene.tutorialState?.active || !scene.tutorialCard || !scene._tutorialEls) return;
        const steps = this.getSteps();
        const step = steps[scene.tutorialState.stepIndex];
        const els = scene._tutorialEls;

        els.stepBadge.setText(Strings.get('tutorialStepBadge', { current: step.num, total: steps.length }));
        els.skipLabel.setText(Strings.get('tutorialBtnSkip'));
        els.title.setText(Strings.get(`tutorial_${step.num}_title`));

        const bodyKey = (step.id === 'placeItem' && !scene.gameData.is2016)
            ? 'tutorial_4_body_2026'
            : `tutorial_${step.num}_body`;
        els.body.setText(Strings.get(bodyKey));

        const allowManualNext = !!step.informational || (step.id === 'placeItem' && !scene.gameData.is2016);
        els.nextBg.setVisible(allowManualNext);
        els.nextLabel.setVisible(allowManualNext);
        if (els.nextBg.input) els.nextBg.input.enabled = allowManualNext;
        els.nextLabel.setText(Strings.get(step.isFinal ? 'tutorialBtnFinish' : 'tutorialBtnNext'));

        els.footerHint.setText(Strings.get(allowManualNext ? 'tutorialPausedHint' : 'tutorialActionRequired'));
        els.footerHint.setColor(allowManualNext ? '#94a3b8' : '#fbbf24');

        this.updateHighlight();
    }

    updateHighlight() {
        const scene = this.scene;
        if (!scene.tutorialHighlight || !scene.tutorialWorldHighlight || !scene.tutorialState?.active) return;
        const step = this.getSteps()?.[scene.tutorialState.stepIndex];
        const key = step?.highlight || null;

        scene.tutorialHighlight.setVisible(false);
        scene.tutorialWorldHighlight.setVisible(false);
        if (!key) return;

        const drawHighlightBox = (cx, cy, w, h) => {
            scene.tutorialHighlight.clear();
            scene.tutorialHighlight.fillStyle(0xfbbf24, 0.12);
            scene.tutorialHighlight.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 8);
            scene.tutorialHighlight.lineStyle(3, 0xfbbf24, 1);
            scene.tutorialHighlight.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 8);
            scene.tutorialHighlight.setVisible(true);
        };

        const highlightScreenTarget = (target, pad = 8) => {
            if (!target || !target.visible) return;
            const cx = target.x + (0.5 - (target.originX ?? 0.5)) * target.displayWidth;
            const cy = target.y + (0.5 - (target.originY ?? 0.5)) * target.displayHeight;
            drawHighlightBox(cx, cy, target.displayWidth + pad * 2, target.displayHeight + pad * 2);
        };

        if (key === 'plusBtn') {
            highlightScreenTarget(scene.plusBtn, 8);
        } else if (key === 'planningOrMap') {
            if (scene.placementMode?.active) {
                scene.tutorialHighlight.setVisible(false);
            } else if (scene.urbanPlanningPanelVisible && scene.planningPanel) {
                drawHighlightBox(scene.planningPanel.x, scene.planningPanel.y, 320, 530);
            } else if (scene.gameData.is2016) {
                highlightScreenTarget(scene.plusBtn, 8);
            }
        } else if (key === 'hudEc') {
            highlightScreenTarget(scene.hud?.elements?.ecText, 8);
        } else if (key === 'hudClimate') {
            highlightScreenTarget(scene.hud?.elements?.climateButton, 7);
        } else if (key === 'hudEvents') {
            highlightScreenTarget(scene.hud?.elements?.eventsButton, 7);
        } else if (key === 'hudTm') {
            highlightScreenTarget(scene.hud?.elements?.tmButton, 7);
        } else if (key === 'character' && scene.characters?.length && scene.cameras?.main) {
            const cam = scene.cameras.main;
            const cx = cam.scrollX + cam.width / 2;
            const cy = cam.scrollY + cam.height / 2;
            let best = scene.characters[0];
            let bestDist = Infinity;
            scene.characters.forEach(chr => {
                const d = Math.hypot(chr.x - cx, chr.y - cy);
                if (d < bestDist) {
                    bestDist = d;
                    best = chr;
                }
            });
            if (best) {
                scene.tutorialWorldHighlight.setPosition(best.x, best.y - 6);
                scene.tutorialWorldHighlight.setVisible(true);
            }
        }
    }

    destroyUI() {
        const scene = this.scene;
        if (scene._tutorialHighlightTween) {
            scene._tutorialHighlightTween.stop();
            scene._tutorialHighlightTween = null;
        }
        if (scene._tutorialWorldTween) {
            scene._tutorialWorldTween.stop();
            scene._tutorialWorldTween = null;
        }
        if (scene.tutorialHighlight) {
            scene.tutorialHighlight.destroy();
            scene.tutorialHighlight = null;
        }
        if (scene.tutorialWorldHighlight) {
            scene.tutorialWorldHighlight.destroy();
            scene.tutorialWorldHighlight = null;
        }
        if (scene.tutorialCard) {
            scene.tutorialCard.destroy(true);
            scene.tutorialCard = null;
        }
        scene._tutorialEls = null;
        scene.endgameSystem?.refresh2026ReadinessUI?.();
    }

    applyLanguage() {
        if (this.scene.tutorialState?.active) {
            this.scene.refreshTutorialUI();
        }
    }
}
