/** DOM presentation, dialogue, inventory, map and menus. */
import { clamp } from '../services/core.js';
import { asset, UPDATE_ART } from '../services/assets.js';
import { ITEMS, loadGame } from '../models/state.js';
export const $ = id => document.getElementById(id);
const show = (el, visible) => el.classList.toggle('hidden', !visible);

export class UI {

    constructor(game, strings) {
        this.game = game;
        this.strings = strings;
        this.dialogIndex = 0;
        this.dialogLines = [];
        this.dialogDone = null;
        this.toastTimer = 0;
        this.modalOpen = false;
        this.screen = 'menu';
        this.bind();
        this.translate();
    }

    t(k) {
        return this.strings[this.game.settings.language]?.[k] || k;
    }

    translate() {
        document.documentElement.lang = this.game.settings.language === 'pt' ? 'pt-BR' : 'en-US';
        for (const k of ['new', 'continue', 'load', 'settings', 'controls', 'credits', 'skip', 'next'])
            $(k).textContent = this.t(k);
        for (const k of ['switch', 'vehicle', 'interact', 'inventory', 'map'])
            $(`${k}-label`).textContent = this.t(k);
        $('mission-label').textContent = this.t('mission');
        $('loading-text').textContent = this.t('loading');
        this.game.mobile?.refresh();
    }

    bind() {
        const g = this.game;
        $('new').onclick = () => {
            let previous = false;
            try {
                previous = !!localStorage.getItem('gta-save-auto') && !loadGame();
            }
            catch {
            }
            if (previous) {
                const pt = g.settings.language === 'pt', body = this.group();
                const info = document.createElement('p');
                info.textContent = pt ? 'A campanha mudou para seis missões. O save v0.4.0 será preservado. Iniciar uma nova campanha?' : 'The campaign now has six missions. The v0.4.0 save will be preserved. Start a new campaign?';
                body.append(info, this.button(pt ? 'Iniciar' : 'Start', () => {
                    this.close();
                    g.start();
                }));
                this.modal(pt ? 'Nova campanha' : 'New campaign', body);
            }
            else
                g.start();
        };
        $('continue').onclick = () => g.start(loadGame());
        $('load').onclick = () => this.slots(false);
        $('settings').onclick = () => this.settings();
        $('controls').onclick = () => this.modal(this.t('controls'), this.t('controlsText'));
        $('credits').onclick = () => this.modal(this.t('credits'), 'Grand Theft Alliance — Chapter I: The Price of Loyalty\nVigu Studio\nOriginal artwork supplied by Gustavo Vitor de Souza.\nVanilla JavaScript / Canvas 2D. v0.4.5 Public Demo.');
        $('close').onclick = () => this.close();
        $('next').onclick = () => this.nextDialogue();
        $('skip').onclick = () => this.endDialogue();
    }

    menu() {
        this.screen = 'menu';
        show($('menu'), true);
        show($('loading'), false);
        show($('hud'), false);
        show($('dialogue'), false);
        show($('overlay'), false);
        this.modalOpen = false;
        $('continue').disabled = !loadGame();
    }

    loading(p) {
        this.screen = 'loading';
        show($('menu'), false);
        show($('loading'), true);
        show($('hud'), false);
        $('progress').value = p * 100;
    }

    play() {
        this.screen = 'play';
        show($('loading'), false);
        show($('menu'), false);
        show($('hud'), true);
        show($('dialogue'), false);
        this.game.unpause();
    }

    toast(text) {
        $('toast').textContent = text;
        $('toast').classList.add('show');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2400);
    }

    modal(title, content) {
        this.modalOpen = true;
        this.game.pause();
        $('modal-title').textContent = title;
        const body = $('modal-body');
        body.replaceChildren();
        if (typeof content === 'string') {
            const p = document.createElement('p');
            p.textContent = content;
            p.style.whiteSpace = 'pre-line';
            body.append(p);
        }
        else
            body.append(content);
        show($('overlay'), true);
    }

    close() {
        this.modalOpen = false;
        show($('overlay'), false);
        if (this.screen === 'play')
            this.game.unpause();
    }

    button(label, fn) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = fn;
        return b;
    }

    group() {
        return document.createElement('div');
    }

    pause() {
        const body = this.group();
        body.style.display = 'grid';
        body.style.gap = '7px';
        for (const [k, fn] of [['resume', () => this.close()], ['save', () => this.slots(true)], ['settings', () => this.settings()], ['controls', () => this.modal(this.t('controls'), this.t('controlsText'))], ['menu', () => {
                    this.game.save();
                    this.close();
                    this.game.returnMenu();
                }]])
            body.append(this.button(this.t(k), fn));
        this.modal(this.t('pause'), body);
    }

    slots(saving) {
        const body = this.group();
        body.style.display = 'grid';
        body.style.gap = '8px';
        for (const slot of saving ? ['1', '2', '3'] : ['auto', '1', '2', '3']) {
            const s = loadGame(slot);
            const name = slot === 'auto' ? 'AUTO' : `${this.t('slot')} ${slot}`;
            const b = this.button(`${name} — ${s ? new Date(s.savedAt).toLocaleString() : this.t('empty')}`, () => {
                if (saving) {
                    this.game.save(slot);
                    this.close();
                    this.toast(this.t('saved'));
                }
                else if (s) {
                    this.close();
                    this.game.start(s);
                }
            });
            b.disabled = !saving && !s;
            body.append(b);
        }
        this.modal(this.t('slots'), body);
    }

    settings() {
        const body = this.group(), g = this.game;
        for (const [k, label, opts] of [['language', 'language', [['pt', 'Português (Brasil)'], ['en', 'English (US)']]], ['quality', 'quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']]], ['fps', 'FPS', [[30, '30'], [60, '60']]], ['volume', 'volume', [[0, '0%'], [.15, '15%'], [.35, '35%'], [.5, '50%'], [.65, '65%'], [.8, '80%'], [1, '100%']]]]) {
            const row = document.createElement('label');
            row.textContent = this.t(label);
            const s = document.createElement('select');
            for (const [v, txt] of opts) {
                const o = document.createElement('option');
                o.value = v;
                o.textContent = txt;
                s.append(o);
            }
            s.value = g.settings[k];
            s.onchange = () => {
                g.settings[k] = k === 'fps' || k === 'volume' ? Number(s.value) : s.value;
                g.applySettings();
                if (k === 'language') {
                    this.translate();
                    g.refreshMenuAudio?.();
                    this.settings();
                }
            };
            row.append(s);
            body.append(row);
        }
        this.modal(this.t('settings'), body);
    }

    inventory(shop = false) {
        const g = this.game, p = g.player, body = this.group(), grid = this.group(), lang = g.settings.language;
        grid.className = 'inventory-grid';
        for (const [key, info] of Object.entries(ITEMS)) {
            const qty = p.inventory[key] || 0;
            if (!shop && !qty)
                continue;
            const card = this.group();
            card.className = 'inventory-card';
            const im = document.createElement('img');
            im.src = asset(8, key);
            im.alt = '';
            const name = document.createElement('strong');
            name.textContent = info[lang];
            const count = document.createElement('small');
            count.textContent = `×${qty}${p.equipment === key ? ' · ' + (lang === 'pt' ? 'Equipado' : 'Equipped') : ''}`;
            card.append(im, name, count);
            const actions = this.group();
            actions.className = 'item-actions';
            const action = this.button(shop ? `${lang === 'pt' ? 'Comprar' : 'Buy'} $${info.price}` : info.equip ? (lang === 'pt' ? 'Equipar' : 'Equip') : (lang === 'pt' ? 'Usar' : 'Use'), () => {
                shop ? g.buy(key) : g.use(key);
                this.inventory(shop);
            });
            action.disabled = shop ? (info.price === 0 || g.state.money < info.price) : !qty;
            actions.append(action);
            if (shop && qty && info.price) {
                const sell = this.button(`${this.t('sell')} $${Math.floor(info.price / 2)}`, () => {
                    g.sell(key);
                    this.inventory(true);
                });
                sell.disabled = p.equipment === key;
                actions.append(sell);
            }
            card.append(actions);
            grid.append(card);
        }
        const info = document.createElement('p');
        info.textContent = `${p.name} · $${g.state.money.toLocaleString()} · HP ${Math.round(p.hp)} · ${this.t('armor')} ${p.armor}`;
        body.append(info);
        const cargo = Object.keys(g.state.missionCargo || {}).filter(k => g.state.missionCargo[k]);
        if (cargo.length) {
            const box = this.group();
            box.className = 'cargo-list';
            const title = document.createElement('strong');
            title.textContent = lang === 'pt' ? 'Itens de missão' : 'Mission items';
            box.append(title);
            for (const k of cargo) {
                const name = k.split(':')[1], im = document.createElement('img');
                im.src = asset(8, name);
                im.alt = name;
                box.append(im);
            }
            body.append(box);
        }
        body.append(grid);
        this.modal(this.t(shop ? 'shop' : 'inventory'), body);
    }

    missions() {
        const g = this.game, body = this.group();
        for (const m of g.missionData.missions) {
            const row = this.group();
            row.className = 'mission-row';
            const label = document.createElement('strong');
            label.textContent = `${g.state.completed.includes(m.id) ? '✓ ' : ''}${m.id}. ${m.title} · $${m.reward}`;
            row.append(label);
            const desc = document.createElement('p');
            desc.textContent = m.steps.map((st, i) => `${i + 1}. ${st[g.settings.language]}`).join(' · ');
            row.append(desc);
            if (m.side && !g.state.completed.includes(m.id)) {
                const b = this.button(this.t('activate'), () => {
                    if (g.missions.activateSide(m.id)) {
                        this.close();
                        g.save();
                    }
                });
                b.disabled = !!g.state.sideActive;
                row.append(b);
            }
            body.append(row);
        }
        if (g.state.sideActive)
            body.prepend(this.button(this.t('cancel'), () => {
                g.missions.cancelSide();
                this.close();
            }));
        this.modal(this.t('missions'), body);
    }

    map() {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 640;
        this.game.renderer.map(cv, this.game.player, this.game.missions.target, true);
        const body = this.group();
        body.append(cv);
        const legend = this.group();
        legend.className = 'map-legend';
        for (const [icon, pt, en] of [['cash', 'Banco / desafio', 'Bank challenge'], ['garage', 'Garagem / corrida', 'Garage / race'], ['mission-side', 'Praça / minijogo', 'Park / minigame'], ['hospital', 'Hospital', 'Hospital'], ['shop', 'Comércio', 'Shops'], ['safehouse', 'Apartamento', 'Apartment'], ['police', 'Polícia', 'Police']]) {
            const item = this.group(), im = document.createElement('img');
            im.src = asset(8, icon);
            im.alt = '';
            const label = document.createElement('span');
            label.textContent = this.game.settings.language === 'pt' ? pt : en;
            item.append(im, label);
            legend.append(item);
        }
        body.append(legend);
        this.modal(this.t('map'), body);
    }

    activity(kind = 'park') {
        const g = this.game, pt = g.settings.language === 'pt', pattern = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
        let index = 0;
        const body = this.group(), info = document.createElement('p'), buttons = this.group();
        buttons.className = 'activity-buttons';
        body.append(info, buttons);
        const names = ['A', 'B', 'C', 'D'];
        info.textContent = (pt ? 'Memorize a sequência: ' : 'Memorize the sequence: ') + pattern.map(n => names[n]).join(' · ');
        const start = this.button(pt ? 'Começar' : 'Start', () => {
            buttons.replaceChildren();
            info.textContent = pt ? 'Repita a sequência.' : 'Repeat the sequence.';
            names.forEach((n, k) => buttons.append(this.button(n, () => {
                if (k !== pattern[index]) {
                    info.textContent = pt ? 'Sequência incorreta.' : 'Wrong sequence.';
                    buttons.replaceChildren(this.button(pt ? 'Fechar' : 'Close', () => this.close()));
                    return;
                }
                index++;
                if (index === pattern.length) {
                    g.state.money += kind === 'bank' ? 150 : 75;
                    g.state.activityTimes ??= {};
                    g.state.activityTimes[kind] = Date.now() / 1000;
                    if (kind === 'bank')
                        g.raiseAlert(2);
                    g.save();
                    info.textContent = pt ? 'Desafio concluído! Recompensa recebida.' : 'Challenge complete! Reward received.';
                    buttons.replaceChildren(this.button(pt ? 'Fechar' : 'Close', () => this.close()));
                }
                else
                    info.textContent = `${index}/4`;
            })));
        });
        buttons.append(start);
        this.modal(kind === 'bank' ? (pt ? 'Desafio arcade do banco' : 'Bank arcade challenge') : (pt ? 'Minijogo da praça' : 'Park minigame'), body);
    }

    trainingHUD(t) {
        const el = $('training-hud');
        if (!el)
            return;
        show(el, !!t);
        if (!t)
            return;
        const pt = this.game.settings.language === 'pt';
        $('training-phase').textContent = t.phase === 'mash' ? 'BUTTON MASHING · ' + (pt ? 'Pressione ESPAÇO repetidamente' : 'Tap SPACE repeatedly') : 'QUICK TIME EVENT · ' + (pt ? 'Pressione F na zona verde' : 'Press F in the green zone');
        $('training-reps').textContent = `${t.reps}/5 · ${t.feedback || ''} · Esc ${pt ? 'cancelar' : 'cancel'}`;
        $('training-force').style.width = (t.phase === 'mash' ? t.force : 100) + '%';
        show($('training-qte'), t.phase === 'qte');
        $('training-cursor').style.left = ((t.cursor || 0) * 100) + '%';
    }

    demoComplete() {
        const body = this.group(), pt = this.game.settings.language === 'pt', g = this.game;
        const line = document.createElement('p');
        line.textContent = 'TO BE CONTINUED... — Grand Theft Alliance — Chapter I: The Price of Loyalty | Vigu Studio';
        body.append(line, this.button(pt ? 'Continuar explorando' : 'Continue exploring', () => this.close()), this.button(pt ? 'Menu principal' : 'Main menu', () => {
            this.close();
            g.returnMenu();
        }));
        this.modal(pt ? 'Demo concluída' : 'Public Demo Completed', body);
    }

    dialogue(lines, done) {
        if (!lines.length) {
            done();
            return;
        }
        this.screen = 'dialogue';
        this.game.pause();
        this.dialogLines = lines;
        this.dialogIndex = 0;
        this.dialogDone = done;
        show($('loading'), false);
        show($('menu'), false);
        show($('hud'), false);
        show($('dialogue'), true);
        this.drawDialogue();
    }

    drawDialogue() {
        const s = this.dialogLines[this.dialogIndex], names = { jacob: 'Jacob Carter', luna: 'Luna Park', vincent: 'Vincent Moretti' };
        $('scene').src = UPDATE_ART[s.image] || asset(9, s.image);
        $('speaker-portrait').src = UPDATE_ART[`${s.person}-${s.emotion}`] || asset(9, `${s.person}-${s.emotion}`);
        $('speaker').textContent = names[s.person];
        $('line').textContent = s[this.game.settings.language];
    }

    nextDialogue() {
        if (++this.dialogIndex >= this.dialogLines.length)
            this.endDialogue();
        else
            this.drawDialogue();
    }

    endDialogue() {
        show($('dialogue'), false);
        const fn = this.dialogDone;
        this.dialogDone = null;
        this.play();
        if (fn)
            fn();
    }

    update(fps) {
        const g = this.game, p = g.player, s = g.state, mission = g.missions.current, step = g.missions.step;
        const lang = g.settings.language;
        $('player-name').textContent = p.name;
        $('portrait').src = asset(2, `${p.id}-portrait`);
        $('hp').style.width = `${clamp(p.hp, 0, 100)}%`;
        $('hp-text').textContent = Math.ceil(p.hp);
        $('sp').style.width = `${clamp(p.stamina, 0, 100)}%`;
        $('sp-text').textContent = Math.ceil(p.stamina);
        $('cash').textContent = `$ ${s.money.toLocaleString()}`;
        $('mission-name').textContent = mission ? `${mission.id}. ${mission.title}` : this.t('free');
        $('objective-text').textContent = step ? step[lang] : this.t('goal');
        const detail = $('objective-detail');
        if (detail)
            detail.textContent = step && mission ? `${(s.sideActive ? s.sideStep : s.mainStep) + 1}/${mission.steps.length} · ${g.missions.target?.[lang] || ''} · ${Math.round(Math.hypot(p.x - g.missions.target.x, p.y - g.missions.target.y) / 10)} m` : '';
        $('district').textContent = `${g.world.district(p.x, p.y)} · ${String(Math.floor(s.clock)).padStart(2, '0')}:${String(Math.floor(s.clock % 1 * 60)).padStart(2, '0')}`;
        const equipment = ITEMS[p.equipment];
        $('equipment').textContent = `${equipment?.[lang] || ''}${equipment?.equip && p.equipment !== 'melee-fictional' ? ` · ${p.ammo}/${p.reserve}` : ''} · ${this.t('armor')} ${p.armor}`;
        const stars = $('stars');
        if (stars.dataset.level !== String(s.wanted)) {
            stars.replaceChildren();
            for (let i = 0; i < 5; i++) {
                let im = document.createElement('img');
                im.src = asset(8, 'wanted-star');
                im.style.opacity = i < s.wanted ? '1' : '.25';
                stars.append(im);
            }
            stars.dataset.level = s.wanted;
        }
        const c = g.car;
        $('vehicle-info').textContent = c ? `${Math.round(Math.abs(c.velocity) * .7)} km/h · ${this.t('fuel')} ${Math.ceil(c.fuel)}% · HP ${Math.ceil(c.hp)}` : '';
        $('fps').textContent = `${Math.round(fps)} FPS · ${g.settings.quality.toUpperCase()}`;
        $('hint').textContent = g.hint();
        const sp = $('special-status');
        sp.textContent = p.specialActive > 0 ? `Q · ${Math.ceil(p.specialActive)}s ${lang === 'pt' ? 'ativo' : 'active'}` : p.special > 0 ? `Q · ${Math.ceil(p.special)}s` : `Q · ${lang === 'pt' ? 'Pronto' : 'Ready'}`;
        const party = $('partner-status');
        party.textContent = `${g.partner.name.split(' ')[0]} · HP ${Math.ceil(g.partner.hp)}`;
        const search = $('search-status');
        search.textContent = s.wanted && s.search ? (s.search.escape > 0 ? `${lang === 'pt' ? 'Busca' : 'Search'} ${Math.ceil(6 - s.search.escape)}s` : (lang === 'pt' ? 'Saia da zona vermelha' : 'Leave red search zone')) : '';
        if (s.sideActive === 11 && s.raceRemaining != null)
            detail.textContent += ` · ${Math.ceil(s.raceRemaining)}s`;
        if (step?.type === 'combat' && s.encounterRemaining != null)
            detail.textContent += ` · ${lang === 'pt' ? 'Rivais' : 'Rivals'}: ${s.encounterRemaining}`;
        g.renderer.map($('mini'), p, g.missions.target);
    }
}
