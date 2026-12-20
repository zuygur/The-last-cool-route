// ClimateEventSystem.js - Climate event schedule, 3-tab navigation, forecast warnings, preparedness, and Events Panel UI

class ClimateEventSystem {
    constructor(scene) {
        this.scene = scene;
    }

    getEventOrder() {
        return ['heatwave', 'waterCrisis', 'flashFlood'];
    }

    getSchedule() {
        return {
            heatwave: { warnAt: 60, strikeAt: 180, day: 1, warnTime: '09:00', strikeTime: '11:00' },
            waterCrisis: { warnAt: 270, strikeAt: 390, day: 1, warnTime: '12:30', strikeTime: '14:30' },
            flashFlood: { warnAt: 480, strikeAt: 600, day: 1, warnTime: '16:00', strikeTime: '18:00' }
        };
    }

    getImpactTable() {
        return {
            heatwave: {
                prepared:   { ec: 15,  temp: 0,   heat: -4, water: 0,   wellbeing: 6,   damage: 0 },
                partial:    { ec: -10, temp: 0.8, heat: 5,  water: 0,   wellbeing: -5,  damage: 0 },
                unprepared: { ec: -25, temp: 2.0, heat: 12, water: 0,   wellbeing: -12, damage: 1 }
            },
            waterCrisis: {
                prepared:   { ec: 15,  temp: 0,   heat: 0,  water: 5,   wellbeing: 6,   damage: 0 },
                partial:    { ec: -10, temp: 0,   heat: 0,  water: -6,  wellbeing: -5,  damage: 0 },
                unprepared: { ec: -25, temp: 0,   heat: 0,  water: -14, wellbeing: -12, damage: 1 }
            },
            flashFlood: {
                prepared:   { ec: 15,  temp: 0,   heat: 0,  water: 6,   wellbeing: 6,   damage: 0 },
                partial:    { ec: -10, temp: 0,   heat: 2,  water: -5,  wellbeing: -5,  damage: 0 },
                unprepared: { ec: -30, temp: 0,   heat: 0,  water: -12, wellbeing: -14, damage: 1 }
            }
        };
    }

    getActiveEventId() {
        const events = this.scene.gameData?.climateEvents;
        const order = this.getEventOrder();
        if (!events) return 'heatwave';
        const firstUnresolved = order.find(id => events[id] && !events[id].consequenceApplied);
        if (firstUnresolved) {
            events.active = firstUnresolved;
            return firstUnresolved;
        }
        if (order.includes(events.active)) return events.active;
        events.active = 'flashFlood';
        return 'flashFlood';
    }

    getViewedEventId() {
        const events = this.scene.gameData?.climateEvents;
        const order = this.getEventOrder();
        if (!events) return 'heatwave';
        if (order.includes(events.viewedEvent)) {
            return events.viewedEvent;
        }
        const fallback = order.includes(events.active) ? events.active : this.getActiveEventId();
        events.viewedEvent = fallback;
        return fallback;
    }

    selectViewedEvent(eventId) {
        const events = this.scene.gameData?.climateEvents;
        const order = this.getEventOrder();
        if (!events || !order.includes(eventId)) return false;
        // Switching tabs strictly changes viewedEvent without altering active event, clock, or resolution state.
        events.viewedEvent = eventId;
        this.scene.hideTaskTooltip?.();
        this.refreshEventsPanel();
        return true;
    }

    getTabStatusVisual(eventId) {
        const events = this.scene.gameData?.climateEvents || {};
        const ev = events[eventId] || {};
        const activeId = this.getActiveEventId();
        if (ev.consequenceApplied) {
            if (ev.outcome === 'prepared') return { icon: '✅', color: '#4ade80' };
            if (ev.outcome === 'partial') return { icon: '⚠️', color: '#fbbf24' };
            return { icon: '💥', color: '#fb7185' };
        }
        if (ev.prepared) return { icon: '🛡️', color: '#86efac' };
        if (ev.status === 'warning') return { icon: '⚠️', color: '#fb923c' };
        if (activeId === eventId) return { icon: '▶', color: '#7dd3fc' };
        return { icon: '⏳', color: '#94a3b8' };
    }

    createEventsPanel() {
        const scene = this.scene;
        scene.eventsPanelVisible = false;
        const eventPanelX = Math.max(250, Math.min(scene.cameras.main.width - 550, scene.cameras.main.width * 0.38));
        scene.eventsPanel = scene.add.container(eventPanelX, 136);
        scene.eventsPanel.setScrollFactor(0);
        scene.eventsPanel.setDepth(2800);
        scene.eventsPanel.ignoreCull = true;
        scene.eventsPanel.setVisible(false);

        const border = scene.add.rectangle(260, 218, 524, 440, 0x38bdf8, 1);
        const bg = scene.add.rectangle(260, 218, 520, 436, 0x0f172a, 0.98);
        bg.setInteractive();
        bg.on('pointerdown', pointer => pointer?.event?.stopPropagation());

        const title = scene.add.text(18, 14, Strings.get('eventsPanelTitle'), {
            fontSize: '18px', color: '#fcd34d', fontStyle: 'bold'
        });
        scene.eventsPanelTitle = title;

        const closeBg = scene.add.rectangle(490, 25, 28, 26, 0xbe123c, 1);
        closeBg.setStrokeStyle(1, 0xfda4af);
        closeBg.setInteractive({ useHandCursor: true });
        closeBg.on('pointerover', () => closeBg.setFillStyle(0xe11d48));
        closeBg.on('pointerout', () => closeBg.setFillStyle(0xbe123c));
        closeBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.toggleEventsPanel(false);
        });
        const close = scene.add.text(490, 25, '✕', {
            fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        // 3-Event selector tab bar (Heatwave | Water Crisis | Flash Flood)
        scene.eventTabs = {};
        const tabElements = [];
        const order = this.getEventOrder();
        const tabW = 156;
        const tabH = 28;
        const tabGap = 8;
        const tabStartX = 18;
        const tabY = 60;
        order.forEach((eventId, idx) => {
            const cx = tabStartX + idx * (tabW + tabGap) + tabW / 2;
            const tabBg = scene.add.rectangle(cx, tabY, tabW, tabH, 0x1e293b, 1);
            tabBg.setStrokeStyle(1, 0x334155);
            tabBg.setInteractive({ useHandCursor: true });
            tabBg.on('pointerover', () => {
                if (this.getViewedEventId() !== eventId) tabBg.setFillStyle(0x334155, 1);
            });
            tabBg.on('pointerout', () => {
                if (this.getViewedEventId() !== eventId) tabBg.setFillStyle(0x1e293b, 1);
            });
            tabBg.on('pointerdown', pointer => {
                pointer?.event?.stopPropagation();
                this.selectViewedEvent(eventId);
            });
            const tabLabel = scene.add.text(cx, tabY, Strings.get(`eventTab_${eventId}`), {
                fontSize: '11px', fontFamily: 'Arial', color: '#cbd5e1', fontStyle: 'bold'
            }).setOrigin(0.5);
            scene.eventTabs[eventId] = { bg: tabBg, label: tabLabel };
            tabElements.push(tabBg, tabLabel);
        });

        scene.eventText = scene.add.text(18, 84, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#f1f5f9', wordWrap: { width: 484 }, lineSpacing: 4
        });

        scene.eventTasksHeader = scene.add.text(18, 192, Strings.get('eventWhatToBuild'), {
            fontSize: '12px', fontFamily: 'Arial', color: '#7dd3fc', fontStyle: 'bold'
        });
        scene.eventTasksContainer = scene.add.container(0, 214);

        scene.eventStatusText = scene.add.text(18, 310, '', {
            fontSize: '12px', fontFamily: 'Arial', color: '#cbd5e1', wordWrap: { width: 484 }, lineSpacing: 4
        });

        const footerDivider = scene.add.rectangle(260, 374, 484, 1, 0x334155, 0.85);

        scene.eventActionBg = scene.add.rectangle(260, 405, 340, 34, 0x38bdf8, 1);
        scene.eventActionBg.setStrokeStyle(1, 0x7dd3fc);
        scene.eventActionBg.setInteractive({ useHandCursor: true });
        scene.eventActionBg.on('pointerover', () => scene.eventActionBg?.setFillStyle(0x0ea5e9));
        scene.eventActionBg.on('pointerout', () => scene.eventActionBg?.setFillStyle(0x38bdf8));
        scene.eventActionBg.on('pointerdown', pointer => {
            pointer?.event?.stopPropagation();
            this.onActionClick();
        });

        scene.eventAction = scene.add.text(260, 405, Strings.get('eventActionPrepare'), {
            fontSize: '13px', fontFamily: 'Arial', color: '#0f172a', fontStyle: 'bold'
        }).setOrigin(0.5);

        const allPanelEls = [
            border, bg, title, closeBg, close, ...tabElements,
            scene.eventText, scene.eventTasksHeader, scene.eventTasksContainer,
            scene.eventStatusText, footerDivider, scene.eventActionBg, scene.eventAction
        ];
        allPanelEls.forEach(el => {
            el.setScrollFactor(0);
            el.ignoreCull = true;
        });
        scene.eventsPanel.add(allPanelEls);

        scene.repositionClimateEventsPanel = () => this.repositionEventsPanel();
        scene.repositionClimateDashboard = () => scene.climateSystem.repositionDashboard();
        if (scene.handleScaleResize) {
            scene.scale.off('resize', scene.handleScaleResize);
        }
        scene.handleScaleResize = () => {
            scene.repositionClimateEventsPanel?.();
            scene.repositionClimateDashboard?.();
            scene.repositionTutorialUI?.();
        };
        scene.scale.on('resize', scene.handleScaleResize);
        scene.setContainerInputEnabled(scene.eventsPanel, false);
    }

    repositionEventsPanel() {
        const scene = this.scene;
        if (!scene.eventsPanel || !scene.eventsPanel.scene || !scene.cameras?.main) return;
        const width = scene.cameras.main.width;
        scene.eventsPanel.x = Math.max(250, Math.min(width - 550, width * 0.38));
    }

    onActionClick() {
        const scene = this.scene;
        const events = scene.gameData?.climateEvents;
        if (!events) return;
        const order = this.getEventOrder();
        const allResolved = order.every(id => events[id]?.consequenceApplied);
        if (allResolved) {
            if (scene.gameData.is2016) {
                this.toggleEventsPanel(false);
                scene.openTimeMachinePanel?.();
            }
            return;
        }
        const viewedId = this.getViewedEventId();
        const event = events[viewedId];
        if (!scene.gameData.is2016) {
            this.prepareActiveEvent(viewedId);
            return;
        }
        if (event && (event.prepared || event.consequenceApplied)) {
            this.advanceEvent();
        } else {
            this.prepareActiveEvent(viewedId);
        }
    }

    toggleEventsPanel(forceState) {
        const scene = this.scene;
        const next = forceState !== undefined ? !!forceState : !scene.eventsPanelVisible;
        if (next) {
            if (scene.climateDashboardVisible) scene.toggleClimateDashboard?.(false);
            if (scene.infoPanelBg?.visible) scene.hideInfoPanel?.();
            scene.hideTaskTooltip?.();
        }
        scene.eventsPanelVisible = next;
        scene.eventsPanel.setVisible(scene.eventsPanelVisible);
        scene.eventsPanel.setActive(scene.eventsPanelVisible);
        scene.setContainerInputEnabled(scene.eventsPanel, scene.eventsPanelVisible);
        if (scene.eventsPanelVisible) {
            this.repositionEventsPanel();
            this.refreshEventsPanel();
            this.maybeAnnounceActive();
            scene.notifyTutorialAction('eventsOpened');
        } else {
            scene.hideTaskTooltip?.();
        }
    }

    evaluateProgression() {
        const scene = this.scene;
        if (!scene.gameData || scene.gameData.gameEnded || scene.tutorialState?.active) return;
        // Day 1 climate events progress strictly on the 2016 timeline; pause while in 2026.
        if (!scene.gameData.is2016) return;
        const events = scene.gameData.climateEvents;
        const schedule = this.getSchedule();
        const order = this.getEventOrder();
        const elapsed = scene.gameData.eraClocks?.past?.elapsedMinutes ?? scene.gameData.elapsedMinutes ?? 0;

        // Ensure viewedEvent is initialized once, but never overwrite a user's selected tab.
        if (!order.includes(events.viewedEvent)) {
            events.viewedEvent = order.includes(events.active) ? events.active : 'heatwave';
        }

        for (let i = 0; i < order.length; i += 1) {
            const eventId = order[i];
            const ev = events[eventId];
            const spec = schedule[eventId];
            if (!ev || !spec) continue;
            if (ev.consequenceApplied) continue;

            // Update chronological active cursor only (never touch events.viewedEvent).
            events.active = eventId;
            if (ev.status === 'locked') ev.status = 'pending';

            if (!ev.warnSent && elapsed >= spec.warnAt) {
                ev.warnSent = true;
                if (!ev.prepared) {
                    ev.status = 'warning';
                }
                scene.hud?.setEventsWarning(!ev.prepared);
                const msg = Strings.get('eventWarningToast', {
                    name: Strings.get(`event_${eventId}_name`),
                    day: spec.day,
                    time: spec.strikeTime,
                    hint: Strings.get(`event_${eventId}_hint`)
                });
                scene.notify(msg, 'warning', 4200);
                scene.scienceCardSystem?.evaluateUnlocks();
                if (scene.eventsPanelVisible) this.refreshEventsPanel();
                scene.saveGame(false);
            }

            if (elapsed >= spec.strikeAt) {
                this.resolveEvent(eventId);
                const nextUnresolved = order.find(id => events[id] && !events[id].consequenceApplied);
                if (nextUnresolved) {
                    events.active = nextUnresolved;
                    if (events[nextUnresolved].status === 'locked') {
                        events[nextUnresolved].status = 'pending';
                    }
                }
                const activeAfter = events.active;
                const warnAfter = !!(activeAfter && events[activeAfter] && !events[activeAfter].consequenceApplied && events[activeAfter].status === 'warning');
                scene.hud?.setEventsWarning(warnAfter);
                scene.checkEndgameConditions();
                if (scene.eventsPanelVisible) this.refreshEventsPanel();
            }
            break;
        }
    }

    evaluatePreparedness(eventId) {
        const scene = this.scene;
        scene.refreshClimateDashboard();
        const placed = (typeof scene.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems()
            : (scene.placedItems || []);
        const countType = (type) => placed.filter(p => p.type === type).length;
        const ev = scene.gameData.climateEvents?.[eventId] || {};
        const state = scene.climateState || {};

        if (eventId === 'heatwave') {
            const coolingUnits = countType('sapling') + countType('shadeAwning') + countType('greenRoof') + countType('fountain');
            const elifDone = scene.buildMissionProgress('elifHelp').every(item => item.done);
            if (ev.prepared || (coolingUnits >= 4 && (elifDone || (state.urbanHeat ?? 70) <= 55))) {
                return 'prepared';
            }
            if (coolingUnits >= 2 || (state.urbanHeat ?? 70) <= 62) {
                return 'partial';
            }
            return 'unprepared';
        }

        if (eventId === 'waterCrisis') {
            const waterUnits = countType('rainCollector') + countType('waterSaving') + countType('droughtGreen');
            if (ev.prepared || waterUnits >= 3 || (state.waterSecurity ?? 15) >= 45) {
                return 'prepared';
            }
            if (waterUnits >= 1 || (state.waterSecurity ?? 15) >= 28) {
                return 'partial';
            }
            return 'unprepared';
        }

        const permCount = countType('permeablePavement');
        const floodUnits = permCount + countType('greenRoof') + countType('rainCollector');
        if (ev.prepared || (floodUnits >= 3 && permCount >= 1)) {
            return 'prepared';
        }
        if (floodUnits >= 1) {
            return 'partial';
        }
        return 'unprepared';
    }

    resolveEvent(eventId) {
        const scene = this.scene;
        const events = scene.gameData.climateEvents;
        const ev = events?.[eventId];
        if (!ev || ev.consequenceApplied) return null;

        const tier = this.evaluatePreparedness(eventId);
        const impacts = scene.gameData.eventImpacts || {
            tempDelta: 0, heatDelta: 0, waterDelta: 0, wellbeingDelta: 0, ecNet: 0, damageCount: 0, preparedCount: 0
        };
        scene.gameData.eventImpacts = impacts;

        const impactTable = this.getImpactTable();
        const delta = impactTable[eventId]?.[tier] || impactTable.heatwave.partial;
        impacts.tempDelta = Number(((impacts.tempDelta || 0) + delta.temp).toFixed(2));
        impacts.heatDelta = (impacts.heatDelta || 0) + delta.heat;
        impacts.waterDelta = (impacts.waterDelta || 0) + delta.water;
        impacts.wellbeingDelta = (impacts.wellbeingDelta || 0) + delta.wellbeing;
        impacts.damageCount = (impacts.damageCount || 0) + delta.damage;
        if (tier === 'prepared') impacts.preparedCount = (impacts.preparedCount || 0) + 1;

        const prevEc = scene.gameData.ec || 0;
        scene.gameData.ec = Math.max(0, prevEc + delta.ec);
        impacts.ecNet = (impacts.ecNet || 0) + (scene.gameData.ec - prevEc);
        scene.hud?.updateEC(scene.gameData.ec);

        ev.consequenceApplied = true;
        ev.outcome = tier;
        ev.status = 'resolved';
        ev.prepared = tier === 'prepared';
        ev.resolvedAt = Date.now();
        events.lastResolved = eventId;

        scene.updateLiveTemperature();
        scene.refreshClimateDashboard();
        scene.scienceCardSystem?.evaluateUnlocks();

        const name = Strings.get(`event_${eventId}_name`);
        const summary = Strings.get(`eventOutcomeSummary_${tier}`, { name, ec: Math.abs(delta.ec) });
        const tone = tier === 'prepared' ? 'success' : 'warning';
        scene.notify(summary, tone, 4200);
        scene.showInfoPanel(
            Strings.get('eventImpactModalTitle', { name }),
            `${Strings.get(`eventOutcomeBadge_${tier}`)}\n\n${summary}`,
            'info'
        );
        scene.saveGame(false);
        return tier;
    }

    maybeAnnounceActive() {
        const scene = this.scene;
        const events = scene.gameData.climateEvents;
        const active = this.getActiveEventId();
        if (!active || !events[active] || events[active].announced || events[active].consequenceApplied) return;
        events[active].announced = true;
        const msg = Strings.get(`event_${active}_announce`);
        scene.showInfoPanel(Strings.get('eventBeginsTitle'), msg, 'info');
        scene.notify(msg, 'warning', 3600);
    }

    advanceEvent() {
        const scene = this.scene;
        const events = scene.gameData.climateEvents;
        const order = this.getEventOrder();
        const viewedId = this.getViewedEventId();
        const currentIndex = Math.max(0, order.indexOf(viewedId));

        // If the viewed event is prepared and unresolved, resolve it idempotently once.
        if (viewedId && events[viewedId]?.prepared && !events[viewedId].consequenceApplied) {
            this.resolveEvent(viewedId);
        }

        // Keep chronological active cursor on the earliest unresolved event.
        const firstUnresolved = order.find(id => events[id] && !events[id].consequenceApplied);
        if (firstUnresolved) {
            events.active = firstUnresolved;
            if (events[firstUnresolved].status === 'locked') {
                events[firstUnresolved].status = 'pending';
            }
        }

        // Move viewed tab to the next unresolved event after currentIndex (wrapping if needed).
        let nextViewed = null;
        for (let offset = 1; offset <= order.length; offset += 1) {
            const candidate = order[(currentIndex + offset) % order.length];
            if (events[candidate] && !events[candidate].consequenceApplied) {
                nextViewed = candidate;
                break;
            }
        }

        if (nextViewed) {
            events.viewedEvent = nextViewed;
        }

        const activeNow = events.active;
        const warnNow = !!(activeNow && events[activeNow] && !events[activeNow].consequenceApplied && events[activeNow].status === 'warning');
        scene.hud?.setEventsWarning(warnNow);

        // Always refresh the panel (including after the 3rd event resolves) so no stale Next button remains.
        this.refreshEventsPanel();
        if (nextViewed && nextViewed === events.active) {
            this.maybeAnnounceActive();
        }
        scene.checkEndgameConditions();
        scene.saveGame(false);
    }

    refreshEventsPanel() {
        const scene = this.scene;
        if (!scene.eventText || !scene.eventAction) return;
        const events = scene.gameData.climateEvents;
        const schedule = this.getSchedule();
        const order = this.getEventOrder();
        const activeId = this.getActiveEventId();
        const viewedId = this.getViewedEventId();
        const event = events[viewedId];
        const allResolved = order.every(id => events[id]?.consequenceApplied);

        // Update 3-event tab bar visuals and localized titles
        if (scene.eventTabs) {
            order.forEach(eventId => {
                const tab = scene.eventTabs[eventId];
                if (!tab) return;
                const isSelected = eventId === viewedId;
                const badge = this.getTabStatusVisual(eventId);
                tab.label.setText(`${badge.icon} ${Strings.get(`eventTab_${eventId}`)}`);
                tab.label.setColor(isSelected ? '#f8fafc' : badge.color);
                tab.bg.setFillStyle(isSelected ? 0x1e3a5f : 0x1e293b, 1);
                tab.bg.setStrokeStyle(isSelected ? 2 : 1, isSelected ? 0x38bdf8 : 0x334155);
                if (tab.bg.input) tab.bg.input.enabled = !!scene.eventsPanelVisible;
            });
        }

        // Compute concise state badge and status line for the currently viewed event
        let stateBadge;
        if (event.consequenceApplied && event.outcome) {
            stateBadge = Strings.get(`eventOutcomeBadge_${event.outcome}`);
        } else if (event.prepared) {
            stateBadge = Strings.get('eventStateBadge_prepared');
        } else if (event.status === 'warning') {
            stateBadge = Strings.get('eventStateBadge_warning');
        } else if (viewedId === activeId) {
            stateBadge = Strings.get('eventStateBadge_active');
        } else {
            stateBadge = Strings.get('eventStateBadge_upcoming');
        }

        let status;
        if (allResolved) {
            const outcomeLine = event.outcome ? `${Strings.get(`eventOutcomeBadge_${event.outcome}`)}\n` : '';
            status = `${outcomeLine}${Strings.get('eventStatusAllResolved')}`;
        } else if (event.consequenceApplied && event.outcome) {
            status = Strings.get(`eventOutcomeBadge_${event.outcome}`);
        } else if (event.prepared) {
            status = Strings.get('eventStatusPrepared');
        } else {
            const liveTier = this.evaluatePreparedness(viewedId);
            const readinessLine = Strings.get('eventLiveReadiness', { tier: Strings.get(`eventTier_${liveTier}`) });
            const stepLine = !scene.gameData.is2016
                ? Strings.get('eventStatusTravel2016')
                : (viewedId !== activeId && event.status === 'locked'
                    ? Strings.get('eventStatusUpcoming')
                    : Strings.get('eventStatusBuild2016'));
            status = `${readinessLine}\n${stepLine}`;
        }

        const spec = schedule[viewedId];
        const scheduleLine = spec && !event.consequenceApplied
            ? `\n${Strings.get('eventScheduleLine', { day: spec.day, time: spec.strikeTime })}  •  ${stateBadge}`
            : `\n${stateBadge}`;
        scene.eventText.setText(`🌡️ ${Strings.get(`event_${viewedId}_title`)}\n\n${Strings.get(`event_${viewedId}_body`)}${scheduleLine}`);

        const headerY = Math.max(176, Math.min(208, 84 + Math.ceil(scene.eventText.height || 84) + 10));
        if (scene.eventTasksHeader) {
            scene.eventTasksHeader.setText(Strings.get('eventWhatToBuild'));
            scene.eventTasksHeader.y = headerY;
        }
        const tasksTop = headerY + 20;
        let curTaskY = 0;
        if (scene.eventTasksContainer) {
            scene.eventTasksContainer.y = tasksTop;
            scene.eventTasksContainer.removeAll(true);
            const tasks = typeof TaskRegistry !== 'undefined'
                ? TaskRegistry.getTasksForEvent(scene, viewedId)
                : [];
            tasks.forEach((task) => {
                const rowY = curTaskY;
                const mark = task.done ? '✅' : '⬜';
                const rowText = scene.add.text(18, rowY + 2, `${mark} ${task.title}`, {
                    fontSize: '12px',
                    fontFamily: 'Arial',
                    color: task.done ? '#86efac' : '#f1f5f9',
                    wordWrap: { width: 428 }
                }).setOrigin(0, 0);
                rowText.setScrollFactor(0);
                rowText.ignoreCull = true;

                const rowH = Math.max(26, Math.ceil(rowText.height || 18) + 8);
                const iconOffsetY = rowY + Math.min(12, Math.floor(rowH / 2));
                const infoBtn = scene.createTaskInfoIcon(474, iconOffsetY, task.tooltip, () => {
                    return {
                        x: (scene.eventsPanel?.x || 486) + 474,
                        y: (scene.eventsPanel?.y || 136) + tasksTop + iconOffsetY
                    };
                });
                infoBtn.bg.setScrollFactor(0);
                infoBtn.label.setScrollFactor(0);
                if (infoBtn.bg.input) infoBtn.bg.input.enabled = !!scene.eventsPanelVisible;
                scene.eventTasksContainer.add([rowText, infoBtn.bg, infoBtn.label]);
                curTaskY += rowH;
            });
        }

        if (scene.eventStatusText) {
            scene.eventStatusText.setText(status);
            scene.eventStatusText.y = Math.min(328, Math.max(296, tasksTop + curTaskY + 6));
        }

        let actionLabel = '';
        let showAction = false;
        if (allResolved) {
            if (scene.gameData.is2016) {
                actionLabel = Strings.get('eventActionTravel2026');
                showAction = true;
            }
        } else if (!scene.gameData.is2016) {
            actionLabel = Strings.get('eventActionTravel');
            showAction = !event.consequenceApplied;
        } else if (event.consequenceApplied) {
            actionLabel = Strings.get('eventActionNext');
            showAction = true;
        } else if (event.prepared) {
            actionLabel = Strings.get('eventActionResolveNext');
            showAction = true;
        } else {
            actionLabel = Strings.get('eventActionCheck');
            showAction = true;
        }

        scene.eventAction.setText(actionLabel);
        scene.eventAction.setVisible(showAction);
        if (scene.eventActionBg) {
            scene.eventActionBg.setVisible(showAction);
            if (scene.eventActionBg.input) {
                scene.eventActionBg.input.enabled = showAction && scene.eventsPanelVisible;
            }
        }
    }

    prepareActiveEvent(targetEventId) {
        const scene = this.scene;
        const events = scene.gameData.climateEvents;
        const targetId = targetEventId || this.getViewedEventId();
        const missionByEvent = { heatwave: 'elifHelp', waterCrisis: 'zeynepHelp', flashFlood: 'hasanHelp' };
        if (!scene.gameData.is2016) {
            scene.showInfoPanel(Strings.get('eventTravelRequiredTitle'), Strings.get('eventTravelRequiredBody'), 'info');
            return;
        }
        const ev = events[targetId];
        if (!ev || ev.consequenceApplied) {
            this.refreshEventsPanel();
            return;
        }
        const progress = scene.buildMissionProgress(missionByEvent[targetId]);
        if (progress.length && progress.every(item => item.done)) {
            ev.prepared = true;
            ev.status = 'prepared';
            const activeId = this.getActiveEventId();
            if (targetId === activeId) {
                scene.hud?.setEventsWarning(false);
            }
            scene.showInfoPanel(Strings.get('eventPreparedTitle'), Strings.get('eventPreparedBody'), 'info');
            this.refreshEventsPanel();
            scene.saveGame(false);
        } else {
            const incompleteKey = `event_${targetId}_incomplete`;
            const guidanceText = Strings.data[Strings.currentLang]?.[incompleteKey] || Strings.data.en[incompleteKey]
                ? Strings.get(incompleteKey)
                : Strings.get('eventIncompleteDefault');
            scene.showInfoPanel(Strings.get('eventIncompleteTitle'), guidanceText, 'info');
        }
    }

    applyLanguage() {
        const scene = this.scene;
        if (scene.eventsPanelTitle) scene.eventsPanelTitle.setText(Strings.get('eventsPanelTitle'));
        this.refreshEventsPanel();
    }
}
