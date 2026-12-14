import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../src/controllers/input-controller.js';
import { joystickVector } from '../src/controllers/mobile-controller.js';

function createInput() {
    globalThis.window = { addEventListener() {} };
    const canvas = { addEventListener() {} };
    const input = new Input(canvas);
    input.enabled = true;
    return input;
}

test('joystick dead zone, eight directions and normalized diagonal movement', () => {
    const rect = { left: 10, top: 20, width: 100, height: 100 };
    assert.deepEqual(joystickVector(60, 70, rect), { x: 0, y: 0 });
    for (let direction = 0; direction < 8; direction++) {
        const angle = direction * Math.PI / 4;
        const vector = joystickVector(60 + 100 * Math.cos(angle), 70 + 100 * Math.sin(angle), rect);
        assert.ok(Math.abs(Math.hypot(vector.x, vector.y) - 1) < 1e-8);
    }
});

test('independent joystick and run/brake inputs release without stuck keys', () => {
    const input = createInput();
    input.setTouchAxes(1, -1);
    input.setTouchKey('ShiftLeft', true);
    assert.ok(input.has('ShiftLeft'));
    assert.ok(Math.abs(Math.hypot(input.axes().x, input.axes().y) - 1) < 1e-8);
    input.setTouchKey('ShiftLeft', false);
    assert.ok(!input.has('ShiftLeft'));
    assert.ok(input.axes().x > 0);
    input.clear();
    assert.deepEqual(input.axes(), { x: 0, y: 0 });
});

test('training and interaction buttons emit one edge per physical press', () => {
    const input = createInput();
    input.setTouchKey('Space', true);
    assert.ok(input.take('Space'));
    input.setTouchKey('Space', true);
    assert.ok(!input.take('Space'));
    input.setTouchKey('Space', false);
    input.setTouchKey('Space', true);
    assert.ok(input.take('Space'));
    input.clear();
    input.setTouchKey('KeyF', true);
    input.setTouchKey('KeyF', false);
    assert.ok(input.take('KeyF'));
});

test('a released fire tap stays queued, and pause clears every input source', () => {
    const input = createInput();
    input.setTouchAttack(true);
    input.setTouchAttack(false);
    assert.equal(input.mouse.queued, 1);
    assert.equal(input.touchShot, true);
    assert.equal(input.touchAttack, false);
    input.clear();
    assert.equal(input.mouse.queued, 0);
    assert.equal(input.touchShot, false);
    input.enabled = false;
    input.setTouchAttack(true);
    input.setTouchAxes(1, 1);
    input.setTouchKey('KeyF', true);
    assert.equal(input.mouse.queued, 0);
    assert.deepEqual(input.axes(), { x: 0, y: 0 });
    assert.ok(!input.has('KeyF'));
});
