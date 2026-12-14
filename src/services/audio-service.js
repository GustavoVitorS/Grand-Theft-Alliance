/** Procedural audio, ambient music and rain; independent of game state. */
export class Audio {

    constructor() {
        this.ctx = null;
        this.volume = .35;
        this.musicEnabled = true;
        this.musicTimer = null;
        this.musicGain = null;
        this.musicStep = 0;
        this.active = false;
    }

    async start() {
        try {
            this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
            await this.ctx.resume();
            this.active = this.ctx.state === 'running';
            return this.active;
        }
        catch (e) {
            console.warn('Audio unavailable', e);
            return false;
        }
    }

    setVolume(v) {
        this.volume = Number(v);
        if (this.musicGain && this.ctx)
            this.musicGain.gain.setTargetAtTime(this.volume * .55, this.ctx.currentTime, .06);
        if (this.rainGain && this.ctx)
            this.rainGain.gain.setTargetAtTime(this.raining ? this.volume * .24 : 0, this.ctx.currentTime, .2);
    }

    tone(freq = 330, duration = .07, type = 'triangle', vol = .16) {
        if (!this.ctx || this.ctx.state !== 'running' || !this.volume)
            return;
        this.note(freq, duration, type, vol * this.volume, this.ctx.destination, this.ctx.currentTime);
    }

    note(freq, duration, type, level, output, t) {
        if (!this.ctx || level <= 0)
            return;
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(.0002, level), t + .035);
        g.gain.exponentialRampToValueAtTime(.0001, t + duration);
        o.connect(g);
        g.connect(output);
        o.start(t);
        o.stop(t + duration + .02);
        o.onended = () => {
            o.disconnect();
            g.disconnect();
        };
    }

    startGame() {
        this.startMenu('game');
    }

    startMenu(mode = 'menu') {
        if (this.musicMode !== mode && this.musicTimer)
            this.stopMenu();
        this.musicMode = mode;
        if (!this.ctx || this.ctx.state !== 'running' || !this.musicEnabled || this.musicTimer)
            return;
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.volume * .55;
        this.musicGain.connect(this.ctx.destination);
        this.musicStep = 0;
        // Original slow minor-key ambient score; no external recordings.
        const chords = mode === 'game' ? [[55, 82.41, 110, 130.81], [65.41, 98, 130.81, 164.81], [49, 73.42, 98, 146.83], [43.65, 65.41, 110, 130.81]] : [[55, 82.41, 130.81, 164.81], [43.65, 65.41, 110, 130.81], [65.41, 98, 130.81, 196], [49, 73.42, 123.47, 146.83]];
        const tick = () => {
            if (!this.ctx || this.ctx.state !== 'running' || document.hidden)
                return;
            const t = this.ctx.currentTime + .025;
            const ch = chords[Math.floor(this.musicStep / 4) % chords.length];
            const step = this.musicStep++ % 4;
            this.note(ch[step] * 2, .85, 'sine', .15, this.musicGain, t);
            if (step === 0) {
                this.note(ch[0], 2.2, 'triangle', .16, this.musicGain, t);
                this.note(ch[2], 2.1, 'sine', .09, this.musicGain, t + .08);
            }
        };
        tick();
        this.musicTimer = setInterval(tick, mode === 'game' ? 390 : 570);
    }

    setRain(on) {
        this.raining = !!on;
        if (!this.ctx || this.ctx.state !== 'running' || !this.ctx.createBuffer)
            return;
        if (!this.rainGain) {
            const length = this.ctx.sampleRate * 3, buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate), samples = buffer.getChannelData(0);
            let v = 0;
            for (let j = 0; j < length; j++) {
                v = .70 * v + .30 * (Math.random() * 2 - 1);
                samples[j] = v;
            }
            const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 3200;
            source.buffer = buffer;
            source.loop = true;
            this.rainGain = this.ctx.createGain();
            this.rainGain.gain.value = 0;
            source.connect(filter);
            filter.connect(this.rainGain);
            this.rainGain.connect(this.ctx.destination);
            source.start();
        }
        this.rainGain.gain.setTargetAtTime(on ? this.volume * .24 : 0, this.ctx.currentTime, .3);
    }

    stopMenu() {
        if (this.musicTimer !== null) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
        if (this.musicGain && this.ctx) {
            const g = this.musicGain;
            g.gain.setTargetAtTime(.0001, this.ctx.currentTime, .04);
            setTimeout(() => g.disconnect(), 250);
            this.musicGain = null;
        }
    }
}
