/**
 * Subtle Web Audio tactile synthesizer for SILICON ZERO
 */

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.05, type = 'triangle', gainVal = 0.05, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  tick() {
    this.tone(520, 0.025, 'triangle', 0.03);
  }

  click() {
    this.tone(760, 0.02, 'sine', 0.035);
  }

  error() {
    this.tone(180, 0.14, 'sawtooth', 0.045);
  }

  success() {
    this.tone(523.25, 0.12, 'triangle', 0.06, 0);
    this.tone(659.25, 0.12, 'triangle', 0.06, 0.08);
    this.tone(783.99, 0.16, 'triangle', 0.06, 0.16);
    this.tone(1046.5, 0.25, 'triangle', 0.07, 0.24);
  }
}

export const sound = new SoundEngine();
