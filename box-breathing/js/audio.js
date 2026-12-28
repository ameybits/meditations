/**
 * Gentle Tibetan singing-bowl ("tun...") audio cues for breathing step transitions.
 * Uses soft felt-mallet attack and low-pass filtering so transitions feel calm, never alarm-like.
 */
class BreathingAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.7;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  _strikeBowl(freq, startTime, duration = 2.1, peakGain = 0.13) {
    const ctx = this.ensureContext();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(860, startTime);
    filter.connect(this.masterGain);

    const partials = [
      { ratio: 0.5, amp: 0.22, decay: duration * 0.9 },
      { ratio: 1.0, amp: 1.0, decay: duration },
      { ratio: 1.003, amp: 0.16, decay: duration * 0.85 },
      { ratio: 2.0, amp: 0.08, decay: duration * 0.4 }
    ];

    partials.forEach(({ ratio, amp, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, startTime);

      const level = Math.max(0.0001, peakGain * amp);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

      osc.connect(gain).connect(filter);
      osc.start(startTime);
      osc.stop(startTime + decay + 0.08);
    });
  }

  /**
   * Gentle singing-bowl "tun..." cue when transitioning to the next breathing step.
   */
  playStepBell(kind = 'inhale') {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.02;
    const freqMap = {
      inhale: 288,
      hold: 320,
      exhale: 256
    };
    const freq = freqMap[kind] || 288;
    this._strikeBowl(freq, now, 2.0, 0.13);
  }

  /**
   * Deeper lingering closing bell when the session completes.
   */
  playEndBell() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.03;
    this._strikeBowl(256, now, 5.2, 0.18);
    this._strikeBowl(384, now + 0.4, 4.4, 0.06);
  }
}

export const audio = new BreathingAudio();
