import test from 'node:test';
import assert from 'node:assert/strict';
import { Audio } from '../src/services/audio-service.js';
import { vehicleMotion } from '../src/services/core.js';
import { joystickVector } from '../src/controllers/mobile-controller.js';

const vehicle = type => ({ type, angle: 0, velocity: 0, fuel: 100, hp: 100 });
const tick = (car, axes, n, blocked = () => false, braking = false) => {
    let x = 0, y = 0;
    for (let j = 0; j < n; j++) {
        const step = vehicleMotion(car, axes, 1 / 60, braking, a => !blocked(a));
        x += step.dx;
        y += step.dy;
    }
    return { x, y };
};

test('analog joystick remaps its dead zone continuously', () => {
    const rect = { left: 0, top: 0, width: 100, height: 100 };
    assert.deepEqual(joystickVector(54, 50, rect), { x: 0, y: 0 });
    assert.ok(joystickVector(55.1, 50, rect).x < .01);
    assert.ok(Math.abs(joystickVector(77.5, 50, rect).x - .5) < 1e-8);
    assert.equal(joystickVector(150, 50, rect).x, 1);
});

test('car and motorcycle speed track joystick strength and brake', () => {
    for (const type of ['compact-a', 'motorcycle-a']) {
        const half = vehicle(type), full = vehicle(type);
        tick(half, { x: 0, y: -.5 }, 90);
        tick(full, { x: 0, y: -1 }, 90);
        assert.equal(half.velocity, 150);
        assert.equal(full.velocity, 300);
        tick(full, { x: 0, y: -1 }, 25, () => false, true);
        assert.equal(full.velocity, 0);
        tick(half, { x: 0, y: 0 }, 30);
        assert.equal(half.velocity, 0);
    }
});

test('cars and motorcycles converge to all eight commanded headings', () => {
    for (const type of ['compact-a', 'motorcycle-a']) {
        for (let k = 0; k < 8; k++) {
            const car = vehicle(type);
            const a = k * Math.PI / 4;
            const axes = { x: Math.sin(a), y: -Math.cos(a) };
            tick(car, axes, 75);
            assert.ok(Math.abs(Math.sin(car.angle - a)) < 1e-7);
            assert.ok(Math.cos(car.angle - a) > .99999);
            assert.ok(car.velocity > 295);
        }
    }
});

test('blocked rotation permits reverse clearance without negative telemetry speed', () => {
    for (const type of ['compact-a', 'motorcycle-a']) {
        const car = vehicle(type);
        const back = tick(car, { x: 0, y: 1 }, 30, () => true);
        assert.ok(back.y > 20);
        assert.ok(car.velocity > 0);
        assert.equal(car.angle, 0);
        tick(car, { x: 0, y: 1 }, 80);
        assert.ok(Math.cos(car.angle - Math.PI) > .999);
        assert.equal(car.motionSign, 1);
    }
});

test('audio mixer preserves mute and routes effects through the compressor', () => {
    const nodes = [];
    const param = () => ({
        value: 0,
        setTargetAtTime(v) { this.value = v; },
        setValueAtTime() {},
        exponentialRampToValueAtTime() {}
    });
    const node = () => {
        const n = { gain: param(), connect(target) { this.target = target; } };
        nodes.push(n);
        return n;
    };
    const audio = new Audio();
    const destination = {};
    audio.ctx = {
        currentTime: 0, state: 'running', destination,
        createGain: node,
        createDynamicsCompressor() {
            return Object.assign(node(), {
                threshold: param(), knee: param(), ratio: param(),
                attack: param(), release: param()
            });
        }
    };
    audio.setVolume(.35);
    audio.createMixer();
    assert.equal(audio.effectsGain.target, audio.master);
    assert.equal(audio.master.target, audio.compressor);
    assert.equal(audio.compressor.target, destination);
    assert.ok(audio.master.gain.value > .9);
    audio.setVolume(0);
    assert.equal(audio.master.gain.value, 0);
    audio.setVolume(2);
    assert.equal(audio.volume, 1);
    assert.equal(audio.master.gain.value, 1.6);
    audio.setVolume(.15);
    assert.ok(audio.master.gain.value > .6);
});
