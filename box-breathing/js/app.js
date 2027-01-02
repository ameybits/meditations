import { BREATHING_MODES } from './modes.js?v=4';
import { audio } from './audio.js?v=4';
import { renderBoxVisual, renderNostrilVisual, renderBufferVisual } from './visuals.js?v=4';

const BUFFER_DURATION_MS = 60 * 1000;

const state = {
  modeId: BREATHING_MODES[0].id,
  stepSeconds: 4, // 3 to 10 sec (inhale & hold)
  exhaleRatio: 1, // 1 | 1.5 | 2
  sessionMinutes: 5, // 0 = unlimited
  bufferEnabled: true,
  bellEnabled: true,

  // Active session
  inBuffer: false,
  bufferRemainingMs: 0,
  stepIndex: 0,
  cycleCount: 1,
  stepElapsedMs: 0,
  sessionRemainingMs: 0,
  lastFrameTime: 0,
  isPaused: false,
  rafId: null,
  bgTimerId: null
};

const els = {
  viewSetup: document.getElementById('view-setup'),
  viewSession: document.getElementById('view-session'),
  viewComplete: document.getElementById('view-complete'),

  btnTestBell: document.getElementById('btn-test-bell'),
  masterVolume: document.getElementById('master-volume'),

  modeGrid: document.getElementById('mode-grid'),
  stepSeconds: document.getElementById('step-seconds'),
  stepSecBadge: document.getElementById('step-sec-badge'),
  ratioBadge: document.getElementById('ratio-badge'),
  stepSequencePreview: document.getElementById('step-sequence-preview'),
  sessionMinBadge: document.getElementById('session-min-badge'),
  bufferToggle: document.getElementById('buffer-toggle'),
  bellToggle: document.getElementById('bell-toggle'),
  btnStart: document.getElementById('btn-start'),

  activeModePill: document.getElementById('active-mode-pill'),
  cycleCounter: document.getElementById('cycle-counter'),
  sessionRemaining: document.getElementById('session-remaining'),
  visualStage: document.getElementById('visual-stage'),
  nostrilIndicator: document.getElementById('nostril-indicator'),
  stepTitle: document.getElementById('step-title'),
  stepInstruction: document.getElementById('step-instruction'),
  stepCountdown: document.getElementById('step-countdown'),

  btnPause: document.getElementById('btn-pause'),
  btnSkipBuffer: document.getElementById('btn-skip-buffer'),
  btnToggleBellLive: document.getElementById('btn-toggle-bell-live'),
  btnEnd: document.getElementById('btn-end'),

  completeSummary: document.getElementById('complete-summary'),
  btnRepeat: document.getElementById('btn-repeat'),
  btnBackSetup: document.getElementById('btn-back-setup')
};

function getSelectedMode() {
  return BREATHING_MODES.find((m) => m.id === state.modeId) || BREATHING_MODES[0];
}

function showView(name) {
  els.viewSetup.classList.toggle('hidden', name !== 'setup');
  els.viewSession.classList.toggle('hidden', name !== 'session');
  els.viewComplete.classList.toggle('hidden', name !== 'complete');
}

function formatMMSS(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ---------- SETUP ---------- */

function renderModes() {
  els.modeGrid.innerHTML = BREATHING_MODES.map((m) => {
    const selected = m.id === state.modeId;
    return `
      <button type="button" class="mode-card ${selected ? 'selected' : ''}" data-mode-id="${m.id}">
        <div class="mode-card-top">
          <span class="mode-card-title">${m.name}</span>
          <span class="mode-tag">${m.tag}</span>
        </div>
        <span class="mode-card-desc">${m.description}</span>
      </button>
    `;
  }).join('');

  renderSequencePreview();
}

function getStepDurationSeconds(step) {
  if (step && step.kind === 'exhale') {
    return state.stepSeconds * state.exhaleRatio;
  }
  return state.stepSeconds;
}

function formatSecLabel(sec) {
  return Number.isInteger(sec) ? `${sec}s` : `${sec.toFixed(1)}s`;
}

function renderSequencePreview() {
  const mode = getSelectedMode();
  els.stepSequencePreview.innerHTML = mode.steps
    .map((s) => `<span class="seq-pill">${s.title} (${formatSecLabel(getStepDurationSeconds(s))})</span>`)
    .join('');
}

/* ---------- SESSION ENGINE ---------- */

function updateSessionVisuals() {
  const mode = getSelectedMode();

  if (state.inBuffer) {
    const progress = 1 - Math.max(0, state.bufferRemainingMs) / BUFFER_DURATION_MS;
    els.cycleCounter.textContent = 'Starting Buffer';
    els.nostrilIndicator.classList.add('hidden');
    els.stepTitle.textContent = 'Settle & Prepare';
    els.stepInstruction.textContent = `Sit comfortably with your spine upright. ${mode.name} begins when the gentle bell rings.`;
    els.stepCountdown.textContent = formatMMSS(state.bufferRemainingMs);
    els.visualStage.innerHTML = renderBufferVisual(progress);
    els.sessionRemaining.textContent =
      state.sessionMinutes > 0
        ? `Session: ${formatMMSS(state.sessionRemainingMs)} (starts after buffer)`
        : 'Free Practice (∞)';
    return;
  }

  const step = mode.steps[state.stepIndex];
  const stepDurationMs = getStepDurationSeconds(step) * 1000;
  const progress = Math.min(1, state.stepElapsedMs / stepDurationMs);
  const remainingSec = Math.max(1, Math.ceil((stepDurationMs - state.stepElapsedMs) / 1000));

  els.stepTitle.textContent = step.title;
  els.stepInstruction.textContent = step.instruction;
  els.stepCountdown.textContent = String(remainingSec);
  els.cycleCounter.textContent = `Cycle ${state.cycleCount}`;

  if (step.nostril) {
    els.nostrilIndicator.classList.remove('hidden');
    els.nostrilIndicator.textContent =
      step.nostril === 'left'
        ? 'Left Nostril Open'
        : step.nostril === 'right'
        ? 'Right Nostril Open'
        : 'Both Nostrils Closed (Hold)';
  } else {
    els.nostrilIndicator.classList.add('hidden');
  }

  if (mode.visualType === 'nostril') {
    els.visualStage.innerHTML = renderNostrilVisual(step, progress);
  } else {
    els.visualStage.innerHTML = renderBoxVisual(step, progress, mode.visualType === 'box-two');
  }

  els.sessionRemaining.textContent =
    state.sessionMinutes > 0
      ? `Remaining: ${formatMMSS(state.sessionRemainingMs)}`
      : 'Free Practice (∞)';
}

function completeSession() {
  cancelAnimationFrame(state.rafId);
  state.rafId = null;
  clearInterval(state.bgTimerId);
  state.bgTimerId = null;

  if (state.bellEnabled) {
    audio.playEndBell();
  }

  setTimeout(() => {
    if (!state.bgTimerId) audio.stopKeepAlive();
  }, 5500);

  const mode = getSelectedMode();
  const exhaleSec = formatSecLabel(state.stepSeconds * state.exhaleRatio);
  const timingSummary =
    state.exhaleRatio === 1
      ? `${state.stepSeconds}s per step`
      : `${state.stepSeconds}s inhale/hold, ${exhaleSec} exhale (1:${state.exhaleRatio})`;
  els.completeSummary.textContent = `Completed ${state.cycleCount} cycle${state.cycleCount === 1 ? '' : 's'} of ${mode.name} (${timingSummary}).`;
  showView('complete');
}

function finishBuffer() {
  const mode = getSelectedMode();
  state.inBuffer = false;
  state.bufferRemainingMs = 0;
  state.stepIndex = 0;
  state.cycleCount = 1;
  state.stepElapsedMs = 0;
  els.btnSkipBuffer.classList.add('hidden');

  if (state.bellEnabled) {
    audio.playStepBell(mode.steps[0].kind);
  }
  updateSessionVisuals();
}

function advanceClock() {
  if (state.isPaused) return false;

  const now = Date.now();
  const delta = now - state.lastFrameTime;
  if (delta <= 0) return true;
  state.lastFrameTime = now;

  if (state.inBuffer) {
    state.bufferRemainingMs -= delta;
    if (state.bufferRemainingMs <= 0) {
      finishBuffer();
    } else {
      updateSessionVisuals();
    }
    return true;
  }

  state.stepElapsedMs += delta;
  if (state.sessionMinutes > 0) {
    state.sessionRemainingMs -= delta;
    if (state.sessionRemainingMs <= 0) {
      completeSession();
      return false;
    }
  }

  const mode = getSelectedMode();
  let stepDurationMs = getStepDurationSeconds(mode.steps[state.stepIndex]) * 1000;

  if (state.stepElapsedMs >= stepDurationMs) {
    while (state.stepElapsedMs >= stepDurationMs) {
      state.stepElapsedMs -= stepDurationMs;
      state.stepIndex = (state.stepIndex + 1) % mode.steps.length;
      if (state.stepIndex === 0) {
        state.cycleCount += 1;
      }
      stepDurationMs = getStepDurationSeconds(mode.steps[state.stepIndex]) * 1000;
    }
    const nextStep = mode.steps[state.stepIndex];
    if (state.bellEnabled) {
      audio.playStepBell(nextStep.kind);
    }
  }

  updateSessionVisuals();
  return true;
}

function frame() {
  if (!advanceClock()) return;
  state.rafId = requestAnimationFrame(frame);
}

function startSession() {
  const mode = getSelectedMode();
  audio.startKeepAlive(mode.name);

  state.stepIndex = 0;
  state.cycleCount = 1;
  state.stepElapsedMs = 0;
  state.inBuffer = state.bufferEnabled;
  state.bufferRemainingMs = state.bufferEnabled ? BUFFER_DURATION_MS : 0;
  state.sessionRemainingMs = state.sessionMinutes * 60 * 1000;
  state.isPaused = false;
  state.lastFrameTime = Date.now();

  els.activeModePill.textContent = mode.name;
  els.btnPause.textContent = 'Pause';
  els.btnSkipBuffer.classList.toggle('hidden', !state.inBuffer);
  els.btnToggleBellLive.textContent = `Bell: ${state.bellEnabled ? 'On' : 'Off'}`;

  showView('session');
  updateSessionVisuals();

  if (!state.inBuffer && state.bellEnabled) {
    audio.playStepBell(mode.steps[0].kind);
  }

  cancelAnimationFrame(state.rafId);
  state.rafId = requestAnimationFrame(frame);
  clearInterval(state.bgTimerId);
  state.bgTimerId = setInterval(advanceClock, 250);
}

function stopToSetup() {
  cancelAnimationFrame(state.rafId);
  state.rafId = null;
  clearInterval(state.bgTimerId);
  state.bgTimerId = null;
  state.isPaused = false;
  audio.stopKeepAlive();
  showView('setup');
}

/* ---------- EVENTS ---------- */

function wireEvents() {
  els.btnTestBell.addEventListener('click', () => {
    audio.ensureContext();
    audio.playStepBell('inhale');
  });

  els.masterVolume.addEventListener('input', (e) => {
    audio.setVolume(e.target.value);
  });

  els.modeGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-mode-id]');
    if (!card) return;
    state.modeId = card.dataset.modeId;
    renderModes();
  });

  els.stepSeconds.addEventListener('input', (e) => {
    const val = Math.max(3, Math.min(10, Number(e.target.value)));
    state.stepSeconds = val;
    els.stepSecBadge.textContent = `${val} sec`;
    renderSequencePreview();
  });

  document.querySelectorAll('[data-exhale-ratio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-exhale-ratio]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.exhaleRatio = Number(btn.dataset.exhaleRatio);
      els.ratioBadge.textContent = `1:${state.exhaleRatio}`;
      renderSequencePreview();
    });
  });

  document.querySelectorAll('[data-session-min]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-session-min]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.sessionMinutes = Number(btn.dataset.sessionMin);
      els.sessionMinBadge.textContent = state.sessionMinutes === 0 ? 'Free (∞)' : `${state.sessionMinutes} min`;
    });
  });

  els.bufferToggle.addEventListener('change', (e) => {
    state.bufferEnabled = e.target.checked;
  });

  els.bellToggle.addEventListener('change', (e) => {
    state.bellEnabled = e.target.checked;
  });

  els.btnSkipBuffer.addEventListener('click', () => {
    if (!state.inBuffer) return;
    state.isPaused = false;
    els.btnPause.textContent = 'Pause';
    state.lastFrameTime = Date.now();
    finishBuffer();
  });

  els.btnStart.addEventListener('click', startSession);

  els.btnPause.addEventListener('click', () => {
    state.isPaused = !state.isPaused;
    els.btnPause.textContent = state.isPaused ? 'Resume' : 'Pause';
    if (state.isPaused) {
      audio.stopKeepAlive();
    } else {
      state.lastFrameTime = Date.now();
      audio.startKeepAlive(getSelectedMode().name);
      state.rafId = requestAnimationFrame(frame);
    }
  });

  els.btnToggleBellLive.addEventListener('click', () => {
    state.bellEnabled = !state.bellEnabled;
    els.bellToggle.checked = state.bellEnabled;
    els.btnToggleBellLive.textContent = `Bell: ${state.bellEnabled ? 'On' : 'Off'}`;
  });

  els.btnEnd.addEventListener('click', stopToSetup);
  els.btnRepeat.addEventListener('click', startSession);
  els.btnBackSetup.addEventListener('click', stopToSetup);

  document.addEventListener('visibilitychange', () => {
    audio.handleVisibilityChange();
    if (state.bgTimerId && !state.isPaused) {
      advanceClock();
    }
  });
}

renderModes();
wireEvents();
