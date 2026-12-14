/** Normalized keyboard, mouse and touch input consumed by the game controller. */
export class Input {

    constructor(canvas) {
        this.down = new Set();
        this.pressed = new Set();
        this.mouse = {
            x: 0, y: 0, attack: false, queued: 0
        };
        this.enabled = false;
        this.touchKeys = new Set();
        this.touchAxes = { x: 0, y: 0 };
        this.touchAttack = false;
        this.touchShot = false;
        this.touchAim = null;
        window.addEventListener('keydown', e => {
            if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.enabled)
                e.preventDefault();
            if (!this.enabled)
                return;
            if (!e.repeat)
                this.pressed.add(e.code);
            this.down.add(e.code);
        });
        window.addEventListener('keyup', e => this.down.delete(e.code));
        window.addEventListener('blur', () => this.clear());
        canvas.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch')
                return;
            const r = canvas.getBoundingClientRect();
            this.mouse.x = (e.clientX - r.left) * canvas.width / r.width;
            this.mouse.y = (e.clientY - r.top) * canvas.height / r.height;
        });
        canvas.addEventListener('pointerdown', e => {
            if (!this.enabled || e.pointerType === 'touch')
                return;
            const r = canvas.getBoundingClientRect();
            this.mouse.x = (e.clientX - r.left) * canvas.width / r.width;
            this.mouse.y = (e.clientY - r.top) * canvas.height / r.height;
            if (e.button === 0) {
                this.touchShot = false;
                this.mouse.attack = true;
                this.mouse.queued = Math.min(3, this.mouse.queued + 1);
            }
        });
        window.addEventListener('pointerup', e => {
            if (e.button === 0 && e.pointerType !== 'touch')
                this.mouse.attack = false;
        });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
    }

    has(...keys) {
        return keys.some(k => this.down.has(k) || this.touchKeys.has(k));
    }

    take(k) {
        const v = this.pressed.has(k);
        this.pressed.delete(k);
        return v;
    }

    clear() {
        this.down.clear();
        this.pressed.clear();
        this.mouse.attack = false;
        this.mouse.queued = 0;
        this.touchKeys.clear();
        this.touchAxes = { x: 0, y: 0 };
        this.touchAttack = false;
        this.touchShot = false;
        this.touchAim = null;
        this.onClear?.();
    }

    end() {
        this.pressed.clear();
    }
    // Touch and keyboard share the same normalized movement vector.

    setTouchKey(key, active) {
        if (!this.enabled && active)
            return;
        if (active) {
            if (!this.touchKeys.has(key))
                this.pressed.add(key);
            this.touchKeys.add(key);
        }
        else
            this.touchKeys.delete(key);
    }

    setTouchAxes(x, y) {
        const length = Math.max(1, Math.hypot(x, y));
        this.touchAxes = this.enabled ? { x: x / length, y: y / length } : { x: 0, y: 0 };
    }

    setTouchAttack(active) {
        if (active && !this.enabled)
            return;
        if (active && !this.touchAttack) {
            this.mouse.queued = Math.min(3, this.mouse.queued + 1);
            this.touchShot = true;
        }
        this.touchAttack = active;
    }

    axes() {
        if (Math.hypot(this.touchAxes.x, this.touchAxes.y) > .01)
            return { ...this.touchAxes };
        let x = Number(this.has('KeyD', 'ArrowRight')) - Number(this.has('KeyA', 'ArrowLeft'));
        let y = Number(this.has('KeyS', 'ArrowDown')) - Number(this.has('KeyW', 'ArrowUp'));
        const l = Math.hypot(x, y) || 1;
        return { x: x / l, y: y / l };
    }
}
