// HUD.js - Modern expanded top status bar with localization and clean element grouping

class HUD {
    constructor(scene) {
        this.scene = scene;
        this.container = null;
        this.elements = {};
        this._lastTempText = null;
        this._lastTempColor = null;
        this._lastEraIs2016 = true;
        this._lastClock = { day: 1, hours: 8, minutes: 0 };
        this._lastEc = 300;
        this._lastTm = { charges: 4, max: 4 };
        this._eventsWarnActive = false;
        this._activeSpeed = 1;
    }

    create() {
        // Create HUD container at top of screen (Taller height: 70px for breathing room)
        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(1000);
        this.container.setScrollFactor(0);

        // Modern semi-transparent background
        const bg = this.scene.add.rectangle(640, 35, 1280, 70, 0x0f172a, 0.95);
        bg.setScrollFactor(0);
        bg.setInteractive(); // Blocks clicks from reaching the game map behind it
        bg.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
        });
        this.container.add(bg);

        // --- LEFT GROUP: Era, Clock, Speed ---
        this.elements.eraText = this.scene.add.text(20, 23, Strings.get('eraTag2016'), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#38bdf8',
            fontStyle: 'bold'
        });
        this.elements.eraText.setScrollFactor(0);
        this.container.add(this.elements.eraText);

        this.elements.clockText = this.scene.add.text(175, 23, Strings.get('hudClock', { day: 1, hh: '08', mm: '00' }), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#f8fafc',
            fontStyle: 'bold'
        });
        this.elements.clockText.setScrollFactor(0);
        this.container.add(this.elements.clockText);

        this.createSpeedControls(320, 21);

        // --- MIDDLE GROUP: Temperature & Eco Credits (EC) ---
        this.elements.tempText = this.scene.add.text(455, 23, '🌡️ 34.0°C', {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#fbbf24',
            fontStyle: 'bold'
        });
        this.elements.tempText.setScrollFactor(0);
        this.elements.tempText.setInteractive({ useHandCursor: true });
        this.elements.tempText.on('pointerover', () => {
            const bd = this.scene.climateSystem?.getTemperatureBreakdown?.();
            if (!bd || !this.scene.showTaskTooltip) return;
            const fmtSigned = (n) => (n > 0 ? `+${n.toFixed(1)}` : n.toFixed(1));
            const tip = Strings.get('hudTempTooltip', {
                temp: bd.temp.toFixed(1),
                base: bd.base.toFixed(1),
                infra: fmtSigned(-bd.infra),
                diurnal: fmtSigned(bd.diurnal),
                crisis: fmtSigned(bd.crisis)
            });
            const tx = this.elements.tempText.x + this.elements.tempText.displayWidth / 2;
            this.scene.showTaskTooltip(tip, tx, 78);
        });
        this.elements.tempText.on('pointerout', () => this.scene.hideTaskTooltip?.());
        this.container.add(this.elements.tempText);

        this.elements.ecText = this.scene.add.text(560, 23, Strings.get('hudEc', { ec: 300 }), {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#facc15',
            fontStyle: 'bold'
        });
        this.elements.ecText.setScrollFactor(0);
        this.container.add(this.elements.ecText);

        this.layoutLeftGroup();

        // --- RIGHT GROUP: Events, Time Machine, Climate, Menu ---
        this.createEventsButton(700, 18);
        this.createTimeMachineButton(800, 18);
        this.createClimateButton(1015, 18);
        this.createMenuButton(1155, 18);
        this.layoutTopActionButtons();
    }

    layoutLeftGroup() {
        const era = this.elements.eraText;
        const clock = this.elements.clockText;
        const temp = this.elements.tempText;
        const ec = this.elements.ecText;
        const speedBtns = Object.values(this.speedButtons || {});
        if (!era || !clock || !temp || !ec || speedBtns.length !== 3) return;

        era.x = 20;
        // Reserve fixed readable slots sized for both EN and TR strings
        clock.x = Math.max(176, era.x + era.displayWidth + 14);
        const speedStartX = Math.max(316, clock.x + clock.displayWidth + 14);
        speedBtns.forEach((btn, idx) => {
            btn.x = speedStartX + idx * 36;
        });
        temp.x = speedStartX + 3 * 36 + 14;
        ec.x = temp.x + temp.displayWidth + 14;
    }

    layoutTopActionButtons() {
        const buttons = [
            this.elements.eventsButton,
            this.elements.tmButton,
            this.elements.climateButton,
            this.elements.menuButton
        ];
        if (buttons.some(button => !button)) return;

        const gap = 8;
        const rightEdge = 1262;
        let x = rightEdge;
        for (let i = buttons.length - 1; i >= 0; i -= 1) {
            const button = buttons[i];
            x -= button.displayWidth;
            button.x = x;
            x -= gap;
        }
    }

    createSpeedControls(x, y) {
        const speeds = [1, 2, 4];
        this.speedButtons = {};

        speeds.forEach((spd, index) => {
            const btn = this.scene.add.text(x + index * 36, y, `${spd}x`, {
                fontSize: '13px',
                fontFamily: 'Arial',
                color: spd === 1 ? '#0f172a' : '#f8fafc',
                backgroundColor: spd === 1 ? '#38bdf8' : '#334155',
                padding: { x: 6, y: 5 }
            });
            btn.setScrollFactor(0);
            btn.setInteractive({ useHandCursor: true });
            btn.on('pointerover', () => {
                if (spd === this._activeSpeed) {
                    btn.setStyle({ backgroundColor: '#7dd3fc' });
                } else {
                    btn.setStyle({ backgroundColor: '#475569' });
                }
            });
            btn.on('pointerout', () => {
                if (spd === this._activeSpeed) {
                    btn.setStyle({ color: '#0f172a', backgroundColor: '#38bdf8' });
                } else {
                    btn.setStyle({ color: '#f8fafc', backgroundColor: '#334155' });
                }
            });
            btn.on('pointerdown', (pointer) => {
                if (pointer && pointer.event) pointer.event.stopPropagation();
                this.scene.setGameSpeed(spd);
            });
            this.container.add(btn);
            this.speedButtons[spd] = btn;
        });
    }

    updateSpeedDisplay(activeSpeed) {
        this._activeSpeed = activeSpeed;
        Object.entries(this.speedButtons).forEach(([spd, btn]) => {
            if (Number(spd) === activeSpeed) {
                btn.setStyle({ color: '#0f172a', backgroundColor: '#38bdf8', fontStyle: 'bold' });
            } else {
                btn.setStyle({ color: '#f8fafc', backgroundColor: '#334155', fontStyle: 'normal' });
            }
        });
    }

    createTimeMachineButton(x, y) {
        const btn = this.scene.add.text(x, y, Strings.get('hudTimeMachine', { charges: 4, max: 4 }), {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#0f172a',
            backgroundColor: '#38bdf8',
            padding: { x: 10, y: 7 }
        });
        btn.setScrollFactor(0);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#0ea5e9' }));
        btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#38bdf8' }));
        btn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.scene.openTimeMachinePanel();
        });
        this.container.add(btn);
        this.elements.tmButton = btn;
    }

    createClimateButton(x, y) {
        const btn = this.scene.add.text(x, y, Strings.get('hudClimate'), {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#0f172a',
            backgroundColor: '#22c55e',
            padding: { x: 10, y: 7 }
        });
        btn.setScrollFactor(0);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#16a34a' }));
        btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#22c55e' }));
        btn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.scene.toggleClimateDashboard();
        });
        this.container.add(btn);
        this.elements.climateButton = btn;
    }

    createEventsButton(x, y) {
        const btn = this.scene.add.text(x, y, Strings.get('hudEvents'), {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#0f172a',
            fontStyle: 'bold',
            backgroundColor: '#fbbf24',
            padding: { x: 9, y: 7 }
        });
        btn.setScrollFactor(0);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => {
            btn.setStyle({
                backgroundColor: this._eventsWarnActive ? '#fdba74' : '#fde047',
                color: '#0f172a'
            });
        });
        btn.on('pointerout', () => {
            btn.setStyle({
                backgroundColor: this._eventsWarnActive ? '#fb923c' : '#fbbf24',
                color: '#0f172a'
            });
        });
        btn.on('pointerdown', pointer => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.scene.toggleClimateEvents();
        });
        this.container.add(btn);
        this.elements.eventsButton = btn;
    }

    createMenuButton(x, y) {
        const btn = this.scene.add.text(x, y, Strings.get('hudMenu'), {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#f8fafc',
            backgroundColor: '#334155',
            padding: { x: 10, y: 7 }
        });
        btn.setScrollFactor(0);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#475569' }));
        btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#334155' }));
        btn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this.showMenu();
        });
        this.container.add(btn);
        this.elements.menuButton = btn;
    }

    showMenu() {
        const scenePlugin = this.scene.scene;
        if (scenePlugin.isActive('MenuScene')) {
            scenePlugin.stop('MenuScene');
        } else {
            if (scenePlugin.isActive('GameScene') && !scenePlugin.isPaused('GameScene')) {
                scenePlugin.pause('GameScene');
            }
            scenePlugin.launch('MenuScene', { fromGame: true });
            scenePlugin.bringToTop('MenuScene');
        }
    }

    updateClock(day, hours, minutes) {
        this._lastClock = { day, hours, minutes };
        const hh = String(hours).padStart(2, '0');
        const mm = String(minutes).padStart(2, '0');
        this.elements.clockText.setText(Strings.get('hudClock', { day, hh, mm }));
    }

    updateTemperature(temp, is2016) {
        if (!this.elements.tempText) return;
        const icon = temp >= 40 ? '🔥' : '🌡️';
        const formattedText = `${icon} ${temp.toFixed(1)}°C`;
        const color = temp >= 40 ? '#fb7185' : temp >= 35 ? '#fbbf24' : '#34d399';
        if (formattedText !== this._lastTempText) {
            this.elements.tempText.setText(formattedText);
            this._lastTempText = formattedText;
        }
        if (color !== this._lastTempColor) {
            this.elements.tempText.setColor(color);
            this._lastTempColor = color;
        }
    }

    updateEC(ec) {
        this._lastEc = ec;
        this.elements.ecText.setText(Strings.get('hudEc', { ec }));
    }

    updateTimeMachineCharges(charges, max) {
        this._lastTm = { charges, max };
        if (this.elements.tmButton) {
            this.elements.tmButton.setText(Strings.get('hudTimeMachine', { charges, max }));
            this.layoutTopActionButtons();
        }
    }

    updateEra(is2016) {
        this._lastEraIs2016 = is2016;
        if (is2016) {
            this.elements.eraText.setText(Strings.get('eraTag2016'));
            this.elements.eraText.setColor('#34d399');
        } else {
            this.elements.eraText.setText(Strings.get('eraTag2026'));
            this.elements.eraText.setColor('#f43f5e');
        }
        this.layoutLeftGroup();
    }

    setEventsWarning(active) {
        this._eventsWarnActive = !!active;
        const btn = this.elements.eventsButton;
        if (!btn) return;
        btn.setText(Strings.get(this._eventsWarnActive ? 'hudEventsWarn' : 'hudEvents'));
        btn.setStyle({
            backgroundColor: this._eventsWarnActive ? '#fb923c' : '#fbbf24',
            color: '#0f172a',
            fontStyle: 'bold'
        });
        this.layoutTopActionButtons();
    }

    refreshLanguage(gameData) {
        const is2016 = gameData ? !!gameData.is2016 : this._lastEraIs2016;
        const day = gameData ? gameData.day : this._lastClock.day;
        const hours = gameData ? gameData.hour : this._lastClock.hours;
        const minutes = gameData ? gameData.minute : this._lastClock.minutes;
        const ec = gameData ? gameData.ec : this._lastEc;
        const charges = gameData ? gameData.tmCharges : this._lastTm.charges;
        const max = gameData ? gameData.maxTmCharges : this._lastTm.max;

        this.setEventsWarning(this._eventsWarnActive);
        if (this.elements.climateButton) this.elements.climateButton.setText(Strings.get('hudClimate'));
        if (this.elements.menuButton) this.elements.menuButton.setText(Strings.get('hudMenu'));

        this.updateEra(is2016);
        this.updateClock(day, hours, minutes);
        this.updateEC(ec);
        this.updateTimeMachineCharges(charges, max);
        this.layoutLeftGroup();
        this.layoutTopActionButtons();
    }
}
