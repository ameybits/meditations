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
    this.bgTimers = [];
    this.bgStopFns = [];
    this.noiseBuffer = null;
    this.scheduledTimeouts = new Set();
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

  /**
   * Builds a 1-second silent PCM WAV data URL so mobile browsers keep the
   * audio session and background timers alive when the screen turns off.
   */
  _ensureKeepAliveElement() {
    if (this.keepAliveEl) return this.keepAliveEl;
    const sampleRate = 8000;
    const numSamples = sampleRate; // 1 sec
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM
    view.setUint16(20, 1, true);  // linear PCM
    view.setUint16(22, 1, true);  // mono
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
    } catch (_) {
      // Ignore if denied or unsupported in current state
    }
  }

  startKeepAlive(title = 'Chakra Meditation') {
    this.keepAliveActive = true;
    this.ensureContext();

    const el = this._ensureKeepAliveElement();
    el.play().catch(() => {});

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist: 'Prana Mandala'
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

  _getNoiseBuffer() {
    if (this.noiseBuffer) return this.noiseBuffer;
    const ctx = this.ensureContext();
    const len = ctx.sampleRate * 4; // 4s seamless buffer
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Pink-ish warm noise via Paul Kellet's approximation
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /**
   * Starts the selected soft background soundscape ('tanpura' | 'bansuri' | 'nature' | 'none').
   */
  startBackground(mode, chakra) {
    this.stopBackground();
    if (!mode || mode === 'none' || !chakra) return;

    if (mode === 'tanpura') {
      this._startTanpura(chakra.droneHz);
    } else if (mode === 'bansuri') {
      this._startBansuri(chakra.droneHz);
    } else if (mode === 'nature') {
      this._startNature(chakra);
    }
  }

  stopBackground() {
    this.bgTimers.forEach((id) => {
      clearTimeout(id);
      clearInterval(id);
    });
    this.bgTimers = [];
    this.bgStopFns.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    this.bgStopFns = [];
  }

  /**
   * Synthesizes a gentle 4-string Indian Tanpura drone (Pa - Sa' - Sa' - Sa_low).
   */
  _startTanpura(baseHz) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.11, now + 1.5);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    bus.connect(filter).connect(this.masterGain);

    // Subtle warm bed underneath the plucked strings
    const bed = ctx.createOscillator();
    bed.type = 'sine';
    bed.frequency.setValueAtTime(baseHz * 0.5, now);
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.22;
    bed.connect(bedGain).connect(bus);
    bed.start(now);

    const pluckString = (freq, delay = 0) => {
      const t = ctx.currentTime + delay;
      const partials = [
        { ratio: 1.0, amp: 0.65, type: 'triangle', decay: 3.6 },
        { ratio: 2.0, amp: 0.28, type: 'sine', decay: 2.8 },
        { ratio: 3.0, amp: 0.12, type: 'sine', decay: 2.1 },
        { ratio: 4.01, amp: 0.05, type: 'sine', decay: 1.6 } // jawari shimmer
      ];
      partials.forEach(({ ratio, amp, type, decay }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * ratio, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp * 0.36, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(g).connect(bus);
        osc.start(t);
        osc.stop(t + decay + 0.1);
      });
    };

    const strings = [baseHz * 0.75, baseHz, baseHz * 1.002, baseHz * 0.5]; // Pa, Sa, Sa, Sa_low
    let step = 0;
    pluckString(strings[0], 0.05);
    const timer = setInterval(() => {
      step = (step + 1) % strings.length;
      pluckString(strings[step], 0.02);
    }, 1350);

    this.bgTimers.push(timer);
    this.bgStopFns.push(() => {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      bed.stop(t + 0.9);
    });
  }

  /**
   * Synthesizes slow, breathy, meditative Bansuri (bamboo flute) phrases.
   */
  _startBansuri(baseHz) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.14, now + 1.2);
    bus.connect(this.masterGain);

    // Pentatonic rag scale ratios: Sa, Ga, Pa, Dha, Sa'
    const scale = [1.0, 1.25, 1.5, 1.667, 2.0, 1.5, 1.25];
    let idx = 0;
    let active = true;

    const playNote = () => {
      if (!active) return;
      const t = ctx.currentTime + 0.05;
      const freq = baseHz * scale[idx % scale.length];
      idx += 1;
      const dur = 4.2;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.97, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.35); // gentle meend glide

      // Gentle vibrato
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 4.2;
      lfoGain.gain.value = freq * 0.006;
      lfo.connect(lfoGain).connect(osc.frequency);

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(0.32, t + 0.65);
      noteGain.gain.setValueAtTime(0.28, t + dur - 1.2);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      // Soft airy flute breath
      const breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this._getNoiseBuffer();
      breathSrc.loop = true;
      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.value = freq * 2.0;
      breathFilter.Q.value = 3.5;
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.0001, t);
      breathGain.gain.linearRampToValueAtTime(0.04, t + 0.5);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(noteGain).connect(bus);
      breathSrc.connect(breathFilter).connect(breathGain).connect(bus);

      osc.start(t);
      lfo.start(t);
      breathSrc.start(t);
      osc.stop(t + dur + 0.1);
      lfo.stop(t + dur + 0.1);
      breathSrc.stop(t + dur + 0.1);

      const nextDelay = 5400 + Math.random() * 1600;
      this.bgTimers.push(setTimeout(playNote, nextDelay));
    };

    this.bgTimers.push(setTimeout(playNote, 400));
    this.bgStopFns.push(() => {
      active = false;
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    });
  }

  /**
   * Synthesizes an elemental natural soundscape matched to each chakra's element.
   */
  _startNature(chakra) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.32, now + 2.0);
    bus.connect(this.masterGain);

    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer();
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    // Tune filter & gentle breathing LFO by chakra element
    switch (chakra.element) {
      case 'Earth': // Soft forest rain & leaves
        filter.type = 'lowpass';
        filter.frequency.value = 520;
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 120;
        break;
      case 'Water': // Flowing stream / calm waves
        filter.type = 'bandpass';
        filter.frequency.value = 460;
        filter.Q.value = 0.9;
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 180;
        break;
      case 'Fire': // Warm hearth / gentle breeze over embers
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        lfo.frequency.value = 0.18;
        lfoGain.gain.value = 90;
        break;
      case 'Air': // Soft meadow wind
        filter.type = 'bandpass';
        filter.frequency.value = 640;
        filter.Q.value = 1.4;
        lfo.frequency.value = 0.1;
        lfoGain.gain.value = 220;
        break;
      default: // Ether / Light / Pure Consciousness: breath-paced surf/mist
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        lfo.frequency.value = 0.125; // 8-sec breath cycle
        lfoGain.gain.value = 160;
        break;
    }

    lfo.connect(lfoGain).connect(filter.frequency);
    src.connect(filter).connect(bus);

    src.start(now);
    lfo.start(now);

    this.bgStopFns.push(() => {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      src.stop(t + 1.0);
      lfo.stop(t + 1.0);
    });
  }
}

export const audio = new MeditationAudio();
