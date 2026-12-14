/**
 * Touch adapter for the existing game input. No duplicate game loop or physics.
 * Pointer capture allows independent movement, aim and action fingers.
 */

export function joystickVector(clientX, clientY, rect, deadZone = 0.10) {
    const radius = Math.min(rect.width, rect.height) / 2 || 1;
    const x = (clientX - rect.left - rect.width / 2) / radius;
    const y = (clientY - rect.top - rect.height / 2) / radius;
    const magnitude = Math.hypot(x, y);
    if (magnitude <= deadZone)
        return { x: 0, y: 0 };
    const strength = Math.min(1, (magnitude - deadZone) / (1 - deadZone));
    const scale = strength / magnitude;
    return { x: x * scale, y: y * scale };
}

export class MobileController {

    constructor(game) {
        this.game = game;
        this.input = game.input;
        this.active = Boolean(window.matchMedia?.('(pointer: coarse)').matches ||
            window.matchMedia?.('(any-pointer: coarse)').matches ||
            window.navigator?.maxTouchPoints > 0);
        if (!this.active)
            return;
        this.controls = document.getElementById('touch-controls');
        this.joystick = document.getElementById('joystick');
        this.thumb = document.getElementById('joystick-thumb');
        this.gate = document.getElementById('orientation-gate');
        this.canvas = document.getElementById('world');
        this.held = new Map();
        this.stickPointer = null;
        this.aimPointer = null;
        document.documentElement.classList.add('touch-device');
        this.bind();
        this.input.onClear = () => this.reset();
        this.orientationChanged();
    }

    bind() {
        this.controls.querySelectorAll('[data-touch-key]').forEach(button => {
            const key = button.dataset.touchKey;
            if (key === 'Escape') {
                button.addEventListener('click', () => this.game.escape());
                return;
            }
            this.bindHold(button, active => this.input.setTouchKey(key, active));
        });
        this.bindHold(document.getElementById('touch-fire'), active => this.input.setTouchAttack(active));
        this.bindHold(document.getElementById('touch-mash'), active => this.input.setTouchKey('Space', active));
        this.bindHold(document.getElementById('touch-qte'), active => this.input.setTouchKey('KeyF', active));
        document.getElementById('touch-cancel').addEventListener('click', () => this.game.escape());
        this.joystick.addEventListener('pointerdown', event => {
            if (this.stickPointer !== null || !this.input.enabled)
                return;
            event.preventDefault();
            this.stickPointer = event.pointerId;
            this.joystick.setPointerCapture(event.pointerId);
            this.moveStick(event);
        });
        this.joystick.addEventListener('pointermove', event => {
            if (event.pointerId === this.stickPointer)
                this.moveStick(event);
        });
        const releaseStick = event => {
            if (event.pointerId === this.stickPointer)
                this.resetStick();
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            this.joystick.addEventListener(type, releaseStick);
        }
        // The world is an aim surface, not a second fire button.
        this.canvas.addEventListener('pointerdown', event => {
            if (event.pointerType !== 'touch' || !this.input.enabled ||
                this.aimPointer !== null || this.game.training)
                return;
            event.preventDefault();
            this.aimPointer = event.pointerId;
            this.canvas.setPointerCapture(event.pointerId);
            this.aim(event);
        });
        this.canvas.addEventListener('pointermove', event => {
            if (event.pointerId === this.aimPointer)
                this.aim(event);
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            this.canvas.addEventListener(type, event => {
                if (event.pointerId === this.aimPointer)
                    this.aimPointer = null;
            });
        }
        document.getElementById('orientation-start').addEventListener('click', () => this.requestLandscape());
        document.getElementById('menu').addEventListener('click', event => {
            if (event.target.closest('#new, #continue, #load')) {
                this.requestLandscape();
            }
        }, true);
        for (const type of ['resize', 'orientationchange']) {
            window.addEventListener(type, () => this.orientationChanged());
        }
        window.visualViewport?.addEventListener('resize', () => this.orientationChanged());
        document.addEventListener('fullscreenchange', () => this.orientationChanged());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden)
                this.input.clear();
        });
    }

    bindHold(button, action) {
        button.addEventListener('pointerdown', event => {
            if (!this.input.enabled || this.held.has(button))
                return;
            event.preventDefault();
            this.held.set(button, event.pointerId);
            button.setPointerCapture(event.pointerId);
            button.classList.add('held');
            action(true);
        });
        const release = event => {
            if (this.held.get(button) !== event.pointerId)
                return;
            this.held.delete(button);
            button.classList.remove('held');
            action(false);
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            button.addEventListener(type, release);
        }
    }

    moveStick(event) {
        const rect = this.joystick.getBoundingClientRect();
        const vector = joystickVector(event.clientX, event.clientY, rect);
        this.input.setTouchAxes(vector.x, vector.y);
        const travel = rect.width * 0.29;
        this.thumb.style.transform = `translate3d(${vector.x * travel}px, ${vector.y * travel}px, 0)`;
    }

    resetStick() {
        this.stickPointer = null;
        this.input.setTouchAxes(0, 0);
        this.thumb.style.transform = 'translate3d(0, 0, 0)';
    }

    reset() {
        this.resetStick();
        this.aimPointer = null;
        for (const button of this.held.keys())
            button.classList.remove('held');
        this.held.clear();
    }

    aim(event) {
        if (!this.game.state || this.game.state.interior)
            return;
        const rect = this.canvas.getBoundingClientRect();
        const player = this.game.player;
        const cam = this.game.renderer.cam;
        const x = (event.clientX - rect.left) * this.canvas.width / rect.width + cam.x - player.x;
        const y = (event.clientY - rect.top) * this.canvas.height / rect.height + cam.y - player.y;
        const length = Math.hypot(x, y);
        if (length > 4)
            this.input.touchAim = { x: x / length, y: y / length };
    }

    async requestLandscape() {
        // Browsers require user activation and may deny fullscreen or orientation lock.
        try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        }
        catch { /* The rotate-device gate is the fallback. */
        }
        try {
            await window.screen.orientation?.lock?.('landscape');
        }
        catch { /* iOS and other browsers may not expose this capability. */
        }
        this.orientationChanged();
    }

    orientationChanged() {
        if (!this.active)
            return;
        const portrait = window.innerHeight > window.innerWidth;
        const changed = this.game.loop.orientationPaused !== portrait;
        this.game.loop.orientationPaused = portrait;
        this.gate.classList.toggle('hidden', !portrait);
        if (changed) {
            this.input.clear();
            this.game.audio.setRain(false);
        }
        this.game.renderer.resize();
        this.refresh();
    }

    refresh() {
        if (!this.active)
            return;
        const training = Boolean(this.game.training);
        const phase = this.game.training?.phase || '';
        const pt = this.game.settings.language === 'pt';
        const signature = `${training}:${phase}:${pt}`;
        if (signature === this.signature)
            return;
        this.signature = signature;
        this.controls.classList.toggle('training', training);
        this.controls.classList.toggle('qte', phase === 'qte');
        this.controls.querySelectorAll('[data-touch-key]').forEach(button => {
            const label = pt ? button.dataset.pt : button.dataset.en;
            button.querySelector('small').textContent = label;
            button.setAttribute('aria-label', label);
        });
        const fire = document.getElementById('touch-fire');
        fire.querySelector('small').textContent = pt ? 'Atacar' : 'Attack';
        fire.setAttribute('aria-label', pt ? 'Atacar' : 'Attack');
        document.getElementById('touch-mash').textContent = pt ? 'Força / Espaço' : 'Power / Space';
        document.getElementById('touch-qte').textContent = pt ? 'Confirmar / F' : 'Confirm / F';
        document.getElementById('touch-cancel').textContent = pt ? 'Cancelar' : 'Cancel';
        document.getElementById('orientation-title').textContent = pt ? 'Jogue na horizontal' : 'Play in landscape';
        document.getElementById('orientation-message').textContent = pt ?
            'Gire o celular para jogar com os controles na tela.' :
            'Rotate your device to play with touch controls.';
        document.getElementById('orientation-start').textContent = pt ? 'Ativar tela cheia' : 'Enable fullscreen';
    }
}
