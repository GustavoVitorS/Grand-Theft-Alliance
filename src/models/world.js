/** World geometry, collision queries, routing and NPC traffic simulation. */
import { clamp, rand, distance, direction } from '../services/core.js';
export const WORLD_SIZE = 8192, TILE = 64, CHUNK = 512, MACRO = 256, GRID = 32;
export const DISTRICTS = ['Northwood Heights', 'Downtown', 'Medical District', 'Southside', 'Iron Harbor', 'Ocean Drive'];
export const PLACES = {
    apartment: {
        x: 1152, y: 1265, kind: 'apartment', icon: 'safehouse', pt: 'Apartamento', en: 'Apartment'
    },
    downtown: {
        x: 3200, y: 2290, kind: 'shops', icon: 'shop', pt: 'Centro comercial', en: 'Downtown shops'
    },
    garage: {
        x: 2176, y: 3300, kind: 'garage', icon: 'garage', pt: 'Garagem', en: 'Garage'
    },
    harbor: {
        x: 5248, y: 4320, kind: 'harbor', icon: 'objective', pt: 'Porto', en: 'Harbor'
    },
    south: {
        x: 1152, y: 5360, kind: 'shops', icon: 'shop', pt: 'Southside', en: 'Southside'
    },
    union: {
        x: 4224, y: 5340, kind: 'industrial', icon: 'mission-main', pt: 'Black Union', en: 'Black Union'
    },
    hospital: {
        x: 6272, y: 2280, kind: 'hospital', icon: 'hospital', pt: 'Hospital', en: 'Hospital'
    },
    archives: {
        x: 4224, y: 2290, kind: 'police-office', icon: 'documents', pt: 'Arquivo', en: 'Archive'
    },
    coast: {
        x: 6272, y: 6370, kind: 'nightclub', icon: 'shop', pt: 'Ocean Drive', en: 'Ocean Drive'
    },
    bank: {
        x: 3200, y: 1265, kind: 'bank', icon: 'cash', pt: 'Banco', en: 'Bank'
    },
    park: {
        x: 1152, y: 2280, kind: 'trees', icon: 'mission-side', pt: 'Praça', en: 'Park'
    },
    police: {
        x: 4224, y: 3300, kind: 'police-office', icon: 'police', pt: 'Delegacia', en: 'Police station'
    }
};
const PERIOD = 1024, CENTER = 128, ROAD = 78, WALK = 108;
const mod = (n, d) => ((n % d) + d) % d;
const nearLine = n => CENTER + clamp(Math.round((n - CENTER) / PERIOD), 0, 7) * PERIOD;
const offset = n => Math.abs(n - nearLine(n));
export const roadCenter = nearLine;
export const ROAD_HALF = ROAD;
for (const p of Object.values(PLACES)) {
    p.x = nearLine(p.x) + WALK;
    p.y = Math.round(p.y / 16) * 16;
}

export class World {

    constructor() {
        this.cells = [];
        this.objects = [];
        this.buckets = new Map();
        this.rng = rand(7183);
        this.places = PLACES;
        this.trafficTime = 0;
        this.intersectionLocks = new Map();
        this.generate();
    }

    district(x, y) {
        return DISTRICTS[Math.min(2, Math.max(0, Math.floor(x / (WORLD_SIZE / 3)))) + (y >= 4096 ? 3 : 0)];
    }

    generate() {
        const themes = {
            'Northwood Heights': ['houses-a', 'houses-b'], 'Downtown': ['downtown', 'shops'], 'Medical District': ['downtown', 'shops'], 'Southside': ['houses-b', 'shops'], 'Iron Harbor': ['industrial', 'industrial'], 'Ocean Drive': ['houses-a', 'shops']
        };
        for (let y = 0; y < GRID; y++) {
            const row = [];
            for (let x = 0; x < GRID; x++) {
                const rx = x % 4 === 0, ry = y % 4 === 0;
                const t = {
                    atlas: 'terrain', index: 0, road: rx || ry, solid: false
                };
                row.push(t);
                if (rx || ry)
                    continue;
                const district = this.district(x * MACRO, y * MACRO), zone = themes[district];
                const park = x % 4 === 2 && y % 4 === 2;
                const plaza = (x % 4 === 1 && y % 4 === 3) || (x % 4 === 3 && y % 4 === 1);
                let atlas = (park || plaza) ? 'trees' : zone[(Math.floor(x / 4) + Math.floor(y / 4)) % 2];
                let index = (park || plaza) ? ((Math.floor(x / 4) + Math.floor(y / 4)) % 4) : Math.floor(this.rng() * 16);
                // Rectangular plots, oriented consistently toward streets. No interior atlas outdoors.
                const w = park ? 192 : plaza ? 156 : 222, h = park ? 192 : plaza ? 156 : 222;
                const o = {
                    atlas, index, x: x * MACRO + (MACRO - w) / 2, y: y * MACRO + (MACRO - h) / 2, w, h, kind: (park || plaza) ? 'tree' : 'building', solid: !plaza
                };
                if (plaza) {
                    o.solid = true;
                } // benches/planters are not walk-through
                t.solid = o.solid;
                t.atlas = atlas;
                t.index = index;
                this.objects.push(o);
                this.buckets.set(`${x},${y}`, [o]);
            }
            this.cells.push(row);
        }
        // Distinct building at each named location, preserving interior asset separately.
        const facades = {
            apartment: ['houses-b', 0], downtown: ['shops', 0], garage: ['shops', 13], harbor: ['industrial', 0], south: ['shops', 4], union: ['industrial', 7], hospital: ['downtown', 1], archives: ['downtown', 5], coast: ['shops', 7], bank: ['downtown', 0], park: ['trees', 0], police: ['downtown', 4]
        };
        for (const [key, p] of Object.entries(PLACES)) {
            const x = Math.floor((p.x + 100) / MACRO), y = Math.floor(p.y / MACRO), o = this.buckets.get(`${x},${y}`)?.[0];
            if (o) {
                [o.atlas, o.index] = facades[key];
                if (key === 'park') {
                    o.kind = 'tree';
                    o.w = o.h = 192;
                    o.x = x * MACRO + 32;
                    o.y = y * MACRO + 32;
                }
            }
        }
    }

    cell(x, y) {
        return this.cells[Math.floor(y / MACRO)]?.[Math.floor(x / MACRO)];
    }

    isRoad(x, y) {
        return offset(x) <= ROAD || offset(y) <= ROAD;
    }

    isWalk(x, y) {
        return !this.isRoad(x, y) && (offset(x) <= WALK + 15 || offset(y) <= WALK + 15);
    }

    blocked(x, y, r = 12) {
        if (x < r || y < r || x > WORLD_SIZE - r || y > WORLD_SIZE - r)
            return true;
        for (let iy = Math.floor((y - r) / MACRO); iy <= Math.floor((y + r) / MACRO); iy++)
            for (let ix = Math.floor((x - r) / MACRO); ix <= Math.floor((x + r) / MACRO); ix++) {
                for (const o of this.buckets.get(`${ix},${iy}`) || []) {
                    if (!o.solid)
                        continue;
                    if (o.kind === 'tree') {
                        if (Math.hypot(x - o.x - o.w / 2, y - o.y - o.h / 2 - 20) < r + 26)
                            return true;
                        continue;
                    }
                    const xx = clamp(x, o.x, o.x + o.w), yy = clamp(y, o.y, o.y + o.h);
                    if (Math.hypot(x - xx, y - yy) < r)
                        return true;
                }
            }
        return false;
    }

    vehicleBlocked(x, y, angle = 0, type = 'compact-a') {
        const half = type.startsWith('motorcycle') ? 20 : 32, rad = type.startsWith('motorcycle') ? 9 : 17;
        return [-half, 0, half].some(s => this.blocked(x + Math.sin(angle) * s, y - Math.cos(angle) * s, rad));
    }

    move(e, dx, dy, r = 11) {
        let hit = false;
        const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
        dx /= count;
        dy /= count;
        for (let j = 0; j < count; j++) {
            if (!this.blocked(e.x + dx, e.y, r))
                e.x += dx;
            else
                hit = true;
            if (!this.blocked(e.x, e.y + dy, r))
                e.y += dy;
            else
                hit = true;
        }
        return hit;
    }

    moveVehicle(e, dx, dy) {
        const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
        for (let j = 0; j < count; j++) {
            const x = e.x + dx / count, y = e.y + dy / count;
            if (this.vehicleBlocked(x, y, e.angle, e.type))
                return true;
            e.x = x;
            e.y = y;
        }
        return false;
    }

    safePoint(x, y, r = 12) {
        if (!this.blocked(x, y, r))
            return { x, y };
        for (let d = 16; d <= 512; d += 16)
            for (let a = 0; a < 8; a++) {
                let xx = clamp(x + Math.cos(a * Math.PI / 4) * d, r, WORLD_SIZE - r), yy = clamp(y + Math.sin(a * Math.PI / 4) * d, r, WORLD_SIZE - r);
                if (!this.blocked(xx, yy, r))
                    return { x: xx, y: yy };
            }
        return { x: 128, y: 128 };
    }

    clearLine(a, b) {
        const length = distance(a, b), count = Math.max(1, Math.ceil(length / 12));
        for (let i = 1; i < count; i++) {
            const t = i / count;
            if (this.blocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3))
                return false;
        }
        return true;
    }

    nearbyPlace(e, range = 100) {
        return Object.entries(this.places).filter(([, p]) => distance(e, p) < range).sort((a, b) => distance(e, a[1]) - distance(e, b[1]))[0];
    }

    route(a, b) {
        const starts = [{ x: nearLine(a.x), y: a.y, axis: 'v' }, { x: a.x, y: nearLine(a.y), axis: 'h' }], ends = [{ x: nearLine(b.x), y: b.y, axis: 'v' }, { x: b.x, y: nearLine(b.y), axis: 'h' }];
        let best = null, cost = Infinity;
        for (const s of starts)
            for (const e of ends) {
                let middle = [];
                if (s.axis !== e.axis)
                    middle = [s.axis === 'v' ? { x: s.x, y: e.y } : { x: e.x, y: s.y }];
                else if (s.axis === 'v' && s.x !== e.x) {
                    const y = nearLine((s.y + e.y) / 2);
                    middle = [{ x: s.x, y }, { x: e.x, y }];
                }
                else if (s.axis === 'h' && s.y !== e.y) {
                    const x = nearLine((s.x + e.x) / 2);
                    middle = [{ x, y: s.y }, { x, y: e.y }];
                }
                const p = [a, s, ...middle, e, b], len = p.slice(1).reduce((sum, v, i) => sum + distance(v, p[i]), 0);
                if (len < cost) {
                    best = p;
                    cost = len;
                }
            }
        return best;
    }

    spawnPedestrians() {
        const r = rand(8921), types = ['civil-f-1', 'civil-f-2', 'civil-f-3', 'civil-f-4', 'civil-m-1', 'civil-m-2', 'civil-m-3', 'civil-m-4', 'merchant-a', 'doctor', 'nurse-a', 'guard-1'];
        return Array.from({ length: 130 }, (_, i) => {
            const bx = Math.floor(r() * 7), by = Math.floor(r() * 7), left = CENTER + bx * PERIOD + WALK, right = left + PERIOD - 2 * WALK, top = CENTER + by * PERIOD + WALK, bottom = top + PERIOD - 2 * WALK;
            const route = [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }];
            if (i % 2)
                route.reverse();
            const j = i % 4, a = route[j], b = route[(j + 1) % 4], t = r();
            return {
                id: 'npc' + i, type: types[i % types.length], x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, route, next: (j + 1) % 4, speed: 32 + r() * 19, hp: 100, frame: 0, direction: direction(b.x - a.x, b.y - a.y)
            };
        });
    }
    // Closed directed lane loops on the interior road graph. No destination is outside the map.

    interiorProps(key) {
        const list = key === 'apartment' ? [
            {
                id: 'sofa', art: 0, dx: -120, dy: -47, w: 105, h: 50, action: 'sofa'
            },
            {
                id: 'tv', art: 2, dx: -120, dy: -144, w: 62, h: 32, action: 'tv'
            },
            {
                id: 'rack', art: 3, dx: -120, dy: -110, w: 92, h: 34
            },
            {
                id: 'chair', art: 1, dx: 135, dy: -65, w: 50, h: 48
            },
            {
                id: 'gym', art: 5, dx: 115, dy: 55, w: 88, h: 50, action: 'gym'
            },
            {
                id: 'fridge', art: 8, dx: 150, dy: -145, w: 45, h: 40
            },
            {
                id: 'table', art: 9, dx: -125, dy: 65, w: 64, h: 48
            }
        ] : key === 'hospital' ? [{
                id: 'table', art: 9, dx: -125, dy: -100, w: 70, h: 45
            }] : [
            {
                id: 'rack', art: 3, dx: -130, dy: -120, w: 100, h: 40
            }, {
                id: 'table', art: 9, dx: 125, dy: -70, w: 72, h: 48
            }
        ];
        const p = PLACES[key];
        return list.map(o => ({ ...o, x: p.x + o.dx, y: p.y + o.dy }));
    }

    interiorBlocked(key, x, y, r = 11) {
        const p = PLACES[key];
        if (x < p.x - 195 || x > p.x + 195 || y < p.y - 145 || y > p.y + 140)
            return true;
        return this.interiorProps(key).some(o => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(y - o.y) < o.h / 2 + r);
    }

    moveInterior(key, e, dx, dy) {
        if (!this.interiorBlocked(key, e.x + dx, e.y))
            e.x += dx;
        if (!this.interiorBlocked(key, e.x, e.y + dy))
            e.y += dy;
    }

    laneLoop(bx, by) {
        const x = CENTER + bx * PERIOD, y = CENTER + by * PERIOD, k = 35;
        return [{
                x: x + k, y: y + k, cx: x, cy: y
            }, {
                x: x + PERIOD - k, y: y + k, cx: x + PERIOD, cy: y
            },
            {
                x: x + PERIOD - k, y: y + PERIOD - k, cx: x + PERIOD, cy: y + PERIOD
            }, {
                x: x + k, y: y + PERIOD - k, cx: x, cy: y + PERIOD
            }];
    }

    signal(x, y, axis) {
        const t = mod(this.trafficTime + (Math.round((x - CENTER) / PERIOD) + Math.round((y - CENTER) / PERIOD)) * 2, 18);
        const start = axis === 'h' ? 0 : 9, local = mod(t - start, 18);
        return local < 6 ? 'green' : local < 8 ? 'yellow' : 'red';
    }

    spawnCars() {
        const r = rand(512), types = ['compact-a', 'compact-b', 'compact-c', 'sedan-a', 'sedan-b', 'sedan-c', 'sports-a', 'sports-b', 'suv-a', 'taxi', 'van-a', 'ambulance', 'motorcycle-a', 'police-car'];
        const cars = Array.from({ length: 65 }, (_, i) => {
            const traffic = i % 4 !== 0, bx = (i * 3) % 7, by = Math.floor(i / 7) % 7, route = this.laneLoop(bx, by);
            const j = i % 4, a = route[j], b = route[(j + 1) % 4], t = .25 + r() * .5;
            let x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, angle = Math.atan2(b.x - a.x, a.y - b.y);
            if (!traffic) {
                const off = angle === 0 ? { x: 65, y: 0 } : angle === Math.PI ? { x: -65, y: 0 } : angle > 0 ? { x: 0, y: 65 } : { x: 0, y: -65 };
                const safe = this.safePoint(x + off.x, y + off.y, 18);
                if (!this.vehicleBlocked(safe.x, safe.y, angle, types[i % types.length])) {
                    x = safe.x;
                    y = safe.y;
                }
            }
            return {
                id: 'car' + i, type: types[i % types.length], x, y, angle, traffic, route, next: (j + 1) % 4, velocity: 0, fuel: 100, hp: 100, occupied: false
            };
        });
        const a = PLACES.apartment, g = PLACES.garage;
        cars.unshift({
            id: 'starter', type: 'compact-a', x: nearLine(a.x) + 100, y: a.y + 95, angle: 0, traffic: false, velocity: 0, fuel: 100, hp: 100, occupied: false
        }, {
            id: 'mission-bike', type: 'motorcycle-a', x: nearLine(g.x) + 100, y: g.y, angle: 0, traffic: false, velocity: 0, fuel: 100, hp: 100, occupied: false
        });
        return cars;
    }
    // Select the closest legal directed segment after a recovery. A loop is not
    // reversed blindly: the opposite lane belongs to a different directed loop.

    rejoinTraffic(c) {
        let best = null, score = Infinity;
        for (let bx = 0; bx < 7; bx++)
            for (let by = 0; by < 7; by++) {
                const route = this.laneLoop(bx, by);
                for (let j = 0; j < 4; j++) {
                    const a = route[j], b = route[(j + 1) % 4], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
                    const t = clamp(((c.x - a.x) * dx + (c.y - a.y) * dy) / l, 0, 1);
                    const q = { x: a.x + dx * t, y: a.y + dy * t }, angle = Math.atan2(dx, -dy);
                    const dist = distance(c, q), turn = 1 - Math.cos(angle - c.angle);
                    const cost = dist + turn * 18;
                    if (cost < score && !this.vehicleBlocked(q.x, q.y, angle, c.type)) {
                        score = cost;
                        best = {
                            route, next: (j + 1) % 4, angle, q
                        };
                    }
                }
            }
        if (best) {
            c.route = best.route;
            c.next = best.next;
        }
    }

    beginTrafficRecovery(c, other) {
        const angle = c.angle, fx = Math.sin(angle), fy = -Math.cos(angle), rx = -fy, ry = fx;
        const side = (other.x - c.x) * rx + (other.y - c.y) * ry;
        // Facing each other, both prefer their own right (opposite world sides).
        // For side-by-side obstacles prefer the side away from the other vehicle.
        const sign = Math.abs(side) > 8 ? -Math.sign(side) : Math.cos(angle - other.angle) < -.5 ? 1 : (String(c.id) < String(other.id) ? 1 : -1);
        c.recovery = {
            left: 1.8, angle, sign, other: other.id
        };
        c.velocity = 0;
        c.blockedFor = 0;
        for (const [key, owner] of this.intersectionLocks)
            if (owner === c.id)
                this.intersectionLocks.delete(key);
    }

    recoverTraffic(c, cars, npcs, dt) {
        const r = c.recovery, other = cars.find(o => o.id === r.other && o.hp > 0);
        const fx = Math.sin(r.angle), fy = -Math.cos(r.angle), rx = -fy, ry = fx;
        // Diagonal reverse first, then side separation; no movement closer to an
        // overlapping blocker, and no crossing a curb/building.
        const options = [[rx * r.sign - fx * .65, ry * r.sign - fy * .65], [rx * r.sign, ry * r.sign], [-fx, -fy], [-rx * r.sign - fx * .65, -ry * r.sign - fy * .65]];
        let moved = false;
        for (const [vx, vy] of options) {
            const l = Math.hypot(vx, vy) || 1, dx = vx / l * 38 * dt, dy = vy / l * 38 * dt, q = { x: c.x + dx, y: c.y + dy };
            if (!this.isRoad(q.x, q.y))
                continue;
            const angle = Math.atan2(dx, -dy);
            if (this.vehicleBlocked(q.x, q.y, angle, c.type))
                continue;
            if (cars.some(o => o !== c && o.hp > 0 && distance(o, q) < 58 && distance(o, q) <= distance(o, c) + .001))
                continue;
            if (npcs.some(n => n.hp > 0 && distance(n, q) < 40 && distance(n, q) <= distance(n, c)))
                continue;
            c.angle = angle;
            this.moveVehicle(c, dx, dy);
            moved = true;
            break;
        }
        r.left -= dt;
        c.velocity = 0;
        if (r.left <= 0 || other && distance(c, other) > 108) {
            c.recovery = null;
            c.blockedFor = 0;
            c.stalled = 0;
            this.rejoinTraffic(c);
        }
        return moved;
    }

    updateTraffic(cars, npcs, player, dt, density = 1) {
        this.trafficTime += dt;
        for (const [i, n] of npcs.entries()) {
            if (n.action === 'hurt' || n.action === 'panic' || n.action === 'fall' || n.action === 'down')
                continue;
            if (i >= npcs.length * density || distance(n, player) > 1900 || n.hp <= 0 || !n.route)
                continue;
            const p = n.route[n.next], dx = p.x - n.x, dy = p.y - n.y, len = Math.hypot(dx, dy);
            if (len < 2) {
                n.next = (n.next + 1) % n.route.length;
                continue;
            }
            const step = Math.min(n.speed * dt, len);
            const ox = n.x, oy = n.y;
            this.move(n, dx / len * step, dy / len * step, 9);
            if (distance(n, { x: ox, y: oy }) > .01) {
                n.direction = direction(n.x - ox, n.y - oy);
                n.frame += dt * 8;
            }
            else
                n.next = (n.next + 1) % n.route.length;
        }
        // Release stale reservations, including cars taken by the player.
        for (const [key, owner] of this.intersectionLocks) {
            const car = cars.find(c => c.id === owner);
            const [x, y] = key.split(',').map(Number);
            if (!car?.traffic || car.occupied || distance(car, { x, y }) > 170)
                this.intersectionLocks.delete(key);
        }
        const active = cars.filter(c => c.traffic && !c.occupied && c.hp > 0);
        for (const c of active) {
            if (!c.route?.length)
                continue;
            if (c.recovery) {
                this.recoverTraffic(c, cars, npcs, dt);
                continue;
            }
            const p = c.route[c.next], dx = p.x - c.x, dy = p.y - c.y, len = Math.hypot(dx, dy);
            if (len < 1) {
                c.next = (c.next + 1) % c.route.length;
                continue;
            }
            const angle = Math.atan2(dx, -dy), ux = dx / len, uy = dy / len, axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v', key = `${p.cx},${p.cy}`;
            const owner = this.intersectionLocks.get(key), hasLock = owner === c.id;
            const light = this.signal(p.cx, p.cy, axis);
            let gap = Infinity, vehicleGap = Infinity, blocker = null;
            for (const o of cars) {
                if (o === c || o.hp <= 0)
                    continue;
                const rx = o.x - c.x, ry = o.y - c.y, along = rx * ux + ry * uy, side = Math.abs(rx * uy - ry * ux), d = distance(c, o);
                if (along > 0 && side < 36) {
                    gap = Math.min(gap, along - 65);
                    if (along - 65 < vehicleGap) {
                        vehicleGap = along - 65;
                        blocker = o;
                    }
                }
                // Catch side-on and overlapping collisions, not only vehicles ahead.
                if (d < 51 && d - 51 < vehicleGap) {
                    vehicleGap = d - 51;
                    gap = Math.min(gap, 0);
                    blocker = o;
                }
            }
            for (const n of npcs) {
                if (n.hp <= 0)
                    continue;
                const rx = n.x - c.x, ry = n.y - c.y, along = rx * ux + ry * uy;
                if (along > 0 && Math.abs(rx * uy - ry * ux) < 28)
                    gap = Math.min(gap, along - 48);
            }
            if (!hasLock && len < 145) {
                if (!owner && light === 'green' && gap > 90) {
                    this.intersectionLocks.set(key, c.id);
                }
                else
                    gap = Math.min(gap, len - 125);
            }
            const waitingSignal = !hasLock && len < 145 && (light !== 'green' || !!owner);
            const closeCollision = blocker && distance(c, blocker) < 51;
            const opposing = blocker && Math.cos(angle - blocker.angle) < .4;
            if (blocker && vehicleGap < 4 && c.velocity < 3 && (!waitingSignal || closeCollision))
                c.blockedFor = (c.blockedFor || 0) + dt;
            else
                c.blockedFor = 0;
            if (blocker && (closeCollision || opposing && c.blockedFor > .65 || !waitingSignal && c.blockedFor > 4)) {
                this.beginTrafficRecovery(c, blocker);
                if (blocker.traffic && !blocker.occupied && !blocker.recovery && (closeCollision || opposing))
                    this.beginTrafficRecovery(blocker, c);
                this.recoverTraffic(c, cars, npcs, dt);
                continue;
            }
            const speed = Math.min(105, Math.sqrt(Math.max(0, gap) * 170));
            c.velocity = speed < c.velocity ? Math.max(speed, c.velocity - 320 * dt) : Math.min(speed, c.velocity + 85 * dt);
            const step = Math.min(len, c.velocity * dt, Math.max(0, gap));
            const q = { x: c.x + ux * step, y: c.y + uy * step };
            const clear = !this.vehicleBlocked(c.x, c.y, angle, c.type) && !cars.some(o => o !== c && o.hp > 0 && distance(o, q) < 51 && distance(o, q) < distance(o, c) - .001);
            if (clear)
                c.angle = angle;
            if (clear && step > 0 && !this.moveVehicle(c, ux * step, uy * step)) {
                c.stalled = 0;
                if (len - step < .01)
                    c.next = (c.next + 1) % c.route.length;
            }
            else {
                c.velocity = 0;
                c.stalled = (c.stalled || 0) + dt;
            }
            // Off-camera recovery only: restart on an unoccupied segment of the same graph.
            if (c.stalled > 36 && distance(c, player) > 2200) {
                const a = c.route[(c.next + 2) % 4], b = c.route[(c.next + 3) % 4];
                const candidate = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
                if (distance(candidate, player) > 2200 && cars.every(o => o === c || distance(o, candidate) > 130) && !this.vehicleBlocked(candidate.x, candidate.y, Math.atan2(b.x - a.x, a.y - b.y), c.type)) {
                    Object.assign(c, candidate, { next: (c.next + 3) % 4, angle: Math.atan2(b.x - a.x, a.y - b.y), stalled: 0 });
                }
            }
        }
    }
}
