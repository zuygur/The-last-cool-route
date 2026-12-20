// ClimateSystem.js - Temperature model, climate indicators, Climate Dashboard UI, and Heat Map

class ClimateSystem {
    constructor(scene) {
        this.scene = scene;
    }

    getNeighborhoodDefinitions() {
        return [
            { id: 1, nameKey: 'loc_1_name', x: 500,  y: 420,  w: 440, h: 300, base: 72 },
            { id: 2, nameKey: 'loc_2_name', x: 1060, y: 420,  w: 440, h: 300, base: 42 },
            { id: 3, nameKey: 'loc_3_name', x: 1620, y: 420,  w: 440, h: 300, base: 64 },
            { id: 4, nameKey: 'loc_4_name', x: 500,  y: 820,  w: 440, h: 300, base: 78 },
            { id: 5, nameKey: 'loc_5_name', x: 1060, y: 820,  w: 440, h: 300, base: 58 },
            { id: 6, nameKey: 'loc_6_name', x: 1620, y: 820,  w: 440, h: 300, base: 70 },
            { id: 7, nameKey: 'loc_7_name', x: 500,  y: 1220, w: 440, h: 300, base: 74 },
            { id: 8, nameKey: 'loc_8_name', x: 1060, y: 1220, w: 440, h: 300, base: 46 },
            { id: 9, nameKey: 'loc_9_name', x: 1620, y: 1220, w: 440, h: 300, base: 68 }
        ];
    }

    computeUrbanHeatProfile(activePlacedArg) {
        const scene = this.scene;
        const activePlaced = activePlacedArg || ((typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems()
            : (scene.placedItems || []));
        const is2016 = scene.gameData?.is2016 !== false;
        const clamp = (value) => Phaser.Math.Clamp(Math.round(value), 0, 100);
        const neighborhoods = this.getNeighborhoodDefinitions();

        // Assign every valid structure within the playable world to its single nearest
        // neighborhood (pure 9-zone Voronoi partition: zero exclusions, zero double-counting).
        const zoneItems = neighborhoods.map(() => []);
        activePlaced.forEach(item => {
            if (!item || !Number.isFinite(item.x) || !Number.isFinite(item.y)) return;
            let bestIdx = -1;
            let bestDist = Infinity;
            for (let i = 0; i < neighborhoods.length; i += 1) {
                const area = neighborhoods[i];
                const dist = Math.hypot(item.x - area.x, item.y - area.y);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestIdx = i;
                }
            }
            if (bestIdx >= 0) {
                zoneItems[bestIdx].push(item);
            }
        });

        // Era-aware local block heat reduction (0-100 risk scale).
        // solarRoof (0) and busStop (0) do not cool outdoor ambient block air.
        const localEffects = {
            sapling: is2016 ? 4 : 14,
            greenRoof: 14,
            shadeAwning: 10,
            fountain: 6,
            droughtGreen: 6,
            permeablePavement: 5
        };

        const localHeat = neighborhoods.map((area, idx) => {
            const cooling = zoneItems[idx].reduce((sum, item) => sum + (localEffects[item.type] || 0), 0);
            return clamp(area.base - cooling);
        });
        const impacts = scene.gameData?.eventImpacts || {};
        const urbanHeat = clamp(
            localHeat.reduce((sum, score) => sum + score, 0) / localHeat.length +
            (is2016 ? 0 : 8) +
            (impacts.heatDelta || 0)
        );
        const coveredAreas = zoneItems.filter(items => items.length > 0).length;

        return { neighborhoods, zoneItems, localHeat, urbanHeat, coveredAreas };
    }

    getTemperatureBreakdown(urbanHeatOverride) {
        const scene = this.scene;
        const activePlaced = (typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems()
            : (scene.placedItems || []);
        const is2016 = scene.gameData?.is2016 !== false;
        const coolingCounts = activePlaced.reduce((counts, item) => {
            counts[item.type] = (counts[item.type] || 0) + 1;
            return counts;
        }, {});
        // Designed Mediterranean heatwave & UHI scenario baselines:
        // 2016 warm summer baseline (34°C) vs 2026 intensified heatwave + UHI baseline (38°C, 42°C midday peak).
        const base = is2016 ? 34 : 38;
        // Citywide ambient air cooling kept distinct from local pedestrian shade/misting.
        // solarRoof contributes 0°C outdoor daytime air cooling (shades roof deck / reduces indoor AC load).
        const rawInfra =
            (coolingCounts.sapling || 0) * (is2016 ? 0.10 : 0.45) +
            (coolingCounts.shadeAwning || 0) * 0.10 +
            (coolingCounts.greenRoof || 0) * 0.45 +
            (coolingCounts.fountain || 0) * 0.10 +
            (coolingCounts.permeablePavement || 0) * 0.15 +
            (coolingCounts.droughtGreen || 0) * 0.20;
        const infra = Math.min(8.0, rawInfra);

        let diurnal = 0;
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
            // Smooth raised-cosine twilight transitions centered at 06:00 (05:00-07:00)
            // and 22:00 (21:00-23:00), preserving full UHI nighttime cooling on [23:00, 05:00]
            // and 0.0°C daytime shoulder on [07:00, 11:00] and [18:00, 21:00].
            let nightWeight = 0;
            if (timeOfDay <= 5 || timeOfDay >= 23) {
                nightWeight = 1;
            } else if (timeOfDay > 5 && timeOfDay < 7) {
                const u = (timeOfDay - 5) / 2;
                nightWeight = 0.5 * (1 + Math.cos(Math.PI * u));
            } else if (timeOfDay > 21 && timeOfDay < 23) {
                const u = (timeOfDay - 21) / 2;
                nightWeight = 0.5 * (1 - Math.cos(Math.PI * u));
            }
            if (nightWeight > 0) {
                // UHI-dependent nocturnal cooling: paved high-UHI cities trap daytime heat (-2.0°C drop),
                // whereas cooler vegetated cities release heat more effectively at night (up to -5.5°C).
                const urbanHeatVal = Number.isFinite(urbanHeatOverride)
                    ? urbanHeatOverride
                    : this.computeUrbanHeatProfile(activePlaced).urbanHeat;
                const clampedUhi = Phaser.Math.Clamp(urbanHeatVal, 35, 75);
                const uhiFactor = (clampedUhi - 35) / 40;
                const fullNightCooling = -5.5 + uhiFactor * 3.5;
                const scaled = Number((fullNightCooling * nightWeight).toFixed(1));
                diurnal = Object.is(scaled, -0) ? 0 : scaled;
            }
        }
        const crisis = scene.gameData?.eventImpacts?.tempDelta || 0;
        const temp = Math.max(24, base - infra + diurnal + crisis);
        return { base, infra, diurnal, crisis, temp };
    }

    computeBaseTemperature(includeDiurnal = true, urbanHeatOverride) {
        const bd = this.getTemperatureBreakdown(urbanHeatOverride);
        if (includeDiurnal) return bd.temp;
        return Math.max(24, bd.base - bd.infra + bd.crisis);
    }

    createDashboard() {
        const scene = this.scene;
        const camW = scene.cameras.main.width;
        const camH = scene.cameras.main.height;

        const panelW = Math.min(520, camW - 20);
        const panelH = Math.min(520, camH - 90);
        const x = Math.max(10, camW - panelW - 10);
        const y = 78;

        scene.climatePanel = scene.add.container(x, y);
        scene.climatePanelWidth = panelW;
        scene.climatePanel.setScrollFactor(0);
        scene.climatePanel.setDepth(2700);
        scene.climatePanel.ignoreCull = true;
        scene.climatePanel.setVisible(false);
        scene.climatePanel.setActive(false);

        const bg = scene.add.rectangle(panelW / 2, panelH / 2, panelW, panelH, 0x0f172a, 0.96);
        bg.setDepth(1);
        bg.setScrollFactor(0);
        bg.ignoreCull = true;
        bg.setInteractive();
        bg.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
        });

        const border = scene.add.rectangle(panelW / 2, panelH / 2, panelW + 4, panelH + 4, 0x38bdf8, 1);
        border.setDepth(-1);

        const title = scene.add.text(panelW / 2, 10, Strings.get('climateDashboardTitle'), {
            fontSize: '16px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        }).setOrigin(0.5, 0);
        scene.climateDashboardTitle = title;

        scene.climateMissionsText = scene.add.text(14, 12, Strings.get('climateMissionsBadge', { done: 0, total: 6 }), {
            fontSize: '12px', fontFamily: 'Arial', color: '#fbbf24', fontStyle: 'bold'
        }).setOrigin(0, 0);

        const close = scene.add.text(panelW - 14, 8, Strings.get('closePanelX'), {
            fontSize: '13px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
            backgroundColor: '#be123c', padding: { x: 7, y: 2 }
        }).setOrigin(1, 0);
        close.setDepth(30);
        close.setInteractive({ useHandCursor: true });
        close.on('pointerover', () => close.setStyle({ backgroundColor: '#e11d48' }));
        close.on('pointerout', () => close.setStyle({ backgroundColor: '#be123c' }));
        close.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.toggleDashboard(false);
        });
        scene.climateCloseBtn = close;

        scene.heatMapButton = scene.add.text(panelW - 14, 32, Strings.get('heatMapToggleOff'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold',
            backgroundColor: '#475569', padding: { x: 7, y: 4 }
        }).setOrigin(1, 0);
        scene.heatMapButton.setDepth(30);
        scene.heatMapButton.setInteractive({ useHandCursor: true });
        scene.heatMapButton.on('pointerover', () => {
            scene.heatMapButton.setStyle({
                backgroundColor: scene.heatMapVisible ? '#4ade80' : '#64748b'
            });
        });
        scene.heatMapButton.on('pointerout', () => {
            scene.heatMapButton.setStyle({
                backgroundColor: scene.heatMapVisible ? '#22c55e' : '#475569'
            });
        });
        scene.heatMapButton.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.toggleHeatMap();
        });

        scene.climateEraText = scene.add.text(14, 32, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1',
            wordWrap: { width: 344 }
        }).setOrigin(0, 0);

        const pad = 14;
        const barW = panelW - pad * 2;

        const footerDivider = scene.add.rectangle(panelW / 2, panelH - 58, barW, 1, 0x334155, 0.85);
        footerDivider.setDepth(5);

        scene.heatMapLegend = scene.add.text(pad, panelH - 18, Strings.get('heatMapLegend'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#e2e8f0',
            wordWrap: { width: barW - 150 }
        }).setOrigin(0, 0.5);
        scene.heatMapLegend.setVisible(false);

        scene.climateCompareText = scene.add.text(pad, panelH - 51, '', {
            fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1',
            wordWrap: { width: barW - 150 }
        }).setOrigin(0, 0);
        scene.climateCompareText.setVisible(false);

        scene.climateScienceBtn = scene.add.text(panelW - 14, panelH - 25, Strings.get('scienceJournalBtn'), {
            fontSize: '11px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold',
            backgroundColor: '#38bdf8', padding: { x: 8, y: 5 }
        }).setOrigin(1, 0.5);
        scene.climateScienceBtn.setDepth(30);
        scene.climateScienceBtn.setInteractive({ useHandCursor: true });
        scene.climateScienceBtn.on('pointerover', () => scene.climateScienceBtn.setStyle({ backgroundColor: '#0ea5e9' }));
        scene.climateScienceBtn.on('pointerout', () => scene.climateScienceBtn.setStyle({ backgroundColor: '#38bdf8' }));
        scene.climateScienceBtn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            if (scene.ignorePlacementPointerUp !== undefined) scene.ignorePlacementPointerUp = true;
            scene.scienceCardSystem?.openJournal();
        });

        scene.climatePanel.add([
            border, bg, title, scene.climateMissionsText, close, scene.heatMapButton,
            scene.climateEraText, footerDivider, scene.heatMapLegend, scene.climateCompareText,
            scene.climateScienceBtn
        ]);
        [border, title, scene.climateMissionsText, close, scene.heatMapButton, scene.climateEraText, footerDivider, scene.heatMapLegend, scene.climateCompareText, scene.climateScienceBtn].forEach(element => {
            element.setScrollFactor(0);
            element.ignoreCull = true;
        });

        const indicators = [
            { id: 'urbanHeat', labelKey: 'ind_urbanHeat', higherIsBetter: false },
            { id: 'waterSecurity', labelKey: 'ind_waterSecurity', higherIsBetter: true },
            { id: 'cleanEnergy', labelKey: 'ind_cleanEnergy', higherIsBetter: true },
            { id: 'carbonFootprint', labelKey: 'ind_carbonFootprint', higherIsBetter: false },
            { id: 'climateEquity', labelKey: 'ind_climateEquity', higherIsBetter: true },
            { id: 'wellbeing', labelKey: 'ind_wellbeing', higherIsBetter: true }
        ];

        const rowTop = 68;
        const footerReserve = 62;
        const rowH = Math.max(48, Math.floor((panelH - rowTop - footerReserve) / indicators.length));
        const barH = 8;

        scene.climateIndicatorRows = {};

        indicators.forEach((ind, idx) => {
            const rowY = rowTop + idx * rowH;

            const label = scene.add.text(pad, rowY, Strings.get(ind.labelKey), {
                fontSize: '13px', fontFamily: 'Arial', color: '#f1f5f9', fontStyle: 'bold'
            }).setOrigin(0, 0);

            const scoreText = scene.add.text(pad + barW, rowY, '0', {
                fontSize: '11px', fontFamily: 'Arial', color: '#f8fafc', fontStyle: 'bold'
            }).setOrigin(1, 0);

            const barBg = scene.add.rectangle(pad + barW / 2, rowY + 20, barW, barH, 0x334155, 1);
            barBg.setStrokeStyle(1, 0x0f172a);

            const fill = scene.add.rectangle(pad, rowY + 20, 0, barH, 0x22c55e, 1);
            fill.setOrigin(0, 0.5);

            const status = scene.add.text(pad, rowY + 30, '', {
                fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1',
                wordWrap: { width: barW }
            }).setOrigin(0, 0);

            [label, scoreText, barBg, fill, status].forEach(element => {
                element.setScrollFactor(0);
                element.ignoreCull = true;
            });
            label.setDepth(5);
            scoreText.setDepth(5);

            scene.climatePanel.add([label, scoreText, barBg, fill, status]);

            scene.climateIndicatorRows[ind.id] = {
                label, scoreText, barBg, fill, status, higherIsBetter: ind.higherIsBetter
            };
        });

        this.refreshDashboard();
        scene.setContainerInputEnabled(scene.climatePanel, false);
    }

    repositionDashboard() {
        const scene = this.scene;
        if (!scene.climatePanel || !scene.climatePanel.scene || !scene.cameras?.main) return;
        const camW = scene.cameras.main.width;
        const panelW = scene.climatePanelWidth || Math.min(520, camW - 20);
        scene.climatePanel.x = Math.max(10, camW - panelW - 10);
    }

    toggleHeatMap(forceState) {
        const scene = this.scene;
        scene.heatMapVisible = forceState !== undefined ? !!forceState : !scene.heatMapVisible;
        if (scene.heatMapOverlay) scene.heatMapOverlay.setActive(scene.heatMapVisible);
        if (scene.heatMapLabelsOverlay) scene.heatMapLabelsOverlay.setActive(scene.heatMapVisible);
        if (scene.heatMapVisible) {
            if (!scene.heatMapOverlay) {
                scene.heatMapOverlay = scene.add.container(0, 0);
                scene.heatMapOverlay.setDepth(50);
                scene.heatMapOverlay.setScrollFactor(1);
                scene.heatMapOverlay.setVisible(false);
                scene.heatMapOverlay.setActive(false);
            }
            if (!scene.heatMapLabelsOverlay) {
                scene.heatMapLabelsOverlay = scene.add.container(0, 0);
                scene.heatMapLabelsOverlay.setDepth(260);
                scene.heatMapLabelsOverlay.setScrollFactor(1);
                scene.heatMapLabelsOverlay.setVisible(false);
                scene.heatMapLabelsOverlay.setActive(false);
            }
            scene.heatMapOverlay.setVisible(true);
            scene.heatMapLabelsOverlay.setVisible(true);
            this.updateHeatMap();
        } else {
            if (scene.heatMapOverlay) {
                scene.heatMapOverlay.setVisible(false);
                scene.heatMapOverlay.setActive(false);
            }
            if (scene.heatMapLabelsOverlay) {
                scene.heatMapLabelsOverlay.setVisible(false);
                scene.heatMapLabelsOverlay.setActive(false);
            }
        }
        if (scene.heatMapButton) {
            scene.heatMapButton.setText(Strings.get(scene.heatMapVisible ? 'heatMapToggleOn' : 'heatMapToggleOff'));
            scene.heatMapButton.setStyle({
                backgroundColor: scene.heatMapVisible ? '#22c55e' : '#475569',
                color: scene.heatMapVisible ? '#0f172a' : '#f8fafc'
            });
        }
        if (scene.heatMapLegend) {
            scene.heatMapLegend.setVisible(scene.heatMapVisible);
        }
    }

    updateHeatMap() {
        const scene = this.scene;
        if (!scene.heatMapVisible || !scene.heatMapOverlay || !scene.climateState) return;
        scene.heatMapOverlay.removeAll(true);
        if (scene.heatMapLabelsOverlay) scene.heatMapLabelsOverlay.removeAll(true);

        const areas = this.getNeighborhoodDefinitions();
        const scores = scene.climateState.localHeat || [];
        areas.forEach((area, index) => {
            const score = scores[index] || 0;
            const color = score > 75 ? 0xef4444 : score > 50 ? 0xf59e0b : score > 25 ? 0xfacc15 : 0x22c55e;
            const tierKey = score > 75 ? 'heatTier_crit' : score > 50 ? 'heatTier_high' : score > 25 ? 'heatTier_mod' : 'heatTier_low';
            const zone = scene.add.rectangle(area.x, area.y, area.w, area.h, color, 0.22);
            zone.setDepth(0);
            zone.setStrokeStyle(2, color, 0.55);
            scene.heatMapOverlay.add(zone);
            const labelStr = `${Strings.get('heatMapZoneLabel', { score })} (${Strings.get(tierKey)})`;
            const label = scene.add.text(area.x, area.y - 92, labelStr, {
                fontSize: '12px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
                backgroundColor: '#0f172a', padding: { x: 7, y: 3 }
            }).setOrigin(0.5).setAlpha(0.94);
            label.setDepth(1);
            if (scene.heatMapLabelsOverlay) {
                scene.heatMapLabelsOverlay.add(label);
            } else {
                scene.heatMapOverlay.add(label);
            }
        });
    }

    toggleDashboard(forceState) {
        const scene = this.scene;
        const next = (forceState !== undefined) ? !!forceState : !scene.climateDashboardVisible;
        if (next) {
            if (scene.eventsPanelVisible) scene.toggleClimateEvents?.(false);
            if (scene.infoPanelBg?.visible) scene.hideInfoPanel?.();
            scene.hideTaskTooltip?.();
        }
        scene.climateDashboardVisible = next;
        if (scene.climatePanel) {
            scene.climatePanel.setVisible(next);
            scene.climatePanel.setActive(next);
            scene.setContainerInputEnabled(scene.climatePanel, next);
        }
        if (!next) {
            this.toggleHeatMap(false);
            return;
        }
        this.refreshDashboard();
        if (next) {
            scene.notifyTutorialAction('climateOpened');
            scene.scienceCardSystem?.evaluateUnlocks({ dashboardOpened: true });
        }
    }

    refreshIfVisible() {
        const scene = this.scene;
        if (scene.climateDashboardVisible && scene.climatePanel && scene.climatePanel.visible) {
            this.refreshDashboard();
        }
    }

    refreshDashboard() {
        const scene = this.scene;
        const placed = (typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems()
            : (scene.placedItems || []);
        const countType = (type) => placed.filter(p => p.type === type).length;
        const clamp = (value) => Phaser.Math.Clamp(Math.round(value), 0, 100);
        const is2016 = scene.gameData?.is2016 !== false;

        const coolingFountains = countType('fountain');
        const permeablePavements = countType('permeablePavement');
        const rainCollectors = countType('rainCollector');
        const waterSaving = countType('waterSaving');
        const droughtGreens = countType('droughtGreen');
        const saplings = countType('sapling');
        const busStops = 1 + countType('busStop');
        const bikeLanes = countType('bikeLane');
        const solarRoofs = countType('solarRoof');
        const greenRoofs = countType('greenRoof');
        const completedMissions = Object.values(scene.gameData.missions || {}).filter(Boolean).length;

        const heatProfile = this.computeUrbanHeatProfile(placed);
        const neighborhoods = heatProfile.neighborhoods;
        const localHeat = heatProfile.localHeat;
        const impacts = scene.gameData.eventImpacts || {};
        const urbanHeat = heatProfile.urbanHeat;

        // Cooling fountains consume potable water (-4 each) and are not vegetated rain gardens.
        // Green roofs (+5) and mature 2026 trees (+2) provide stormwater retention co-benefits.
        const matureTreeWaterBonus = is2016 ? 0 : (saplings * 2);
        const waterSecurity = clamp(
            15
            - coolingFountains * 4
            + permeablePavements * 12
            + rainCollectors * 18
            + waterSaving * 14
            + droughtGreens * 8
            + greenRoofs * 5
            + matureTreeWaterBonus
            + (impacts.waterDelta || 0)
        );
        const cleanEnergy = clamp(10 + solarRoofs * 22 + greenRoofs * 8 + bikeLanes * 3 + (busStops > 0 ? 8 : 0));
        // Refined carbon weighting: clean power (solarRoof) and transit/cycling lead decarbonization;
        // urban trees provide modest direct carbon uptake & indirect shade savings (era-aware).
        const treeCarbonCredit = saplings * (is2016 ? 1 : 2);
        const carbonFootprint = clamp(100 - (
            treeCarbonCredit +
            busStops * 6 +
            bikeLanes * 7 +
            solarRoofs * 16 +
            greenRoofs * 6 +
            droughtGreens * 2
        ));

        const coveredAreas = heatProfile.coveredAreas;
        const coverageScore = Math.round((coveredAreas / neighborhoods.length) * 60);
        const climateEquity = clamp(12 + coverageScore + completedMissions * 5);
        const temperature = this.computeBaseTemperature(true, urbanHeat);
        scene.gameData.temperature = temperature;
        const structuralTemp = this.computeBaseTemperature(false, urbanHeat);
        const wellbeing = clamp(100 - Math.max(0, temperature - 26) * 4.2 - urbanHeat * 0.25 + completedMissions * 4 + (impacts.wellbeingDelta || 0));
        const structuralWellbeing = clamp(100 - Math.max(0, structuralTemp - 26) * 4.2 - urbanHeat * 0.25 + completedMissions * 4 + (impacts.wellbeingDelta || 0));

        scene.climateState = {
            urbanHeat, localHeat, waterSecurity, cleanEnergy, carbonFootprint,
            climateEquity, wellbeing, structuralWellbeing, updatedAt: Date.now()
        };
        const currentEraKey = scene.gameData.is2016 ? 'past' : 'future';
        if (!scene.climateBaseline[currentEraKey]) {
            scene.climateBaseline[currentEraKey] = { ...scene.climateState };
        }
        if (scene.heatMapVisible) this.updateHeatMap();
        const computed = scene.climateState;
        scene.climateHistory[currentEraKey] = { ...computed };

        if (scene.climateCompareText) {
            const past = scene.climateHistory.past;
            const future = scene.climateHistory.future;
            if (past && future) {
                scene.climateCompareText.setText(Strings.get('climateCompareLine', {
                    pastHeat: past.urbanHeat,
                    futureHeat: future.urbanHeat,
                    pastWater: past.waterSecurity,
                    futureWater: future.waterSecurity
                }));
            } else {
                scene.climateCompareText.setText(Strings.get('climateComparePrompt'));
            }
            scene.climateCompareText.setVisible(!!past && !!future);
        }

        if (scene.climateMissionsText) {
            const totalMissions = Object.keys(scene.gameData?.missions || {}).length || 6;
            scene.climateMissionsText.setText(Strings.get('climateMissionsBadge', {
                done: completedMissions,
                total: totalMissions
            }));
            scene.climateMissionsText.setColor(completedMissions >= 3 ? '#86efac' : '#fbbf24');
        }

        if (scene.climateEraText) {
            const eraShort = scene.gameData?.is2016 ? Strings.get('era2016') : Strings.get('era2026');
            const avgTemp = (scene.gameData?.temperature ?? this.computeBaseTemperature(true)).toFixed(1);
            scene.climateEraText.setText(Strings.get('climateTempNote', { era: eraShort, temp: avgTemp }));
        }

        scene.endgameSystem?.refresh2026ReadinessUI?.();

        const scoreToStatus = (id, score) => {
            if (id === 'carbonFootprint') {
                if (score <= 25) return Strings.get('statusCarbonLow');
                if (score <= 50) return Strings.get('statusCarbonGood');
                if (score <= 75) return Strings.get('statusCarbonHigh');
                return Strings.get('statusCarbonCrit');
            }
            if (id === 'urbanHeat') {
                if (score <= 25) return Strings.get('statusHeatLow');
                if (score <= 50) return Strings.get('statusHeatMod');
                if (score <= 75) return Strings.get('statusHeatHigh');
                return Strings.get('statusHeatCrit');
            }
            if (score <= 25) return Strings.get('statusPosLow');
            if (score <= 50) return Strings.get('statusPosSome');
            if (score <= 75) return Strings.get('statusPosStrong');
            return Strings.get('statusPosExc');
        };

        const scoreToColor = (id, score) => {
            if (id === 'carbonFootprint' || id === 'urbanHeat') {
                if (score <= 25) return 0x22c55e;
                if (score <= 50) return 0xfacc15;
                if (score <= 75) return 0xf59e0b;
                return 0xf43f5e;
            }
            if (score <= 25) return 0xef4444;
            if (score <= 50) return 0xf59e0b;
            if (score <= 75) return 0xfacc15;
            return 0x22c55e;
        };

        if (!scene.climateIndicatorRows) return;
        Object.entries(scene.climateIndicatorRows).forEach(([id, row]) => {
            row.label.setText(Strings.get(`ind_${id}`));
            const score = Math.round(computed[id] || 0);
            row.scoreText.setText(`${score}/100`);

            const barWidth = row.barBg.width;
            row.fill.width = (barWidth * score) / 100;
            row.fill.setFillStyle(scoreToColor(id, score));

            const baseline = scene.climateBaseline[scene.gameData.is2016 ? 'past' : 'future'];
            const baselineScore = baseline ? Math.round(baseline[id] || 0) : score;
            const delta = score - baselineScore;
            const direction = delta === 0
                ? Strings.get('deltaBaseline')
                : (delta > 0 ? Strings.get('deltaUp', { n: delta }) : Strings.get('deltaDown', { n: Math.abs(delta) }));
            row.status.setText(`${scoreToStatus(id, score)}  ${direction}`);
        });
    }

    applyLanguage() {
        const scene = this.scene;
        if (scene.climateDashboardTitle) scene.climateDashboardTitle.setText(Strings.get('climateDashboardTitle'));
        if (scene.climateCloseBtn) scene.climateCloseBtn.setText(Strings.get('closePanelX'));
        if (scene.heatMapButton) {
            scene.heatMapButton.setText(Strings.get(scene.heatMapVisible ? 'heatMapToggleOn' : 'heatMapToggleOff'));
        }
        if (scene.heatMapLegend) scene.heatMapLegend.setText(Strings.get('heatMapLegend'));
        if (scene.climateScienceBtn) scene.climateScienceBtn.setText(Strings.get('scienceJournalBtn'));
        this.refreshDashboard();
        if (scene.heatMapVisible) this.updateHeatMap();
    }
}
