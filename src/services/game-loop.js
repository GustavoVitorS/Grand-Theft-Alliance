/** Fixed-step simulation and requestAnimationFrame rendering. */
export class Loop {

    constructor(update, render) {
        this.update = update;
        this.render = render;
        this.last = 0;
        this.acc = 0;
        this.running = true;
        this.paused = true;
        this.fps = 0;
        this.limit = 60;
        requestAnimationFrame(this.tick);
    }
    tick = (t) => {
        if (!this.running)
            return;
        requestAnimationFrame(this.tick);
        if (document.hidden || this.paused || this.orientationPaused) {
            this.last = t;
            this.acc = 0;
            return;
        }
        if (!this.last)
            this.last = t;
        let delta = Math.min(.1, (t - this.last) / 1000);
        if (this.limit === 30 && delta < .031)
            return;
        this.last = t;
        this.acc += delta;
        this.fps = this.fps * .92 + (1 / Math.max(delta, .001)) * .08;
        let count = 0;
        while (!this.paused && this.acc >= 1 / 60 && count++ < 5) {
            this.update(1 / 60);
            this.acc -= 1 / 60;
        }
        this.render(delta);
    };
}
