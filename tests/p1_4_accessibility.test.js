// tests/p1_4_accessibility.test.js - Regression tests for P1-4 Stage 1 & Stage 2 accessibility & layout fixes
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadSandbox(initialStore = {}) {
    const store = { ...initialStore };
    let fakeNow = 1000;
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
                return el;
            }
        },
        createElement(tag) {
            return {
                tagName: tag.toUpperCase(),
                style: {},
                attributes: {},
                value: '',
                placeholder: '',
                setAttribute(k, v) { this.attributes[k] = String(v); },
                addEventListener() {},
                focus() {},
                blur() {}
            };
        }
    };

    const sandbox = {
        console, Math, Number, Object, Array, Set, Date, JSON, RegExp, String,
        performance: { now: () => fakeNow },
        _advanceNow: (ms) => { fakeNow += ms; },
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
            Math: { Clamp: (v, min, max) => Math.max(min, Math.min(max, v)) },
            Display: { Color: { HexStringToColor: () => ({ color: 0x22c55e }) } }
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
        'src/systems/EndgameSystem.js',
        'src/objects/HUD.js',
        'src/scenes/MenuScene.js'
    ];
    for (const rel of files) {
        let code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        code = code.replace(/^class\s+(\w+)/gm, 'globalThis.$1 = class $1');
        code = code.replace(/^const\s+(Strings|TaskRegistry|ScienceCardsData|GlossaryData)\s*=/gm, 'globalThis.$1 =');
        vm.runInContext(code, sandbox, { filename: rel });
    }
    return { sb: sandbox, store };
}

function makeObj(kind, props = {}) {
    const handlers = {};
    const txt = props.text || '';
    const initH = kind === 'text'
        ? Math.max(20, Math.ceil(Math.max(1, String(txt).length) / 42) * 18)
        : (props.height || 24);
    const obj = {
        kind,
        x: props.x || 0,
        y: props.y || 0,
        width: props.width || 80,
        height: initH,
        displayWidth: props.width || 80,
        displayHeight: initH,
        originX: 0.5,
        originY: 0.5,
        depth: 0,
        text: txt,
        visible: true,
        active: true,
        input: { enabled: true, draggable: false },
        list: [],
        handlers,
        setOrigin(ox = 0.5, oy = ox) { obj.originX = ox; obj.originY = oy; return obj; },
        setScrollFactor() { return obj; },
        setDepth(d) { obj.depth = d; return obj; },
        setStrokeStyle() { return obj; },
        setFillStyle() { return obj; },
        setColor() { return obj; },
        setAlpha() { return obj; },
        setStyle() { return obj; },
        setPosition(nx, ny) { obj.x = nx; obj.y = ny; return obj; },
        setSize(w, h) { obj.width = w; obj.height = h; return obj; },
        setDisplaySize(w, h) { obj.displayWidth = w; obj.displayHeight = h; return obj; },
        updateDisplayOrigin() { obj._originUpdated = true; return obj; },
        setText(t) { obj.text = t; obj.height = Math.max(18, Math.ceil(String(t).length / 42) * 18); return obj; },
        setMask() { return obj; },
        setVisible(v) { obj.visible = v; return obj; },
        setActive(v) { obj.active = v; return obj; },
        setInteractive(cfg) { if (cfg?.draggable) obj.input.draggable = true; return obj; },
        on(evt, fn) { handlers[evt] = fn; return obj; },
        add(item) {
            if (Array.isArray(item)) item.forEach(c => obj.list.push(c));
            else obj.list.push(item);
            return obj;
        },
        removeAll() { obj.list = []; },
        destroy() { obj.destroyed = true; }
    };
    return obj;
}

function makeMockScene(sb, opts = {}) {
    const keyHandlers = {};
    const draggables = [];
    const scene = {
        placedItems: [],
        climateBaseline: { past: null, future: null },
        climateHistory: { past: null, future: null },
        climateState: null,
        climateDashboardVisible: false,
        eventsPanelVisible: false,
        heatMapVisible: false,
        infoPanelBg: makeObj('rectangle', { width: 372, height: 264 }),
        hideInfoPanelCalled: 0,
        hideTaskTooltipCalled: 0,
        ignorePlacementPointerUp: false,
        escKey: { reset() {} },
        scene: {
            key: opts.sceneKey || 'GameScene',
            isActive: () => true,
            isPaused: () => false,
            pause() {},
            resume() {},
            stopCalls: 0,
            stop() { this.stopCalls += 1; },
            get: () => null,
            restart() {}
        },
        sys: { game: { canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) } } },
        cameras: { main: { width: 1280, height: 720, scrollX: 0, scrollY: 0 } },
        scale: { on() {}, off() {} },
        events: { once() {}, on() {}, off() {} },
        tweens: { add() { return { stop() {} }; } },
        input: {
            draggables,
            setDraggable(el) { draggables.push(el); },
            on() {},
            off() {},
            keyboard: {
                on(evt, fn) { keyHandlers[evt] = fn; },
                off(evt) { delete keyHandlers[evt]; }
            },
            _keyHandlers: keyHandlers
        },
        make: {
            graphics() {
                return { fillStyle() {}, fillRect() {}, createGeometryMask() { return {}; }, destroy() {} };
            }
        },
        add: {
            container(x, y) { return makeObj('container', { x, y }); },
            rectangle(x, y, w, h) { return makeObj('rectangle', { x, y, width: w, height: h }); },
            text(x, y, txt) { return makeObj('text', { x, y, text: txt }); }
        },
        setContainerInputEnabled() {},
        hideInfoPanel() { this.hideInfoPanelCalled += 1; this.infoPanelBg.setVisible(false); },
        showInfoPanel() {},
        notify() {},
        hideTaskTooltip() { this.hideTaskTooltipCalled += 1; },
        notifyTutorialAction() {},
        createTaskInfoIcon() { return { bg: makeObj('circle'), label: makeObj('text') }; },
        gameData: {
            is2016: opts.is2016 !== undefined ? opts.is2016 : true,
            day: 1, hour: 8, minute: 0, ec: 300, tmCharges: 4, maxTmCharges: 4, chargePackCost: 40,
            eraClocks: {
                past: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: true },
                future: { day: 1, hour: 8, minute: 0, elapsedMinutes: 0, timeAccumulator: 0, visited: !opts.is2016 }
            },
            missions: { meryemHelp: false, elifHelp: false, denizHelp: false, ayseHelp: false, hasanHelp: false, zeynepHelp: false },
            eventImpacts: { tempDelta: 0, heatDelta: 0, waterDelta: 0, wellbeingDelta: 0, ecNet: 0, damageCount: 0, preparedCount: 0 },
            climateEvents: {
                active: 'heatwave',
                heatwave: { status: 'pending', warnSent: false, prepared: false, consequenceApplied: false },
                waterCrisis: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false },
                flashFlood: { status: 'locked', warnSent: false, prepared: false, consequenceApplied: false }
            },
            futureAssessment: { collapsed: false, finalized: false },
            scienceProgress: { unlocked: [] }
        },
        getActiveEraPlacedItems() { return this.placedItems; }
    };
    scene.infoPanelBg.setVisible(false);
    scene.climateSystem = new sb.ClimateSystem(scene);
    scene.climateEventSystem = new sb.ClimateEventSystem(scene);
    scene.endgameSystem = new sb.EndgameSystem(scene);
    scene.scienceCardSystem = new sb.ScienceCardSystem(scene);
    scene.glossarySystem = new sb.GlossarySystem(scene, { scienceCardSystem: scene.scienceCardSystem });
    scene.scienceCardSystem.setGlossarySystem(scene.glossarySystem);
    scene.toggleClimateDashboard = (s) => scene.climateSystem.toggleDashboard(s);
    scene.toggleClimateEvents = (s) => scene.climateEventSystem.toggleEventsPanel(s);
    scene.refreshClimateDashboard = () => scene.climateSystem.refreshDashboard();
    scene.buildMissionProgress = (k) => sb.TaskRegistry.getTasksForMission(scene, k);
    return scene;
}

let passed = 0;
function test(name, fn) {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
}

// 1. MenuScene single-layer ESC closes inner modalContainer BEFORE MenuScene (both In-Game & Title)
test('1. MenuScene ESC closes only inner modalContainer without closing In-Game Menu, and closes Title Language Modal', () => {
    const { sb } = loadSandbox();

    // In-Game Menu test
    const menu = Object.assign(new sb.MenuScene(), makeMockScene(sb, { sceneKey: 'MenuScene' }));
    menu.init({ fromGame: true });
    menu.create();
    menu.showPlaceholderModal('Help', 'Body text line 1\nBody line 2');
    assert(menu.modalContainer !== null, 'Inner modal created');

    menu._onEscKeyDown({ key: 'Escape' });
    assert.strictEqual(menu.modalContainer, null, '1st ESC closes inner modalContainer');
    assert.strictEqual(menu.scene.stopCalls, 0, '1st ESC must NOT close underlying In-Game Menu');

    // Immediate same-tick ESC suppressed
    menu._onEscKeyDown({ key: 'Escape' });
    assert.strictEqual(menu.scene.stopCalls, 0, 'Immediate follow-up ESC suppressed');

    // After cooldown, 2nd ESC closes In-Game Menu
    sb._advanceNow(250);
    menu._onEscKeyDown({ key: 'Escape' });
    assert.strictEqual(menu.scene.stopCalls, 1, '2nd ESC closes In-Game Menu');

    // Title Screen Language Modal ESC test
    const titleMenu = Object.assign(new sb.MenuScene(), makeMockScene(sb, { sceneKey: 'MenuScene' }));
    titleMenu.init({ fromGame: false });
    titleMenu.create();
    titleMenu.showLanguageModal();
    assert(titleMenu.modalContainer !== null, 'Title Language Modal open');
    titleMenu._onEscKeyDown({ key: 'Escape' });
    assert.strictEqual(titleMenu.modalContainer, null, 'ESC closes Title Screen Language Modal');
    assert.strictEqual(titleMenu.scene.stopCalls, 0, 'Title Screen never stops on ESC');
});

// 2. 2026 Readiness Card top-pinned origin, displaySize update, and Tutorial offset
test('2. 2026 Readiness Card uses top origin, stays below HUD, and avoids active TutorialCard', () => {
    const { sb } = loadSandbox();
    const scene = makeMockScene(sb, { is2016: false });
    scene.endgameSystem.create2026ReadinessUI();
    scene.endgameSystem.refresh2026ReadinessUI();

    assert.strictEqual(scene.readinessUI.bg.originY, 0, 'Readiness bg must use top origin (0)');
    assert.strictEqual(scene.readinessUI.bg.y, 0, 'Readiness bg y must stay pinned at container top');
    assert.strictEqual(scene.readinessUI.bg._originUpdated, true, 'updateDisplayOrigin called on resize');
    assert(scene.readinessCard.y >= 80, `Readiness card top (${scene.readinessCard.y}) must stay clear of 70px HUD`);

    // When Tutorial is active, card moves cleanly below TutorialCard (y=306)
    scene.tutorialState = { active: true };
    scene.tutorialCard = { visible: true };
    scene.endgameSystem.refresh2026ReadinessUI();
    assert(scene.readinessCard.y >= 300, 'Readiness card shifts clear of active TutorialCard');
});

// 3. Overlay exclusion & layering (Climate <-> Events <-> InfoPanel; Journal/Glossary depth > InfoPanel)
test('3. Climate Dashboard and Climate Events are mutually exclusive; Journal/Glossary hide InfoPanel & sit above depth 10000', () => {
    const { sb } = loadSandbox();
    const scene = makeMockScene(sb);
    scene.climateSystem.createDashboard();
    scene.climateEventSystem.createEventsPanel();

    scene.infoPanelBg.setVisible(true);
    scene.toggleClimateDashboard(true);
    assert.strictEqual(scene.climateDashboardVisible, true);
    assert.strictEqual(scene.infoPanelBg.visible, false, 'Opening Climate hides InfoPanel');

    scene.toggleClimateEvents(true);
    assert.strictEqual(scene.eventsPanelVisible, true);
    assert.strictEqual(scene.climateDashboardVisible, false, 'Opening Events closes Climate Dashboard');

    scene.toggleClimateDashboard(true);
    assert.strictEqual(scene.climateDashboardVisible, true);
    assert.strictEqual(scene.eventsPanelVisible, false, 'Opening Climate closes Events Panel');

    // Science Journal & Glossary layering above InfoPanel (depth 10000)
    scene.infoPanelBg.setVisible(true);
    scene.scienceCardSystem.openJournal('urban_trees');
    assert.strictEqual(scene.infoPanelBg.visible, false, 'Opening Science Journal hides InfoPanel');
    assert(scene.scienceCardSystem.journalContainer.depth > 10000, 'Science Journal sits above InfoPanel depth');
    scene.scienceCardSystem.closeJournal();

    scene.infoPanelBg.setVisible(true);
    scene.glossarySystem.openGlossary();
    assert.strictEqual(scene.infoPanelBg.visible, false, 'Opening Glossary hides InfoPanel');
    assert(scene.glossarySystem.container.depth > 10000, 'Glossary sits above InfoPanel depth');
    scene.glossarySystem.closeGlossary();
});

// 4. Science Journal draggable right detail scrollbar & left 12-card list scrollbar
test('4. Science Journal exposes interactive/draggable scrollbars for both left card list and right detail reader', () => {
    const { sb } = loadSandbox();
    const scene = makeMockScene(sb);
    scene.scienceCardSystem.setStudyMode(true);
    scene.scienceCardSystem.openJournal('urban_trees');

    assert(scene.scienceCardSystem._listThumb, 'Left 12-card list thumb exists');
    assert(scene.scienceCardSystem._listThumb.input.draggable === true, 'Left list thumb is draggable');
    assert(scene.scienceCardSystem._detailThumb, 'Right detail reader thumb exists');
    assert(scene.scienceCardSystem._detailThumb.input.draggable === true, 'Right detail thumb is draggable');

    // Simulate dragging right detail thumb downward
    const dBounds = scene.scienceCardSystem._detailTrackBounds;
    scene.scienceCardSystem._detailThumb.handlers.drag({}, 0, dBounds.top + dBounds.height);
    assert(scene.scienceCardSystem.detailScrollY > 0, 'Dragging detail thumb scrolls detail reader');

    // Simulate dragging left list thumb downward
    const lBounds = scene.scienceCardSystem._listTrackBounds;
    scene.scienceCardSystem._listThumb.handlers.drag({}, 0, lBounds.top + lBounds.height);
    assert(scene.scienceCardSystem.listScrollIndex > 0, 'Dragging list thumb scrolls 12-card list');

    scene.scienceCardSystem.closeJournal();
});

// 5. index.html viewport fit CSS & GameScene ESC cascade presence check
test('5. index.html constrains 16:9 container to viewport and GameScene ESC handles Events & Climate Dashboard', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert(html.includes('height: 100vh'), 'index.html fixes body height to viewport');
    assert(html.includes('overflow: hidden'), 'index.html prevents outer viewport scrollbar');
    assert(html.includes('aspect-ratio: 16 / 9'), 'index.html preserves 16:9 ratio');

    const gs = fs.readFileSync(path.join(ROOT, 'src/scenes/GameScene.js'), 'utf8');
    assert(gs.includes("this.input.keyboard.on('keydown-ESC', this._onGameEscKeyDown"), 'GameScene uses event-driven keydown-ESC handler');
    assert(gs.includes('if (this.eventsPanelVisible)'), 'GameScene handleGameEsc closes Events panel');
    assert(gs.includes('if (this.climateDashboardVisible)'), 'GameScene handleGameEsc closes Climate Dashboard');
    assert(gs.includes('this.plusBtn.setVisible(!this.urbanPlanningPanelVisible)'), 'Urban Planning hides plusBtn when open');
    assert(gs.includes('this.dismissNotification?.()'), 'applyLanguage dismisses stale notification toast');
});

// 6. Stage 2 (#11 & #12): HUD Events warning contrast, temperature non-color cue, and Heat Map severity labels (EN & TR)
test('6. HUD warning contrast, Heat Map non-color severity labels (EN/TR), and label separation', () => {
    const { sb } = loadSandbox();
    const scene = makeMockScene(sb);
    const hud = new sb.HUD(scene);
    hud.create();

    let lastStyle = null;
    hud.elements.eventsButton.setStyle = (s) => { lastStyle = { ...(lastStyle || {}), ...s }; return hud.elements.eventsButton; };
    hud.setEventsWarning(true);
    assert.strictEqual(lastStyle.color, '#0f172a', 'HUD Events warning must use high-contrast dark text');
    assert.strictEqual(lastStyle.backgroundColor, '#fb923c', 'HUD Events warning uses readable orange fill');

    hud.updateTemperature(34.0, true);
    assert(hud.elements.tempText.text.includes('🌡️'), 'Normal temp shows thermometer icon');
    hud.updateTemperature(41.2, false);
    assert(hud.elements.tempText.text.includes('🔥'), 'Extreme >=40C temp shows non-color fire icon');

    // Heat Map zone labels include localized severity tier and sit inside zone (area.y - 92)
    scene.climateSystem.createDashboard();
    scene.climateSystem.toggleHeatMap(true);
    const enLabels = scene.heatMapLabelsOverlay.list.map(l => l.text);
    assert.strictEqual(enLabels.length, 9);
    assert(enLabels.some(t => /\((Low|Mod|High|Crit)\)/.test(t)), 'EN Heat Map labels include non-color severity tier');
    const defs = scene.climateSystem.getNeighborhoodDefinitions();
    assert.strictEqual(scene.heatMapLabelsOverlay.list[0].y, defs[0].y - 92, 'Heat Map label offset clear of north stop labels');

    sb.Strings.setLang('tr');
    scene.climateSystem.updateHeatMap();
    const trLabels = scene.heatMapLabelsOverlay.list.map(l => l.text);
    assert(trLabels.some(t => /\((Düşük|Orta|Yüksek|Kritik)\)/.test(t)), 'TR Heat Map labels include Turkish severity tier');
});

// 7. Stage 2 (#12 & #14): Results Screen non-color indicator tiers and Events panel dynamic Y flow
test('7. Results Screen shows localized non-color tiers and Events panel flows vertically without overlap in TR', () => {
    const { sb } = loadSandbox();
    sb.Strings.setLang('tr');
    const scene = makeMockScene(sb);
    scene.climateSystem.createDashboard();
    scene.climateEventSystem.createEventsPanel();
    scene.climateEventSystem.toggleEventsPanel(true);

    const textBottom = 84 + Math.ceil(scene.eventText.height || 0);
    assert(scene.eventTasksHeader.y >= textBottom, 'eventTasksHeader flows cleanly below eventText');
    assert(scene.eventTasksContainer.y > scene.eventTasksHeader.y, 'eventTasksContainer flows below header');
    assert(scene.eventStatusText.y > scene.eventTasksContainer.y, 'eventStatusText flows below tasks');

    // Results screen non-color tiers
    scene.closeMapOverlayPanels = () => {};
    scene.hideResultsScreen = () => {};
    scene.endgameSystem.showResultsScreen({
        status: 'victory',
        reasonKey: 'resultsReason_victory',
        indicators: { urbanHeat: 42, waterSecurity: 65, cleanEnergy: 55, carbonFootprint: 48, climateEquity: 70, wellbeing: 64 },
        baseline: { urbanHeat: 60, waterSecurity: 20, cleanEnergy: 10, carbonFootprint: 90, climateEquity: 20, wellbeing: 40 },
        events: { heatwave: 'prepared', waterCrisis: 'prepared', flashFlood: 'prepared' },
        completedMissions: 4, totalMissions: 6, builds: 12, spent: 100, ec: 200, day: 1, is2016: false, goalsPassed: 6, goalsTotal: 6
    });
    const resTexts = scene.resultsOverlay.list.map(el => el.text || '').join('\n');
    assert(resTexts.includes('(İyi)'), 'Turkish Results Screen includes non-color tier word (İyi)');
});

console.log(`\nALL_P1_4_TESTS_PASSED: ${passed}/${passed}`);
