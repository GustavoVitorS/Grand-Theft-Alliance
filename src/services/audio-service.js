/** Procedural audio, ambient music and rain; independent of game state. */
export class Audio {

    constructor() {
        this.ctx = null;
        this.volume = .65;
        this.master = null;
        this.effectsGain = null;
        this.musicEnabled = true;
        this.musicTimer = null;
        this.musicGain = null;
        this.musicStep = 0;
        this.active = false;
    }

    async start() {
        try {
            this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
            this.createMixer();
            await this.ctx.resume();
            this.active = this.ctx.state === 'running';
            return this.active;
        }
        catch (e) {
            console.warn('Audio unavailable', e);
            return false;
        }
    }

    /** Shared output bus: perceptual volume, separate effects and music, peak control. */
    createMixer() {
        if (this.master)
            return;
        const ctx = this.ctx;
        this.master = ctx.createGain();
        this.effectsGain = ctx.createGain();
        this.effectsGain.gain.value = 1.15;
        this.effectsGain.connect(this.master);
        if (ctx.createDynamicsCompressor) {
            this.compressor = ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -14;
            this.compressor.knee.value = 18;
            this.compressor.ratio.value = 5;
            this.compressor.attack.value = .003;
            this.compressor.release.value = .18;
            this.master.connect(this.compressor);
            this.compressor.connect(ctx.destination);
        }
        else {
            this.master.connect(ctx.destination);
        }
        this.master.gain.value = this.outputLevel();
    }

    outputLevel() {
        return 1.6 * Math.sqrt(this.volume);
    }

    setVolume(v) {
        const value = Number(v);
        this.volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .65;
        if (this.master && this.ctx)
            this.master.gain.setTargetAtTime(this.outputLevel(), this.ctx.currentTime, .035);
    }

    tone(freq = 330, duration = .07, type = 'triangle', vol = .16) {
        if (!this.ctx || this.ctx.state !== 'running' || !this.volume)
            return;
        this.createMixer();
        this.note(freq, duration, type, vol, this.effectsGain, this.ctx.currentTime);
    }

    note(freq, duration, type, level, output, t) {
        if (!this.ctx || level <= 0)
            return;
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(.0002, level), t + Math.min(.012, duration * .35));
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
        this.createMixer();
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = .85;
        this.musicGain.connect(this.master);
        this.musicStep = 0;
        // Original slow minor-key ambient score; no external recordings.
        const chords = mode === 'game' ? [[55, 82.41, 110, 130.81], [65.41, 98, 130.81, 164.81], [49, 73.42, 98, 146.83], [43.65, 65.41, 110, 130.81]] : [[55, 82.41, 130.81, 164.81], [43.65, 65.41, 110, 130.81], [65.41, 98, 130.81, 196], [49, 73.42, 123.47, 146.83]];
        const tick = () => {
            if (!this.ctx || this.ctx.state !== 'running' || document.hidden)
                return;
            const t = this.ctx.currentTime + .025;
            const ch = chords[Math.floor(this.musicStep / 4) % chords.length];
            const step = this.musicStep++ % 4;
            this.note(ch[step] * 4, .85, 'sine', .15, this.musicGain, t);
            if (step === 0) {
                this.note(ch[0] * 2, 2.2, 'triangle', .13, this.musicGain, t);
                this.note(ch[2], 2.1, 'sine', .09, this.musicGain, t + .08);
            }
        };
        tick();
        this.musicTimer = setInterval(tick, mode === 'game' ? 390 : 570);
    }

    setRain(on) {
        const changed = this.raining !== !!on || !this.rainGain;
        this.raining = !!on;
        if (!this.ctx || this.ctx.state !== 'running' || !this.ctx.createBuffer)
            return;
        if (!this.rainGain && !on)
            return;
        if (!this.rainGain) {
            this.createMixer();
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
            this.rainGain.connect(this.master);
            source.start();
        }
        if (changed)
            this.rainGain.gain.setTargetAtTime(on ? .13 : 0, this.ctx.currentTime, .3);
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
