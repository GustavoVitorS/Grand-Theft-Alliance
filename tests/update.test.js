import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, PLACES } from '../src/models/world.js';
import { UPDATE_ART } from '../src/services/assets.js';
test('600 seconds of closed road traffic: valid geometry and no persistent queue in deterministic baseline', () => {
    const w = new World(), cars = w.spawnCars(), npcs = w.spawnPedestrians(), p = { x: 1152, y: 1300 };
    let worst = 0;
    for (let i = 0; i < 6000; i++) {
        w.updateTraffic(cars, npcs, p, .1, 1);
        for (const c of cars) {
            if (!c.traffic)
                continue;
            worst = Math.max(worst, c.stalled || 0);
            assert.ok(w.isRoad(c.x, c.y));
            assert.equal(w.vehicleBlocked(c.x, c.y, c.angle, c.type), false);
        }
    }
    assert.ok(worst < 36, `Maximum stall: ${worst}`);
    console.log('Maximum traffic stall:', worst.toFixed(1), 'seconds');
});
test('opposing signal phases cannot both be green or yellow', () => {
    const w = new World();
    for (let i = 0; i < 180; i++) {
        w.trafficTime = i * .1;
        for (let x = 0; x < 8; x++)
            for (let y = 0; y < 8; y++) {
                const h = w.signal(128 + x * 1024, 128 + y * 1024, 'h'), v = w.signal(128 + x * 1024, 128 + y * 1024, 'v');
                assert.ok(h === 'red' || v === 'red');
            }
    }
});
test('traffic stops for a pedestrian in its lane', () => {
    const w = new World(), route = w.laneLoop(1, 1), a = route[0], b = route[1], c = {
        id: 't', type: 'compact-a', x: a.x + 200, y: a.y, route, next: 1, traffic: true, velocity: 100, hp: 100, angle: Math.PI / 2
    };
    const n = { x: c.x + 90, y: c.y, hp: 100 };
    for (let j = 0; j < 60; j++)
        w.updateTraffic([c], [n], c, 1 / 30, 1);
    assert.ok(n.x - c.x >= 47.9);
    assert.ok(c.velocity < 1);
});
test('interior walls and furniture block player movement', () => {
    const w = new World(), p = PLACES.apartment, sofa = w.interiorProps('apartment')[0];
    assert.equal(w.interiorBlocked('apartment', sofa.x, sofa.y), true);
    assert.equal(w.interiorBlocked('apartment', p.x, p.y), false);
    assert.equal(w.interiorBlocked('apartment', p.x + 250, p.y), true);
});
test('all remaster aliases resolve, 24 facial expressions and 12 story scenes', () => {
    for (const [key, path] of Object.entries(UPDATE_ART))
        assert.ok(fs.existsSync(new URL('../' + path, import.meta.url)), key);
    for (const who of ['jacob', 'luna', 'vincent'])
        for (const face of ['angry', 'determined', 'exhausted', 'sad', 'smiling', 'surprised', 'suspicious', 'worried'])
            assert.ok(UPDATE_ART[who + '-' + face]);
    for (let i = 1; i <= 12; i++)
        assert.ok(UPDATE_ART['story-' + String(i).padStart(2, '0')]);
});
