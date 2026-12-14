import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World } from '../src/models/world.js';
test('head-on traffic collision near player separates to opposite sides and both resume travel', () => {
    const w = new World(), a = {
        id: 'a', type: 'compact-a', x: 1152, y: 1600, angle: Math.PI, traffic: true, route: w.laneLoop(0, 1), next: 2, hp: 100, velocity: 0
    }, b = {
        id: 'b', type: 'compact-a', x: 1152, y: 1640, angle: 0, traffic: true, route: w.laneLoop(1, 1), next: 0, hp: 100, velocity: 0
    };
    for (let i = 0; i < 240; i++) {
        const old = [{ ...a }, { ...b }];
        w.updateTraffic([a, b], [], { x: 1152, y: 1600 }, 1 / 60, 1);
        for (const [j, c] of [a, b].entries()) {
            assert.ok(w.isRoad(c.x, c.y));
            assert.equal(w.vehicleBlocked(c.x, c.y, c.angle, c.type), false);
            assert.ok(Math.hypot(c.x - old[j].x, c.y - old[j].y) < 3, 'no teleport');
        }
        if (i === 60) {
            assert.ok(a.x < 1135);
            assert.ok(b.x > 1169);
        }
    }
    assert.ok(a.y > 1750);
    assert.ok(b.y < 1500);
    assert.ok(a.velocity > 0 && b.velocity > 0);
    assert.ok(!a.recovery && !b.recovery);
});
test('bank aftermath is absent from active narrative', () => {
    const data = JSON.parse(fs.readFileSync(new URL('../data/missions.json', import.meta.url)));
    assert.equal(data.missions.length, 6);
    assert.ok(![...data.intro, ...data.missions.flatMap(m => m.scenes)].some(s => s.image === 'story-11'));
    assert.ok(data.missions.at(-1).scenes.some(s => s.en === 'TO BE CONTINUED...'));
});
test('crosswise collision at intersection separates and both cars resume without leaving roads', () => {
    const w = new World(), a = {
        id: 'a', type: 'compact-a', x: 1152, y: 1152, angle: Math.PI / 2, traffic: true, route: w.laneLoop(1, 1), next: 1, hp: 100, velocity: 0
    }, b = {
        id: 'b', type: 'compact-a', x: 1175, y: 1152, angle: Math.PI, traffic: true, route: w.laneLoop(0, 1), next: 2, hp: 100, velocity: 0
    };
    for (let i = 0; i < 240; i++) {
        w.updateTraffic([a, b], [], { x: 1152, y: 1152 }, 1 / 60, 1);
        for (const c of [a, b]) {
            assert.ok(w.isRoad(c.x, c.y));
            assert.equal(w.vehicleBlocked(c.x, c.y, c.angle, c.type), false);
        }
    }
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 150);
    assert.ok(a.velocity > 0 && b.velocity > 0);
});
