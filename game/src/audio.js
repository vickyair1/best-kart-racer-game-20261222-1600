// Synthesised sound: engine hum, countdown, pickup, boost, spin, finish
// jingle and a light marimba loop. No audio files, starts on first input.
export class KartAudio {
  constructor() { this.ctx = null; this.muted = false; this.beat = 0; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.engine = this.ctx.createOscillator(); this.engine.type = 'sawtooth';
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      this.engine.connect(lp).connect(this.engineGain).connect(this.master); this.engine.start();
    } catch { /* sound is optional */ }
  }
  tone(freq, dur = 0.15, type = 'sine', vol = 0.25, slide = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  setEngine(speedRatio, boosting) {
    if (!this.ctx) return;
    this.engine.frequency.value = 55 + speedRatio * 165 + (boosting ? 45 : 0);
    this.engineGain.gain.value = this.muted ? 0 : 0.028 + speedRatio * 0.035;
  }
  count(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.18); }
  pickup() { this.tone(660, 0.1, 'triangle', 0.3); this.tone(990, 0.16, 'triangle', 0.3, 0, 0.07); }
  boost() { this.tone(220, 0.45, 'sawtooth', 0.16, 660); }
  spin() { this.tone(700, 0.5, 'square', 0.14, -520); }
  bump() { this.tone(120, 0.12, 'square', 0.2, -50); }
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.3, 0, i * 0.14)); }
  musicTick(dt, racing) {
    if (!this.ctx || this.muted || !racing) return;
    this.beat -= dt;
    if (this.beat <= 0) {
      this.beat = 0.24;
      const scale = [262, 294, 330, 392, 440, 523, 587, 659];
      const n = scale[(Math.random() * scale.length) | 0];
      this.tone(n, 0.2, 'triangle', 0.05); this.tone(n / 2, 0.24, 'sine', 0.07);
    }
  }
}
