// EndgameSystem.js - Victory/defeat evaluation, outcome summary, and Endgame Results Screen

class EndgameSystem {
    constructor(scene) {
        this.scene = scene;
    }

    getItemCostForEra(itemId, is2016) {
        const scene = this.scene;
        const defaultCosts = {
            sapling: 2,
            shadeAwning: 10,
            fountain: 10,
            permeablePavement: 5,
            rainCollector: 5,
            waterSaving: 5,
            droughtGreen: 5,
            solarRoof: 10,
            greenRoof: 10,
            bikeLane: 5,
            busStop: 15
        };
        const item = (scene.urbanPlanningItems || []).find(entry => entry.id === itemId);
        if (item && typeof scene.getItemCost === 'function') {
            return scene.getItemCost(item, is2016);
        }
        return item ? item.cost : (defaultCosts[itemId] ?? 10);
    }

    computePureEraBuildCost(missionKey, is2016) {
        const scene = this.scene;
        const placed = (typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems(is2016)
            : (scene.placedItems || []);
        const costOf = (id) => this.getItemCostForEra(id, is2016);
        const itemEligible = (id) => (typeof scene.isItemEligibleInEra === 'function')
            ? scene.isItemEligibleInEra({ id }, is2016)
            : (is2016 || (id !== 'sapling' && id !== 'busStop'));

        if (missionKey === 'meryemHelp') {
            const hasBusStop = placed.some(p =>
                p.type === 'busStop' && Math.abs(p.x - 440) < 400 && Math.abs(p.y - 380) < 400
            );
            const saplingCount = placed.filter(p => p.type === 'sapling').length;
            const needBusStop = hasBusStop ? 0 : 1;
            const needSaplings = Math.max(0, 2 - saplingCount);
            if ((needBusStop > 0 && !itemEligible('busStop')) || (needSaplings > 0 && !itemEligible('sapling'))) {
                return { cost: Infinity, needs2016: true };
            }
            return { cost: needBusStop * costOf('busStop') + needSaplings * costOf('sapling'), needs2016: false };
        }

        if (missionKey === 'elifHelp') {
            const hasSapling = placed.some(p =>
                p.type === 'sapling' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
            );
            const hasAwning = placed.some(p =>
                p.type === 'shadeAwning' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
            );
            const needSapling = hasSapling ? 0 : 1;
            const needAwning = hasAwning ? 0 : 1;
            if (needSapling > 0 && !itemEligible('sapling')) {
                return { cost: Infinity, needs2016: true };
            }
            return { cost: needSapling * costOf('sapling') + needAwning * costOf('shadeAwning'), needs2016: false };
        }

        if (missionKey === 'denizHelp') {
            const bikeCount = placed.filter(p => p.type === 'bikeLane').length;
            const needBikes = Math.max(0, 4 - bikeCount);
            if (needBikes > 0 && !itemEligible('bikeLane')) {
                return { cost: Infinity, needs2016: true };
            }
            return { cost: needBikes * costOf('bikeLane'), needs2016: false };
        }

        if (missionKey === 'ayseHelp') {
            const local = placed.filter(p => Math.abs(p.x - 1620) < 420 && Math.abs(p.y - 820) < 420);
            const localSaplings = local.filter(p => p.type === 'sapling').length;
            const hasGreenRoof = placed.some(p => p.type === 'greenRoof');
            const hasAwning = local.some(p => p.type === 'shadeAwning');
            const needBaseSaplings = Math.max(0, 3 - localSaplings);
            const greenRoofCost = hasGreenRoof ? 0 : costOf('greenRoof');

            if (needBaseSaplings > 0 && !itemEligible('sapling')) {
                return { cost: Infinity, needs2016: true };
            }

            let shadeAndSaplingCost = 0;
            if (hasAwning || localSaplings >= 5) {
                shadeAndSaplingCost = needBaseSaplings * costOf('sapling');
            } else if (itemEligible('sapling')) {
                const viaAwning = needBaseSaplings * costOf('sapling') + costOf('shadeAwning');
                const viaFiveSaplings = Math.max(0, 5 - localSaplings) * costOf('sapling');
                shadeAndSaplingCost = Math.min(viaAwning, viaFiveSaplings);
            } else {
                shadeAndSaplingCost = costOf('shadeAwning');
            }
            return { cost: greenRoofCost + shadeAndSaplingCost, needs2016: false };
        }

        if (missionKey === 'hasanHelp') {
            const hasAdjacentGreenRoof = placed.some(p =>
                p.type === 'greenRoof' && Math.abs(p.x - 500) <= 750 && Math.abs(p.y - 820) <= 520
            );
            const inZone = (type) => placed.some(p =>
                p.type === type && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 820) < 400
            );
            const needed = [];
            if (!hasAdjacentGreenRoof) needed.push('greenRoof');
            if (!inZone('permeablePavement')) needed.push('permeablePavement');
            if (!inZone('rainCollector')) needed.push('rainCollector');
            if (needed.some(t => !itemEligible(t))) {
                return { cost: Infinity, needs2016: true };
            }
            const cost = needed.reduce((sum, t) => sum + costOf(t), 0);
            return { cost, needs2016: false };
        }

        if (missionKey === 'zeynepHelp') {
            const inZone = (type) => placed.some(p =>
                p.type === type && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 1220) < 400
            );
            const needed = ['rainCollector', 'waterSaving', 'droughtGreen'].filter(t => !inZone(t));
            if (needed.some(t => !itemEligible(t))) {
                return { cost: Infinity, needs2016: true };
            }
            const cost = needed.reduce((sum, t) => sum + costOf(t), 0);
            return { cost, needs2016: false };
        }

        return { cost: Infinity, needs2016: false };
    }

    minCostToComplete(missionKey, era) {
        const scene = this.scene;
        if (!scene.gameData?.missions) return Infinity;
        // Already-completed missions cannot be re-completed for EC.
        if (scene.gameData.missions[missionKey]) return Infinity;

        const targetIs2016 = era === undefined
            ? (scene.gameData.is2016 !== false)
            : (era === true || era === 2016 || era === 'past');

        const direct = this.computePureEraBuildCost(missionKey, targetIs2016);
        if (!direct.needs2016) {
            return direct.cost;
        }

        // Mission requires 2016-only items (sapling/busStop) while currently in 2026:
        // player must travel to 2016 using an existing TM charge or by buying a 40 EC Charge Pack first.
        const tmCharges = scene.gameData.tmCharges || 0;
        const chargePackCost = scene.gameData.chargePackCost || 40;
        const travelTo2016Cost = tmCharges >= 1 ? 0 : chargePackCost;
        const pastCost = this.computePureEraBuildCost(missionKey, true).cost;
        if (!Number.isFinite(pastCost)) return Infinity;

        // Also account for hybrid completion where non-2016 items are already built in 2026 and the player
        // returns to 2016 only for 2016-only items before coming back to 2026 to claim.
        const roundTripCost = tmCharges >= 2 ? 0 : chargePackCost;
        const futurePlaced = (typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems(false)
            : (scene.placedItems || []);
        const cost2016 = (id) => this.getItemCostForEra(id, true);
        let hybridBuildCost = Infinity;
        if (missionKey === 'elifHelp') {
            const hasAwning2026 = futurePlaced.some(p =>
                p.type === 'shadeAwning' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
            );
            const hasSapling = futurePlaced.some(p =>
                p.type === 'sapling' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
            );
            if (hasAwning2026 && !hasSapling) {
                hybridBuildCost = cost2016('sapling');
            }
        } else if (missionKey === 'ayseHelp') {
            const localFuture = futurePlaced.filter(p => Math.abs(p.x - 1620) < 420 && Math.abs(p.y - 820) < 420);
            const localSaplings = localFuture.filter(p => p.type === 'sapling').length;
            const hasGreenRoof2026 = futurePlaced.some(p => p.type === 'greenRoof');
            const hasAwning2026 = localFuture.some(p => p.type === 'shadeAwning');
            if (hasGreenRoof2026 || hasAwning2026) {
                const greenCost = hasGreenRoof2026 ? 0 : cost2016('greenRoof');
                const needBase = Math.max(0, 3 - localSaplings);
                const shadeCost = (hasAwning2026 || localSaplings >= 5)
                    ? needBase * cost2016('sapling')
                    : Math.min(needBase * cost2016('sapling') + cost2016('shadeAwning'), Math.max(0, 5 - localSaplings) * cost2016('sapling'));
                hybridBuildCost = greenCost + shadeCost;
            }
        }

        const finishIn2016Total = travelTo2016Cost + pastCost;
        const hybridTotal = Number.isFinite(hybridBuildCost) ? (roundTripCost + hybridBuildCost) : Infinity;
        return Math.min(finishIn2016Total, hybridTotal);
    }

    hasCompletableMission(sceneArg) {
        const scene = sceneArg || this.scene;
        if (!scene?.gameData?.missions) return false;
        const ec = scene.gameData.ec || 0;
        const activeEra = scene.gameData.is2016 !== false ? 'past' : 'future';
        const missionKeys = (typeof TaskRegistry !== 'undefined')
            ? Object.keys(TaskRegistry.missionMap)
            : Object.keys(scene.gameData.missions);
        return missionKeys.some(missionKey => {
            if (scene.gameData.missions[missionKey]) return false;
            const cost = this.minCostToComplete(missionKey, activeEra);
            return Number.isFinite(cost) && cost <= ec;
        });
    }

    hasAffordableRecoveryPath(sceneArg) {
        const scene = sceneArg || this.scene;
        if (!scene?.gameData) return false;
        const ec = scene.gameData.ec || 0;
        return ec >= 15 || this.hasCompletableMission(scene);
    }

    getVictoryCriteriaStatus() {
        const scene = this.scene;
        const impacts = scene.gameData?.eventImpacts || {};
        const state = scene.climateState || {};
        const damageValue = impacts.damageCount || 0;
        const completedMissions = Object.values(scene.gameData?.missions || {}).filter(Boolean).length;
        const urbanHeatVal = Math.round(state.urbanHeat ?? 100);
        const waterSecVal = Math.round(state.waterSecurity ?? 0);
        const cleanEnergyVal = Math.round(state.cleanEnergy ?? 0);
        const structuralWbVal = Math.round(state.structuralWellbeing ?? 0);

        const criteria = {
            damageCount: damageValue <= 1,
            completedMissions: completedMissions >= 3,
            urbanHeat: urbanHeatVal <= 60,
            waterSecurity: waterSecVal >= 40,
            cleanEnergy: cleanEnergyVal >= 30,
            structuralWellbeing: structuralWbVal >= 40
        };
        const details = [
            { id: 'damageCount', passed: criteria.damageCount, current: damageValue, target: '≤1' },
            { id: 'completedMissions', passed: criteria.completedMissions, current: completedMissions, target: '≥3' },
            { id: 'urbanHeat', passed: criteria.urbanHeat, current: urbanHeatVal, target: '≤60' },
            { id: 'waterSecurity', passed: criteria.waterSecurity, current: waterSecVal, target: '≥40' },
            { id: 'cleanEnergy', passed: criteria.cleanEnergy, current: cleanEnergyVal, target: '≥30' },
            { id: 'structuralWellbeing', passed: criteria.structuralWellbeing, current: structuralWbVal, target: '≥40' }
        ];
        const unmet = Object.keys(criteria).filter(key => !criteria[key]);
        return {
            ...criteria,
            details,
            passedCount: details.length - unmet.length,
            totalCount: details.length,
            allPassed: unmet.length === 0,
            unmet
        };
    }

    ensureFutureAssessmentState() {
        const scene = this.scene;
        if (!scene?.gameData) return null;
        if (!scene.gameData.futureAssessment || typeof scene.gameData.futureAssessment !== 'object') {
            scene.gameData.futureAssessment = {
                active: false,
                finalized: !!scene.gameData.gameEnded,
                collapsed: false,
                readyToastSent: false
            };
        }
        return scene.gameData.futureAssessment;
    }

    enter2026Assessment() {
        const scene = this.scene;
        if (!scene?.gameData || scene.gameData.gameEnded || scene.gameData.is2016 !== false) return false;
        const events = scene.gameData.climateEvents || {};
        const allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => !!events[id]?.consequenceApplied);
        if (!allResolved) return false;

        const fa = this.ensureFutureAssessmentState();
        if (!fa.finalized) {
            fa.active = true;
        }
        const criteria = this.getVictoryCriteriaStatus();
        if (criteria.allPassed && !fa.readyToastSent && !fa.finalized) {
            fa.readyToastSent = true;
            scene.notify?.(Strings.get('readinessAllMetToast'), 'success', 4600);
        }
        this.refresh2026ReadinessUI();
        return true;
    }

    finalize2026Assessment() {
        const scene = this.scene;
        if (!scene?.gameData || scene.gameData.gameEnded) return null;
        if (scene.gameData.is2016 !== false) return null;
        const events = scene.gameData.climateEvents || {};
        const allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => !!events[id]?.consequenceApplied);
        if (!allResolved) return null;

        const fa = this.ensureFutureAssessmentState();
        if (fa.finalized) return null;

        scene.updateLiveTemperature?.();
        scene.refreshClimateDashboard?.();
        fa.active = false;
        fa.finalized = true;

        const criteria = this.getVictoryCriteriaStatus();
        return this.triggerEndgame(
            criteria.allPassed ? 'victory' : 'defeat',
            criteria.allPassed ? 'resultsReason_victory' : 'resultsReason_future'
        );
    }

    create2026ReadinessUI() {
        const scene = this.scene;
        if (!scene?.add?.container) return;
        if (scene.readinessCard) {
            scene.readinessCard.destroy(true);
            scene.readinessCard = null;
        }

        const cardW = 332;
        const card = scene.add.container(14, 80);
        card.setScrollFactor(0);
        card.setDepth(2650);
        card.ignoreCull = true;
        card.setVisible(false);

        const bg = scene.add.rectangle(cardW / 2, 0, cardW, 220, 0x0f172a, 0.96).setOrigin(0.5, 0);
        bg.setStrokeStyle(2, 0x38bdf8);
        bg.setInteractive();
        bg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
        });

        const headerBg = scene.add.rectangle(cardW / 2, 17, cardW, 34, 0x1e293b, 1);
        headerBg.setInteractive({ useHandCursor: true });
        headerBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
            const fa = this.ensureFutureAssessmentState();
            if (fa) {
                fa.collapsed = !fa.collapsed;
                this.refresh2026ReadinessUI();
                scene.saveGame?.(false);
            }
        });

        const headerTitle = scene.add.text(12, 17, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        }).setOrigin(0, 0.5);

        const toggleIcon = scene.add.text(cardW - 14, 17, '▾', {
            fontSize: '13px', fontFamily: 'Arial', color: '#cbd5e1', fontStyle: 'bold'
        }).setOrigin(1, 0.5);

        const previewBody = scene.add.text(12, 42, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#e2e8f0',
            wordWrap: { width: cardW - 24 }, lineSpacing: 4
        }).setOrigin(0, 0);

        const returnBtnBg = scene.add.rectangle(cardW / 2, 134, cardW - 24, 34, 0x38bdf8, 1);
        returnBtnBg.setInteractive({ useHandCursor: true });
        returnBtnBg.on('pointerover', () => returnBtnBg.setFillStyle(0x0ea5e9));
        returnBtnBg.on('pointerout', () => returnBtnBg.setFillStyle(0x38bdf8));
        returnBtnBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
            scene.openTimeMachinePanel?.();
        });
        const returnBtnText = scene.add.text(cardW / 2, 134, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
            align: 'center', wordWrap: { width: cardW - 36 }
        }).setOrigin(0.5);

        const rows = [];
        const critIds = ['damageCount', 'completedMissions', 'urbanHeat', 'waterSecurity', 'cleanEnergy', 'structuralWellbeing'];
        critIds.forEach((id, idx) => {
            const rowY = 44 + idx * 22;
            const label = scene.add.text(12, rowY, '', {
                fontSize: '12px', fontFamily: 'Arial', color: '#f1f5f9'
            }).setOrigin(0, 0);
            const value = scene.add.text(cardW - 12, rowY, '', {
                fontSize: '12px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold'
            }).setOrigin(1, 0);
            rows.push({ id, label, value });
        });

        const deadEndBg = scene.add.rectangle(cardW / 2, 192, cardW - 24, 38, 0x450a0a, 0.96).setOrigin(0.5, 0);
        deadEndBg.setStrokeStyle(1, 0xf43f5e);
        const deadEndText = scene.add.text(cardW / 2, 192, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#fecdd3', fontStyle: 'bold',
            align: 'center', wordWrap: { width: cardW - 36 }, lineSpacing: 3
        }).setOrigin(0.5);

        const finalizeBtnBg = scene.add.rectangle(cardW / 2, 200, cardW - 24, 36, 0x38bdf8, 1);
        finalizeBtnBg.setStrokeStyle(1, 0x7dd3fc);
        finalizeBtnBg.setInteractive({ useHandCursor: true });
        finalizeBtnBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            scene.ignorePlacementPointerUp = true;
            this.finalize2026Assessment();
        });
        const finalizeBtnText = scene.add.text(cardW / 2, 200, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
            align: 'center', wordWrap: { width: cardW - 36 }
        }).setOrigin(0.5);

        const allEls = [
            bg, headerBg, headerTitle, toggleIcon,
            previewBody, returnBtnBg, returnBtnText,
            ...rows.flatMap(r => [r.label, r.value]),
            deadEndBg, deadEndText,
            finalizeBtnBg, finalizeBtnText
        ];
        allEls.forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });
        card.add(allEls);

        scene.readinessCard = card;
        scene.readinessUI = {
            cardW, bg, headerBg, headerTitle, toggleIcon,
            previewBody, returnBtnBg, returnBtnText,
            rows, deadEndBg, deadEndText,
            finalizeBtnBg, finalizeBtnText
        };
        scene.setContainerInputEnabled?.(card, false);
    }

    refresh2026ReadinessUI() {
        const scene = this.scene;
        const card = scene?.readinessCard;
        const ui = scene?.readinessUI;
        if (!card || !ui || !scene.gameData) return;

        const is2026 = scene.gameData.is2016 === false;
        const ended = !!scene.gameData.gameEnded;
        if (!is2026 || ended) {
            card.setVisible(false);
            scene.setContainerInputEnabled?.(card, false);
            return;
        }

        const events = scene.gameData.climateEvents || {};
        const allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => !!events[id]?.consequenceApplied);
        const fa = this.ensureFutureAssessmentState();
        const collapsed = !!fa.collapsed;
        const cardW = ui.cardW;

        // Keep clear of top HUD (y=0..70), placementBanner (y=74..116), and active TutorialCard (y=117..295).
        const tutorialVisible = !!(scene.tutorialState?.active && scene.tutorialCard?.visible);
        card.y = tutorialVisible ? 306 : (scene.placementMode?.active ? 124 : 80);
        card.setVisible(true);
        scene.setContainerInputEnabled?.(card, true);
        ui.toggleIcon.setText(collapsed ? '▸' : '▾');

        const resizeTopRect = (rect, w, h, yPos = 0) => {
            rect.setSize(w, h);
            rect.setDisplaySize?.(w, h);
            rect.updateDisplayOrigin?.();
            rect.y = yPos;
        };

        const hideAllBody = () => {
            ui.previewBody.setVisible(false);
            ui.returnBtnBg.setVisible(false);
            ui.returnBtnText.setVisible(false);
            if (ui.returnBtnBg.input) ui.returnBtnBg.input.enabled = false;
            ui.rows.forEach(r => { r.label.setVisible(false); r.value.setVisible(false); });
            ui.deadEndBg.setVisible(false);
            ui.deadEndText.setVisible(false);
            ui.finalizeBtnBg.setVisible(false);
            ui.finalizeBtnText.setVisible(false);
            if (ui.finalizeBtnBg.input) ui.finalizeBtnBg.input.enabled = false;
        };

        hideAllBody();

        if (!allResolved) {
            // State A: Early 2026 Preview (Read-Only)
            ui.headerTitle.setText(Strings.get('readinessTitlePreview'));
            ui.headerTitle.setColor('#fde68a');
            ui.bg.setStrokeStyle(2, 0xf59e0b);
            if (collapsed) {
                resizeTopRect(ui.bg, cardW, 34, 0);
                return;
            }
            ui.previewBody.setText(Strings.get('readinessPreviewBody'));
            ui.previewBody.setVisible(true);
            ui.returnBtnText.setText(Strings.get('readinessBtnReturn2016'));
            const btnH = Math.max(32, Math.ceil(ui.returnBtnText.height || 16) + 14);
            const btnY = Math.max(110, 42 + Math.ceil(ui.previewBody.height || 54) + 12 + btnH / 2);
            ui.returnBtnBg.setSize(cardW - 24, btnH);
            ui.returnBtnBg.setDisplaySize?.(cardW - 24, btnH);
            ui.returnBtnBg.updateDisplayOrigin?.();
            ui.returnBtnBg.y = btnY;
            ui.returnBtnText.y = btnY;
            ui.returnBtnBg.setVisible(true);
            ui.returnBtnText.setVisible(true);
            if (ui.returnBtnBg.input) ui.returnBtnBg.input.enabled = true;
            const totalH = Math.ceil(btnY + btnH / 2 + 12);
            resizeTopRect(ui.bg, cardW, totalH, 0);
            return;
        }

        // State B: 2026 Recovery Mode
        const criteria = this.getVictoryCriteriaStatus();
        const deadEnd = this.get2026DeadEndState();
        ui.headerTitle.setText(Strings.get('readinessTitleRecovery', {
            done: criteria.passedCount,
            total: criteria.totalCount
        }));
        ui.headerTitle.setColor(criteria.allPassed ? '#4ade80' : '#7dd3fc');
        ui.bg.setStrokeStyle(2, criteria.allPassed ? 0x22c55e : (deadEnd.isDeadEnd ? 0xf43f5e : 0x38bdf8));

        if (collapsed) {
            resizeTopRect(ui.bg, cardW, 34, 0);
            return;
        }

        criteria.details.forEach((entry, idx) => {
            const row = ui.rows[idx];
            if (!row) return;
            const mark = entry.passed ? '✅' : '❌';
            row.label.setText(`${mark} ${Strings.get(`readinessCrit_${entry.id}`)}`);
            row.label.setColor(entry.passed ? '#bbf7d0' : '#f1f5f9');
            row.value.setText(`${entry.current} / ${entry.target}`);
            row.value.setColor(entry.passed ? '#4ade80' : '#fb7185');
            row.label.setVisible(true);
            row.value.setVisible(true);
        });

        let curY = 44 + criteria.details.length * 22 + 8;
        if (deadEnd.isDeadEnd) {
            ui.deadEndText.setText(Strings.get('eventDeadEndAlert'));
            const boxH = Math.max(36, Math.ceil(ui.deadEndText.height || 26) + 12);
            resizeTopRect(ui.deadEndBg, cardW - 24, boxH, curY);
            ui.deadEndText.y = curY + boxH / 2;
            ui.deadEndBg.setVisible(true);
            ui.deadEndText.setVisible(true);
            curY += boxH + 10;
        }

        ui.finalizeBtnText.setText(Strings.get('readinessBtnFinalize'));
        const finH = Math.max(34, Math.ceil(ui.finalizeBtnText.height || 16) + 14);
        const btnY = curY + finH / 2;
        ui.finalizeBtnBg.setSize(cardW - 24, finH);
        ui.finalizeBtnBg.setDisplaySize?.(cardW - 24, finH);
        ui.finalizeBtnBg.updateDisplayOrigin?.();
        ui.finalizeBtnBg.y = btnY;
        ui.finalizeBtnText.y = btnY;
        const btnColor = criteria.allPassed ? 0x22c55e : (deadEnd.isDeadEnd ? 0xf59e0b : 0x38bdf8);
        const btnStroke = criteria.allPassed ? 0x86efac : (deadEnd.isDeadEnd ? 0xfde68a : 0x7dd3fc);
        ui.finalizeBtnBg.setFillStyle(btnColor, 1);
        ui.finalizeBtnBg.setStrokeStyle(1, btnStroke);
        ui.finalizeBtnBg.setVisible(true);
        ui.finalizeBtnText.setVisible(true);
        if (ui.finalizeBtnBg.input) ui.finalizeBtnBg.input.enabled = true;

        const totalH = Math.ceil(btnY + finH / 2 + 12);
        resizeTopRect(ui.bg, cardW, totalH, 0);
    }

    get2026DeadEndState() {
        const scene = this.scene;
        if (!scene?.gameData || scene.gameData.gameEnded) {
            return { isDeadEnd: false, triggersDefeat: false, canReturn2016: false, hasRecoveryPath: false, unmet: [] };
        }
        const events = scene.gameData.climateEvents || {};
        const allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => events[id]?.consequenceApplied);
        if (scene.gameData.is2016 || !allResolved) {
            return { isDeadEnd: false, triggersDefeat: false, canReturn2016: true, hasRecoveryPath: true, unmet: [] };
        }
        const criteria = this.getVictoryCriteriaStatus();
        const ec = scene.gameData.ec || 0;
        const tmCharges = scene.gameData.tmCharges || 0;
        const chargePackCost = scene.gameData.chargePackCost || 40;
        const canReturn2016 = tmCharges >= 1 || ec >= chargePackCost;
        const hasRecoveryPath = this.hasAffordableRecoveryPath(scene);
        const isDeadEnd = !criteria.allPassed && !hasRecoveryPath && !canReturn2016;
        return {
            isDeadEnd,
            triggersDefeat: false,
            canReturn2016,
            hasRecoveryPath,
            unmet: criteria.unmet,
            alertKey: isDeadEnd ? 'eventDeadEndAlert' : null
        };
    }

    is2026DeadEnd() {
        return this.get2026DeadEndState().isDeadEnd;
    }

    checkConditions() {
        const scene = this.scene;
        if (!scene.gameData || scene.gameData.gameEnded || scene.tutorialState?.active) return null;
        scene.updateLiveTemperature();
        scene.refreshClimateDashboard();

        const impacts = scene.gameData.eventImpacts || {};
        const events = scene.gameData.climateEvents || {};
        const allResolved = ['heatwave', 'waterCrisis', 'flashFlood'].every(id => events[id]?.consequenceApplied);
        const damageCount = impacts.damageCount || 0;
        const ec = scene.gameData.ec || 0;
        const chargePackCost = scene.gameData.chargePackCost || 40;

        // Unified Immediate Collapse rule:
        // damageCount >= 3 OR (damageCount >= 2 && ec < 15 && !hasCompletableMission(scene))
        if (damageCount >= 3 || (damageCount >= 2 && ec < 15 && !this.hasCompletableMission(scene))) {
            return this.triggerEndgame('defeat', 'resultsReason_collapse');
        }

        if (!allResolved) {
            const fa = this.ensureFutureAssessmentState();
            if (fa) fa.active = false;
            this.refresh2026ReadinessUI();
            return null;
        }

        // Unified 2016 Soft-Lock Defeat rule:
        // Cannot reach 2026 (charges < 2), cannot afford 40 EC Charge Pack, and no completable mission to recover EC.
        const softLockedIn2016 =
            scene.gameData.is2016 &&
            (scene.gameData.tmCharges || 0) < 2 &&
            ec < chargePackCost &&
            !this.hasCompletableMission(scene);

        if (softLockedIn2016) {
            return this.triggerEndgame('defeat', 'resultsReason_future');
        }

        if (!scene.gameData.is2016) {
            // Player-controlled 2026 Recovery Mode: NEVER auto-finalize on era entry or clock ticks.
            this.enter2026Assessment();
            return null;
        }

        this.refresh2026ReadinessUI();
        if (!events.futureReadyNotified) {
            events.futureReadyNotified = true;
            scene.notify(Strings.get('eventFutureEvalToast'), 'info', 4800);
            scene.saveGame(false);
        }
        return null;
    }

    triggerEndgame(status, reasonKey) {
        const scene = this.scene;
        if (scene.gameData.gameEnded) return scene.gameData.gameEnded;
        scene.refreshClimateDashboard();

        const eraKey = scene.gameData.is2016 ? 'past' : 'future';
        const baseline = scene.climateBaseline?.[eraKey] || scene.climateBaseline?.past || null;
        const completedMissions = Object.values(scene.gameData.missions || {}).filter(Boolean).length;
        const totalMissions = Object.keys(scene.gameData.missions || {}).length || 6;
        const stats = scene.gameData.economyStats || { spent: 0, builds: 0 };
        const criteria = this.getVictoryCriteriaStatus();
        const fa = this.ensureFutureAssessmentState();
        if (fa) {
            fa.active = false;
            fa.finalized = true;
        }

        const summary = {
            status,
            reasonKey,
            endedAt: new Date().toISOString(),
            is2016: !!scene.gameData.is2016,
            day: scene.gameData.day || 1,
            ec: scene.gameData.ec || 0,
            completedMissions,
            totalMissions,
            goalsPassed: criteria.passedCount,
            goalsTotal: criteria.totalCount,
            criteriaDetails: criteria.details,
            builds: stats.builds || 0,
            spent: stats.spent || 0,
            indicators: {
                urbanHeat: Math.round(scene.climateState?.urbanHeat ?? 0),
                waterSecurity: Math.round(scene.climateState?.waterSecurity ?? 0),
                cleanEnergy: Math.round(scene.climateState?.cleanEnergy ?? 0),
                carbonFootprint: Math.round(scene.climateState?.carbonFootprint ?? 0),
                climateEquity: Math.round(scene.climateState?.climateEquity ?? 0),
                wellbeing: Math.round(scene.climateState?.wellbeing ?? 0)
            },
            baseline: baseline ? {
                urbanHeat: Math.round(baseline.urbanHeat ?? 0),
                waterSecurity: Math.round(baseline.waterSecurity ?? 0),
                cleanEnergy: Math.round(baseline.cleanEnergy ?? 0),
                carbonFootprint: Math.round(baseline.carbonFootprint ?? 0),
                climateEquity: Math.round(baseline.climateEquity ?? 0),
                wellbeing: Math.round(baseline.wellbeing ?? 0)
            } : null,
            events: {
                heatwave: scene.gameData.climateEvents?.heatwave?.outcome || null,
                waterCrisis: scene.gameData.climateEvents?.waterCrisis?.outcome || null,
                flashFlood: scene.gameData.climateEvents?.flashFlood?.outcome || null
            }
        };

        scene.gameData.gameEnded = summary;
        scene.saveGame(false);
        scene.showResultsScreen(summary);
        return summary;
    }

    hideResultsScreen() {
        const scene = this.scene;
        if (scene.resultsOverlay) {
            scene.resultsOverlay.destroy(true);
            scene.resultsOverlay = null;
        }
    }

    showResultsScreen(summaryData) {
        const scene = this.scene;
        const summary = summaryData || scene.gameData?.gameEnded;
        if (!summary) return;

        if (scene.tutorialState?.active) scene.destroyTutorialUI();
        if (scene.glossarySystem?.isOpen()) scene.glossarySystem.closeGlossary({ suppressReturnToJournal: true });
        if (scene.scienceCardSystem?.isJournalOpen()) scene.scienceCardSystem.closeJournal();
        scene.scienceCardSystem?.dismissUnlockToast?.(true);
        if (scene.placementMode?.active) scene.cancelPlacementMode();
        if (scene.urbanPlanningPanelVisible) scene.toggleUrbanPlanningPanel(false);
        scene.closeMapOverlayPanels();
        if (scene.infoPanelBg?.visible) scene.hideInfoPanel();
        if (scene.readinessCard) {
            scene.readinessCard.setVisible(false);
            scene.setContainerInputEnabled?.(scene.readinessCard, false);
        }
        scene.dismissNotification?.();
        scene.hideResultsScreen();

        const isVictory = summary.status === 'victory';
        const accentColor = isVictory ? 0x22c55e : 0xf43f5e;
        const accentHex = isVictory ? '#4ade80' : '#fb7185';

        const container = scene.add.container(0, 0);
        container.setScrollFactor(0);
        container.setDepth(9000);
        scene.resultsOverlay = container;

        const backdrop = scene.add.rectangle(640, 360, 1280, 720, 0x020617, 0.86);
        backdrop.setScrollFactor(0);
        backdrop.ignoreCull = true;
        backdrop.setInteractive();
        backdrop.on('pointerdown', p => p?.event?.stopPropagation());
        container.add(backdrop);

        const cardW = 860;
        const cardH = 590;
        const cardX = 640;
        const cardY = 360;
        const left = cardX - cardW / 2;
        const top = cardY - cardH / 2;

        const cardBg = scene.add.rectangle(cardX, cardY, cardW, cardH, 0x0f172a, 0.98);
        cardBg.setScrollFactor(0);
        cardBg.ignoreCull = true;
        cardBg.setStrokeStyle(3, accentColor);
        cardBg.setInteractive();
        cardBg.on('pointerdown', p => p?.event?.stopPropagation());
        container.add(cardBg);

        container.add(scene.add.text(cardX, top + 36, Strings.get(isVictory ? 'resultsVictoryBanner' : 'resultsDefeatBanner'), {
            fontSize: '24px', fontFamily: 'Arial', color: accentHex, fontStyle: 'bold'
        }).setOrigin(0.5));

        container.add(scene.add.text(cardX, top + 82, Strings.get(summary.reasonKey || (isVictory ? 'resultsReason_victory' : 'resultsReason_future')), {
            fontSize: '14px', fontFamily: 'Arial', color: '#e2e8f0', align: 'center',
            wordWrap: { width: cardW - 80 }, lineSpacing: 4
        }).setOrigin(0.5));

        container.add(scene.add.rectangle(cardX, top + 124, cardW - 60, 1, 0x334155, 0.9));

        const colLeftX = left + 36;
        const colRightX = cardX + 24;
        const bodyTop = top + 146;

        container.add(scene.add.text(colLeftX, bodyTop, Strings.get('resultsIndicatorsTitle'), {
            fontSize: '15px', fontFamily: 'Arial', color: '#38bdf8', fontStyle: 'bold'
        }));

        const indicatorOrder = [
            { id: 'urbanHeat', lowerBetter: true },
            { id: 'waterSecurity', lowerBetter: false },
            { id: 'cleanEnergy', lowerBetter: false },
            { id: 'carbonFootprint', lowerBetter: true },
            { id: 'climateEquity', lowerBetter: false },
            { id: 'wellbeing', lowerBetter: false }
        ];

        indicatorOrder.forEach((ind, idx) => {
            const y = bodyTop + 34 + idx * 44;
            const val = Math.round(summary.indicators?.[ind.id] ?? 0);
            const base = summary.baseline ? Math.round(summary.baseline[ind.id] ?? val) : null;
            const delta = base !== null ? (val - base) : null;
            const deltaStr = delta === null
                ? Strings.get('resultsBaselineNA')
                : (delta === 0 ? Strings.get('deltaBaseline') : (delta > 0 ? Strings.get('deltaUp', { n: delta }) : Strings.get('deltaDown', { n: Math.abs(delta) })));
            const goodScore = ind.lowerBetter ? (val <= 50 ? '#4ade80' : val <= 70 ? '#facc15' : '#f87171')
                : (val >= 50 ? '#4ade80' : val >= 30 ? '#facc15' : '#f87171');
            const tierKey = ind.lowerBetter
                ? (val <= 50 ? 'resultsTier_good' : val <= 70 ? 'resultsTier_fair' : 'resultsTier_risk')
                : (val >= 50 ? 'resultsTier_good' : val >= 30 ? 'resultsTier_fair' : 'resultsTier_risk');

            container.add(scene.add.text(colLeftX, y, Strings.get(`ind_${ind.id}`), {
                fontSize: '13px', fontFamily: 'Arial', color: '#f1f5f9', fontStyle: 'bold'
            }));
            container.add(scene.add.text(colLeftX + 365, y, `${val}/100 (${Strings.get(tierKey)})  ${deltaStr}`, {
                fontSize: '12px', fontFamily: 'Arial', color: goodScore, fontStyle: 'bold'
            }).setOrigin(1, 0));

            const barBg = scene.add.rectangle(colLeftX, y + 22, 365, 9, 0x1e293b).setOrigin(0, 0);
            const barFill = scene.add.rectangle(colLeftX, y + 22, (365 * Phaser.Math.Clamp(val, 0, 100)) / 100, 9,
                Phaser.Display.Color.HexStringToColor(goodScore).color).setOrigin(0, 0);
            container.add([barBg, barFill]);
        });

        container.add(scene.add.text(colRightX, bodyTop, Strings.get('resultsEventsTitle'), {
            fontSize: '15px', fontFamily: 'Arial', color: '#fbbf24', fontStyle: 'bold'
        }));

        ['heatwave', 'waterCrisis', 'flashFlood'].forEach((evId, idx) => {
            const y = bodyTop + 32 + idx * 36;
            const outcome = summary.events?.[evId];
            const statusStr = outcome
                ? Strings.get(`eventOutcomeBadge_${outcome}`)
                : Strings.get('resultsEventPending');
            const color = outcome === 'prepared' ? '#4ade80' : outcome === 'partial' ? '#fbbf24' : outcome === 'unprepared' ? '#fb7185' : '#94a3b8';
            container.add(scene.add.text(colRightX, y, Strings.get('resultsEventRow', {
                name: Strings.get(`event_${evId}_name`),
                status: statusStr
            }), {
                fontSize: '13px', fontFamily: 'Arial', color, wordWrap: { width: 375 }
            }));
        });

        const achTop = bodyTop + 156;
        container.add(scene.add.text(colRightX, achTop, Strings.get('resultsProgressTitle'), {
            fontSize: '15px', fontFamily: 'Arial', color: '#c084fc', fontStyle: 'bold'
        }));

        const eraLabel = Strings.get(summary.is2016 ? 'era2016' : 'era2026');
        const achievementLines = [
            Strings.get('resultsMissionsStat', { done: summary.completedMissions, total: summary.totalMissions }),
            Strings.get('resultsBuildsStat', { builds: summary.builds, spent: summary.spent }),
            Strings.get('resultsEraStat', { era: eraLabel, day: summary.day }),
            Strings.get('resultsEcStat', { ec: summary.ec })
        ];
        if (Number.isFinite(summary.goalsPassed) && Number.isFinite(summary.goalsTotal)) {
            achievementLines.unshift(Strings.get('resultsGoalsStat', {
                done: summary.goalsPassed,
                total: summary.goalsTotal
            }));
        }
        container.add(scene.add.text(colRightX, achTop + 26, achievementLines.join('\n'), {
            fontSize: '13px', fontFamily: 'Arial', color: '#e2e8f0', lineSpacing: 6, wordWrap: { width: 375 }
        }));

        const btnY = top + cardH - 48;
        const makeBtn = (x, width, label, bgColorNum, hoverColorNum, textColor, onClick) => {
            const btnBg = scene.add.rectangle(x, btnY, width, 40, bgColorNum, 1);
            btnBg.setScrollFactor(0);
            btnBg.ignoreCull = true;
            btnBg.setInteractive({ useHandCursor: true });
            btnBg.on('pointerover', () => btnBg.setFillStyle(hoverColorNum));
            btnBg.on('pointerout', () => btnBg.setFillStyle(bgColorNum));
            btnBg.on('pointerdown', (pointer) => {
                pointer?.event?.stopPropagation();
                onClick();
            });
            const btnLabel = scene.add.text(x, btnY, label, {
                fontSize: '15px', fontFamily: 'Arial', color: textColor, fontStyle: 'bold'
            }).setOrigin(0.5);
            btnLabel.setScrollFactor(0);
            btnLabel.ignoreCull = true;
            container.add([btnBg, btnLabel]);
            return btnBg;
        };

        makeBtn(cardX - 245, 250, Strings.get('resultsBtnMainMenu'), 0x334155, 0x475569, '#f8fafc', () => {
            scene.scene.stop('GameScene');
            scene.scene.start('MenuScene', { fromGame: false });
        });
        makeBtn(cardX + 35, 230, Strings.get('resultsBtnNewGame'), 0x0284c7, 0x0ea5e9, '#ffffff', () => {
            SaveSystem.clearSavedGame();
            scene.scene.restart({ loadSaved: false });
        });
        makeBtn(cardX + 285, 160, Strings.get('resultsLangSwitchLabel'), 0x1e293b, 0x334155, '#38bdf8', () => {
            const nextLang = Strings.currentLang === 'en' ? 'tr' : 'en';
            Strings.setLang(nextLang);
            scene.applyLanguage();
        });
        container.list.forEach(child => {
            child.setScrollFactor?.(0);
            child.ignoreCull = true;
        });
    }

    applyLanguage() {
        const scene = this.scene;
        this.refresh2026ReadinessUI();
        if (scene.gameData?.gameEnded && scene.resultsOverlay) {
            this.showResultsScreen(scene.gameData.gameEnded);
        }
    }
}
