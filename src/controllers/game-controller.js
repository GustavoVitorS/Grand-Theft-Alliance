/** Application controller: connects input, simulation, campaign, audio and presentation. */
import { MobileController } from './mobile-controller.js';
import { clamp, distance, direction } from '../services/core.js';
import { Assets, readJson, asset, UPDATE_ART } from '../services/assets.js';
import { Input } from './input-controller.js';
import { Loop } from '../services/game-loop.js';
import { Audio } from '../services/audio-service.js';
import { World, PLACES, WORLD_SIZE } from '../models/world.js';
import { Renderer } from '../views/renderer.js';
import { Missions } from '../models/missions.js';
import { initialState, getSettings, saveSettings, saveGame, loadGame, ITEMS } from '../models/state.js';
import { UI, $ } from '../views/ui.js';

class Game {

    constructor(sprites, missionData, locale) {
        this.settings = getSettings();
        this.assets = new Assets(sprites);
        this.missionData = missionData;
        this.world = new World();
        this.input = new Input($('world'));
        this.audio = new Audio();
        this.renderer = new Renderer($('world'), this.assets, this.world, this.settings);
        this.ui = new UI(this, locale);
        this.state = null;
        this.loop = new Loop(dt => this.update(dt), dt => this.render(dt));
        this.ui.menu();
        this.applySettings();
        this.bindMenuAudio();
        this.mobile = new MobileController(this);
        window.addEventListener('keydown', e => {
            if (e.code === 'Escape')
                this.escape();
        });
        window.addEventListener('pagehide', () => {
            if (this.state)
                this.save();
        });
    }
    // The same pause/cancel path is used by keyboard and touch.

    escape() {
        if (this.training)
            this.endTraining();
        else if (this.ui.modalOpen)
            this.ui.close();
        else if (this.ui.screen === 'play')
            this.ui.pause();
        else if (this.ui.screen === 'dialogue')
            this.ui.endDialogue();
    }

    bindMenuAudio() {
        const button = $('menu-audio');
        const refresh = () => {
            const on = this.audio.active && this.audio.musicEnabled;
            button.setAttribute('aria-pressed', String(on));
            button.textContent = this.settings.language === 'en' ? (on ? 'Mute menu music' : 'Enable sound') : (on ? 'Silenciar música' : 'Ativar som');
        };
        this.refreshMenuAudio = refresh;
        $('menu').addEventListener('click', async (e) => {
            if (!e.target.closest('button'))
                return;
            if (e.target === button) {
                if (this.audio.active && this.audio.musicEnabled) {
                    this.audio.musicEnabled = false;
                    this.audio.stopMenu();
                    refresh();
                    return;
                }
                this.audio.musicEnabled = true;
            }
            if (await this.audio.start()) {
                this.audio.tone(380, .09);
                if (this.audio.musicEnabled) {
                    if (this.ui.screen === 'menu')
                        this.audio.startMenu();
                    else
                        this.audio.startGame();
                }
            }
            refresh();
        }, true);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.audio.stopMenu();
                this.audio.setRain(false);
            }
            else if (this.audio.active) {
                if (this.ui.screen === 'menu')
                    this.audio.startMenu();
                else
                    this.audio.startGame();
                this.audio.setRain(this.ui.screen === 'play' && !!this.state?.weather && !this.state?.interior);
            }
        });
        refresh();
    }

    get player() {
        return this.state.players[this.state.active];
    }

    get car() {
        return this.cars.find(c => c.id === this.player.vehicle);
    }

    applySettings() {
        saveSettings(this.settings);
        this.renderer.resize();
        this.audio.setVolume(this.settings.volume);
        if (this.loop)
            this.loop.limit = this.settings.fps;
    }

    pause() {
        this.audio.setRain(false);
        if (this.loop)
            this.loop.paused = true;
        this.input.enabled = false;
        this.input.clear();
    }

    unpause() {
        this.audio.setRain(false);
        if (this.loop)
            this.loop.paused = false;
        this.input.enabled = true;
        this.input.clear();
    }
    /** Initialize a new or saved campaign, then preload its visual assets. */

    async start(saved = null) {
        if (this.starting)
            return;
        this.starting = true;
        try {
            this.pause();
            await this.audio.start();
            this.audio.startGame();
            this.state = saved || initialState();
            this.training = null;
            this.ui.trainingHUD(null);
            this.state.escapeStarted = !!(this.state.wanted && this.state.search && this.state.escapeStarted);
            this.state.effects = [];
            this.state.drops = [];
            this.state.discovered ??= {};
            this.cars = this.world.spawnCars();
            this.npcs = this.world.spawnPedestrians();
            if (saved?.cars?.length)
                for (const c of saved.cars) {
                    const car = this.cars.find(v => v.id === c.id);
                    if (car)
                        Object.assign(car, c);
                }
            for (const c of this.cars) {
                c.occupied = this.state.players.some(p => p.vehicle === c.id);
                if (this.world.vehicleBlocked(c.x, c.y, c.angle, c.type)) {
                    c.x = Math.round((c.x - 128) / 1024) * 1024 + 163;
                    c.y = clamp(c.y, 80, WORLD_SIZE - 80);
                    c.angle = 0;
                    c.velocity = 0;
                }
            }
            for (const p of this.state.players) {
                p.roll = null;
                p.training = false;
                p.assist = 0;
                p.invulnerableUntil = 0;
                if (p.seated && this.state.interior) {
                    const sofa = this.world.interiorProps(this.state.interior).find(o => o.id === 'sofa');
                    if (sofa) {
                        p.x = sofa.x;
                        p.y = sofa.y + 42;
                    }
                }
                p.seated = false;
                p.actionTimer = 0;
                p.action = 'idle';
                if (!p.vehicle && !this.state.interior)
                    Object.assign(p, this.world.safePoint(p.x, p.y));
            }
            this.missions = new Missions(this.missionData, this.state, m => this.complete(m), () => this.cars);
            this.time = 0;
            this.lastHud = -1;
            this.lastSave = 0;
            this.attackCooldown = 0;
            this.alertTimer = 0;
            this.trail = [];
            this.encounter = null;
            this.activities = {};
            this.ui.loading(0);
            const tiles = [...new Set(['roads', 'sidewalks', 'terrain', ...this.world.objects.map(o => o.atlas)].map(n => asset(4, n)))];
            const images = [...tiles, asset(4, 'interior-floors'), ...Object.values(PLACES).map(p => asset(4, p.kind)), ...Object.values(PLACES).map(p => asset(8, p.icon)), ...Object.values(this.assets.meta).map(m => m.path), ...Object.entries(UPDATE_ART).filter(([k]) => !k.startsWith('story-') && !/^(jacob|luna|vincent)-/.test(k)).map(([, v]) => v)];
            const errors = await this.assets.preload([...new Set(images)], p => this.ui.loading(p));
            this.syncParty(true);
            this.renderer.follow(this.player, true);
            this.starting = false;
            this.render(0);
            if (errors.length)
                console.warn('Preload warnings:', errors);
            if (saved) {
                this.ui.play();
            }
            else {
                this.ui.dialogue(this.missionData.intro, () => this.save());
            }
        }
        catch (e) {
            console.error("Game startup failed", e);
            this.starting = false;
            this.returnMenu();
            this.ui.modal(this.settings.language === "en" ? "Startup error" : "Erro ao iniciar", String(e.message || e));
        }
    }

    returnMenu() {
        this.audio.setRain(false);
        this.pause();
        this.ui.menu();
        if (this.audio.active)
            this.audio.startMenu();
        this.refreshMenuAudio?.();
    }

    save(slot = 'auto') {
        if (!this.state)
            return false;
        this.state.cars = this.cars.filter(c => !c.traffic || c.occupied).map(c => ({ ...c }));
        return saveGame(this.state, slot);
    }

    complete(m) {
        this.audio.tone(720, .25);
        this.ui.toast(`${this.ui.t('completed')} · +$${m.reward}`);
        this.save();
        const done = () => {
            this.save();
            if (m.id === 6)
                this.ui.demoComplete();
        };
        if (m.scenes.length)
            this.ui.dialogue(m.scenes, done);
        else
            done();
    }

    hint() {
        const p = this.player, lang = this.settings.language, step = this.missions.step, t = this.missions.target;
        if (p.seated)
            return lang === 'pt' ? 'F · Levantar' : 'F · Stand up';
        if (this.state.interior) {
            const prop = this.world.interiorProps(this.state.interior).filter(o => o.action && distance(o, p) < 110).sort((a, b) => distance(a, p) - distance(b, p))[0];
            if (prop)
                return 'F · ' + ({ sofa: lang === 'pt' ? 'Sentar' : 'Sit', tv: lang === 'pt' ? 'Assistir TV' : 'Watch TV', gym: lang === 'pt' ? 'Treinar' : 'Train' }[prop.action]);
            return `F · ${this.ui.t('leave')}`;
        }
        if (this.state.drops?.some(d => distance(p, d) < 60))
            return lang === 'pt' ? 'F · Recolher item' : 'F · Collect item';
        if (step && t && distance(p, t) < 160) {
            if (step.type === 'vehicle')
                return step[lang];
            if (step.type === 'drive')
                return this.ui.t('drive');
            if (step.type === 'combat' || step.type === 'escape')
                return step[lang];
            if (distance(p, t) < 75 && !this.car)
                return `F · ${step[lang].replace(' [F]', '')}`;
        }
        if (this.car)
            return `E · ${this.ui.t('exit')}`;
        if (this.cars.some(c => !c.occupied && distance(c, p) < 95))
            return `E · ${this.ui.t('enter')}`;
        const nearby = this.world.nearbyPlace(p);
        if (nearby)
            return `F · ${nearby[1][lang]}`;
        return '';
    }

    get partner() {
        return this.state.players[1 - this.state.active];
    }

    syncParty(reset = false) {
        const p = this.player, q = this.partner;
        if (p.vehicle) {
            q.vehicle = p.vehicle;
            q.x = p.x;
            q.y = p.y;
        }
        else {
            q.vehicle = null;
            if (reset || distance(p, q) > 700) {
                Object.assign(q, this.state.interior ? { x: p.x + 25, y: p.y + 30 } : this.world.safePoint(p.x + 25, p.y + 30));
                q.action = 'idle';
            }
            if (reset)
                this.trail = [{ x: p.x, y: p.y }];
        }
    }
    /** Resolve companion behavior from actual movement and combat state. */

    followPartner(dt) {
        const p = this.player, q = this.partner;
        if (p.vehicle) {
            this.syncParty();
            return;
        }
        if (q.seated || q.training)
            return;
        q.assist = Math.max(0, (q.assist || 0) - dt);
        if (q.assist > 0) {
            q.frame += dt * 9;
            return;
        }
        const foe = !this.state.interior && this.npcs.filter(n => n.hostile && n.hp > 0 && distance(n, p) < 280 && distance(n, q) < 190 && this.world.clearLine(q, n)).sort((a, b) => distance(a, q) - distance(b, q))[0];
        if (foe) {
            if (distance(q, foe) > 56 && q.equipment === 'melee-fictional') {
                const d = distance(q, foe);
                const ox = q.x, oy = q.y;
                this.world.move(q, (foe.x - q.x) / d * 125 * dt, (foe.y - q.y) / d * 125 * dt);
                if (distance(q, { x: ox, y: oy }) > .01) {
                    q.dir = direction(q.x - ox, q.y - oy);
                    if (q.action !== 'walk')
                        q.frame = 0;
                    q.action = 'walk';
                    q.frame += dt * 8;
                    return;
                }
            }
            else {
                q.dir = direction(foe.x - q.x, foe.y - q.y);
                if (q.equipment !== 'melee-fictional' && !q.ammo) {
                    this.reload(q);
                    q.assist = .8;
                    return;
                }
                this.strike(q, foe);
                q.assist = .65;
                return;
            }
        }
        if (!this.trail?.length)
            this.trail = [{ x: p.x, y: p.y }];
        const last = this.trail.at(-1);
        if (distance(last, p) > 20) {
            this.trail.push({ x: p.x, y: p.y });
            if (this.trail.length > 90)
                this.trail.shift();
        }
        if (distance(p, q) > 700) {
            this.syncParty(true);
            return;
        }
        let target = p;
        // Use the direct route when clear. Only choose trail waypoints that
        // actually reduce separation when a building obstructs the direct route.
        if (!this.state.interior && !this.world.clearLine(q, p)) {
            for (let j = this.trail.length - 1; j >= 0; j--) {
                const t = this.trail[j];
                if (distance(t, q) > 12 && distance(t, p) < distance(q, p) - 8 && this.world.clearLine(q, t)) {
                    target = t;
                    break;
                }
            }
        }
        const separation = distance(q, p);
        // Hysteresis: once stopped, do not restart until the player leaves the comfort radius.
        if (q.following ? separation <= 48 : separation <= 66) {
            q.following = false;
            if (q.action !== 'idle')
                q.frame = 0;
            q.action = 'idle';
            q.frame += dt * 3;
            return;
        }
        q.following = true;
        if (distance(q, target) < 4)
            target = p;
        // Follow the player's actual trail, selecting an accessible nearby waypoint.
        let dx = target.x - q.x, dy = target.y - q.y, len = Math.hypot(dx, dy) || 1, step = Math.min(len, dt * (distance(q, p) > 120 ? 235 : 155));
        const ox = q.x, oy = q.y;
        if (this.state.interior) {
            this.world.moveInterior(this.state.interior, q, dx / len * step, dy / len * step);
        }
        else
            this.world.move(q, dx / len * step, dy / len * step);
        if (distance(q, p) > 66 && distance(q, { x: ox, y: oy }) < .01 && !this.state.interior) {
            const candidate = [...this.trail].reverse().find(t => distance(t, q) > 15 && distance(t, q) < 110 && distance(t, p) < distance(q, p) && this.world.clearLine(q, t) && !this.world.blocked(t.x, t.y, 12));
            if (candidate) {
                dx = candidate.x - q.x;
                dy = candidate.y - q.y;
                len = Math.hypot(dx, dy) || 1;
                this.world.move(q, dx / len * step, dy / len * step);
            }
        }
        if (distance(q, { x: ox, y: oy }) > Math.max(.03, dt * 12)) {
            q.dir = direction(q.x - ox, q.y - oy);
            const next = q.action === 'run' ? (distance(q, p) > 90 ? 'run' : 'walk') : (distance(q, p) > 130 ? 'run' : 'walk');
            if (q.action !== next)
                q.frame = 0;
            q.action = next;
            q.frame += dt * (next === 'run' ? 12 : 8);
        }
        else {
            if (q.action !== 'idle')
                q.frame = 0;
            q.action = 'idle';
            q.frame += dt * 3;
        }
    }

    switchPlayer() {
        const p = this.player;
        if (p.roll || p.seated || this.partner.seated || this.training)
            return;
        this.syncParty();
        p.action = 'idle';
        p.frame = 0;
        p.actionTimer = 0;
        this.partner.assist = 0;
        this.state.active = 1 - this.state.active;
        this.trail = [{ x: this.player.x, y: this.player.y }];
        this.audio.tone(490, .13);
        this.renderer.follow(this.player, true);
        this.ui.update(this.loop.fps);
        this.ui.toast(this.player.name);
        this.save();
    }
    /** Coordinate vehicle occupancy and safe exit positions for both heroes. */

    enterVehicle() {
        const p = this.player;
        if (this.state.interior || p.roll)
            return;
        const current = this.car;
        if (current) {
            if (Math.abs(current.velocity) > 40 && current.hp > 0) {
                this.ui.toast(this.settings.language === 'pt' ? 'Pare o veículo antes de sair.' : 'Stop before exiting.');
                return;
            }
            let exit = null;
            for (const a of [current.angle + Math.PI / 2, current.angle - Math.PI / 2, current.angle + Math.PI, current.angle]) {
                const x = current.x + Math.sin(a) * 48, y = current.y - Math.cos(a) * 48;
                if (!this.world.blocked(x, y, 12)) {
                    exit = { x, y };
                    break;
                }
            }
            if (!exit) {
                if (current.hp > 0)
                    return;
                exit = this.world.safePoint(current.x, current.y, 12);
            }
            current.occupied = false;
            current.traffic = false;
            current.velocity = 0;
            p.vehicle = null;
            Object.assign(p, exit);
            this.syncParty(true);
            this.audio.tone(150, .09);
            return;
        }
        const near = this.cars.filter(c => !c.occupied && c.hp > 0 && distance(c, p) < 95).sort((a, b) => distance(a, p) - distance(b, p))[0];
        if (near) {
            const takingTraffic = near.traffic;
            const takingMissionBike = near.id === 'mission-bike' && this.missions.current?.id === 3 && this.missions.step?.type === 'vehicle';
            near.occupied = true;
            near.traffic = false;
            near.velocity = 0;
            p.vehicle = near.id;
            p.x = near.x;
            p.y = near.y;
            this.syncParty();
            this.audio.tone(170, .12);
            if (takingTraffic || takingMissionBike)
                this.raiseAlert(1);
            this.missions.update(p, near);
            this.save();
        }
    }
    /** Dispatch context-sensitive interactions and mission objectives. */

    interact() {
        const p = this.player;
        if (p.seated) {
            if (p.seated === 'rising')
                return;
            p.seated = 'rising';
            p.frame = 5;
            return;
        }
        if (!this.state.interior && !this.car && !(this.missions.target && distance(p, this.missions.target) < 75 && ['interact', 'collect', 'deliver'].includes(this.missions.step?.type))) {
            const drop = this.state.drops?.find(d => distance(p, d) < 60);
            if (drop) {
                if (drop.item === 'cash')
                    this.state.money += drop.amount;
                else
                    p.inventory[drop.item] = (p.inventory[drop.item] || 0) + 1;
                this.state.drops = this.state.drops.filter(d => d !== drop);
                this.ui.toast(this.settings.language === 'pt' ? 'Item recolhido' : 'Item collected');
                this.save();
                return;
            }
        }
        if (this.state.interior) {
            const key = this.state.interior, place = PLACES[key];
            if (distance(p, { x: place.x, y: place.y + 120 }) > 65) {
                if (key === 'apartment') {
                    const prop = this.world.interiorProps(key).filter(o => o.action).sort((a, b) => distance(a, p) - distance(b, p))[0];
                    if (prop && distance(prop, p) < 110) {
                        if (prop.action === 'sofa' || prop.action === 'tv') {
                            const sofa = this.world.interiorProps(key).find(o => o.id === 'sofa');
                            p.seated = 'sitting';
                            p.action = 'sit';
                            p.frame = 0;
                            p.dir = 0;
                            p.x = sofa.x;
                            p.y = sofa.y + 14;
                            this.ui.toast(this.settings.language === 'pt' ? 'F · Levantar' : 'F · Stand up');
                            return;
                        }
                        if (prop.action === 'gym') {
                            this.startTraining(prop);
                            return;
                        }
                    }
                }
                if (['downtown', 'south', 'garage', 'coast'].includes(key)) {
                    this.ui.inventory(true);
                    return;
                }
                if (key === 'bank') {
                    this.activity('bank');
                    return;
                }
                if (key === 'hospital') {
                    p.hp = 100;
                    this.partner.hp = 100;
                    this.ui.toast(this.ui.t('rest'));
                    return;
                }
                this.ui.toast(this.settings.language === 'pt' ? 'Saída: siga até a marca F na parte inferior.' : 'Exit: walk to the F marker below.');
                return;
            }
            this.state.interior = null;
            for (const h of this.state.players) {
                h.seated = false;
                h.action = 'idle';
            }
            Object.assign(p, this.world.safePoint(place.x, place.y));
            this.syncParty(true);
            return;
        }
        const result = this.missions.interact(p, this.car);
        if (result === 'cargo') {
            this.ui.toast(this.settings.language === 'pt' ? 'O item da missão ainda não foi recolhido.' : 'Collect the mission item first.');
            return;
        }
        if (result === 'actor') {
            this.ui.toast(this.ui.t('actor'));
            return;
        }
        if (result) {
            this.audio.tone(580, .12);
            this.save();
            return;
        }
        if (this.missions.target && distance(p, this.missions.target) < 100)
            return;
        const near = this.world.nearbyPlace(p, 105);
        if (!near || this.car)
            return;
        const [key, place] = near;
        if (key === 'park') {
            this.state.discovered.park = true;
            this.save();
            this.activity('park');
            return;
        }
        if (key === 'hospital' || key === 'apartment') {
            p.hp = 100;
            p.stamina = 100;
            this.ui.toast(this.ui.t('rest'));
        }
        this.state.interior = key;
        this.audio.setRain(false);
        p.x = place.x;
        p.y = place.y;
        this.syncParty(true);
        this.save();
    }

    buy(key) {
        const it = ITEMS[key], p = this.player;
        if (!it)
            return;
        if (this.state.money < it.price) {
            this.ui.toast(this.ui.t('noMoney'));
            return;
        }
        this.state.money -= it.price;
        p.inventory[key] = (p.inventory[key] || 0) + 1;
        this.audio.tone(440, .07);
        this.save();
    }

    sell(key) {
        const p = this.player, it = ITEMS[key];
        if (!p.inventory[key] || key === p.equipment)
            return;
        p.inventory[key]--;
        this.state.money += Math.floor(it.price / 2);
        this.save();
    }

    use(key) {
        const p = this.player, it = ITEMS[key];
        if (!it || !p.inventory[key])
            return;
        if (it.equip) {
            p.equipment = key;
            p.action = 'idle';
            p.frame = 0;
            p.actionTimer = 0;
            this.input.mouse.queued = 0;
            this.save();
            return;
        }
        if ((it.fuel || it.repair) && !this.car) {
            this.ui.toast(this.ui.t('needCar'));
            return;
        }
        if (it.heal)
            p.hp = clamp(p.hp + it.heal, 0, 100);
        if (it.stamina)
            p.stamina = clamp(p.stamina + it.stamina, 0, 100);
        if (it.armor)
            p.armor = clamp(p.armor + it.armor, 0, 100);
        if (it.ammo)
            p.reserve += it.ammo;
        if (it.fuel)
            this.car.fuel = clamp(this.car.fuel + it.fuel, 0, 100);
        if (it.repair)
            this.car.hp = clamp(this.car.hp + it.repair, 0, 100);
        p.inventory[key]--;
        this.audio.tone(520, .08);
        this.save();
    }

    effect(type, x, y, frames = 16, life = .45) {
        if (this.state.effects.length < 50)
            this.state.effects.push({
                type, x, y, frames, life, age: 0
            });
    }

    weaponAction(p, action) {
        return p.equipment === 'rifle-fictional' ? 'rifle-' + action : action;
    }

    strike(p, n) {
        const ranged = p.equipment !== 'melee-fictional';
        p.action = ranged ? this.weaponAction(p, 'fire') : 'punch';
        p.frame = 0;
        p.actionTimer = ranged ? .30 : .48;
        if (ranged) {
            p.ammo--;
            this.effect('muzzle-flash', p.x + Math.sin(-p.dir * Math.PI / 4) * 22, p.y + Math.cos(p.dir * Math.PI / 4) * 22 - 22, 8, .18);
        }
        if (n) {
            n.hp = Math.max(0, n.hp - (ranged ? (p.equipment === 'rifle-fictional' ? 48 : 38) : 25));
            n.action = 'hurt';
            n.reaction = .26;
            n.threat = { x: p.x, y: p.y };
            this.effect('impact', n.x, n.y - 25, 16, .35);
            if (!n.hostile || n.type === 'police-1')
                this.raiseAlert(1);
        }
        this.audio.tone(ranged ? 90 : 130, .10, 'square', .12);
    }
    /** Resolve a virtual attack through the common combat system. */

    attack(p) {
        if (this.attackCooldown > 0 || this.car || this.state.interior || p.action === 'reload' && p.actionTimer > 0)
            return false;
        const ranged = p.equipment !== 'melee-fictional';
        if (ranged && p.ammo <= 0) {
            this.reload(p);
            return true;
        }
        this.attackCooldown = ranged ? (p.equipment === 'rifle-fictional' ? .18 : .30) : .48;
        // Touch stores a world-direction vector; a default shot follows the character's facing.
        const touch = this.input.touchAttack || this.input.touchShot;
        const aim = this.input.touchAim;
        const dx = touch ? (aim?.x ?? -Math.sin(p.dir * Math.PI / 4)) : this.input.mouse.x + this.renderer.cam.x - p.x;
        const dy = touch ? (aim?.y ?? Math.cos(p.dir * Math.PI / 4)) : this.input.mouse.y + this.renderer.cam.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        p.dir = direction(dx, dy);
        const reach = ranged ? 300 : 75;
        const targets = this.npcs.filter(n => n.hp > 0 && distance(n, p) < reach && this.world.clearLine(p, n)).filter(n => {
            const v = distance(n, p) || 1;
            return ((n.x - p.x) * dx + (n.y - p.y) * dy) / (v * len) > .60;
        }).sort((a, b) => distance(a, p) - distance(b, p));
        this.strike(p, targets[0]);
        return true;
    }

    reload(p) {
        if (p.equipment === 'melee-fictional' || !p.reserve || p.ammo === 12)
            return;
        const n = Math.min(12 - p.ammo, p.reserve);
        p.ammo += n;
        p.reserve -= n;
        p.action = 'reload';
        p.actionTimer = .8;
        p.frame = 0;
        this.audio.tone(240, .10);
    }

    special(p) {
        if (this.car)
            return;
        if (p.special > 0) {
            this.ui.toast(this.ui.t('notReady'));
            return;
        }
        p.special = 24;
        p.specialActive = p.id === 'luna' ? 4 : 8;
        p.action = 'special';
        p.actionTimer = 1.15;
        p.frame = 0;
        if (p.id === 'luna') {
            p.hp = clamp(p.hp + 25, 0, 100);
            this.partner.hp = clamp(this.partner.hp + 15, 0, 100);
        }
        else {
            p.stamina = 100;
            p.boost = 8;
        }
        this.audio.tone(640, .18);
        this.ui.toast(this.ui.t('special'));
    }

    damage(p, n) {
        if (p.invulnerableUntil > this.time)
            return;
        p.invulnerableUntil = this.time + .38;
        if (p.armor) {
            const blocked = Math.min(p.armor, n);
            p.armor -= blocked;
            n -= blocked;
        }
        p.hp = clamp(p.hp - n, 0, 100);
    }

    defeat() {
        const body = this.ui.group();
        body.append(this.ui.button(this.ui.t('retry'), () => {
            this.ui.close();
            const saved = loadGame();
            if (saved) {
                for (const p of saved.players)
                    if (p.hp < 70)
                        p.hp = 70;
            }
            this.start(saved || initialState());
        }));
        this.ui.modal(this.ui.t('defeat'), body);
    }

    startTraining(prop) {
        const p = this.player;
        if (this.training)
            return;
        this.training = {
            phase: 'mash', force: 0, reps: 0, t: 0, feedback: ''
        };
        p.training = true;
        p.action = 'bench';
        p.frame = 0;
        p.x = prop.x;
        p.y = prop.y;
        this.input.clear();
        this.ui.trainingHUD(this.training);
    }

    endTraining(success = false) {
        const p = this.player;
        if (!this.training)
            return;
        this.training = null;
        p.training = false;
        p.action = 'idle';
        p.frame = 0;
        const prop = this.world.interiorProps(this.state.interior).find(o => o.id === 'gym');
        if (prop) {
            p.x = prop.x - 65;
            p.y = prop.y + 35;
        }
        if (success) {
            p.stamina = 100;
            this.ui.toast(this.settings.language === 'pt' ? 'Treino concluído!' : 'Training complete!');
        }
        this.ui.trainingHUD(null);
        this.input.clear();
        this.save();
    }
    /** Advance the two-phase training minigame at simulation time. */

    updateTraining(dt) {
        const t = this.training, p = this.player, i = this.input;
        if (!t)
            return;
        t.t += dt;
        if (t.phase === 'mash') {
            t.force = Math.max(0, t.force - dt * 12);
            if (i.take('Space'))
                t.force = Math.min(100, t.force + 16);
            p.frame = Math.min(3, Math.floor(t.force / 30));
            if (t.force >= 100) {
                t.phase = 'qte';
                t.t = 0;
                t.cursor = 0;
                t.feedback = '';
            }
        }
        else {
            t.cursor = (t.t * .9) % 1;
            p.frame = 3 + Math.min(2, Math.floor(t.cursor * 3));
            if (i.take('KeyF')) {
                if (t.cursor >= .40 && t.cursor <= .65) {
                    t.reps++;
                    t.feedback = 'OK';
                    if (t.reps >= 5) {
                        this.endTraining(true);
                        return;
                    }
                }
                else
                    t.feedback = 'MISS';
                t.force = t.feedback === 'OK' ? 0 : 30;
                t.phase = 'mash';
                t.t = 0;
            }
        }
        this.ui.trainingHUD(t);
        i.end();
    }
    /** Run one fixed simulation step; render independently. */

    update(dt) {
        if (!this.state)
            return;
        if (this.training) {
            this.updateTraining(dt);
            return;
        }
        const s = this.state, i = this.input;
        let p = this.player;
        this.time += dt;
        const missionCar = this.cars.find(c => c.id === 'starter');
        if (s.main <= 2 && missionCar && missionCar.hp <= 0 && !missionCar.occupied) {
            const a = PLACES.apartment;
            Object.assign(missionCar, {
                x: a.x - 8, y: a.y + 95, angle: 0, hp: 100, fuel: 100, velocity: 0
            });
            s.main = 1;
            s.mainStep = 0;
            this.ui.toast(this.settings.language === 'pt' ? 'Carro da missão recuperado.' : 'Mission car recovered.');
        }
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        if (i.take('KeyT')) {
            this.switchPlayer();
            p = this.player;
        }
        if (i.take('KeyE'))
            this.enterVehicle();
        if (this.loop.paused) {
            i.end();
            return;
        }
        if (i.take('KeyF'))
            this.interact();
        if (this.training) {
            i.end();
            return;
        }
        if (this.loop.paused) {
            i.end();
            return;
        }
        if (i.take('KeyI'))
            this.ui.inventory();
        if (i.take('KeyM'))
            this.ui.map();
        if (i.take('Tab'))
            this.ui.missions();
        if (this.loop.paused) {
            i.end();
            return;
        }
        if (i.take('KeyQ') && !p.roll && !p.seated)
            this.special(p);
        if (i.take('KeyR') && !p.roll && !p.seated)
            this.reload(p);
        const axes = i.axes();
        let moving = Math.abs(axes.x) + Math.abs(axes.y) > 0;
        for (const hero of s.players) {
            hero.special = Math.max(0, (hero.special || 0) - dt);
            hero.boost = Math.max(0, (hero.boost || 0) - dt);
            if (hero.specialActive > 0) {
                hero.specialActive = Math.max(0, hero.specialActive - dt);
                if (hero.id === 'luna') {
                    hero.hp = clamp(hero.hp + 5 * dt, 0, 100);
                }
                else
                    hero.stamina = clamp(hero.stamina + 24 * dt, 0, 100);
            }
        }
        p.actionTimer = Math.max(0, (p.actionTimer || 0) - dt);
        const car = this.car;
        if (car) {
            const powered = car.fuel > 0 && car.hp > 0;
            let velocity = Math.abs(car.velocity || 0), dx = 0, dy = 0;
            if (powered && moving && !i.has('Space')) {
                const desired = Math.atan2(axes.x, -axes.y), delta = Math.atan2(Math.sin(desired - car.angle), Math.cos(desired - car.angle));
                const nextAngle = car.angle + Math.sign(delta) * Math.min(Math.abs(delta), dt * 7.5);
                if (!this.world.vehicleBlocked(car.x, car.y, nextAngle, car.type))
                    car.angle = nextAngle;
                velocity = Math.min(300, velocity + 220 * dt);
                if (Math.abs(delta) > .6)
                    velocity = Math.min(velocity, 90);
            }
            else
                velocity = Math.max(0, velocity - dt * (i.has('Space') ? 650 : 240));
            if (velocity < .7)
                velocity = 0;
            car.velocity = velocity;
            dx = Math.sin(car.angle) * velocity * dt;
            dy = -Math.cos(car.angle) * velocity * dt;
            const next = { x: car.x + dx, y: car.y + dy };
            const otherHit = this.cars.some(o => o !== car && distance(o, next) < 44 && distance(o, next) < distance(o, car));
            const pedestrianHit = this.npcs.some(n => n.hp > 0 && distance(n, next) < 40 && distance(n, next) < distance(n, car));
            if (pedestrianHit && Math.abs(velocity) > 35)
                this.vehicleImpact(car, velocity);
            const hit = otherHit || pedestrianHit || this.world.moveVehicle(car, dx, dy);
            if (hit) {
                if (Math.abs(velocity) > 35) {
                    car.hp = Math.max(0, car.hp - Math.abs(velocity) * .025);
                    this.effect('sparks', car.x, car.y, 8, .25);
                    this.audio.tone(75, .09, 'square');
                }
                car.velocity = 0;
            }
            if (Math.abs(velocity) > 35)
                this.vehicleImpact(car, velocity);
            car.fuel = Math.max(0, car.fuel - Math.abs(car.velocity) * dt * .00045);
            p.x = car.x;
            p.y = car.y;
            if (car.hp <= 0) {
                this.effect('explosion-small', p.x, p.y, 16, .65);
                this.damage(p, 25);
                this.enterVehicle();
            }
        }
        else {
            let run = i.has('ShiftLeft', 'ShiftRight') && p.stamina > 1 && moving, crouch = i.has('ControlLeft', 'ControlRight');
            let speed = (crouch ? 66 : run ? 230 : 135) * (p.boost > 0 ? 1.25 : 1);
            if (i.take('Space') && p.stamina >= 15 && moving && !p.roll && !p.actionTimer && !s.interior && !p.seated) {
                p.stamina -= 15;
                p.roll = { x: axes.x, y: axes.y, left: .55 };
                p.dir = direction(axes.x, axes.y);
                p.action = 'dodge';
                p.actionTimer = .55;
                p.frame = 0;
            }
            if (p.roll) {
                const elapsed = Math.min(dt, p.roll.left);
                this.world.move(p, p.roll.x * 110 * elapsed, p.roll.y * 110 * elapsed);
                p.roll.left -= elapsed;
                p.frame = Math.min(5, (.55 - p.roll.left) / .55 * 6);
                if (p.roll.left <= .0001)
                    p.roll = null;
                moving = false;
            }
            else if (p.seated) {
                moving = false;
                p.action = 'sit';
                if (p.seated === 'rising') {
                    p.frame = Math.max(0, p.frame - dt * 10);
                    if (!p.frame) {
                        p.seated = false;
                        p.action = 'idle';
                        const sofa = this.world.interiorProps(s.interior).find(o => o.id === 'sofa');
                        if (sofa) {
                            p.x = sofa.x;
                            p.y = sofa.y + 42;
                        }
                    }
                }
                else
                    p.frame = Math.min(5, p.frame + dt * 10);
            }
            else if (moving) {
                if (s.interior) {
                    this.world.moveInterior(s.interior, p, axes.x * speed * dt, axes.y * speed * dt);
                }
                else {
                    const ox = p.x, oy = p.y;
                    this.world.move(p, axes.x * speed * dt, axes.y * speed * dt);
                    if (Math.hypot(p.x - ox, p.y - oy) < .01)
                        moving = false;
                    else
                        p.dir = direction(p.x - ox, p.y - oy);
                }
                if (s.interior || !moving)
                    p.dir = direction(axes.x, axes.y);
            }
            p.stamina = clamp(p.stamina + (run ? -17 : 12) * dt, 0, 100);
            if ((i.mouse.queued > 0 || i.mouse.attack || i.touchAttack) && p.action !== 'special' && !p.roll && !p.seated) {
                if (this.attack(p) && i.mouse.queued > 0)
                    i.mouse.queued--;
                if (!i.mouse.queued && !i.touchAttack)
                    i.touchShot = false;
            }
            if (!p.actionTimer && !p.seated && !p.roll) {
                let next = moving ? (crouch ? 'crouch' : run ? 'run' : 'walk') : 'idle';
                if (next !== p.action)
                    p.frame = 0;
                p.action = next;
            }
            if (!p.roll && !p.seated) {
                p.frame += dt * (p.action === 'special' ? 6 : p.action === 'idle' ? 3 : p.action === 'run' ? 13 : 9);
                if (p.action.endsWith('fire'))
                    p.frame = Math.min(p.equipment === 'rifle-fictional' ? 4 : 3, p.frame);
            }
        }
        this.followPartner(dt);
        if (!s.interior) {
            this.updateNPCs(dt);
            this.updateEncounter(dt);
        }
        if (s.sideActive === 11 && s.sideStep > 0) {
            s.raceRemaining = (s.raceRemaining ?? 85) - dt;
            if (s.raceRemaining <= 0) {
                s.sideStep = 0;
                s.raceRemaining = null;
                this.ui.toast(this.settings.language === 'pt' ? 'Tempo esgotado. Volte à garagem.' : 'Time up. Return to the garage.');
                this.save();
            }
        }
        else
            s.raceRemaining = null;
        if (!s.interior) {
            this.world.updateTraffic(this.cars, this.npcs, p, dt, this.renderer.quality.density);
            this.updatePolice(dt);
        }
        if (moving && !car && Math.floor(this.time * 3) !== Math.floor((this.time - dt) * 3))
            this.audio.tone(95, .05, 'triangle', .035);
        s.clock = (s.clock + dt / 80) % 24;
        const weather = Math.floor(this.time / 75) % 3 === 1 ? 1 : 0;
        if (s.weather !== weather) {
            s.weather = weather;
            this.audio.setRain(!!weather && !s.interior);
        }
        else if (this.audio.raining !== !!(weather && !s.interior && !document.hidden))
            this.audio.setRain(!!weather && !s.interior);
        s.effects = s.effects.filter(f => (f.age += dt) < f.life);
        const prevMission = this.missions.current?.id, prevStep = this.missions.step;
        const advanced = this.missions.update(p, this.car);
        if (advanced && prevMission === this.missions.current?.id && prevStep !== this.missions.step) {
            this.save();
            this.ui.toast(this.missions.step[this.settings.language]);
        }
        if (this.loop.paused) {
            i.end();
            return;
        }
        if (p.hp <= 0) {
            this.defeat();
        }
        if (this.time - this.lastSave > 20 && p.hp > 0) {
            this.save();
            this.lastSave = this.time;
        }
        i.end();
    }

    raiseAlert(amount = 1) {
        const s = this.state;
        if (!s.wanted || !s.search) {
            s.search = {
                x: this.player.x, y: this.player.y, radius: 420, escape: 0
            };
        }
        s.wanted = Math.min(5, s.wanted + amount);
        s.search.radius = 370 + s.wanted * 105;
        s.search.escape = 0;
        this.alertTimer = 18;
    }

    vehicleImpact(car, speed) {
        for (const [j, n] of this.npcs.entries()) {
            if ((!n.hostile && j >= Math.ceil(this.npcs.length * this.renderer.quality.density)) || n.hp <= 0 || n.interior || distance(n, car) > 48 || n.hitAt > this.time)
                continue;
            const dx = n.x - car.x, dy = n.y - car.y, along = dx * Math.sin(car.angle) - dy * Math.cos(car.angle), side = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
            if (Math.abs(along) > 40 || Math.abs(side) > 22)
                continue;
            n.hp = Math.max(0, n.hp - Math.abs(speed) * .65);
            n.hitAt = this.time + 1.4;
            n.frame = 0;
            n.action = 'hurt';
            n.reaction = .35;
            n.threat = { x: car.x, y: car.y };
            this.effect('impact', n.x, n.y - 14, 16, .35);
            if (!n.hostile || n.type === 'police-1')
                this.raiseAlert(1);
            car.velocity *= .78;
            this.audio.tone(80, .14, 'triangle');
        }
    }
    /** Maintain the wanted/search state and police actors. */

    updatePolice(dt) {
        const s = this.state, p = this.player;
        if (!s.wanted) {
            this.npcs = this.npcs.filter(n => !n.pursuit || n.hp <= 0);
            s.search = null;
            return;
        }
        if (!s.search)
            s.search = {
                x: p.x, y: p.y, radius: 370 + s.wanted * 105, escape: 0
            };
        const search = s.search, police = this.npcs.filter(n => n.pursuit && n.hp > 0);
        let spotted = false;
        if (police.length < Math.min(5, s.wanted + 1) && distance(p, search) < search.radius + 100 && (!this.nextPolice || this.time > this.nextPolice)) {
            const a = (police.length * 2.2 + this.time * .16), pos = this.world.safePoint(p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260);
            this.npcs.unshift({
                id: 'pursuit-' + this.time, type: 'police-1', ...pos, hp: 100, frame: 0, direction: 0, pursuit: true, hostile: true, shot: 1.4
            });
            this.nextPolice = this.time + 3;
        }
        for (const n of police) {
            const d = distance(n, p);
            n.shot = Math.max(0, (n.shot || 0) - dt);
            if (d < 270 && this.world.clearLine(n, p)) {
                spotted = true;
                n.direction = direction(p.x - n.x, p.y - n.y);
                n.action = n.shot > 1.15 ? 'fire' : 'aim';
                n.frame = n.action === 'fire' ? 1 : Math.floor(this.time * 3) % 4;
                if (!n.shot) {
                    n.shot = 1.35;
                    n.action = 'fire';
                    n.frame = 1;
                    this.damage(p, 4 + s.wanted * 2);
                    this.effect('muzzle-flash', n.x, n.y - 28, 8, .18);
                    this.audio.tone(115, .11, 'square', .1);
                }
            }
            else {
                n.action = 'walk';
                const target = d < search.radius + 300 ? p : search;
                const route = this.world.route(n, target), way = this.world.clearLine(n, target) ? target : route.find(t => distance(n, t) > 18) || target;
                const dx = way.x - n.x, dy = way.y - n.y, len = Math.hypot(dx, dy) || 1;
                const ox = n.x, oy = n.y;
                this.world.move(n, dx / len * dt * (90 + s.wanted * 7), dy / len * dt * (90 + s.wanted * 7), 9);
                if (distance(n, { x: ox, y: oy }) > .01)
                    n.direction = direction(n.x - ox, n.y - oy);
                n.frame += dt * 9;
            }
        }
        if (spotted) {
            search.x = p.x;
            search.y = p.y;
            search.escape = 0;
        }
        else if (distance(p, search) > search.radius) {
            search.escape += dt;
            if (search.escape >= 6) {
                s.wanted = 0;
                s.search = null;
                this.ui.toast(this.settings.language === 'pt' ? 'Busca encerrada' : 'Search ended');
            }
        }
        else
            search.escape = 0;
    }

    updateNPCs(dt) {
        const s = this.state;
        s.drops = (s.drops || []).filter(d => (d.life -= dt) > 0);
        for (const n of this.npcs) {
            if (n.hp <= 0) {
                if (!n.defeated) {
                    n.defeated = true;
                    n.downTime = 16;
                    n.action = 'fall';
                    n.frame = 0;
                    const item = n.hostile ? (Math.random() < .3 ? 'ammo-light' : 'cash') : (Math.random() < .2 ? 'bandage' : 'cash');
                    if (s.drops.length < 45)
                        s.drops.push({
                            x: n.x, y: n.y, item, amount: n.hostile ? 25 : 8, life: 55
                        });
                }
                n.downTime -= dt;
                n.action = n.downTime > 15.4 ? 'fall' : 'down';
                continue;
            }
            if (n.action === 'hurt') {
                n.reaction -= dt;
                if (n.reaction <= 0) {
                    n.action = n.hostile ? 'walk' : 'panic';
                    n.reaction = 4;
                }
                continue;
            }
            if (n.action === 'panic') {
                n.reaction -= dt;
                const t = n.threat || this.player, dx = n.x - t.x, dy = n.y - t.y, l = Math.hypot(dx, dy) || 1;
                const ox = n.x, oy = n.y;
                this.world.move(n, dx / l * 95 * dt, dy / l * 95 * dt, 9);
                if (distance(n, { x: ox, y: oy }) > .01) {
                    n.direction = direction(n.x - ox, n.y - oy);
                    n.frame += dt * 11;
                }
                if (n.reaction <= 0)
                    n.action = 'walk';
            }
        }
        this.npcs = this.npcs.filter(n => n.hp > 0 || n.downTime > 0);
    }
    /** Manage active mission encounters and completion. */

    updateEncounter(dt) {
        const step = this.missions.step;
        if (step?.type === 'escape') {
            if (this.encounter) {
                this.npcs = this.npcs.filter(n => !n.encounter || n.hp <= 0);
                this.encounter = null;
            }
            if (!this.state.escapeStarted) {
                this.state.escapeStarted = true;
                this.raiseAlert(3);
            }
            else if (!this.state.wanted) {
                this.state.escapeStarted = false;
                this.missions.advance();
                this.save();
            }
            return;
        }
        if (step?.type !== 'combat') {
            if (this.encounter) {
                this.npcs = this.npcs.filter(n => !n.encounter || n.hp <= 0);
                this.encounter = null;
            }
            return;
        }
        const target = this.missions.target, p = this.player, key = this.missions.current.id + ':' + (this.state.sideActive ? this.state.sideStep : this.state.mainStep);
        if (this.encounter?.key !== key) {
            this.npcs = this.npcs.filter(n => !n.encounter || n.hp <= 0);
            this.encounter = null;
        }
        if (!this.encounter && distance(p, target) < 300) {
            this.encounter = { key };
            for (let j = 0; j < (step.count || 3); j++) {
                const pos = this.world.safePoint(target.x + 45 + (j % 2) * 34, target.y + (j - 1) * 55);
                this.npcs.unshift({
                    id: 'rival-' + key + '-' + j, type: ['rival-1', 'rival-2', 'rival-3'][j % 3], ...pos, hp: 75, frame: 0, direction: 0, encounter: true, hostile: true, shot: 1
                });
            }
        }
        if (!this.encounter)
            return;
        const enemies = this.npcs.filter(n => n.encounter && n.hp > 0);
        this.state.encounterRemaining = enemies.length;
        for (const n of enemies) {
            if (n.action === 'hurt')
                continue;
            const d = distance(n, p);
            if (d > 36 && d < 350) {
                const ox = n.x, oy = n.y;
                let dx = (p.x - n.x) / d, dy = (p.y - n.y) / d;
                for (const other of enemies) {
                    if (other === n)
                        continue;
                    const gap = distance(n, other);
                    if (gap > 0 && gap < 30) {
                        dx += (n.x - other.x) / gap * .7;
                        dy += (n.y - other.y) / gap * .7;
                    }
                }
                const length = Math.hypot(dx, dy) || 1;
                this.world.move(n, dx / length * 90 * dt, dy / length * 90 * dt, 9);
                if (distance(n, { x: ox, y: oy }) > .01) {
                    n.direction = direction(n.x - ox, n.y - oy);
                    n.action = 'walk';
                    n.frame += dt * 9;
                }
            }
            n.shot = Math.max(0, (n.shot || 0) - dt);
            if (d < 42 && !n.shot && this.world.clearLine(n, p)) {
                n.shot = 1.15;
                n.action = 'punch';
                n.direction = direction(p.x - n.x, p.y - n.y);
                this.damage(p, 9);
            }
        }
        if (!enemies.length) {
            this.missions.advance();
            this.encounter = null;
            this.state.encounterRemaining = 0;
            this.save();
        }
    }

    activity(key) {
        const lang = this.settings.language, now = Date.now() / 1000;
        this.state.activityTimes ??= {};
        if ((this.state.activityTimes[key] || -100) + 60 > now) {
            this.ui.toast(lang === 'pt' ? 'Atividade indisponível por enquanto.' : 'Activity on cooldown.');
            return;
        }
        if (key === 'bank') {
            this.ui.activity('bank');
            return;
        }
        if (key === 'park') {
            this.ui.activity();
            return;
        }
    }

    render(dt) {
        this.mobile?.refresh();
        if (!this.state || !this.missions)
            return;
        this.renderer.draw(this.state, this.world, this.npcs, this.cars, this.missions, dt);
        if (this.time - (this.lastHud ?? -1) > .10) {
            this.ui.update(this.loop.fps);
            this.lastHud = this.time;
        }
    }
}

async function boot() {
    try {
        const [sprites, missions, locale] = await Promise.all([readJson('data/sprites.json'), readJson('data/missions.json'), readJson('data/localization.json')]);
        window.game = new Game(sprites, missions, locale);
    }
    catch (e) {
        console.error(e);
        $('menu-buttons').textContent = `Startup error: ${e.message}. Serve this folder using HTTP.`;
    }
}
boot();
