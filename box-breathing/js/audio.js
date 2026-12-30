/**
 * Gentle Tibetan singing-bowl ("tun...") audio cues for breathing step transitions.
 * Uses soft felt-mallet attack and low-pass filtering so transitions feel calm, never alarm-like.
 */
class BreathingAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.7;
    this.keepAliveEl = null;
    this.keepAliveUrl = null;
    this.wakeLock = null;
    this.keepAliveActive = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _ensureKeepAliveElement() {
    if (this.keepAliveEl) return this.keepAliveEl;
    const sampleRate = 8000;
    const numSamples = sampleRate;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const blob = new Blob([buffer], { type: 'audio/wav' });
    this.keepAliveUrl = URL.createObjectURL(blob);
    const el = document.createElement('audio');
    el.src = this.keepAliveUrl;
    el.loop = true;
    el.setAttribute('playsinline', '');
    el.volume = 0.01;
    this.keepAliveEl = el;
    return el;
  }

  async _acquireWakeLock() {
    if (!this.keepAliveActive || !('wakeLock' in navigator)) return;
    try {
      if (!this.wakeLock || this.wakeLock.released) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (_) {}
  }

  startKeepAlive(title = 'Box Breathing') {
    this.keepAliveActive = true;
    this.ensureContext();

    const el = this._ensureKeepAliveElement();
    el.play().catch(() => {});

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist: 'Prana Box'
        });
      } catch (_) {}
    }

    this._acquireWakeLock();
  }

  stopKeepAlive() {
    this.keepAliveActive = false;
    if (this.keepAliveEl) {
      try {
        this.keepAliveEl.pause();
        this.keepAliveEl.currentTime = 0;
      } catch (_) {}
    }
    if (this.wakeLock) {
      try {
        this.wakeLock.release();
      } catch (_) {}
      this.wakeLock = null;
    }
  }

  handleVisibilityChange() {
    if (document.visibilityState === 'visible' && this.keepAliveActive) {
      this.ensureContext();
      if (this.keepAliveEl && this.keepAliveEl.paused) {
        this.keepAliveEl.play().catch(() => {});
      }
      this._acquireWakeLock();
    }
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
