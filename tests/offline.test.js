import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
test('classic offline bundle boots without fetch, starts game, renders and switches characters in DOM shim', async () => {
    const noop = () => {
    };
    const strokes = [];
    const context2d = new Proxy({}, { get: (obj, key) => key === 'stroke' ? () => strokes.push(obj.strokeStyle) : obj[key] ?? noop });
    const nodes = new Map();
    class Element {
        constructor() {
            this.style = {};
            this.dataset = {};
            this.classList = { toggle: noop, add: noop, remove: noop };
            this.width = 200;
            this.height = 200;
            this.children = [];
            this.listeners = {};
        }
        getContext() {
            return context2d;
        }
        getBoundingClientRect() {
            return {
                left: 0, top: 0, width: this.width, height: this.height
            };
        }
        addEventListener(k, f) {
            this.listeners[k] = f;
        }
        setAttribute() {
        }
        append(...a) {
            this.children.push(...a);
        }
        replaceChildren() {
            this.children = [];
        }
    }
    const document = {
        hidden: false, documentElement: {}, getElementById(id) {
            if (!nodes.has(id))
                nodes.set(id, new Element());
            return nodes.get(id);
        }, createElement() {
            return new Element();
        }, addEventListener: noop
    };
    const store = new Map();
    class Img {
        constructor() {
            this.complete = true;
            this.naturalWidth = this.width = 768;
            this.naturalHeight = this.height = 768;
        }
        decode() {
            return Promise.resolve();
        }
    }
    const context = vm.createContext({
        document, Image: Img, AudioContext: class {
            state = "running";
            resume() {
                return Promise.resolve();
            }
            createOscillator() {
                return {
                    frequency: {}, connect: noop, start: noop, stop: noop
                };
            }
            createGain() {
                return { gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop, setTargetAtTime: noop }, connect: noop };
            }
        }, console, innerWidth: 1280, innerHeight: 720, addEventListener: noop, requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, fetch() {
            throw new Error('unexpected fetch');
        }
    });
    context.window = context;
    vm.runInContext(fs.readFileSync(new URL('../src/generated/offline.bundle.js', import.meta.url), 'utf8'), context);
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(context.game);
    assert.equal(context.game.ui.screen, 'menu');
    await context.game.start();
    assert.equal(context.game.ui.screen, 'dialogue');
    context.game.ui.endDialogue();
    assert.equal(context.game.ui.screen, 'play');
    assert.equal(context.game.player.id, 'jacob');
    context.game.switchPlayer();
    assert.equal(context.game.player.id, 'luna');
    context.game.update(1 / 60);
    context.game.render(1 / 60);
    assert.ok(store.has('gta-v041-save-auto'));
    const g = context.game;
    g.state.main = 7;
    const car = g.cars.find(v => v.id === 'starter');
    g.cars = [car];
    g.npcs = [];
    Object.assign(car, {
        x: 128, y: 1600, angle: 0, velocity: 0, occupied: true, traffic: false
    });
    g.player.vehicle = car.id;
    g.player.x = car.x;
    g.player.y = car.y;
    g.input.down.add('KeyW');
    for (let j = 0; j < 60; j++)
        g.update(1 / 60);
    assert.ok(car.y < 1500);
    assert.equal(car.x, 128);
    assert.equal(car.angle, 0, 'no uncommanded steering');
    g.input.down.add('KeyD');
    g.update(1 / 60);
    assert.ok(car.angle > 0);
    g.input.down.delete('KeyD');
    const angle = car.angle;
    g.update(1 / 60);
    assert.ok(car.angle < angle);
    g.input.down.delete('KeyW');
    g.input.down.add('KeyS');
    for (let j = 0; j < 100; j++)
        g.update(1 / 60);
    assert.ok(car.velocity >= 0, 'arcade speed is non-negative');
    g.input.down.clear();
    // Exercise the analog joystick in the actual game update path.
    g.input.down.clear();
    for (const type of ['compact-a', 'motorcycle-a']) {
        Object.assign(car, { type, x: 128, y: 1600, angle: 0, velocity: 0, motionSign: 1 });
        g.input.setTouchAxes(0, -.5);
        for (let j = 0; j < 60; j++)
            g.update(1 / 60);
        assert.ok(car.y < 1500 && car.velocity === 150);
        g.input.setTouchKey('Space', true);
        for (let j = 0; j < 25; j++)
            g.update(1 / 60);
        assert.equal(car.velocity, 0);
        g.input.clear();
    }
    car.type = 'compact-a';
    // Paired driving, switching and exit share a single vehicle.
    g.syncParty();
    assert.equal(g.partner.vehicle, car.id);
    g.switchPlayer();
    assert.equal(g.car.id, car.id);
    car.velocity = 0;
    g.enterVehicle();
    assert.equal(g.player.vehicle, null);
    assert.equal(g.partner.vehicle, null);
    // Q effects have different timers and decay for both players.
    g.player.special = 0;
    g.player.hp = 50;
    g.partner.hp = 60;
    g.special(g.player);
    assert.ok(g.player.specialActive > 0);
    const cd = g.player.special;
    g.update(1 / 60);
    assert.ok(g.player.special < cd);
    // Contact with a pedestrian causes actual arcade damage, rather than silent pass-through.
    const npc = {
        id: 'testped', type: 'civil-m-1', x: car.x, y: car.y, hp: 100
    };
    g.npcs = [npc];
    g.vehicleImpact(car, 180);
    assert.equal(npc.hp, 0);
    assert.ok(g.state.wanted > 0);
    assert.ok(g.state.search.radius > 0);
    // A combat objective cannot be advanced by interaction or simply arriving.
    g.state.wanted = 0;
    g.state.search = null;
    g.state.main = 3;
    g.state.mainStep = 0;
    g.npcs = [];
    Object.assign(g.player, g.missions.target);
    g.updateEncounter(1 / 60);
    assert.ok(g.npcs.filter(n => n.encounter).length >= 3);
    assert.equal(g.state.mainStep, 0);
    for (const n of g.npcs)
        n.hp = 0;
    g.updateEncounter(1 / 60);
    assert.equal(g.state.main, 4);
    // Search only expires after staying outside the zone for six seconds.
    g.npcs = [];
    g.raiseAlert(1);
    const zone = { ...g.state.search };
    g.player.x = Math.max(100, zone.x - zone.radius - 200);
    g.player.y = zone.y;
    for (let j = 0; j < 370; j++)
        g.updatePolice(1 / 60);
    assert.equal(g.state.wanted, 0);
    // Actual update path with queued clicks, both heroes and both weapons.
    g.state.main = 7;
    g.state.interior = null;
    g.npcs = [];
    g.cars = [];
    g.player.vehicle = null;
    g.partner.vehicle = null;
    for (let hero = 0; hero < 2; hero++) {
        g.state.active = hero;
        const p = g.player;
        Object.assign(p, {
            x: 128, y: 1600, action: 'idle', actionTimer: 0, hp: 100
        });
        for (const weapon of ['pistol-fictional', 'rifle-fictional']) {
            g.use(weapon);
            g.attackCooldown = 0;
            p.ammo = 12;
            p.reserve = 36;
            g.input.mouse.x = p.x - g.renderer.cam.x;
            g.input.mouse.y = p.y - g.renderer.cam.y + 50;
            nodes.get('world').listeners.pointerdown({ button: 0, clientX: g.input.mouse.x, clientY: g.input.mouse.y });
            g.input.mouse.attack = false;
            g.update(1 / 60);
            assert.equal(p.ammo, 11);
            assert.equal(p.action, weapon === 'rifle-fictional' ? 'rifle-fire' : 'fire');
            assert.equal(g.input.mouse.queued, 0);
            g.reload(p);
            assert.equal(p.ammo, 12);
        }
    }
    // Hit a virtual enemy and verify damage is not applied through a wall.
    g.state.active = 0;
    let hero = g.player;
    Object.assign(hero, {
        x: 128, y: 1600, action: 'idle', actionTimer: 0, hp: 100
    });
    g.use('pistol-fictional');
    hero.ammo = 12;
    g.attackCooldown = 0;
    let enemy = {
        id: 'target', type: 'rival-1', x: 128, y: 1655, hp: 75, hostile: true, frame: 0, direction: 0
    };
    g.npcs = [enemy];
    g.input.mouse.x = hero.x - g.renderer.cam.x;
    g.input.mouse.y = hero.y + 55 - g.renderer.cam.y;
    assert.equal(g.attack(hero), true);
    assert.equal(enemy.hp, 37);
    hero.invulnerableUntil = 0;
    g.damage(hero, 9);
    g.damage(hero, 9);
    assert.equal(hero.hp, 91);
    g.npcs = [];
    // In-world training: simulate key-down edges and timing, not direct completion.
    g.state.interior = 'apartment';
    const prop = g.world.interiorProps('apartment').find(o => o.id === 'gym');
    for (let h = 0; h < 2; h++) {
        g.state.active = h;
        g.startTraining(prop);
        for (let r = 0; r < 5; r++) {
            while (g.training.phase === 'mash') {
                g.input.pressed.add('Space');
                g.updateTraining(1 / 60);
            }
            while (g.training.cursor < .48 || g.training.cursor == null)
                g.updateTraining(1 / 60);
            g.input.pressed.add('KeyF');
            g.updateTraining(1 / 60);
        }
        assert.equal(g.training, null);
        assert.equal(g.player.training, false);
        assert.equal(g.player.stamina, 100);
    }
    g.startTraining(prop);
    while (g.training.phase === 'mash') {
        g.input.pressed.add('Space');
        g.updateTraining(1 / 60);
    }
    g.input.pressed.add('KeyF');
    g.updateTraining(1 / 60);
    assert.equal(g.training.reps, 0);
    assert.equal(g.training.feedback, 'MISS');
    g.endTraining();
    assert.equal(g.player.training, false);
    // Seat transition keeps exactly one sofa prop in the room and selects the normalized body-only sprite.
    for (let h = 0; h < 2; h++) {
        g.state.active = h;
        const sofa = g.world.interiorProps('apartment').find(o => o.id === 'sofa');
        Object.assign(g.player, { x: sofa.x, y: sofa.y + 44, seated: false });
        g.interact();
        assert.equal(g.player.seated, 'sitting');
        for (let j = 0; j < 40; j++)
            g.update(1 / 60);
        assert.equal(g.player.frame, 5);
        assert.equal(g.player.action, 'sit');
        g.render(1 / 60);
        g.interact();
        for (let j = 0; j < 40; j++)
            g.update(1 / 60);
        assert.equal(g.player.seated, false);
    }
    // Right button must not queue, fire or switch to aim. Left still fires.
    g.state.interior = null;
    g.state.main = 7;
    g.state.active = 0;
    g.npcs = [];
    g.cars = [];
    Object.assign(g.player, {
        x: 128, y: 1600, vehicle: null, action: 'idle', actionTimer: 0, ammo: 12
    });
    g.partner.vehicle = null;
    g.input.clear();
    g.use('pistol-fictional');
    g.attackCooldown = 0;
    nodes.get('world').listeners.pointerdown({ button: 2, clientX: 100, clientY: 100 });
    g.update(1 / 60);
    assert.equal(g.player.ammo, 12);
    assert.equal(g.player.action, 'idle');
    assert.equal(g.input.mouse.queued, 0);
    nodes.get('world').listeners.pointerdown({ button: 0, clientX: 100, clientY: 100 });
    g.input.mouse.attack = false;
    g.update(1 / 60);
    assert.equal(g.player.ammo, 11);
    assert.equal(g.player.action, 'fire');
    // Stationary companion settles, never toggles back to walking at rest.
    Object.assign(g.player, {
        x: 128, y: 1600, action: 'idle', actionTimer: 0
    });
    Object.assign(g.partner, {
        x: 128, y: 1645, action: 'walk', frame: 4, following: true, assist: 0
    });
    g.trail = [{ x: 128, y: 1640 }, { x: 128, y: 1600 }];
    const stopped = { x: g.partner.x, y: g.partner.y };
    for (let i = 0; i < 300; i++) {
        g.followPartner(1 / 60);
        assert.equal(g.partner.action, 'idle');
        assert.equal(g.partner.x, stopped.x);
        assert.equal(g.partner.y, stopped.y);
    }
    // Follow resumes on actual travel and returns to idle after stopping.
    g.player.y = 1500;
    for (let i = 0; i < 240; i++)
        g.followPartner(1 / 60);
    assert.equal(g.partner.action, 'idle');
    assert.ok(Math.abs(g.player.y - g.partner.y) <= 66);
    // Verify actual seat direction/anchor and safe exit for both heroes.
    g.state.interior = 'apartment';
    g.state.weather = 1;
    const seat = g.world.interiorProps('apartment').find(o => o.id === 'sofa');
    for (let h = 0; h < 2; h++) {
        g.state.active = h;
        Object.assign(g.player, { x: seat.x, y: seat.y + 44, seated: false });
        g.interact();
        assert.equal(g.player.dir, 0);
        assert.equal(g.player.y, seat.y + 14);
        for (let j = 0; j < 40; j++)
            g.update(1 / 60);
        assert.equal(g.player.frame, 5);
        assert.equal(g.player.y, seat.y + 14);
        g.interact();
        for (let j = 0; j < 40; j++)
            g.update(1 / 60);
        assert.equal(g.player.y, seat.y + 42);
        assert.equal(g.world.interiorBlocked('apartment', g.player.x, g.player.y), false);
    }
    // Canvas stroke instrumentation: rain is rendered only outside.
    g.state.weather = 1;
    strokes.length = 0;
    g.render(1 / 60);
    assert.equal(strokes.includes('#b9d6e45c'), false);
    g.state.interior = null;
    g.render(1 / 60);
    assert.equal(strokes.includes('#b9d6e45c'), true);
    // Mobile adapter feeds the same update loop and supports a tap released before the next tick.
    g.state.interior = null;
    g.state.active = 0;
    g.npcs = [];
    g.cars = [];
    g.partner.vehicle = null;
    Object.assign(g.player, {
        x: 128, y: 1600, vehicle: null, action: 'idle', actionTimer: 0,
        seated: false, hp: 100, dir: 0
    });
    g.input.clear();
    g.input.enabled = true;
    const oldY = g.player.y;
    g.input.setTouchAxes(0, -1);
    for (let frame = 0; frame < 12; frame++) {
        g.update(1 / 60);
    }
    assert.ok(g.player.y < oldY, 'joystick reaches the actual movement simulation');
    g.input.setTouchAxes(0, 0);
    g.use('pistol-fictional');
    g.player.ammo = 12;
    g.attackCooldown = 0;
    g.input.touchAim = { x: 0, y: 1 };
    g.input.setTouchAttack(true);
    g.input.setTouchAttack(false);
    g.update(1 / 60);
    assert.equal(g.player.ammo, 11, 'short touch tap fires exactly once');
    assert.equal(g.input.mouse.queued, 0);
    assert.equal(g.player.dir, 0);
    g.input.setTouchKey('KeyT', true);
    g.input.setTouchKey('KeyT', false);
    g.update(1 / 60);
    assert.equal(g.player.id, 'luna');
    g.state.interior = 'apartment';
    const mobileBench = g.world.interiorProps('apartment').find(prop => prop.id === 'gym');
    g.startTraining(mobileBench);
    let steps = 0;
    while (g.training.phase === 'mash' && steps++ < 20) {
        g.input.setTouchKey('Space', true);
        g.input.setTouchKey('Space', false);
        g.update(1 / 60);
    }
    assert.equal(g.training.phase, 'qte');
    while (g.training.cursor < .48) {
        g.update(1 / 60);
    }
    g.input.setTouchKey('KeyF', true);
    g.input.setTouchKey('KeyF', false);
    g.update(1 / 60);
    assert.equal(g.training.reps, 1);
    g.escape();
    assert.equal(g.training, null);

});
