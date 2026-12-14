/** Canvas scene rendering, camera, sprite depth and calibrated vehicle occupancy. */
import { clamp, distance, angle16 } from '../services/core.js';
import { asset, UPDATE_ART } from '../services/assets.js';
import { WORLD_SIZE, GRID, MACRO, PLACES } from '../models/world.js';
const QUALITY = {
    low: { scale: .65, density: .3, rain: 0 }, medium: { scale: .8, density: .65, rain: 65 }, high: { scale: 1, density: .85, rain: 115 }, ultra: { scale: 1, density: 1, rain: 180 }
};
// The motorcycle atlases use south, southwest, west, ... as even-numbered frames.
const BIKE_SEATS = { "motorcycle-a": [[64, 37, 64, 26], [83, 42, 96, 31], [80, 55, 101, 49], [82, 58, 100, 68], [64, 59, 64, 75], [49, 58, 30, 68], [47, 55, 27, 49], [45, 42, 32, 32]], "motorcycle-b": [[64, 37, 64, 26], [84, 42, 97, 31], [81, 55, 102, 49], [83, 58, 100, 68], [64, 59, 64, 75], [48, 58, 30, 68], [47, 55, 27, 49], [45, 42, 31, 32]], "motorcycle-c": [[64, 38, 64, 27], [83, 43, 96, 32], [80, 55, 101, 49], [82, 58, 100, 68], [64, 59, 64, 75], [49, 58, 30, 68], [47, 55, 27, 49], [45, 43, 32, 33]] };
const RIDER_HIPS = { "jacob-rider": [[64, 78], [75, 77], [81, 77], [76, 79], [64, 82], [51, 79], [47, 77], [54, 77]], "luna-rider": [[64, 79], [73, 78], [78, 78], [76, 79], [64, 82], [52, 79], [49, 78], [54, 78]], "npc-motorcycle-rider": [[64, 80], [74, 79], [78, 79], [76, 80], [64, 82], [52, 80], [49, 79], [54, 79]] };
const BIKE_SIZE = 65, BODY_SIZE = BIKE_SIZE * 87 / 128;

export function motorcycleLayers(vehicle, players, active, time) {
    const occupants = players.filter(p => p.vehicle === vehicle.id);
    const driver = occupants.find(p => p === players[active]) || occupants[0];
    const passenger = occupants.find(p => p !== driver);
    const npc = !driver && vehicle.traffic && vehicle.hp > 0;
    if (!driver && !npc)
        return null;
    // Positive vehicle angle points east; sprites are ordered clockwise from south.
    const dir = ((Math.round((vehicle.angle + Math.PI) / (Math.PI / 4)) % 8) + 8) % 8;
    const index = dir * 2, seats = (BIKE_SEATS[vehicle.type] || BIKE_SEATS['motorcycle-a'])[dir];
    const frame = Math.abs(vehicle.velocity || 0) > 1 ? Math.floor(time * 5) % 4 : 0;
    const layout = [{
            key: vehicle.type, col: index % 4, row: Math.floor(index / 4), x: vehicle.x, y: vehicle.y, size: BIKE_SIZE
        }];
    const bikeScale = BIKE_SIZE / 128, bodyScale = BODY_SIZE / 128;
    const body = (key, back) => {
        const [sx, sy] = back ? seats.slice(2) : seats.slice(0, 2);
        const [hx, hy] = back ? [64, 82] : RIDER_HIPS[key][dir];
        // drawFrame's anchor is metadata-based; offset by the actual hip, not the feet.
        const ay = back || key === 'npc-motorcycle-rider' ? 82 : 88;
        return {
            key, col: frame, row: dir, x: vehicle.x + (sx - 64) * bikeScale + (64 - hx) * bodyScale,
            y: vehicle.y + (sy - 64) * bikeScale + (ay - hy) * bodyScale, size: BODY_SIZE
        };
    };
    const rider = body(driver ? `${driver.id}-rider` : 'npc-motorcycle-rider', false);
    const rear = passenger ? body(`${passenger.id}-passenger`, true) : null;
    if (rear && seats[3] <= seats[1])
        layout.push(rear);
    layout.push(rider);
    if (rear && seats[3] > seats[1])
        layout.push(rear);
    return layout;
}

export class Renderer {

    constructor(canvas, assets, world, settings) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false });
        this.assets = assets;
        this.world = world;
        this.settings = settings;
        this.cam = { x: 0, y: 0 };
        this.cache = new Map();
        this.time = 0;
        this.shake = 0;
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    get quality() {
        return QUALITY[this.settings.quality] || QUALITY.medium;
    }

    resize() {
        const aspect = window.innerWidth / window.innerHeight;
        const touch = window.matchMedia?.("(pointer: coarse)")?.matches || window.matchMedia?.("(any-pointer: coarse)")?.matches || window.navigator?.maxTouchPoints > 0;
        const width = touch && aspect > 1 ? Math.min(1100, Math.max(760, 440 * aspect)) : Math.max(960, 720 * aspect);
        this.canvas.width = Math.round(width);
        this.canvas.height = Math.round(width / aspect);
        this.ctx.imageSmoothingEnabled = false;
    }

    follow(p, snap = false) {
        const w = this.canvas.width, h = this.canvas.height, x = clamp(p.x - w / 2, 0, WORLD_SIZE - w), y = clamp(p.y - h / 2, 0, WORLD_SIZE - h);
        if (snap) {
            this.cam.x = x;
            this.cam.y = y;
        }
        else {
            this.cam.x += (x - this.cam.x) * .13;
            this.cam.y += (y - this.cam.y) * .13;
        }
    }

    tileChunk(cx, cy) {
        const key = `${cx},${cy}`;
        if (this.cache.has(key))
            return this.cache.get(key);
        const cv = document.createElement('canvas');
        cv.width = cv.height = 1024;
        const c = cv.getContext('2d');
        c.imageSmoothingEnabled = false;
        const asphalt = this.assets.get(asset(4, 'roads')), pavement = this.assets.get(asset(4, 'sidewalks')), grass = this.assets.get(asset(4, 'terrain'));
        // Sample only the material, not atlas outlines, curb corners, or labels.
        const texture = (im, sx, sy, sw, sh, x, y, w, h, color) => {
            c.fillStyle = color;
            c.fillRect(x, y, w, h);
            if (!im)
                return;
            for (let yy = y; yy < y + h; yy += 64)
                for (let xx = x; xx < x + w; xx += 64) {
                    const dw = Math.min(64, x + w - xx), dh = Math.min(64, y + h - yy);
                    c.drawImage(im, sx * im.width, sy * im.height, sw * im.width * dw / 64, sh * im.height * dh / 64, xx, yy, dw, dh);
                }
        };
        texture(grass, .025, .025, .18, .18, 0, 0, 1024, 1024, '#53643a');
        texture(pavement, .045, .12, .10, .075, 0, 5, 1024, 246, '#99978e');
        texture(pavement, .045, .12, .10, .075, 5, 0, 246, 1024, '#99978e');
        c.fillStyle = '#b6ae9d';
        c.fillRect(0, 46, 1024, 4);
        c.fillRect(0, 206, 1024, 4);
        c.fillRect(46, 0, 4, 1024);
        c.fillRect(206, 0, 4, 1024);
        texture(asphalt, .066, .02, .041, .052, 0, 50, 1024, 156, '#35383e');
        texture(asphalt, .066, .02, .041, .052, 50, 0, 156, 1024, '#35383e');
        c.strokeStyle = '#dbd6ba';
        c.lineWidth = 2;
        c.setLineDash([20, 22]);
        c.beginPath();
        c.moveTo(0, 128);
        c.lineTo(50, 128);
        c.moveTo(206, 128);
        c.lineTo(1024, 128);
        c.moveTo(128, 0);
        c.lineTo(128, 50);
        c.moveTo(128, 206);
        c.lineTo(128, 1024);
        c.stroke();
        c.setLineDash([]);
        // Crosswalks terminate at pavement; intersection center remains clear.
        c.fillStyle = '#c4c3b7';
        for (let i = 0; i < 7; i++) {
            let n = 55 + i * 22;
            c.fillRect(n, 31, 12, 14);
            c.fillRect(n, 211, 12, 14);
            c.fillRect(31, n, 14, 12);
            c.fillRect(211, n, 14, 12);
        }
        for (let iy = 0; iy < 4; iy++)
            for (let ix = 0; ix < 4; ix++) {
                const o = this.world.buckets.get(`${cx * 4 + ix},${cy * 4 + iy}`)?.[0];
                if (!o)
                    continue;
                const xx = o.x - cx * 1024, yy = o.y - cy * 1024;
                if (o.kind !== 'tree')
                    texture(pavement, .045, .12, .10, .075, xx - 8, yy - 8, o.w + 16, o.h + 16, '#8a897d');
                if (o.kind !== 'tree')
                    this.assets.drawAtlas(c, 4, o.atlas, o.index, xx, yy, o.w, o.h);
            }
        if (asphalt && pavement && grass) {
            if (this.cache.size >= 24)
                this.cache.delete(this.cache.keys().next().value);
            this.cache.set(key, cv);
        }
        return cv;
    }

    visible(e, margin = 120) {
        const { x, y } = this.cam;
        return e.x > x - margin && e.x < x + this.canvas.width + margin && e.y > y - margin && e.y < y + this.canvas.height + margin;
    }

    draw(state, world, npcs, cars, mission, dt) {
        const c = this.ctx, player = state.players[state.active];
        this.time += dt;
        this.follow(player);
        this.state = state;
        const { x, y } = this.cam, w = this.canvas.width, h = this.canvas.height;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.imageSmoothingEnabled = false;
        c.fillStyle = '#35403e';
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(-Math.round(x), -Math.round(y));
        if (state.interior) {
            const a = PLACES[state.interior], zoom = Math.max(1, Math.min((h - 170) / 380, (w - 260) / 440));
            c.setTransform(zoom, 0, 0, zoom, w / 2 - a.x * zoom, h / 2 - a.y * zoom);
            this.drawInterior(c, state.interior, player, state.players);
        }
        else {
            for (let cy = Math.max(0, Math.floor(y / 1024)); cy <= Math.min(7, Math.floor((y + h) / 1024)); cy++)
                for (let cx = Math.max(0, Math.floor(x / 1024)); cx <= Math.min(7, Math.floor((x + w) / 1024)); cx++)
                    c.drawImage(this.tileChunk(cx, cy), cx * 1024, cy * 1024);
            this.drawTrafficSigns(c);
            if (mission.target && mission.step?.type !== 'escape')
                this.drawRoute(c, world.route(player, mission.target));
            const entities = [...world.objects.filter(o => o.kind === 'tree').map(o => ({ e: { ...o, x: o.x + o.w / 2, y: o.y + o.h / 2 }, kind: 'tree' })), ...cars.map(e => ({ e, kind: 'car' })), ...npcs.filter((n, i) => n.hostile || i < Math.ceil(npcs.length * this.quality.density)).filter(n => n.hp > 0 || n.downTime > 0).map(e => ({ e, kind: 'npc' })), ...state.players.filter(p => !p.vehicle).map(e => ({ e, kind: 'hero' }))];
            entities.filter(v => this.visible(v.e)).sort((a, b) => a.e.y - b.e.y).forEach(({ e, kind }) => this.entity(c, e, kind, e === player));
            for (const drop of state.drops || []) {
                if (!this.visible(drop))
                    continue;
                const index = drop.item === 'cash' ? 0 : drop.item === 'ammo-light' ? 1 : 2;
                const im = this.assets.get(drop.item === 'bandage' ? asset(8, 'bandage') : UPDATE_ART['item-drops-world-' + index]);
                if (im)
                    c.drawImage(im, drop.x - 12, drop.y - 18, 24, 24);
            }
            for (const [key, p] of Object.entries(PLACES))
                if (this.visible(p) && !(key === mission.step?.place && ['collect', 'deliver', 'vehicle'].includes(mission.step?.type)))
                    this.marker(c, { ...p, placeKey: key }, key === mission.step?.place);
            if (mission.target && ['collect', 'deliver', 'vehicle'].includes(mission.step?.type)) {
                const t = mission.target, type = mission.step.type;
                this.marker(c, {
                    ...t, icon: type === 'vehicle' ? 'vehicle' : mission.step.item || 'mission-package', pt: type === 'vehicle' ? 'E · Entrar' : type === 'collect' ? 'F · Recolher' : 'F · Entregar', en: type === 'vehicle' ? 'E · Enter' : type === 'collect' ? 'F · Collect' : 'F · Deliver'
                }, true);
            }
        }
        for (const f of state.effects || []) {
            if (!this.visible(f))
                continue;
            const im = this.assets.get(asset(7, f.type));
            if (im) {
                let idx = Math.min(f.frames - 1, Math.floor(f.age / f.life * f.frames)), cols = 8, rows = Math.ceil(f.frames / 8), sw = im.width / cols, sh = im.height / rows;
                c.drawImage(im, idx % cols * sw, Math.floor(idx / cols) * sh, sw, sh, f.x - 36, f.y - 36, 72, 72);
            }
        }
        if (state.wanted && state.search && !state.interior) {
            const z = state.search;
            const overlay = this.assets.get(UPDATE_ART['police-search-zone-overlay']);
            if (overlay) {
                c.save();
                c.globalAlpha = .13;
                c.drawImage(overlay, z.x - z.radius, z.y - z.radius, z.radius * 2, z.radius * 2);
                c.restore();
            }
            c.fillStyle = '#d64b4b13';
            c.strokeStyle = '#e96565b0';
            c.lineWidth = 3;
            c.setLineDash([12, 8]);
            c.beginPath();
            c.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.setLineDash([]);
        }
        c.restore();
        const hour = state.clock % 24, night = hour < 6 || hour > 19, opacity = night ? .22 : hour > 17 ? .10 : 0;
        if (opacity) {
            c.fillStyle = `rgba(17,34,60,${opacity})`;
            c.fillRect(0, 0, w, h);
        }
        if (!state.interior && state.weather && this.quality.rain) {
            c.strokeStyle = '#b9d6e45c';
            c.lineWidth = 1;
            c.beginPath();
            for (let i = 0; i < this.quality.rain; i++) {
                const xx = (i * 97.13 + this.time * 110) % w, yy = (i * 163.7 + this.time * 470) % h;
                c.moveTo(xx, yy);
                c.lineTo(xx - 6, yy + 19);
            }
            c.stroke();
        }
    }

    drawTrafficSigns(c) {
        const phase = { red: 0, yellow: 1, green: 2 };
        for (let ix = 0; ix < 8; ix++)
            for (let iy = 0; iy < 8; iy++) {
                const x = 128 + ix * 1024, y = 128 + iy * 1024;
                if (!this.visible({ x, y }, 160))
                    continue;
                for (const [axis, dx, dy] of [['v', 88, 72], ['h', -80, 88]]) {
                    const im = this.assets.get(UPDATE_ART['traffic-light-' + (axis === 'v' ? 'vertical' : 'horizontal') + '-' + phase[this.world.signal(x, y, axis)]]);
                    if (im) {
                        const h = axis === 'v' ? 64 : 42;
                        c.drawImage(im, x + dx - 15, y + dy - h, im.naturalWidth / im.naturalHeight * h, h);
                    }
                }
                c.fillStyle = '#e1ded2';
                c.fillRect(x - 75, y - 84, 150, 4);
                c.fillRect(x - 75, y + 80, 150, 4);
                c.fillRect(x - 84, y - 75, 4, 150);
                c.fillRect(x + 80, y - 75, 4, 150);
            }
        for (let i = 0; i < 8; i++) {
            const t = 128 + i * 1024;
            for (const [j, x, y] of [[1, t, 95], [2, WORLD_SIZE - 95, t], [3, t, WORLD_SIZE - 95], [4, 95, t]]) {
                if (!this.visible({ x, y }))
                    continue;
                const im = this.assets.get(UPDATE_ART['dead-end-warning-0' + j]);
                if (im)
                    c.drawImage(im, x - 70, y - 35, 140, 70);
            }
        }
    }

    drawInterior(c, key, p, players) {
        const a = PLACES[key];
        if (!a)
            return;
        let cx = a.x - 220, cy = a.y - 190;
        c.fillStyle = '#423c34';
        c.fillRect(cx, cy, 440, 380);
        for (let j = 0; j < 4; j++)
            for (let i = 0; i < 5; i++)
                this.assets.drawAtlas(c, 4, 'interior-floors', 0, cx + i * 88, cy + j * 95, 88, 95);
        c.fillStyle = '#716254';
        c.fillRect(cx, cy, 440, 42);
        c.fillRect(cx, cy, 16, 380);
        c.fillRect(cx + 424, cy, 16, 380);
        c.fillRect(cx, cy + 360, 195, 20);
        c.fillRect(cx + 245, cy + 360, 195, 20);
        c.fillStyle = '#322a26';
        c.fillRect(cx + 16, cy + 40, 408, 6);
        const types = {
            hospital: 'doctor', bank: 'guard-1', garage: 'merchant-a', downtown: 'merchant-a', south: 'merchant-a', coast: 'civil-f-1', harbor: 'guard-1', union: 'rival-1', archives: 'guard-1', police: 'police-1', apartment: 'civil-m-1'
        };
        const residents = key === 'apartment' ? [] : [{
                type: types[key] || 'civil-m-1', x: a.x - 110 + Math.sin(this.time * .45) * 35, y: a.y - 22, frame: this.time * 6, direction: Math.cos(this.time * .45) > 0 ? 6 : 2
            }, {
                type: 'civil-f-1', x: a.x + 115, y: a.y + 25 + Math.sin(this.time * .4) * 25, frame: this.time * 6, direction: Math.cos(this.time * .4) > 0 ? 0 : 4
            }];
        [...this.world.interiorProps(key).filter(e => e.id !== 'gym' || !players.some(p => p.training)).map(e => ({ e, k: 'prop' })), ...residents.map(e => ({ e, k: 'npc' })), ...players.map(e => ({ e, k: 'hero' }))].sort((a, b) => a.e.y - b.e.y).forEach(({ e, k }) => this.entity(c, e, k, e === p));
        c.fillStyle = '#e1c06d';
        c.fillRect(a.x - 25, a.y + 120, 50, 7);
        c.font = '12px system-ui';
        c.fillText('F', a.x - 3, a.y + 115);
    }

    drawRoute(c, points) {
        c.strokeStyle = '#e7ba5eb0';
        c.lineWidth = 2;
        c.setLineDash([8, 8]);
        c.beginPath();
        points.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
        c.stroke();
        c.setLineDash([]);
    }

    marker(c, p, active) {
        const key = active ? 'mission-marker-main-large' : p.placeKey === 'park' ? (this.state?.discovered?.park ? 'mission-marker-side-large' : 'activity-question-mark') : p.placeKey === 'bank' ? 'bank-activity-icon-large' : 'enter-location-icon-large';
        const icon = this.assets.get(UPDATE_ART[key]) || this.assets.get(asset(8, p.icon));
        if (active) {
            c.strokeStyle = '#ffdb74';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(p.x, p.y, 26 + Math.sin(this.time * 3) * 4, 0, Math.PI * 2);
            c.stroke();
        }
        const bob = Math.sin(this.time * 2.6) * 3;
        if (icon)
            c.drawImage(icon, p.x - 25, p.y - 67 + bob, 50, 50);
        c.font = 'bold 14px system-ui';
        c.textAlign = 'center';
        const label = p.placeKey === 'park' && !this.state?.discovered?.park ? '?' : p[this.settings.language] || p.en;
        c.fillStyle = '#171b20dd';
        c.fillRect(p.x - Math.min(100, label.length * 4 + 8), p.y + 6, Math.min(200, label.length * 8 + 16), 22);
        c.fillStyle = active ? '#ffdb74' : '#edf0ee';
        c.fillText(label, p.x, p.y + 22);
        c.textAlign = 'start';
    }

    entity(c, e, kind, active) {
        c.save();
        if (kind === 'tree') {
            const im = this.assets.get(UPDATE_ART['tree-pack-clean-no-outline-' + e.index]);
            if (im) {
                const width = e.w * .85, height = width * im.naturalHeight / im.naturalWidth;
                c.drawImage(im, e.x - width / 2, e.y + 20 - height, width, height);
            }
            else
                this.assets.drawAtlas(c, 4, 'trees', e.index, e.x - e.w / 2, e.y - e.h / 2, e.w, e.h);
            c.restore();
            return;
        }
        if (kind === 'prop') {
            const im = this.assets.get(UPDATE_ART['indoor-interaction-props-' + e.art]);
            if (im)
                c.drawImage(im, e.x - e.w / 2, e.y + e.h / 2 - e.w * im.naturalHeight / im.naturalWidth, e.w, e.w * im.naturalHeight / im.naturalWidth);
            c.restore();
            return;
        }
        if (kind === 'hero' && e.training) {
            this.assets.drawFrame(c, `${e.id}-bench`, Math.floor(e.frame || 0), 0, e.x, e.y, 115);
            c.restore();
            return;
        }
        if (kind === 'npc' && e.hp <= 0) {
            c.translate(e.x, e.y);
            c.rotate(e.action === 'fall' ? (1 - Math.max(0, (e.downTime - 15.4) / .6)) * Math.PI / 2 : Math.PI / 2);
            this.assets.drawFrame(c, `${e.type}-walk`, 0, e.direction || 0, 0, 0, 61);
            c.restore();
            return;
        }
        if (active && !e.seated) {
            c.strokeStyle = '#f2cd7c';
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(e.x, e.y, 19, 9, 0, 0, Math.PI * 2);
            c.stroke();
        }
        if (!e.seated) {
            c.fillStyle = '#0005';
            c.beginPath();
            c.ellipse(e.x, e.y, kind === 'car' ? 28 : 12, kind === 'car' ? 15 : 6, 0, 0, Math.PI * 2);
            c.fill();
        }
        if (kind === 'car') {
            const isBike = e.type.startsWith('motorcycle');
            const layers = isBike ? motorcycleLayers(e, this.state?.players || [], this.state?.active ?? 0, this.time) : null;
            if (layers) {
                for (const l of layers)
                    this.assets.drawFrame(c, l.key, l.col, l.row, l.x, l.y, l.size);
            }
            else {
                const f = (angle16(e.angle) + 8) % 16;
                this.assets.drawFrame(c, e.type, f % 4, Math.floor(f / 4), e.x, e.y, isBike ? BIKE_SIZE : 91);
            }
        }
        else {
            const key = kind === 'hero' ? `${e.id}-${e.action}` : (this.assets.meta[`${e.type}-${e.action}`] ? `${e.type}-${e.action}` : `${e.type}-walk`), meta = this.assets.meta[key];
            this.assets.drawFrame(c, meta ? key : `${e.id}-idle`, Math.floor(e.frame || 0), kind === 'hero' ? (e.dir ?? 0) : (e.direction ?? 0), e.x, e.y, 61);
        }
        if (kind === 'hero' && e.specialActive > 0) {
            c.strokeStyle = e.id === 'luna' ? '#75dfb9' : '#ffb357';
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(e.x, e.y, 24 + Math.sin(this.time * 7) * 3, 10, 0, 0, Math.PI * 2);
            c.stroke();
        }
        c.restore();
    }

    map(canvas, p, target, full = false) {
        const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#19282c';
        c.fillRect(0, 0, w, h);
        let range = full ? WORLD_SIZE : 1250, ox = full ? 0 : p.x - range / 2, oy = full ? 0 : p.y - range / 2;
        const s = w / range, scaleY = h / range;
        c.fillStyle = '#64726a';
        for (let i = 0; i < 8; i++) {
            const line = 128 + i * 1024;
            c.fillRect((line - 78 - ox) * s, -oy * scaleY, 156 * s, WORLD_SIZE * scaleY);
            c.fillRect(-ox * s, (line - 78 - oy) * scaleY, WORLD_SIZE * s, 156 * scaleY);
        }
        for (const o of this.world.objects) {
            if (o.x + o.w < ox || o.x > ox + range || o.y + o.h < oy || o.y > oy + range)
                continue;
            c.fillStyle = o.kind === 'tree' ? '#345b46' : '#404d4b';
            c.fillRect((o.x - ox) * s, (o.y - oy) * scaleY, o.w * s, o.h * scaleY);
        }
        for (const t of Object.values(PLACES)) {
            const px = (t.x - ox) * s, py = (t.y - oy) * scaleY;
            if (px >= 0 && py >= 0 && px <= w && py <= h) {
                const im = this.assets.get(asset(8, t.icon));
                const size = full ? 17 : 19;
                if (im)
                    c.drawImage(im, px - size / 2, py - size / 2, size, size);
                else {
                    c.fillStyle = '#dac387';
                    c.fillRect(px - 2, py - 2, 4, 4);
                }
            }
        }
        if (this.state?.wanted && this.state.search) {
            const z = this.state.search;
            c.fillStyle = '#e94b4b45';
            c.strokeStyle = '#f36d6d';
            c.lineWidth = 1.5;
            c.beginPath();
            c.ellipse((z.x - ox) * s, (z.y - oy) * scaleY, z.radius * s, z.radius * scaleY, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
        }
        if (target) {
            const tx = clamp((target.x - ox) * s, 5, w - 5), ty = clamp((target.y - oy) * scaleY, 5, h - 5);
            c.strokeStyle = '#f1bd56';
            c.lineWidth = 2;
            c.beginPath();
            this.world.route(p, target).forEach((pt, i) => i ? c.lineTo((pt.x - ox) * s, (pt.y - oy) * scaleY) : c.moveTo((pt.x - ox) * s, (pt.y - oy) * scaleY));
            c.stroke();
            c.fillStyle = '#ffcc66';
            c.beginPath();
            c.arc(tx, ty, 5, 0, Math.PI * 2);
            c.fill();
        }
        const partner = this.state?.players.find(q => q !== p);
        if (partner && !p.vehicle) {
            c.fillStyle = '#8ad9ed';
            c.beginPath();
            c.arc((partner.x - ox) * s, (partner.y - oy) * scaleY, 3, 0, Math.PI * 2);
            c.fill();
        }
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc((p.x - ox) * s, (p.y - oy) * scaleY, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fff';
        c.font = '11px system-ui';
        c.fillText('N', 6, 14);
    }
}
