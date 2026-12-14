/** Sequential campaign objectives, validation and reward transitions. */
import { PLACES } from './world.js';
import { distance } from '../services/core.js';

export class Missions {

    constructor(data, state, onComplete, vehicles = () => []) {
        this.data = data;
        this.state = state;
        this.onComplete = onComplete;
        this.vehicles = vehicles;
    }

    get current() {
        return this.data.missions.find(m => m.id === (this.state.sideActive || this.state.main) && (this.state.sideActive ? m.side : !m.side));
    }

    get step() {
        return this.current?.steps[this.state.sideActive ? this.state.sideStep : this.state.mainStep];
    }

    get target() {
        const s = this.step;
        if (!s)
            return null;
        const place = PLACES[s.place];
        if (s.type === 'escape' && this.state.search) {
            const p = this.state.players[this.state.active], z = this.state.search, dx = p.x - z.x, dy = p.y - z.y, len = Math.hypot(dx, dy) || 1;
            return {
                ...place, x: Math.max(20, Math.min(8172, z.x + (dx || 1) / len * (z.radius + 100))), y: Math.max(20, Math.min(8172, z.y + dy / len * (z.radius + 100))), pt: 'Fora da busca', en: 'Outside search zone'
            };
        }
        if (s.type === 'vehicle') {
            const c = this.vehicles().find(v => v.id === s.vehicle);
            if (c)
                return {
                    ...place, x: c.x, y: c.y, pt: 'Carro marcado', en: 'Marked car', icon: 'vehicle'
                };
        }
        return place;
    }

    activateSide(id) {
        if (this.state.completed.includes(id) || this.state.sideActive || !this.data.missions.some(m => m.id === id && m.side))
            return false;
        this.state.sideActive = id;
        this.state.sideStep = 0;
        return true;
    }

    cancelSide() {
        this.state.sideActive = 0;
        this.state.sideStep = 0;
    }

    advance() {
        const m = this.current;
        if (!m)
            return false;
        const key = m.side ? 'sideStep' : 'mainStep';
        this.state[key]++;
        if (this.state[key] >= m.steps.length) {
            for (const key of Object.keys(this.cargo))
                if (key.startsWith(`${m.id}:`) && key !== '4:mission-package')
                    delete this.cargo[key];
            if (!this.state.completed.includes(m.id)) {
                this.state.completed.push(m.id);
                this.state.money += m.reward;
            }
            this.state[key] = 0;
            if (m.side)
                this.state.sideActive = 0;
            else
                this.state.main = m.id + 1;
            this.onComplete(m);
        }
        return true;
    }

    get cargo() {
        return this.state.missionCargo ??= {};
    }

    interact(p, car) {
        const s = this.step;
        if (!s || car || !['interact', 'collect', 'deliver'].includes(s.type) || distance(p, this.target) > 75)
            return false;
        if (s.actor && p.id !== s.actor)
            return 'actor';
        const key = `${s.item === 'mission-package' ? 4 : this.current.id}:${s.item}`;
        if (s.type === 'collect')
            this.cargo[key] = true;
        if (s.type === 'deliver') {
            if (!this.cargo[key])
                return 'cargo';
            delete this.cargo[key];
        }
        return this.advance();
    }

    update(p, car) {
        const s = this.step;
        if (!s)
            return false;
        if (s.actor && p.id !== s.actor)
            return false;
        if (s.type === 'vehicle' && car?.id === s.vehicle && distance(p, this.target) < 140)
            return this.advance();
        if (s.type === 'drive' && car && (!s.vehicle || car.id === s.vehicle) && distance(p, this.target) < 120)
            return this.advance();
        return false;
    }
}
