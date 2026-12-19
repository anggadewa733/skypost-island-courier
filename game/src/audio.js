// WebAudio cockpit: engine hum that follows throttle, chimes, thuds. No files.
export class CockpitAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; this.engineGain = null; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();
  }
  setEngine(throttle, speedKt, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(52 + throttle * 74 + speedKt * 0.22, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted || !flying ? 0 : 0.028 + throttle * 0.035, t, 0.1);
  }
  tone(freq, dur = 0.16, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  ring(perfect) { this.tone(perfect ? 1180 : 880, 0.22, 'sine', 0.14); setTimeout(() => this.tone(perfect ? 1560 : 1174, 0.26, 'sine', 0.12), 70); }
  star() { this.tone(1320, 0.12, 'triangle', 0.1, 1760); }
  fuel() { this.tone(520, 0.18, 'triangle', 0.12, 780); }
  cargo() { this.tone(392, 0.3, 'triangle', 0.14, 587); }
  thud() { this.tone(96, 0.32, 'square', 0.16, 48); }
  alarm() { this.tone(740, 0.14, 'square', 0.06); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.13), i * 130)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
