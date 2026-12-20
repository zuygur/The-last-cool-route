// tests/p1_3_glossary.test.js - Automated verification for P1-3 Scientific Glossary
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadSandbox(initialStore = {}) {
    const store = { ...initialStore };
    const createdInputs = [];
    const doc = {
        title: '',
        documentElement: { lang: 'en' },
        activeElement: null,
        body: {
            children: [],
            contains(el) { return this.children.includes(el); },
            appendChild(el) { el.parentNode = this; this.children.push(el); return el; },
            removeChild(el) {
                const idx = this.children.indexOf(el);
                if (idx >= 0) this.children.splice(idx, 1);
                el.parentNode = null;
                if (doc.activeElement === el) doc.activeElement = null;
                return el;
            }
        },
        createElement(tag) {
            const listeners = {};
            const el = {
                tagName: tag.toUpperCase(),
                type: '',
                value: '',
                placeholder: '',
                style: {},
                attributes: {},
                parentNode: null,
                setAttribute(k, v) { this.attributes[k] = String(v); },
                getAttribute(k) { return this.attributes[k]; },
                addEventListener(evt, fn) {
                    listeners[evt] = listeners[evt] || [];
                    listeners[evt].push(fn);
                },
                dispatchEvent(evtObj) {
                    (listeners[evtObj.type] || []).forEach(fn => fn(evtObj));
                },
                focus() { doc.activeElement = el; },
                blur() { if (doc.activeElement === el) doc.activeElement = null; },
                remove() {
                    const idx = doc.body.children.indexOf(el);
                    if (idx >= 0) doc.body.children.splice(idx, 1);
                    if (doc.activeElement === el) doc.activeElement = null;
                }
            };
            createdInputs.push(el);
            return el;
        }
    };

    const sandbox = {
        console, Math, Number, Object, Array, Set, Date, JSON, RegExp, String,
        performance: { now: () => 1000 },
        document: doc,
        window: {
            innerWidth: 1280,
            innerHeight: 720,
            addEventListener() {},
            removeEventListener() {},
            localStorage: {
                getItem: k => (k in store ? store[k] : null),
                setItem: (k, v) => { store[k] = String(v); },
                removeItem: k => { delete store[k]; }
            }
        },
        Phaser: {
            Scene: class Scene { constructor(cfg) { this.cfg = cfg; } },
            Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } },
            Math: { Clamp: (v, min, max) => Math.max(min, Math.min(max, v)) }
        }
    };
    vm.createContext(sandbox);
    const files = [
        'src/data/strings.js',
        'src/data/tasks.js',
        'src/data/scienceCards.js',
        'src/data/glossary.js',
        'src/systems/SaveSystem.js',
        'src/systems/ScienceCardSystem.js',
        'src/systems/GlossarySystem.js',
        'src/systems/ClimateSystem.js',
        'src/systems/ClimateEventSystem.js',
        'src/systems/EndgameSystem.js'
    ];
    for (const rel of files) {
        let code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        code = code.replace(/^class\s+(\w+)/gm, 'globalThis.$1 = class $1');
        code = code.replace(/^const\s+(Strings|TaskRegistry|ScienceCardsData|GlossaryData)\s*=/gm, 'globalThis.$1 =');
        vm.runInContext(code, sandbox, { filename: rel });
    }
    return { sb: sandbox, store, doc, createdInputs };
}

function makeDisplayObj(kind, props = {}) {
    const handlers = {};
    const initTxt = props.text || '';
    const initH = kind === 'text'
        ? Math.max(20, Math.ceil(Math.max(1, String(initTxt).length) / 48) * 18)
        : (props.height || 24);
    const obj = {
        kind,
        x: props.x || 0,
        y: props.y || 0,
        width: props.width || 80,
        height: initH,
        displayWidth: props.width || 80,
        displayHeight: initH,
        text: initTxt,
        visible: true,
        input: { draggable: false },
        list: [],
        handlers,
        setOrigin() { return obj; },
        setScrollFactor() { return obj; },
        setDepth() { return obj; },
        setStrokeStyle() { return obj; },
        setStyle() { return obj; },
        setText(t) { obj.text = t; obj.height = Math.max(18, String(t).split('\n').length * 18); return obj; },
        setMask() { return obj; },
        setVisible(v) { obj.visible = v; return obj; },
        setInteractive() { return obj; },
        on(evt, fn) { handlers[evt] = fn; return obj; },
        add(item) {
            if (Array.isArray(item)) item.forEach(c => obj.list.push(c));
            else obj.list.push(item);
            return obj;
        },
        getBounds() {
            const extraH = obj.list.length * 40;
            return { height: Math.max(obj.height, extraH, 700) };
        },
        destroy() { obj.destroyed = true; }
    };
    return obj;
}

function makeMockScene(sb, opts = {}) {
    const inputHandlers = {};
    const keyHandlers = {};
    const placedItems = (opts.placed || []).map((p, i) => ({
        id: i + 1, type: p.type, x: p.x || 500, y: p.y || 420, eraBuilt: p.eraBuilt || 2016
    }));
    const scene = {
        placedItems,
        climateBaseline: { past: null, future: null },
        climateHistory: { past: null, future: null },
        climateState: null,
        climateDashboardVisible: false,
        heatMapVisible: false,
        ignorePlacementPointerUp: false,
        escKey: { reset() {} },
        scene: { key: opts.sceneKey || 'GameScene', isActive: () => true },
        sys: { game: { canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) } } },
        events: {
            once() {},
            on() {},
            off() {}
        },
        input: {
            setDraggable() {},
            on(evt, fn) { inputHandlers[evt] = fn; },
            off(evt) { delete inputHandlers[evt]; },
            keyboard: {
                on(evt, fn) { keyHandlers[evt] = fn; },
                off(evt) { delete keyHandlers[evt]; }
            },
            _handlers: inputHandlers,
            _keyHandlers: keyHandlers
        },
        make: {
            graphics() {
                return {
                    fillStyle() {},
                    fillRect() {},
                    createGeometryMask() { return { isMockMask: true }; },
                    destroy() {}
                };
            }
        },
        add: {
            container(x, y) { return makeDisplayObj('container', { x, y }); },
            rectangle(x, y, w, h) { return makeDisplayObj('rectangle', { x, y, width: w, height: h }); },
            text(x, y, txt) { return makeDisplayObj('text', { x, y, text: txt }); }
        },
        cameras: { main: { scrollX: 0, scrollY: 0 } },
        gameData: {
            is2016: true,
            day: 1,
            hour: 8,
            minute: 30,
            ec: 300,
            tmCharges: 4,
            maxTmCharges: 4,
            chargePackCost: 40,
            eraClocks: {
                past: { day: 1, hour: 8, minute: 30, elapsedMinutes: 30, timeAccumulator: 0, visited: true },
                future: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: false }
            },
            missions: {
                meryemHelp: false, elifHelp: false, denizHelp: false,
                ayseHelp: false, hasanHelp: false, zeynepHelp: false
            },
            eventImpacts: {
                tempDelta: 0, heatDelta: 0, waterDelta: 0, wellbeingDelta: 0,
                ecNet: 0, damageCount: 0, preparedCount: 0
            },
            climateEvents: {
                heatwave: { status: 'pending', warnSent: false, prepared: false, consequenceApplied: false },
                waterCrisis: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false },
                flashFlood: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false }
            },
            scienceProgress: { unlocked: [] }
        },
        getActiveEraPlacedItems(is2016 = this.gameData.is2016 !== false) {
            return is2016 ? this.placedItems.filter(p => (p.eraBuilt || 2016) === 2016) : this.placedItems;
        }
    };
    scene.climateSystem = new sb.ClimateSystem(scene);
    scene.endgameSystem = new sb.EndgameSystem(scene);
    scene.scienceCardSystem = new sb.ScienceCardSystem(scene, { dataScene: opts.dataScene !== undefined ? opts.dataScene : scene });
    scene.glossarySystem = new sb.GlossarySystem(scene, {
        dataScene: opts.dataScene !== undefined ? opts.dataScene : scene,
        scienceCardSystem: scene.scienceCardSystem
    });
    scene.scienceCardSystem.setGlossarySystem(scene.glossarySystem);
    scene.climateSystem.refreshDashboard();
    return scene;
}

let passed = 0;
function test(name, fn) {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
}

// 1. Exact 16 required glossary terms & content completeness
test('1. Glossary defines exactly the 16 required terms with unique IDs and EN/TR sections', () => {
    const { sb } = loadSandbox();
    const terms = sb.GlossarySystem.getTerms();
    assert.strictEqual(terms.length, 16, `Expected 16 terms, got ${terms.length}`);

    const expectedIds = [
        'urban_heat_island',
        'evapotranspiration',
        'permeable_pavement',
        'stormwater_runoff',
        'rainwater_harvesting',
        'green_roof',
        'cool_roof',
        'urban_canopy',
        'albedo',
        'thermal_mass',
        'climate_adaptation',
        'climate_mitigation',
        'water_security',
        'biodiversity',
        'carbon_footprint',
        'climate_resilience'
    ];
    assert.deepStrictEqual(Array.from(terms.map(t => t.id)), expectedIds);

    const enNames = new Set();
    const trNames = new Set();
    terms.forEach(term => {
        ['en', 'tr'].forEach(lang => {
            const d = term[lang];
            assert(d, `${term.id} missing ${lang}`);
            assert(typeof d.term === 'string' && d.term.trim().length >= 4, `${term.id}.${lang}.term too short`);
            ['definition', 'simpleExplanation', 'urbanExample', 'gameRelevance'].forEach(field => {
                assert(typeof d[field] === 'string' && d[field].trim().length >= 25, `${term.id}.${lang}.${field} too short`);
            });
            assert(Array.isArray(d.sources) && d.sources.length >= 1, `${term.id}.${lang} missing sources`);
            d.sources.forEach(src => {
                assert(src.title && src.org && src.url, `${term.id}.${lang} incomplete source`);
                assert(/^https:\/\//.test(src.url), `${term.id} non-https URL: ${src.url}`);
                assert(!/^https:\/\/www\.(epa|ipcc|nasa|unwater)\.org?\/?$/.test(src.url), `${term.id} bare homepage URL: ${src.url}`);
            });
        });
        assert(!enNames.has(dLower(term.en.term)), `Duplicate EN term: ${term.en.term}`);
        assert(!trNames.has(dLower(term.tr.term)), `Duplicate TR term: ${term.tr.term}`);
        enNames.add(dLower(term.en.term));
        trNames.add(dLower(term.tr.term));
    });
    function dLower(s) { return s.toLowerCase(); }
});

// 2. Strings EN/TR parity & Glossary UI keys
test('2. Strings has 100% EN/TR key parity including all P1-3 glossary keys', () => {
    const { sb } = loadSandbox();
    const enKeys = Object.keys(sb.Strings.data.en).sort();
    const trKeys = Object.keys(sb.Strings.data.tr).sort();
    assert.deepStrictEqual(enKeys, trKeys, 'Strings EN and TR key sets must match');

    const requiredKeys = [
        'glossaryBtn', 'glossaryShortBtn', 'glossaryHeader', 'glossarySearchPlaceholder',
        'glossaryEmptyTitle', 'glossaryEmptyBody', 'glossaryEmptyDetail', 'glossaryClearSearchBtn',
        'glossaryBackToList', 'glossaryBackFromJournal', 'glossarySecDefinition',
        'glossarySecSimple', 'glossarySecExample', 'glossarySecGame',
        'glossarySecRelatedCards', 'glossaryKeyboardHint'
    ];
    requiredKeys.forEach(k => {
        assert(sb.Strings.data.en[k] && sb.Strings.data.en[k] !== k);
        assert(sb.Strings.data.tr[k] && sb.Strings.data.tr[k] !== k);
        assert.notStrictEqual(sb.Strings.data.en[k], sb.Strings.data.tr[k], `Untranslated TR string for ${k}`);
    });
});

// 3. Alphabetical ordering in EN and TR
test('3. Glossary sorts alphabetically in active language (EN and TR)', () => {
    const { sb } = loadSandbox();
    const enSorted = sb.GlossarySystem.getSortedTerms('en');
    const trSorted = sb.GlossarySystem.getSortedTerms('tr');
    assert.strictEqual(enSorted.length, 16);
    assert.strictEqual(trSorted.length, 16);

    for (let i = 1; i < enSorted.length; i++) {
        assert(enSorted[i - 1].en.term.localeCompare(enSorted[i].en.term, 'en', { sensitivity: 'base' }) <= 0,
            `EN sort order broken at ${enSorted[i - 1].en.term} vs ${enSorted[i].en.term}`);
    }
    for (let i = 1; i < trSorted.length; i++) {
        assert(trSorted[i - 1].tr.term.localeCompare(trSorted[i].tr.term, 'tr', { sensitivity: 'base' }) <= 0,
            `TR sort order broken at ${trSorted[i - 1].tr.term} vs ${trSorted[i].tr.term}`);
    }
    assert.strictEqual(enSorted[0].id, 'albedo');
    assert.strictEqual(trSorted[0].id, 'albedo');
});

// 4. Search filtering in EN and TR (including Turkish İ/ı/ş/ğ and empty state)
test('4. Search filtering works accurately in EN and TR and returns empty array for non-matches', () => {
    const { sb } = loadSandbox();
    const enAlbedo = sb.GlossarySystem.filterTerms('en', 'Albedo');
    assert.strictEqual(enAlbedo.length, 1);
    assert.strictEqual(enAlbedo[0].id, 'albedo');

    const enRoof = sb.GlossarySystem.filterTerms('en', 'roof');
    assert.deepStrictEqual(Array.from(enRoof.map(t => t.id)), ['cool_roof', 'green_roof']);

    // Turkish uppercase/lowercase İ matching
    const trIklim = sb.GlossarySystem.filterTerms('tr', 'iklim');
    assert(trIklim.some(t => t.id === 'climate_adaptation'));
    assert(trIklim.some(t => t.id === 'climate_mitigation'));
    assert(trIklim.some(t => t.id === 'climate_resilience'));

    const trIsi = sb.GlossarySystem.filterTerms('tr', 'ISI');
    assert(trIsi.some(t => t.id === 'urban_heat_island'));
    assert(trIsi.some(t => t.id === 'thermal_mass'));

    const none = sb.GlossarySystem.filterTerms('en', 'zzzz_not_found');
    assert.deepStrictEqual(Array.from(none), []);
});

// 5. Related Science Card link validation & unlinked terms safety
test('5. All relatedCards point to existing Science Cards, and cool_roof/albedo/biodiversity stay unlinked', () => {
    const { sb } = loadSandbox();
    const validCardIds = sb.ScienceCardSystem.getValidCardIds();
    const unlinkedExpected = new Set(['cool_roof', 'albedo', 'biodiversity']);

    sb.GlossarySystem.getTerms().forEach(term => {
        const rel = Array.isArray(term.relatedCards) ? term.relatedCards : [];
        if (unlinkedExpected.has(term.id)) {
            assert.strictEqual(rel.length, 0, `${term.id} should not force a mismatched related card`);
        } else {
            assert(rel.length >= 1, `${term.id} expected at least one valid related Science Card`);
            rel.forEach(cid => assert(validCardIds.has(cid), `${term.id} references invalid cardId ${cid}`));
        }
    });

    // Helper must also filter out any unknown card id safely
    const mockTerm = { id: 'x', relatedCards: ['green_roofs', 'nonexistent_card_id'] };
    const validated = sb.GlossarySystem.getValidRelatedCards(mockTerm, sb.ScienceCardSystem);
    assert.strictEqual(validated.length, 1);
    assert.strictEqual(validated[0].card.id, 'green_roofs');
});

// 6. UI lifecycle, scrolling, empty state, ESC, and related-card round-trip without unlocks/side effects
test('6. Glossary UI interaction, scrolling, empty search, ESC, and card round-trip preserve state cleanly', () => {
    const { sb, store, doc } = loadSandbox();
    const scene = makeMockScene(sb);

    const beforeSnapshot = JSON.stringify({ gameData: scene.gameData, placedItems: scene.placedItems });
    const beforeSaveStore = store[sb.SaveSystem.getSaveStorageKey()] || null;
    const beforeScienceStore = store[sb.ScienceCardSystem.getStorageKey()] || null;
    const beforeEc = scene.gameData.ec;

    scene.glossarySystem.openGlossary();
    assert.strictEqual(scene.glossarySystem.isOpen(), true);
    assert(doc.body.children.length === 1, 'Search input mounted');

    // Scroll list & detail
    scene.glossarySystem.scrollTermList(2);
    assert.strictEqual(scene.glossarySystem.listScrollIndex, 2);
    scene.glossarySystem.scrollDetail(100);
    assert(scene.glossarySystem.detailScrollY > 0);

    // Search -> empty -> clearSearch restores list
    scene.glossarySystem.setSearchQuery('no_such_term_xyz');
    assert.strictEqual(sb.GlossarySystem.filterTerms('en', scene.glossarySystem.searchQuery).length, 0);
    scene.glossarySystem.clearSearch();
    assert.strictEqual(scene.glossarySystem.searchQuery, '');
    assert.strictEqual(sb.GlossarySystem.filterTerms('en', '').length, 16);

    // Select Green Roof term and open its related Science Card cleanly
    scene.glossarySystem.selectTerm('green_roof');
    scene.glossarySystem.openRelatedScienceCard('green_roofs');
    assert.strictEqual(scene.glossarySystem.isOpen(), false);
    assert.strictEqual(scene.scienceCardSystem.isJournalOpen(), true);
    assert.strictEqual(scene.scienceCardSystem.selectedCardId, 'green_roofs');
    assert.strictEqual(scene.scienceCardSystem._returnToGlossaryTermId, 'green_roof');

    // Opening card from Glossary must NOT unlock card or enable Study Mode
    assert.strictEqual(scene.scienceCardSystem.isUnlocked('green_roofs'), false);
    assert.strictEqual(scene.scienceCardSystem.isStudyMode(), false);

    // Return back to Glossary on the same term
    scene.scienceCardSystem.closeJournal({ returnToGlossary: true });
    assert.strictEqual(scene.scienceCardSystem.isJournalOpen(), false);
    assert.strictEqual(scene.glossarySystem.isOpen(), true);
    assert.strictEqual(scene.glossarySystem.selectedTermId, 'green_roof');

    // ESC when Glossary was opened from Science Journal must return to Science Journal WITHOUT double-closing Journal
    let stopMenuCalls = 0;
    const menuEscListener = () => {
        if (scene._suppressEscUntil && scene.performance?.now?.() < scene._suppressEscUntil) return;
        if (scene._suppressEscUntil && 1000 < scene._suppressEscUntil) return;
        stopMenuCalls += 1;
    };
    scene.glossarySystem.closeGlossary({ suppressReturnToJournal: true });
    scene.scienceCardSystem.openJournal('green_roofs');
    scene.glossarySystem.openGlossary({ returnToJournal: true, returnJournalCardId: 'green_roofs' });
    scene._suppressEscUntil = 0;
    scene.input._keyHandlers.keydown({ code: 'Escape', key: 'Escape', stopImmediatePropagation() {} });
    menuEscListener();
    // Simulate same-tick keydown on newly opened ScienceCardSystem too
    scene.input._keyHandlers.keydown?.({ code: 'Escape', key: 'Escape', stopImmediatePropagation() {} });
    assert.strictEqual(scene.glossarySystem.isOpen(), false);
    assert.strictEqual(scene.scienceCardSystem.isJournalOpen(), true, 'Science Journal must stay open on single Escape from Glossary');
    assert.strictEqual(stopMenuCalls, 0, 'Underlying MenuScene must not close on the same Escape');
    scene.scienceCardSystem.closeJournal();

    // Open directly and close via ESC cleanly removing DOM input
    scene.glossarySystem.openGlossary();
    assert.strictEqual(scene.glossarySystem.isOpen(), true);
    scene._suppressEscUntil = 0;
    scene.input._keyHandlers.keydown({ code: 'Escape', key: 'Escape', stopImmediatePropagation() {} });
    assert.strictEqual(scene.glossarySystem.isOpen(), false);
    assert.strictEqual(doc.body.children.length, 0);

    // Gameplay & save & science storage invariants
    assert.strictEqual(scene.gameData.ec, beforeEc);
    assert.strictEqual(JSON.stringify({ gameData: scene.gameData, placedItems: scene.placedItems }), beforeSnapshot);
    assert.strictEqual(store[sb.SaveSystem.getSaveStorageKey()] || null, beforeSaveStore);
    assert.strictEqual(store[sb.ScienceCardSystem.getStorageKey()] || null, beforeScienceStore);
});

// 7. Live language switch & Title Screen (no active run) vs In-Game Menu parity
test('7. Live EN/TR language switch updates glossary sorting and Title Screen works without GameScene', () => {
    const { sb } = loadSandbox();
    const titleMenu = makeMockScene(sb, { sceneKey: 'MenuScene', dataScene: null });
    titleMenu.glossarySystem.openGlossary({ termId: 'urban_heat_island' });
    assert.strictEqual(titleMenu.glossarySystem.selectedTermId, 'urban_heat_island');

    sb.Strings.setLang('tr');
    titleMenu.glossarySystem.applyLanguage();
    const trFiltered = sb.GlossarySystem.filterTerms('tr', 'Adası');
    assert.strictEqual(trFiltered.length, 1);
    assert.strictEqual(trFiltered[0].id, 'urban_heat_island');
    titleMenu.glossarySystem.closeGlossary();
    assert.strictEqual(titleMenu.glossarySystem.isOpen(), false);
});

// 8. Non-crash handling for invalid related card ID & zero modifications to climate outputs
test('8. Climate calculations remain invariant with Glossary loaded', () => {
    const { sb } = loadSandbox();
    const scene = makeMockScene(sb, {
        placed: [
            { type: 'sapling', x: 500, y: 420, eraBuilt: 2016 },
            { type: 'greenRoof', x: 420, y: 310, eraBuilt: 2016 },
            { type: 'solarRoof', x: 600, y: 300, eraBuilt: 2016 }
        ]
    });
    const beforeClimate = { ...scene.climateState, updatedAt: 0 };
    scene.glossarySystem.openGlossary({ termId: 'cool_roof' });
    // Safe no-op on unknown card id
    scene.glossarySystem.openRelatedScienceCard('does_not_exist');
    assert.strictEqual(scene.scienceCardSystem.isJournalOpen(), false);
    scene.glossarySystem.closeGlossary();
    scene.climateSystem.refreshDashboard();
    assert.strictEqual(JSON.stringify({ ...scene.climateState, updatedAt: 0 }), JSON.stringify(beforeClimate));
});

console.log(`\nALL_P1_3_TESTS_PASSED: ${passed}/${passed}`);
