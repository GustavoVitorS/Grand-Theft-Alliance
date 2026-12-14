import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, PLACES, WORLD_SIZE, TILE, CHUNK } from '../src/models/world.js';
import { direction, angle16, clamp, distance } from '../src/services/core.js';
import { Missions } from '../src/models/missions.js';
import { initialState, saveGame, loadGame } from '../src/models/state.js';
const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
test('world has 8192x8192 bounds, six districts and connected road grid', () => {
    let w = new World();
    assert.equal(WORLD_SIZE, 8192);
    assert.equal(TILE, 64);
    assert.equal(CHUNK, 512);
    assert.equal(w.cells.length, 32);
    assert.ok(w.cells.every(row => row.length === 32));
    assert.equal(new Set([[0, 0], [3000, 0], [6000, 0], [0, 5000], [3000, 5000], [6000, 5000]].map(([x, y]) => w.district(x, y))).size, 6);
    for (const p of Object.values(PLACES))
        assert.equal(w.blocked(p.x, p.y), false);
});
test('collision and movement', () => {
    let w = new World();
    let e = { x: 1152, y: 1330 };
    assert.equal(w.move(e, 0, 50), false);
    assert.ok(Math.abs(e.y - 1380) < 1e-6);
    assert.equal(w.blocked(-1, 10), true);
    assert.equal(w.blocked(384, 384), true);
});
test('eight direction mapping and vehicle orientations', () => {
    assert.deepEqual([[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]].map(([x, y]) => direction(x, y)), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(angle16(Math.PI), 8);
});
test('six mission definitions and sequential progression (model)', () => {
    const data = read('../data/missions.json'), s = initialState(), done = [];
    const m = new Missions(data, s, x => done.push(x.id));
    assert.equal(data.missions.length, 6);
    for (let id = 1; id <= 6; id++) {
        assert.equal(m.current.id, id);
        for (const st of data.missions[id - 1].steps) {
            const p = { ...PLACES[st.place], id: 'jacob' };
            if (['drive', 'vehicle'].includes(st.type))
                assert.ok(m.update(p, { id: st.vehicle || 'starter' }));
            else if (['combat', 'escape'].includes(st.type)) {
                assert.equal(m.update(p, null), false);
                m.advance();
            }
            else
                assert.equal(m.interact(p, null), true);
        }
    }
    assert.equal(s.main, 7);
    assert.equal(m.current, undefined);
    assert.deepEqual(done, [1, 2, 3, 4, 5, 6]);
    assert.equal(m.activateSide(11), false);
});
test('mission rejects out-of-range interaction', () => {
    let s = initialState();
    s.main = 4;
    let m = new Missions(read('../data/missions.json'), s, () => {
    });
    assert.equal(m.interact({ x: 0, y: 0, id: 'luna' }, null), false);
    assert.equal(m.interact({ ...PLACES.harbor, id: 'luna' }, null), true);
});
test('independent protagonists and save/load round trip', () => {
    let mem = new Map();
    globalThis.localStorage = { getItem: k => mem.get(k) || null, setItem: (k, v) => mem.set(k, v) };
    let s = initialState();
    s.players[0].hp = 50;
    assert.equal(s.players[1].hp, 100);
    assert.equal(saveGame(s), true);
    assert.equal(loadGame().players[0].hp, 50);
    mem.set('gta-v041-save-auto', 'broken');
    assert.equal(loadGame(), null);
});
test('all original and update PNG copies and runtime sprite sheets exist', () => {
    let m = read('../data/assets.json'), s = read('../data/sprites.json');
    assert.equal(m.length, 342);
    assert.equal(Object.keys(s).length, 95);
    for (const a of [...m, ...Object.values(s)])
        assert.ok(fs.existsSync(new URL('../' + a.path, import.meta.url)), a.path);
    assert.ok(m.some(a => a.path.endsWith('/cover.png')));
    assert.ok(s['jacob-walk'].cols === 7);
});
test('vehicle swept collision blocks plots from all four sides, without tunneling', () => {
    const w = new World();
    w.buckets.clear();
    const o = {
        x: 273, y: 273, w: 222, h: 222, solid: true
    };
    w.buckets.set('1,1', [o]);
    for (const [x, y, dx, dy, angle] of [[o.x - 60, o.y + o.h / 2, 400, 0, Math.PI / 2], [o.x + o.w + 60, o.y + o.h / 2, -400, 0, -Math.PI / 2], [o.x + o.w / 2, o.y - 60, 0, 400, Math.PI], [o.x + o.w / 2, o.y + o.h + 60, 0, -400, 0]]) {
        let v = {
            x, y, angle, type: 'compact-a'
        };
        assert.equal(w.vehicleBlocked(x, y, angle, v.type), false);
        assert.equal(w.moveVehicle(v, dx, dy), true);
        assert.equal(w.vehicleBlocked(v.x, v.y, v.angle, v.type), false);
    }
});
test('pedestrians follow sidewalk loops and their facing matches displacement', () => {
    const w = new World(), npcs = w.spawnPedestrians();
    for (const n of npcs) {
        assert.equal(w.isWalk(n.x, n.y), true);
        assert.equal(w.blocked(n.x, n.y, 9), false);
    }
    for (const n of npcs.slice(0, 24)) {
        for (let i = 0; i < 200; i++) {
            const old = { x: n.x, y: n.y };
            w.updateTraffic([], [n], n, 1 / 30, 1);
            assert.ok(w.isWalk(n.x, n.y));
            if (distance(n, old) > .001)
                assert.equal(n.direction, direction(n.x - old.x, n.y - old.y));
        }
    }
});
test('all mission targets are accessible and starting vehicles fit road', () => {
    const w = new World();
    for (const p of Object.values(PLACES))
        assert.equal(w.blocked(p.x, p.y, 12), false);
    for (const c of w.spawnCars())
        assert.equal(w.vehicleBlocked(c.x, c.y, c.angle, c.type), false, c.id);
});
test('exact car and persistent package across mission boundaries', () => {
    const data = read('../data/missions.json'), s = initialState(), m = new Missions(data, s, () => {
    });
    assert.equal(m.update(PLACES.apartment, { id: 'wrong' }), false);
    assert.equal(m.update(PLACES.apartment, { id: 'starter' }), true);
    assert.equal(m.update(PLACES.garage, { id: 'wrong' }), false);
    assert.equal(m.update(PLACES.garage, { id: 'starter' }), true);
    s.main = 5;
    assert.equal(m.interact({ ...PLACES.union, id: 'jacob' }, null), 'cargo');
    s.main = 4;
    assert.equal(m.interact({ ...PLACES.harbor, id: 'jacob' }, null), true);
    assert.equal(s.main, 5);
    assert.equal(m.cargo['4:mission-package'], true);
    assert.equal(m.interact({ ...PLACES.union, id: 'jacob' }, null), true);
    assert.equal(m.cargo['4:mission-package'], undefined);
});
test('a car driven from a street cannot enter an actual adjacent building', () => {
    const w = new World(), v = {
        x: 128, y: 384, angle: Math.PI / 2, type: 'compact-a'
    };
    assert.equal(w.vehicleBlocked(v.x, v.y, v.angle, v.type), false);
    assert.equal(w.moveVehicle(v, 400, 0), true);
    assert.ok(v.x < 256);
    assert.equal(w.vehicleBlocked(v.x, v.y, v.angle, v.type), false);
});
test('road centers and lanes remain continuously drivable without static invisible obstacles', () => {
    const w = new World();
    for (let k = 0; k < 8; k++) {
        const center = 128 + k * 1024;
        for (const offset of [-35, 0, 35]) {
            for (let t = 100; t < 8050; t += 20) {
                assert.equal(w.vehicleBlocked(center + offset, t, 0, 'compact-a'), false, `vertical ${k} ${t}`);
                assert.equal(w.vehicleBlocked(t, center + offset, Math.PI / 2, 'compact-a'), false, `horizontal ${k} ${t}`);
            }
        }
    }
});
test('tree plots use complete canopy tiles rather than sidewalk cutoffs', () => {
    const w = new World();
    const trees = w.objects.filter(o => o.kind === 'tree');
    assert.ok(trees.length > 0);
    for (const o of trees) {
        assert.equal(o.atlas, 'trees');
        assert.ok(o.index < 4);
        assert.equal(o.w, o.h);
        assert.equal(o.x % 256, (256 - o.w) / 2);
        assert.equal(o.y % 256, (256 - o.h) / 2);
    }
});
