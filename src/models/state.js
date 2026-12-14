/** Campaign state, item definitions and version-compatible browser persistence. */
import { PLACES } from './world.js';
export const SAVE_VERSION = 4;
export const DEFAULT_SETTINGS = {
    language: 'pt', quality: 'medium', fps: 60, volume: .65
};
export const ITEMS = {
    medkit: {
        pt: 'Kit médico', en: 'Medkit', price: 90, heal: 45
    }, bandage: {
        pt: 'Bandagem', en: 'Bandage', price: 25, heal: 15
    }, water: {
        pt: 'Água', en: 'Water', price: 8, stamina: 25
    }, food: {
        pt: 'Comida', en: 'Food', price: 20, stamina: 40
    }, armor: {
        pt: 'Colete', en: 'Armor', price: 120, armor: 50
    }, 'pain-relief': {
        pt: 'Analgésico', en: 'Pain relief', price: 30, heal: 20
    }, fuel: {
        pt: 'Combustível', en: 'Fuel', price: 45, fuel: 35
    }, 'repair-kit': {
        pt: 'Kit de reparo', en: 'Repair kit', price: 85, repair: 45
    }, 'ammo-light': {
        pt: 'Munição leve', en: 'Light ammo', price: 30, ammo: 12
    }, 'pistol-fictional': {
        pt: 'Pistola arcade', en: 'Arcade pistol', price: 150, equip: true
    }, 'rifle-fictional': {
        pt: 'Rifle arcade', en: 'Arcade rifle', price: 300, equip: true
    }, 'melee-fictional': {
        pt: 'Corpo a corpo', en: 'Melee', price: 0, equip: true
    }
};

export function initialState() {
    const make = (id, name, x, y) => ({
        id, name, x, y, hp: 100, stamina: 100, armor: 0, special: 0, dir: 0, action: 'idle', frame: 0, ammo: 12, reserve: 36, equipment: 'melee-fictional', inventory: {
            medkit: 1, bandage: 2, water: 2, food: 1, 'pistol-fictional': 1, 'rifle-fictional': 1, 'melee-fictional': 1, 'ammo-light': 2
        }, vehicle: null
    });
    return {
        version: SAVE_VERSION, active: 0, money: 250, main: 1, mainStep: 0, sideActive: 0, sideStep: 0, completed: [], wanted: 0, clock: 17.7, weather: 0, players: [make('jacob', 'Jacob Carter', PLACES.apartment.x, PLACES.apartment.y + 65), make('luna', 'Luna Park', PLACES.apartment.x, PLACES.apartment.y + 90)], cars: [], interior: null
    };
}
export const getSettings = () => {
    try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('gta-settings') || '{}') };
    }
    catch {
        return { ...DEFAULT_SETTINGS };
    }
};
export const saveSettings = s => {
    try {
        localStorage.setItem('gta-settings', JSON.stringify(s));
    }
    catch {
    }
};

export function saveGame(state, slot = 'auto') {
    try {
        const copy = JSON.parse(JSON.stringify(state));
        copy.savedAt = new Date().toISOString();
        localStorage.setItem('gta-v041-save-' + slot, JSON.stringify(copy));
        return true;
    }
    catch {
        return false;
    }
}

export function loadGame(slot = 'auto') {
    try {
        const s = JSON.parse(localStorage.getItem('gta-v041-save-' + slot) || 'null');
        if (!s || ![1, 2, SAVE_VERSION].includes(s.version) || !Array.isArray(s.players) || s.players.length !== 2 || !Array.isArray(s.completed))
            return null;
        if (s.version === 1 || s.version === 2) {
            s.version = SAVE_VERSION;
            s.mainStep = 0;
            s.sideStep = 0;
            s.interior = null;
            s.cars = [];
            s.wanted = 0;
            s.search = null;
            s.missionCargo = {};
            s.escapeStarted = false;
            for (const [i, p] of s.players.entries()) {
                p.x = PLACES.apartment.x;
                p.y = PLACES.apartment.y + 65 + i * 25;
                p.vehicle = null;
                p.hp = Math.max(50, p.hp);
            }
        }
        return s;
    }
    catch {
        return null;
    }
}
