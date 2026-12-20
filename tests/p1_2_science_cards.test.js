// tests/p1_2_science_cards.test.js - Automated verification for P1-2 Science Cards & Science Journal
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadSandbox(initialStore = {}) {
    const store = { ...initialStore };
    const sandbox = {
        console, Math, Number, Object, Array, Set, Date, JSON,
        document: { title: '', documentElement: { lang: 'en' } },
        window: {
            localStorage: {
                getItem: k => (k in store ? store[k] : null),
                setItem: (k, v) => { store[k] = String(v); },
                removeItem: k => { delete store[k]; }
            }
        },
        Phaser: {
            Scene: class Scene { constructor(cfg) { this.cfg = cfg; } },
            Scenes: { Events: { SHUTDOWN: 'shutdown' } },
            Math: { Clamp: (v, min, max) => Math.max(min, Math.min(max, v)) }
        }
    };
    vm.createContext(sandbox);
    const files = [
        'src/data/strings.js',
        'src/data/tasks.js',
        'src/data/scienceCards.js',
        'src/systems/SaveSystem.js',
        'src/systems/ScienceCardSystem.js',
        'src/systems/ClimateSystem.js',
        'src/systems/ClimateEventSystem.js',
        'src/systems/EndgameSystem.js'
    ];
    for (const rel of files) {
        let code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        code = code.replace(/^class\s+(\w+)/gm, 'globalThis.$1 = class $1');
        code = code.replace(/^const\s+(Strings|TaskRegistry|ScienceCardsData)\s*=/gm, 'globalThis.$1 =');
        vm.runInContext(code, sandbox, { filename: rel });
    }
    return { sb: sandbox, store };
}

function makeScene(sb, opts = {}) {
    const placedItems = (opts.placed || []).map((p, i) => ({
        id: i + 1, type: p.type, x: p.x || 500, y: p.y || 420, eraBuilt: p.eraBuilt || 2016
    }));
    const scene = {
        placedItems,
        climateBaseline: { past: null, future: null },
        climateHistory: { past: null, future: null },
        climateState: null,
        climateDashboardVisible: !!opts.dashboardVisible,
        heatMapVisible: false,
        gameData: {
            is2016: opts.is2016 !== undefined ? opts.is2016 : true,
            day: 1,
            hour: opts.hour ?? 8,
            minute: opts.minute ?? 0,
            ec: opts.ec ?? 300,
            tmCharges: 4,
            maxTmCharges: 4,
            chargePackCost: 40,
            eraClocks: {
                past: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: true },
                future: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: opts.futureVisited === true }
            },
            missions: {
                meryemHelp: false, elifHelp: false, denizHelp: false,
                ayseHelp: false, hasanHelp: false, zeynepHelp: false,
                ...(opts.missions || {})
            },
            eventImpacts: {
                tempDelta: 0, heatDelta: 0, waterDelta: 0, wellbeingDelta: 0,
                ecNet: 0, damageCount: 0, preparedCount: 0
            },
            climateEvents: {
                heatwave: { status: 'pending', warnSent: false, prepared: false, consequenceApplied: false },
                waterCrisis: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false },
                flashFlood: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false },
                ...(opts.climateEvents || {})
            },
            scienceProgress: opts.scienceProgress || { unlocked: [] }
        },
        cameras: { main: { scrollX: 0, scrollY: 0 } },
        getActiveEraPlacedItems(is2016 = this.gameData.is2016 !== false) {
            return is2016 ? this.placedItems.filter(p => (p.eraBuilt || 2016) === 2016) : this.placedItems;
        }
    };
    scene.climateSystem = new sb.ClimateSystem(scene);
    scene.endgameSystem = new sb.EndgameSystem(scene);
    scene.scienceCardSystem = new sb.ScienceCardSystem(scene);
    scene.climateSystem.refreshDashboard();
    return scene;
}

let passed = 0;
function test(name, fn) {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
}

// 1. Exactly 12 distinct cards with all 5 sections in EN and TR + credible URLs
test('Exactly 12 distinct Science Cards with complete EN/TR parity, 5 required sections, and valid URLs', () => {
    const { sb } = loadSandbox();
    const cards = sb.ScienceCardSystem.getCards();
    assert.strictEqual(cards.length, 12, 'Must define exactly 12 Science Cards');

    const ids = new Set();
    const requiredTextFields = ['title', 'unlockHint', 'whatItDoes', 'howItWorks', 'scaleOfImpact', 'limitations'];
    const trustedDomains = [
        'epa.gov', 'ipcc.ch', 'unep.org', 'who.int', 'wmo.int', 'unwater.org',
        'drought.gov', 'weather.gov', 'science.nasa.gov', 'doi.org'
    ];

    cards.forEach(card => {
        assert(typeof card.id === 'string' && card.id.length > 0);
        assert(!ids.has(card.id), `Duplicate card id: ${card.id}`);
        ids.add(card.id);
        assert(card.unlockRule && typeof card.unlockRule.type === 'string', `Missing unlockRule on ${card.id}`);

        for (const lang of ['en', 'tr']) {
            const loc = card[lang];
            assert(loc && typeof loc === 'object', `Missing ${lang} content on ${card.id}`);
            for (const field of requiredTextFields) {
                assert(typeof loc[field] === 'string' && loc[field].trim().length >= 20,
                    `Missing or too-short ${lang}.${field} on ${card.id}`);
            }
            assert(Array.isArray(loc.sources) && loc.sources.length >= 1, `Missing ${lang}.sources on ${card.id}`);
            loc.sources.forEach(src => {
                assert(typeof src.title === 'string' && src.title.length > 5);
                assert(typeof src.org === 'string' && src.org.length > 2);
                assert(typeof src.url === 'string' && src.url.startsWith('https://'), `Invalid URL on ${card.id}: ${src.url}`);
                assert(trustedDomains.some(dom => src.url.includes(dom)), `Unexpected source domain: ${src.url}`);
            });
        }
        assert.strictEqual(card.en.sources.length, card.tr.sources.length, `Source count mismatch on ${card.id}`);
    });

    // Verify EN/TR string key parity across Strings.data
    assert.deepStrictEqual(Object.keys(sb.Strings.data.en).sort(), Object.keys(sb.Strings.data.tr).sort());
});

// 2. Scientific accuracy checks on key cards
test('Scientific accuracy assertions across Cooling Fountain, Solar Roof, Water Security, Carbon Footprint, and 2016-2026 framing', () => {
    const { sb } = loadSandbox();
    const byId = id => sb.ScienceCardSystem.getCardById(id);

    const fountainEn = `${byId('cooling_fountains').en.whatItDoes} ${byId('cooling_fountains').en.limitations}`.toLowerCase();
    assert(fountainEn.includes('not a vegetated rain garden') || fountainEn.includes('not a rain garden'));
    assert(fountainEn.includes('water'));

    const solarEn = `${byId('solar_roofs').en.whatItDoes} ${byId('solar_roofs').en.limitations}`.toLowerCase();
    assert(solarEn.includes('not directly reduce outdoor') || solarEn.includes('not cool outdoor'));

    const waterEn = byId('stormwater_vs_supply').en.whatItDoes.toLowerCase();
    assert(waterEn.includes('composite') && waterEn.includes('not a pure drinking-water'));

    const carbonEn = byId('bike_lanes').en.whatItDoes.toLowerCase();
    assert(carbonEn.includes('relative') && carbonEn.includes('not measured tonnes'));

    const uhiEn = byId('urban_heat_island').en.whatItDoes.toLowerCase();
    assert(uhiEn.includes('mediterranean heatwave') && uhiEn.includes('not +4°c of actual global warming'));
});

// 3. Deterministic unlocks for all 12 cards
test('All 12 cards unlock deterministically from exact gameplay milestones with zero randomness', () => {
    const { sb } = loadSandbox();
    const s = makeScene(sb, { is2016: true, placed: [] });
    assert.strictEqual(s.scienceCardSystem.getUnlockedCount(), 0);

    // 1. urban_trees
    s.placedItems.push({ id: 1, type: 'sapling', x: 500, y: 268, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['urban_trees']);
    // 2. green_roofs
    s.placedItems.push({ id: 2, type: 'greenRoof', x: 500, y: 420, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['green_roofs']);
    // 3. permeable_pavement
    s.placedItems.push({ id: 3, type: 'permeablePavement', x: 500, y: 620, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['permeable_pavement']);
    // 4. rainwater_harvesting
    s.placedItems.push({ id: 4, type: 'rainCollector', x: 500, y: 980, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['rainwater_harvesting']);
    // 3. Deterministic unlocks for all 12 cards (cooling_fountains strictly requires fountain, NOT shadeAwning)
    const coolingCard = sb.ScienceCardSystem.getCardById('cooling_fountains');
    assert.deepStrictEqual(Array.from(coolingCard.unlockRule.itemIds), ['fountain']);

    // Shade Awning alone must NOT unlock cooling_fountains
    s.placedItems.push({ id: 99, type: 'shadeAwning', x: 1620, y: 420, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), []);
    assert.strictEqual(s.scienceCardSystem.isUnlockedInRun('cooling_fountains'), false);

    // 5. cooling_fountains unlocks ONLY on fountain
    s.placedItems.push({ id: 5, type: 'fountain', x: 540, y: 580, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['cooling_fountains']);
    // 6. solar_roofs
    s.placedItems.push({ id: 6, type: 'solarRoof', x: 1060, y: 820, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['solar_roofs']);
    // 7. drought_vegetation
    s.placedItems.push({ id: 7, type: 'droughtGreen', x: 500, y: 1220, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['drought_vegetation']);
    // 8. bike_lanes
    s.placedItems.push({ id: 8, type: 'bikeLane', x: 400, y: 220, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['bike_lanes']);
    // 9. public_transport
    s.placedItems.push({ id: 9, type: 'busStop', x: 460, y: 268, eraBuilt: 2016 });
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['public_transport']);
    // 10. urban_heat_island
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks({ dashboardOpened: true })), ['urban_heat_island']);
    // 11. stormwater_vs_supply
    s.gameData.climateEvents.flashFlood.warnSent = true;
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['stormwater_vs_supply']);
    // 12. adaptation_equity
    s.gameData.missions.hasanHelp = true;
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), ['adaptation_equity']);

    assert.strictEqual(s.scienceCardSystem.getRunUnlockedCount(), 12);
    assert.strictEqual(s.scienceCardSystem.getGlobalUnlockedCount(), 12);
    // EC must remain completely untouched (300) — zero gameplay reward!
    assert.strictEqual(s.gameData.ec, 300);
});

// 8. New Game preserves global educational reading library without counting old unlocks as new-run progression
test('New Game keeps global reading library readable while keeping new-run progression cleanly isolated', () => {
    const { sb, store } = loadSandbox();
    const run1 = makeScene(sb, { is2016: true, placed: [{ type: 'sapling', x: 500, y: 268 }] });
    run1.scienceCardSystem.evaluateUnlocks({}, { silent: true });
    assert.strictEqual(run1.scienceCardSystem.getRunUnlockedCount(), 1);
    assert.strictEqual(run1.scienceCardSystem.getGlobalUnlockedCount(), 1);

    // Start New Game in fresh scene sharing localStorage
    const { sb: sbNew } = loadSandbox(store);
    const run2 = makeScene(sbNew, { is2016: true, placed: [], scienceProgress: { unlocked: [] } });
    // Old-run unlock must NOT appear in New Game's run progression
    assert.strictEqual(run2.scienceCardSystem.getRunUnlockedCount(), 0);
    assert.strictEqual(run2.scienceCardSystem.isUnlockedInRun('urban_trees'), false);
    // Yet global reading history stays accessible without enabling Study Mode
    assert.strictEqual(run2.scienceCardSystem.isUnlockedGlobally('urban_trees'), true);
    assert.strictEqual(run2.scienceCardSystem.canReadCard('urban_trees'), true);

    // Re-earning the milestone in New Game records it cleanly in run2 without disturbing global history
    run2.placedItems.push({ id: 1, type: 'sapling', x: 500, y: 268, eraBuilt: 2016 });
    const unlockedRun2 = run2.scienceCardSystem.evaluateUnlocks({}, { silent: true });
    assert.deepStrictEqual(Array.from(unlockedRun2), ['urban_trees']);
    // Verify In-Game MenuScene proxy ({ dataScene: run2 }) reads run2's active run progress cleanly
    const mockMenuScene = {};
    const menuProxy = new sbNew.ScienceCardSystem(mockMenuScene, { dataScene: run2 });
    assert.strictEqual(menuProxy.hasActiveRun(), true);
    assert.strictEqual(menuProxy.getRunUnlockedCount(), 1);
    assert.strictEqual(menuProxy.isUnlockedInRun('urban_trees'), true);
});

// 4. Idempotency
test('Unlocking cards is strictly idempotent and never duplicates entries or awards', () => {
    const { sb } = loadSandbox();
    const s = makeScene(sb, { placed: [{ type: 'sapling', x: 500, y: 268 }] });
    assert.strictEqual(s.scienceCardSystem.unlockCard('urban_trees', { silent: true }), true);
    assert.strictEqual(s.scienceCardSystem.unlockCard('urban_trees', { silent: true }), false);
    assert.strictEqual(s.scienceCardSystem.unlockCard('nonexistent_card', { silent: true }), false);
    assert.deepStrictEqual(Array.from(s.scienceCardSystem.evaluateUnlocks()), []);
    assert.strictEqual(s.scienceCardSystem.getRunUnlockedCount(), 1);
});

// 5. Study Mode OFF by default, unlocks read access without granting gameplay rewards or mutating earned unlocks
test('Study Mode is OFF by default, grants read access to all 12 cards without mutating earned unlocks or EC/missions', () => {
    const { sb, store } = loadSandbox();
    const s = makeScene(sb, { ec: 300 });
    assert.strictEqual(s.scienceCardSystem.isStudyMode(), false);
    assert.strictEqual(s.scienceCardSystem.canReadCard('solar_roofs'), false);

    s.scienceCardSystem.setStudyMode(true);
    assert.strictEqual(s.scienceCardSystem.isStudyMode(), true);
    for (const card of sb.ScienceCardSystem.getCards()) {
        assert.strictEqual(s.scienceCardSystem.canReadCard(card.id), true);
        assert.strictEqual(s.scienceCardSystem.isUnlocked(card.id), false);
    }
    assert.strictEqual(s.scienceCardSystem.getUnlockedCount(), 0);
    assert.strictEqual(s.gameData.ec, 300);
    assert.strictEqual(Object.values(s.gameData.missions).filter(Boolean).length, 0);

    // Persists across reload
    const { sb: sb2 } = loadSandbox(store);
    const s2 = makeScene(sb2);
    assert.strictEqual(s2.scienceCardSystem.isStudyMode(), true);
    assert.strictEqual(s2.scienceCardSystem.getUnlockedCount(), 0);

    // Turning Study Mode back OFF restores locked state for unearned cards
    s2.scienceCardSystem.setStudyMode(false);
    assert.strictEqual(s2.scienceCardSystem.canReadCard('solar_roofs'), false);
});

// 6. Save/Load persistence, era transition persistence, and legacy v1/v2 save migration
test('Unlock state persists across save/load and era transitions, and legacy v1/v2 saves migrate cleanly without schema bump', () => {
    const { sb, store } = loadSandbox();
    const s1 = makeScene(sb, {
        is2016: true,
        placed: [{ type: 'solarRoof', x: 1060, y: 820, eraBuilt: 2016 }]
    });
    s1.scienceCardSystem.evaluateUnlocks({}, { silent: true });
    assert.strictEqual(s1.scienceCardSystem.isUnlocked('solar_roofs'), true);

    // Era transition 2016 -> 2026 preserves unlock and adds adaptation_equity
    s1.gameData.is2016 = false;
    s1.gameData.eraClocks.future.visited = true;
    s1.scienceCardSystem.evaluateUnlocks({ traveledTo2026: true }, { silent: true });
    assert.strictEqual(s1.scienceCardSystem.isUnlocked('solar_roofs'), true);
    assert.strictEqual(s1.scienceCardSystem.isUnlocked('adaptation_equity'), true);

    // Write save and verify version stays 2
    sb.SaveSystem.writeSceneSave(s1);
    const rawSaved = JSON.parse(store[sb.SaveSystem.getSaveStorageKey()]);
    assert.strictEqual(rawSaved.version, 2, 'Save schema version must remain 2');
    assert(rawSaved.gameData.scienceProgress.unlocked.includes('solar_roofs'));

    // Reload into fresh sandbox with same storage
    const { sb: sb2 } = loadSandbox(store);
    const loaded = sb2.SaveSystem.readSavedGameFromStorage();
    assert(loaded !== null);
    const s2 = makeScene(sb2, {
        is2016: loaded.gameData.is2016,
        placed: loaded.placedItems,
        scienceProgress: loaded.gameData.scienceProgress
    });
    assert.strictEqual(s2.scienceCardSystem.isUnlocked('solar_roofs'), true);
    assert.strictEqual(s2.scienceCardSystem.isUnlocked('adaptation_equity'), true);

    // Legacy v1 save without scienceProgress migrates cleanly
    const legacyV1 = {
        version: 1,
        gameData: { is2016: true, day: 1, hour: 10, minute: 15, ec: 240 },
        placedItems: [{ id: 1, type: 'greenRoof', x: 500, y: 420 }]
    };
    const migrated = sb2.SaveSystem.validateAndMigrateSave(legacyV1);
    assert(migrated !== null);
    assert.strictEqual(migrated.version, 2);
    assert.deepStrictEqual(Array.from(migrated.gameData.scienceProgress.unlocked), []);
});

// 7. No gameplay formulas or HUD 4-button layout changed
test('Gameplay baseline outputs and 4-button HUD structure remain unchanged', () => {
    const { sb } = loadSandbox();
    const s2016 = makeScene(sb, { is2016: true, hour: 8, minute: 0 });
    assert.strictEqual(s2016.climateSystem.getTemperatureBreakdown().temp, 34.0);
    assert.strictEqual(s2016.climateState.urbanHeat, 64);
    assert.strictEqual(s2016.climateState.waterSecurity, 15);
    assert.strictEqual(s2016.climateState.cleanEnergy, 18);
    assert.strictEqual(s2016.climateState.carbonFootprint, 94);

    const s2026Midday = makeScene(sb, { is2016: false, hour: 14, minute: 0 });
    assert.strictEqual(s2026Midday.climateSystem.getTemperatureBreakdown().temp, 42.0);

    // Verify HUD.js still has only the 4 top action buttons
    const hudSrc = fs.readFileSync(path.join(ROOT, 'src/objects/HUD.js'), 'utf8');
    assert(!hudSrc.includes('scienceButton') && !hudSrc.includes('scienceJournalBtn'),
        'HUD.js must preserve the 4-button layout without adding a 5th HUD button');
});

console.log(`\nALL ${passed} P1-2 SCIENCE CARD TESTS PASSED!`);
