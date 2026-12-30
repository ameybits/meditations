import { CHAKRAS } from './chakras.js?v=2';
import { audio } from './audio.js?v=2';
import { createChakraSVG, createIntroSVG, createSilenceSVG } from './visuals.js?v=2';

const SOUND_MODES = [
  { id: 'tanpura', label: 'Tanpura' },
  { id: 'bansuri', label: 'Bansuri' },
  { id: 'nature', label: 'Natural' },
  { id: 'none', label: 'Nothing' }
];

const state = {
  mode: 'full', // 'full' | 'single'
  chakraMinutes: Object.fromEntries(CHAKRAS.map((c) => [c.id, c.defaultMinutes])),
  silenceMinutes: 5,
  singleChakraId: CHAKRAS[0].id,
  singleMinutes: 5,
  includeIntro: true,
  introSeconds: 45,
  ambientSound: 'tanpura', // 'tanpura' | 'bansuri' | 'nature' | 'none'

  // Active session state
  phases: [],
  phaseIndex: 0,
  phaseRemainingMs: 0,
  phaseLastTick: 0,
  isPaused: false,
  timerId: null,
  sessionStartTotalMs: 0
};

// DOM refs
const els = {
  viewSetup: document.getElementById('view-setup'),
  viewSession: document.getElementById('view-session'),
  viewComplete: document.getElementById('view-complete'),

  btnTestBell: document.getElementById('btn-test-bell'),
  masterVolume: document.getElementById('master-volume'),

  btnToggleGuide: document.getElementById('btn-toggle-guide'),
  introGuideBody: document.getElementById('intro-guide-body'),
  includeIntroToggle: document.getElementById('include-intro-toggle'),
  introDurationWrap: document.getElementById('intro-duration-wrap'),
  introSeconds: document.getElementById('intro-seconds'),

  tabFull: document.getElementById('tab-full'),
  tabSingle: document.getElementById('tab-single'),
  panelFull: document.getElementById('panel-full'),
  panelSingle: document.getElementById('panel-single'),

  chakraList: document.getElementById('chakra-list'),
  silenceMinutes: document.getElementById('silence-minutes'),

  singleGrid: document.getElementById('single-chakra-grid'),
  singleMinutes: document.getElementById('single-minutes'),
  singlePreview: document.getElementById('single-preview-card'),

  ambientSound: document.getElementById('ambient-sound'),
  totalDurationLabel: document.getElementById('total-duration-label'),
  btnStart: document.getElementById('btn-start'),

  phaseRail: document.getElementById('phase-rail'),
  phaseBadge: document.getElementById('phase-badge'),
  overallRemaining: document.getElementById('overall-remaining'),
  mandalaStage: document.getElementById('mandala-stage'),
  activeSubtitle: document.getElementById('active-subtitle'),
  activeTitle: document.getElementById('active-title'),
  mantraBox: document.getElementById('mantra-box'),
  mantraDevanagari: document.getElementById('mantra-devanagari'),
  mantraLatin: document.getElementById('mantra-latin'),
  breathCue: document.getElementById('breath-cue'),
  phaseGuidance: document.getElementById('phase-guidance'),
  phaseCountdown: document.getElementById('phase-countdown'),

  btnPause: document.getElementById('btn-pause'),
  btnSkip: document.getElementById('btn-skip'),
  btnCycleSoundLive: document.getElementById('btn-cycle-sound-live'),
  btnEnd: document.getElementById('btn-end'),

  completeStats: document.getElementById('complete-stats'),
  btnRepeat: document.getElementById('btn-repeat'),
  btnBackSetup: document.getElementById('btn-back-setup')
};

function clampMinutes(val, min = 0, max = 90) {
  const num = Number(val);
  if (Number.isNaN(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num * 2) / 2));
}

function formatTime(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatHumanDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.round(totalSeconds % 60);
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

function setAmbientTheme(color = '#9c7cf4', glow = 'rgba(156, 124, 244, 0.35)') {
  document.documentElement.style.setProperty('--accent-color', color);
  document.documentElement.style.setProperty('--accent-glow', glow);
}

function showView(name) {
  els.viewSetup.classList.toggle('hidden', name !== 'setup');
  els.viewSession.classList.toggle('hidden', name !== 'session');
  els.viewComplete.classList.toggle('hidden', name !== 'complete');
}

/* ---------- SETUP RENDERING ---------- */

function renderChakraRows() {
  els.chakraList.innerHTML = CHAKRAS.map((c) => {
    const mins = state.chakraMinutes[c.id];
    return `
      <div class="chakra-row" style="--row-glow: ${c.glow}">
        <div class="chakra-meta">
          <div class="chakra-swatch" style="background:${c.color}">${c.mantraDevanagari}</div>
          <div>
            <div class="chakra-name-line">
              <strong>${c.order}. ${c.sanskrit}</strong>
              <span class="chakra-sanskrit">(${c.name})</span>
            </div>
            <div class="chakra-subline">
              ${c.petalLabel} • Beej Mantra: <strong>${c.mantraLatin}</strong> • ${c.location}
            </div>
          </div>
        </div>
        <div class="minute-stepper">
          <button class="btn-step" type="button" data-chakra-step="${c.id}" data-delta="-1" aria-label="Decrease ${c.name} minutes">−</button>
          <input
            type="number"
            min="0"
            max="60"
            step="0.5"
            value="${mins}"
            data-chakra-input="${c.id}"
            aria-label="${c.name} minutes"
          />
          <span class="unit">min</span>
          <button class="btn-step" type="button" data-chakra-step="${c.id}" data-delta="1" aria-label="Increase ${c.name} minutes">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderSingleChakraGrid() {
  els.singleGrid.innerHTML = CHAKRAS.map((c) => {
    const selected = c.id === state.singleChakraId;
    return `
      <button
        type="button"
        class="single-card ${selected ? 'selected' : ''}"
        style="--card-color: ${c.color}; --card-glow: ${c.glow}"
        data-select-single="${c.id}"
      >
        <span class="single-dot" style="background:${c.color}">${c.mantraDevanagari}</span>
        <span class="single-card-name">${c.sanskrit}</span>
        <span class="single-card-mantra">${c.mantraLatin} • ${c.petals}p</span>
      </button>
    `;
  }).join('');

  const chosen = CHAKRAS.find((c) => c.id === state.singleChakraId) || CHAKRAS[0];
  els.singlePreview.innerHTML = `
    <div class="single-preview-svg">${createChakraSVG(chosen, { showMantraGlyph: true })}</div>
    <div class="single-preview-info">
      <h3>${chosen.sanskrit} — ${chosen.name}</h3>
      <p><strong>${chosen.petalLabel}</strong> • Beej Mantra: <strong>${chosen.mantraLatin} (${chosen.mantraDevanagari})</strong></p>
      <p>${chosen.location} • Element: ${chosen.element}</p>
      <p>${chosen.guidance}</p>
    </div>
  `;

  if (state.mode === 'single') {
    setAmbientTheme(chosen.color, chosen.glow);
  }
}

function updateTotalSummary() {
  let totalSec = state.includeIntro ? state.introSeconds : 0;

  if (state.mode === 'full') {
    for (const c of CHAKRAS) {
      totalSec += (state.chakraMinutes[c.id] || 0) * 60;
    }
    totalSec += (state.silenceMinutes || 0) * 60;
  } else {
    totalSec += (state.singleMinutes || 0) * 60;
  }

  els.totalDurationLabel.textContent = formatHumanDuration(totalSec);
  els.btnStart.disabled = totalSec <= 0;
}

function setMode(mode) {
  state.mode = mode;
  const isFull = mode === 'full';
  els.tabFull.classList.toggle('active', isFull);
  els.tabFull.setAttribute('aria-selected', String(isFull));
  els.tabSingle.classList.toggle('active', !isFull);
  els.tabSingle.setAttribute('aria-selected', String(!isFull));

  els.panelFull.classList.toggle('hidden', !isFull);
  els.panelSingle.classList.toggle('hidden', isFull);

  if (isFull) {
    setAmbientTheme('#9c7cf4', 'rgba(156, 124, 244, 0.35)');
  } else {
    const chosen = CHAKRAS.find((c) => c.id === state.singleChakraId) || CHAKRAS[0];
    setAmbientTheme(chosen.color, chosen.glow);
  }

  updateTotalSummary();
}

/* ---------- MEDITATION QUEUE & SESSION ENGINE ---------- */

function buildSessionPhases() {
  const phases = [];

  if (state.includeIntro && state.introSeconds > 0) {
    phases.push({
      type: 'intro',
      title: 'Gentle Introduction',
      subtitle: 'Posture • Breath • Intention',
      durationMs: state.introSeconds * 1000,
      color: '#9c7cf4',
      glow: 'rgba(156, 124, 244, 0.35)',
      guidance: 'Sit comfortably with your spine tall and shoulders relaxed. Take slow, deep breaths and let the day soften.'
    });
  }

  if (state.mode === 'full') {
    for (const c of CHAKRAS) {
      const mins = state.chakraMinutes[c.id] || 0;
      if (mins > 0) {
        phases.push({
          type: 'chakra',
          chakra: c,
          title: `${c.sanskrit} — ${c.name}`,
          subtitle: `${c.location} • ${c.element} • ${c.petalLabel}`,
          durationMs: Math.round(mins * 60 * 1000),
          color: c.color,
          glow: c.glow,
          guidance: c.guidance
        });
      }
    }

    if (state.silenceMinutes > 0) {
      phases.push({
        type: 'silence',
        title: 'Silence Meditation',
        subtitle: 'Pure Stillness • Effortless Awareness',
        durationMs: Math.round(state.silenceMinutes * 60 * 1000),
        color: '#b0bec5',
        glow: 'rgba(200, 210, 235, 0.25)',
        guidance: 'Release all chanting and effort. Simply rest in quiet presence until the gentle closing bell.'
      });
    }
  } else {
    const chosen = CHAKRAS.find((c) => c.id === state.singleChakraId) || CHAKRAS[0];
    if (state.singleMinutes > 0) {
      phases.push({
        type: 'chakra',
        chakra: chosen,
        title: `${chosen.sanskrit} — ${chosen.name}`,
        subtitle: `${chosen.location} • ${chosen.element} • ${chosen.petalLabel}`,
        durationMs: Math.round(state.singleMinutes * 60 * 1000),
        color: chosen.color,
        glow: chosen.glow,
        guidance: chosen.guidance
      });
    }
  }

  return phases;
}

function renderPhaseRail() {
  els.phaseRail.innerHTML = state.phases
    .map((p, idx) => {
      let cls = 'rail-node';
      if (idx < state.phaseIndex) cls += ' done';
      else if (idx === state.phaseIndex) cls += ' active';
      return `<div class="${cls}" style="--node-color:${p.color}" title="${p.title}"></div>`;
    })
    .join('');
}

function updateBreathCue(phase, elapsedMs) {
  const cycle = Math.floor(elapsedMs / 4000) % 2;
  if (phase.type === 'chakra') {
    els.breathCue.textContent =
      cycle === 0
        ? 'Inhale gently into this center…'
        : `Exhale & chant "${phase.chakra.mantraLatin}" (${phase.chakra.pronunciation})`;
  } else if (phase.type === 'intro') {
    els.breathCue.textContent =
      cycle === 0 ? 'Inhale deeply through the nose…' : 'Exhale slowly, softening your shoulders…';
  } else {
    els.breathCue.textContent =
      cycle === 0 ? 'Rest quietly in stillness…' : 'Let thoughts pass like clouds in a clear sky…';
  }
}

function enterPhase(index, { ringBell = false } = {}) {
  state.phaseIndex = index;
  const phase = state.phases[index];
  state.phaseRemainingMs = phase.durationMs;
  state.phaseLastTick = Date.now();

  setAmbientTheme(phase.color, phase.glow);
  renderPhaseRail();

  els.activeSubtitle.textContent = phase.subtitle;
  els.activeTitle.textContent = phase.title;
  els.phaseGuidance.textContent = phase.guidance;

  if (phase.type === 'intro') {
    els.phaseBadge.textContent = 'Gentle Intro';
    els.mandalaStage.innerHTML = createIntroSVG();
    els.mantraBox.classList.add('hidden');
    audio.stopBackground();
  } else if (phase.type === 'chakra') {
    const c = phase.chakra;
    els.phaseBadge.textContent = `${c.petalLabel}`;
    els.mandalaStage.innerHTML = createChakraSVG(c, { showMantraGlyph: true });
    els.mantraBox.classList.remove('hidden');
    els.mantraDevanagari.textContent = c.mantraDevanagari;
    els.mantraLatin.textContent = c.mantraLatin;

    if (ringBell) {
      audio.playTransitionBell();
    }
    audio.startBackground(state.ambientSound, c);
  } else if (phase.type === 'silence') {
    els.phaseBadge.textContent = 'Silence';
    els.mandalaStage.innerHTML = createSilenceSVG();
    els.mantraBox.classList.add('hidden');
    audio.stopBackground();
    if (ringBell) {
      audio.playTransitionBell();
    }
  }

  updateBreathCue(phase, 0);
  updateTimerUI();
}

function getRemainingOverallMs() {
  let sum = state.phaseRemainingMs;
  for (let i = state.phaseIndex + 1; i < state.phases.length; i++) {
    sum += state.phases[i].durationMs;
  }
  return sum;
}

function updateTimerUI() {
  const phase = state.phases[state.phaseIndex];
  if (!phase) return;

  els.phaseCountdown.textContent = formatTime(state.phaseRemainingMs);
  els.overallRemaining.textContent = `Total remaining: ${formatTime(getRemainingOverallMs())}`;

  const elapsed = phase.durationMs - state.phaseRemainingMs;
  updateBreathCue(phase, elapsed);
}

function completeSession() {
  clearInterval(state.timerId);
  state.timerId = null;
  audio.stopBackground();

  if (state.mode === 'single') {
    // Same gentle singing-bowl chime while ending single chakra meditation
    audio.playTransitionBell();
  } else {
    // Gentle lingering closing bell after chakras and silence meditation
    audio.playEndBell();
  }

  // Keep audio session alive briefly so the closing bell finishes ringing on mobile
  setTimeout(() => {
    if (!state.timerId) audio.stopKeepAlive();
  }, 6500);

  const chakraCount = state.phases.filter((p) => p.type === 'chakra').length;
  const silencePhase = state.phases.find((p) => p.type === 'silence');
  const totalSec = Math.round(state.sessionStartTotalMs / 1000);

  els.completeStats.innerHTML = `
    <div class="stat-box">
      <span class="stat-val">${formatHumanDuration(totalSec)}</span>
      <span class="stat-label">Total Practice</span>
    </div>
    <div class="stat-box">
      <span class="stat-val">${chakraCount}</span>
      <span class="stat-label">${chakraCount === 1 ? 'Chakra Focused' : 'Chakras Balanced'}</span>
    </div>
    <div class="stat-box">
      <span class="stat-val">${silencePhase ? `${state.silenceMinutes} min` : '—'}</span>
      <span class="stat-label">Silence Meditation</span>
    </div>
  `;

  setAmbientTheme('#9c7cf4', 'rgba(156, 124, 244, 0.35)');
  showView('complete');
}

function advancePhase() {
  const nextIdx = state.phaseIndex + 1;
  if (nextIdx >= state.phases.length) {
    completeSession();
    return;
  }
  enterPhase(nextIdx, { ringBell: true });
}

function tick() {
  if (state.isPaused) return;
  const now = Date.now();
  const delta = now - state.phaseLastTick;
  state.phaseLastTick = now;
  state.phaseRemainingMs -= delta;

  if (state.phaseRemainingMs <= 0) {
    advancePhase();
    return;
  }
  updateTimerUI();
}

function updateLiveSoundLabel() {
  const mode = SOUND_MODES.find((m) => m.id === state.ambientSound) || SOUND_MODES[0];
  els.btnCycleSoundLive.textContent = `Sound: ${mode.label}`;
}

function startSession() {
  const phases = buildSessionPhases();
  if (phases.length === 0) return;

  audio.startKeepAlive('Chakra Meditation');
  state.phases = phases;
  state.sessionStartTotalMs = phases.reduce((acc, p) => acc + p.durationMs, 0);
  state.isPaused = false;
  els.viewSession.classList.remove('paused');
  els.btnPause.textContent = 'Pause';
  updateLiveSoundLabel();

  showView('session');

  // Ring starting gentle singing-bowl chime if entering chakra directly without intro,
  // or gently start intro and ring it when the first chakra begins.
  const firstPhase = phases[0];
  enterPhase(0, { ringBell: firstPhase.type === 'chakra' });

  clearInterval(state.timerId);
  state.timerId = setInterval(tick, 200);
}

function stopSessionToSetup() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.isPaused = false;
  audio.stopBackground();
  audio.stopKeepAlive();
  setMode(state.mode);
  showView('setup');
}

/* ---------- EVENT WIRING ---------- */

function wireEvents() {
  els.btnTestBell.addEventListener('click', () => {
    audio.ensureContext();
    audio.playTransitionBell();
  });

  els.masterVolume.addEventListener('input', (e) => {
    audio.setVolume(e.target.value);
  });

  els.btnToggleGuide.addEventListener('click', () => {
    const isHidden = els.introGuideBody.classList.toggle('hidden');
    els.btnToggleGuide.textContent = isHidden ? 'Show Guide' : 'Hide Guide';
    els.btnToggleGuide.setAttribute('aria-expanded', String(!isHidden));
  });

  els.includeIntroToggle.addEventListener('change', (e) => {
    state.includeIntro = e.target.checked;
    els.introDurationWrap.classList.toggle('hidden', !state.includeIntro);
    updateTotalSummary();
  });

  els.introSeconds.addEventListener('change', (e) => {
    state.introSeconds = Number(e.target.value);
    updateTotalSummary();
  });

  els.tabFull.addEventListener('click', () => setMode('full'));
  els.tabSingle.addEventListener('click', () => setMode('single'));

  // Presets for full chakra sequence
  document.querySelectorAll('[data-preset-min]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.presetMin);
      for (const c of CHAKRAS) {
        state.chakraMinutes[c.id] = val;
      }
      renderChakraRows();
      updateTotalSummary();
    });
  });

  // Delegated chakra row steppers and direct inputs
  els.chakraList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-chakra-step]');
    if (!btn) return;
    const id = btn.dataset.chakraStep;
    const delta = Number(btn.dataset.delta);
    state.chakraMinutes[id] = clampMinutes((state.chakraMinutes[id] || 0) + delta, 0, 60);
    const input = els.chakraList.querySelector(`[data-chakra-input="${id}"]`);
    if (input) input.value = state.chakraMinutes[id];
    updateTotalSummary();
  });

  els.chakraList.addEventListener('input', (e) => {
    const input = e.target.closest('[data-chakra-input]');
    if (!input) return;
    const id = input.dataset.chakraInput;
    state.chakraMinutes[id] = clampMinutes(input.value, 0, 60);
    updateTotalSummary();
  });

  // Silence steppers & input
  document.querySelectorAll('[data-silence-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.silenceDelta);
      state.silenceMinutes = clampMinutes(state.silenceMinutes + delta, 0, 60);
      els.silenceMinutes.value = state.silenceMinutes;
      updateTotalSummary();
    });
  });

  els.silenceMinutes.addEventListener('input', (e) => {
    state.silenceMinutes = clampMinutes(e.target.value, 0, 60);
    updateTotalSummary();
  });

  // Single chakra selector
  els.singleGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-select-single]');
    if (!card) return;
    state.singleChakraId = card.dataset.selectSingle;
    renderSingleChakraGrid();
  });

  document.querySelectorAll('[data-single-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.singleDelta);
      state.singleMinutes = clampMinutes(state.singleMinutes + delta, 0.5, 90);
      els.singleMinutes.value = state.singleMinutes;
      updateTotalSummary();
    });
  });

  els.singleMinutes.addEventListener('input', (e) => {
    state.singleMinutes = clampMinutes(e.target.value, 0.5, 90);
    updateTotalSummary();
  });

  els.ambientSound.addEventListener('change', (e) => {
    state.ambientSound = e.target.value;
  });

  els.btnStart.addEventListener('click', startSession);

  els.btnPause.addEventListener('click', () => {
    state.isPaused = !state.isPaused;
    els.viewSession.classList.toggle('paused', state.isPaused);
    els.btnPause.textContent = state.isPaused ? 'Resume' : 'Pause';

    if (state.isPaused) {
      audio.stopBackground();
      audio.stopKeepAlive();
    } else {
      state.phaseLastTick = Date.now();
      audio.startKeepAlive('Chakra Meditation');
      const phase = state.phases[state.phaseIndex];
      if (phase && phase.type === 'chakra') {
        audio.startBackground(state.ambientSound, phase.chakra);
      }
    }
  });

  els.btnSkip.addEventListener('click', () => {
    state.isPaused = false;
    els.viewSession.classList.remove('paused');
    els.btnPause.textContent = 'Pause';
    advancePhase();
  });

  els.btnCycleSoundLive.addEventListener('click', () => {
    const idx = SOUND_MODES.findIndex((m) => m.id === state.ambientSound);
    const next = SOUND_MODES[(idx + 1) % SOUND_MODES.length];
    state.ambientSound = next.id;
    els.ambientSound.value = next.id;
    updateLiveSoundLabel();

    const phase = state.phases[state.phaseIndex];
    if (phase && phase.type === 'chakra' && !state.isPaused) {
      audio.startBackground(state.ambientSound, phase.chakra);
    } else {
      audio.stopBackground();
    }
  });

  els.btnEnd.addEventListener('click', stopSessionToSetup);
  els.btnRepeat.addEventListener('click', startSession);
  els.btnBackSetup.addEventListener('click', stopSessionToSetup);

  document.addEventListener('visibilitychange', () => {
    audio.handleVisibilityChange();
    if (state.timerId && !state.isPaused) {
      tick();
    }
  });
}

// Init
renderChakraRows();
renderSingleChakraGrid();
wireEvents();
updateTotalSummary();
