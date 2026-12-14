import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { motorcycleLayers, Renderer } from '../src/views/renderer.js';
const meta = JSON.parse(fs.readFileSync(new URL('../data/sprites.json', import.meta.url)));
const models = ['motorcycle-a', 'motorcycle-b', 'motorcycle-c'];
const heroes = [{ id: 'jacob', vehicle: 'bike' }, { id: 'luna', vehicle: 'bike' }];
test('all occupied motorcycle headings share sprite direction and seat anchors, with correct depth order', () => {
    for (const type of models)
        for (let d = 0; d < 8; d++)
            for (let active = 0; active < 2; active++) {
                const v = {
                    id: 'bike', type, x: 120, y: 120, angle: d * Math.PI / 4 - Math.PI, hp: 100, velocity: 10
                };
                const layers = motorcycleLayers(v, heroes, active, .5);
                assert.equal(layers.length, 3);
                assert.equal(layers[0].col + 4 * layers[0].row, d * 2);
                const pilot = layers.find(l => l.key === `${heroes[active].id}-rider`);
                const rear = layers.find(l => l.key === `${heroes[1 - active].id}-passenger`);
                assert.ok(pilot && rear);
                assert.equal(pilot.row, d);
                assert.equal(rear.row, d);
                assert.notEqual(pilot.x + ',' + pilot.y, rear.x + ',' + rear.y);
                assert.equal(pilot.col, 2);
                assert.equal(rear.col, 2);
                assert.ok(Math.hypot(pilot.x - 120, pilot.y - 120) < 35);
                assert.ok(Math.hypot(rear.x - 120, rear.y - 120) < 35);
                assert.ok(d === 0 || d === 1 || d === 2 || d === 6 || d === 7 ? layers.indexOf(rear) < layers.indexOf(pilot) : layers.indexOf(rear) > layers.indexOf(pilot));
            }
});
test('parked, traffic, solo, stopped and switched riders use appropriate layers', () => {
    const v = {
        id: 'bike', type: 'motorcycle-a', x: 0, y: 0, angle: 0, hp: 100, velocity: 0
    };
    assert.equal(motorcycleLayers(v, [], 0, 100), null);
    assert.equal(motorcycleLayers({ ...v, traffic: true }, [], 0, 100)[1].key, 'npc-motorcycle-rider');
    assert.equal(motorcycleLayers({ ...v, traffic: true, hp: 0 }, [], 0, 100), null);
    for (let active = 0; active < 2; active++) {
        const ls = motorcycleLayers(v, [heroes[active]], 0, 100);
        assert.equal(ls.length, 2);
        assert.equal(ls[1].key, `${heroes[active].id}-rider`);
        assert.equal(ls[1].col, 0);
    }
    for (const key of ['jacob-passenger', 'luna-passenger']) {
        assert.match(meta[key].path, /v043/);
        assert.equal(meta[key].cols, 4);
        assert.equal(meta[key].rows, 8);
        assert.ok(fs.existsSync(new URL('../' + meta[key].path, import.meta.url)));
    }
});
test('renderer actually dispatches motorcycle layers in their calibrated order', () => {
    const calls = [], noop = () => {
    };
    const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? noop });
    const renderer = Object.create(Renderer.prototype);
    renderer.assets = { drawFrame: (c, ...args) => calls.push(args) };
    renderer.state = { players: heroes, active: 1 };
    renderer.time = .5;
    const v = {
        id: 'bike', type: 'motorcycle-a', x: 120, y: 120, angle: -Math.PI / 2, hp: 100, velocity: 10
    };
    renderer.entity(ctx, v, 'car', false);
    const expected = motorcycleLayers(v, heroes, 1, .5).map(l => [l.key, l.col, l.row, l.x, l.y, l.size]);
    assert.deepEqual(calls, expected);
});
