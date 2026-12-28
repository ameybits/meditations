/**
 * Web Audio API synthesizer for gentle Tibetan singing bowl ("tun...") bells
 * and optional subtle harmonic chakra drone.
 */
class MeditationAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.75;
    this.droneNodes = null;
    this.scheduledTimeouts = new Set();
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

  /**
   * Synthesizes a single warm, felt-mallet Tibetan singing bowl tone ("tuuun...").
   */
  _strikeBowl(freq, startTime, duration = 4.6, peakGain = 0.18) {
    const ctx = this.ensureContext();

    const bowlFilter = ctx.createBiquadFilter();
    bowlFilter.type = 'lowpass';
    bowlFilter.frequency.setValueAtTime(920, startTime);
    bowlFilter.connect(this.masterGain);

    // Warm fundamental + deep sub-octave + subtle natural shimmer beat
    const partials = [
      { ratio: 0.5, amp: 0.26, decay: duration * 0.92 },
      { ratio: 1.0, amp: 1.0, decay: duration },
      { ratio: 1.003, amp: 0.18, decay: duration * 0.88 },
      { ratio: 2.0, amp: 0.11, decay: duration * 0.45 }
    ];

    partials.forEach(({ ratio, amp, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, startTime);

      const level = Math.max(0.0001, peakGain * amp);
      gain.gain.setValueAtTime(0.0001, startTime);
      // Soft cushioned felt-mallet attack so it never sounds sharp or alarm-like
      gain.gain.linearRampToValueAtTime(level, startTime + 0.075);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

      osc.connect(gain);
      gain.connect(bowlFilter);

      osc.start(startTime);
      osc.stop(startTime + decay + 0.1);
    });
  }

  /**
   * Rings a single gentle, unhurried singing bowl chime ("tuuun...").
   */
  playTransitionBell() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.03;
    this._strikeBowl(288, now, 4.6, 0.18);
  }

  /**
   * Gentle lingering closing singing bowl after silence meditation / session end.
   */
  playEndBell() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.04;
    this._strikeBowl(256, now, 6.2, 0.20);
    this._strikeBowl(384, now + 0.45, 5.2, 0.07);
  }

  /**
   * Soft continuous harmonic undertone aligned to the current chakra frequency.
   */
  startDrone(baseHz) {
    this.stopDrone();
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.linearRampToValueAtTime(0.065, now + 2.0);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);

    droneGain.connect(filter);
    filter.connect(this.masterGain);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseHz * 0.5, now); // deep warm octave below

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseHz, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(baseHz * 1.5, now); // gentle fifth

    const g1 = ctx.createGain();
    g1.gain.value = 0.55;
    const g2 = ctx.createGain();
    g2.gain.value = 0.32;
    const g3 = ctx.createGain();
    g3.gain.value = 0.08;

    osc1.connect(g1).connect(droneGain);
    osc2.connect(g2).connect(droneGain);
    osc3.connect(g3).connect(droneGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    this.droneNodes = { oscs: [osc1, osc2, osc3], droneGain };
  }

  stopDrone() {
    if (!this.droneNodes || !this.ctx) return;
    const { oscs, droneGain } = this.droneNodes;
    const now = this.ctx.currentTime;
    try {
      droneGain.gain.cancelScheduledValues(now);
      droneGain.gain.setValueAtTime(Math.max(0.0001, droneGain.gain.value), now);
      droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      oscs.forEach((osc) => osc.stop(now + 1.0));
    } catch (_) {
      // Ignore if already stopped
    }
    this.droneNodes = null;
  }
}

export const audio = new MeditationAudio();
