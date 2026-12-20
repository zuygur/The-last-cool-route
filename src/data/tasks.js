// tasks.js - Single source of truth for mission & climate-event tasks, completion rules, and tooltips

const TaskRegistry = {
    missionMap: {
        meryemHelp: [
            {
                id: 'meryem_busStop',
                itemId: 'busStop',
                titleKey: 'task_meryem_1_title',
                tooltipKey: 'task_meryem_1_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'busStop' && Math.abs(p.x - 440) < 400 && Math.abs(p.y - 380) < 400
                )
            },
            {
                id: 'meryem_sapling',
                itemId: 'sapling',
                titleKey: 'task_meryem_2_title',
                tooltipKey: 'task_meryem_2_tip',
                check: (placed) => placed.filter(p => p.type === 'sapling').length >= 2
            }
        ],
        elifHelp: [
            {
                id: 'elif_sapling',
                itemId: 'sapling',
                titleKey: 'task_elif_1_title',
                tooltipKey: 'task_elif_1_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'sapling' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
                )
            },
            {
                id: 'elif_awning',
                itemId: 'shadeAwning',
                titleKey: 'task_elif_2_title',
                tooltipKey: 'task_elif_2_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'shadeAwning' && Math.abs(p.x - 1620) < 400 && Math.abs(p.y - 420) < 400
                )
            }
        ],
        denizHelp: [
            {
                id: 'deniz_bike2',
                itemId: 'bikeLane',
                titleKey: 'task_deniz_1_title',
                tooltipKey: 'task_deniz_1_tip',
                check: (placed) => placed.filter(p => p.type === 'bikeLane').length >= 2
            },
            {
                id: 'deniz_bike4',
                itemId: 'bikeLane',
                titleKey: 'task_deniz_2_title',
                tooltipKey: 'task_deniz_2_tip',
                check: (placed) => placed.filter(p => p.type === 'bikeLane').length >= 4
            }
        ],
        ayseHelp: [
            {
                id: 'ayse_saplings',
                itemId: 'sapling',
                titleKey: 'task_ayse_1_title',
                tooltipKey: 'task_ayse_1_tip',
                check: (placed) => placed.filter(p =>
                    p.type === 'sapling' && Math.abs(p.x - 1620) < 420 && Math.abs(p.y - 820) < 420
                ).length >= 3
            },
            {
                id: 'ayse_greenRoof',
                itemId: 'greenRoof',
                titleKey: 'task_ayse_2_title',
                tooltipKey: 'task_ayse_2_tip',
                check: (placed) => placed.some(p => p.type === 'greenRoof')
            },
            {
                id: 'ayse_shade',
                itemId: 'shadeAwning',
                titleKey: 'task_ayse_3_title',
                tooltipKey: 'task_ayse_3_tip',
                check: (placed) => {
                    const local = placed.filter(p => Math.abs(p.x - 1620) < 420 && Math.abs(p.y - 820) < 420);
                    return local.some(p => p.type === 'shadeAwning') ||
                        local.filter(p => p.type === 'sapling').length >= 5;
                }
            }
        ],
        hasanHelp: [
            {
                id: 'hasan_greenRoof',
                itemId: 'greenRoof',
                titleKey: 'task_hasan_1_title',
                tooltipKey: 'task_hasan_1_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'greenRoof' && Math.abs(p.x - 500) <= 750 && Math.abs(p.y - 820) <= 520
                )
            },
            {
                id: 'hasan_pavement',
                itemId: 'permeablePavement',
                titleKey: 'task_hasan_2_title',
                tooltipKey: 'task_hasan_2_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'permeablePavement' && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 820) < 400
                )
            },
            {
                id: 'hasan_collector',
                itemId: 'rainCollector',
                titleKey: 'task_hasan_3_title',
                tooltipKey: 'task_hasan_3_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'rainCollector' && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 820) < 400
                )
            }
        ],
        zeynepHelp: [
            {
                id: 'zeynep_collector',
                itemId: 'rainCollector',
                titleKey: 'task_zeynep_1_title',
                tooltipKey: 'task_zeynep_1_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'rainCollector' && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 1220) < 400
                )
            },
            {
                id: 'zeynep_waterSaving',
                itemId: 'waterSaving',
                titleKey: 'task_zeynep_2_title',
                tooltipKey: 'task_zeynep_2_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'waterSaving' && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 1220) < 400
                )
            },
            {
                id: 'zeynep_droughtGreen',
                itemId: 'droughtGreen',
                titleKey: 'task_zeynep_3_title',
                tooltipKey: 'task_zeynep_3_tip',
                check: (placed) => placed.some(p =>
                    p.type === 'droughtGreen' && Math.abs(p.x - 500) < 400 && Math.abs(p.y - 1220) < 400
                )
            }
        ]
    },

    eventMissionMap: {
        heatwave: 'elifHelp',
        waterCrisis: 'zeynepHelp',
        flashFlood: 'hasanHelp'
    },

    getTasksForMission(scene, missionKey) {
        const defs = this.missionMap[missionKey] || [];
        const placed = (typeof scene?.getActiveEraPlacedItems === 'function')
            ? scene.getActiveEraPlacedItems()
            : (scene?.placedItems || []);
        return defs.map(def => {
            const itemName = Strings.get(`item_${def.itemId}_name`);
            const done = !!def.check(placed);
            return {
                id: def.id,
                missionKey,
                itemId: def.itemId,
                itemName,
                title: Strings.get(def.titleKey, { item: itemName }),
                tooltip: Strings.get(def.tooltipKey, { item: itemName }),
                done
            };
        });
    },

    getTasksForEvent(scene, eventId) {
        const missionKey = this.eventMissionMap[eventId];
        return missionKey ? this.getTasksForMission(scene, missionKey) : [];
    }
};
