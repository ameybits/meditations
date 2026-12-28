/**
 * Renders animated SVG visuals for Box Breathing (4-edge & 2-edge)
 * and Alternate Nostril Pranayama (Anulom Vilom & Nadi Shodhan).
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function renderBoxVisual(step, progress, isTwoStep = false) {
  const p = Math.max(0, Math.min(1, progress));

  // Center orb radius expands on inhale, stays full on top hold, contracts on exhale, stays small on bottom hold
  let orbR = 34;
  if (step.kind === 'inhale') {
    orbR = lerp(26, 62, p);
  } else if (step.kind === 'exhale') {
    orbR = lerp(62, 26, p);
  } else if (step.edge === 1) {
    orbR = 62;
  } else {
    orbR = 26;
  }

  let dotX = 50;
  let dotY = 250;

  if (isTwoStep) {
    // 2-step flow: Left side up (Inhale), Right side down (Exhale)
    if (step.edge === 0) {
      dotX = 55;
      dotY = lerp(245, 55, p);
    } else {
      dotX = 245;
      dotY = lerp(55, 245, p);
    }
  } else {
    switch (step.edge) {
      case 0: // Bottom-left -> Top-left (Inhale)
        dotX = 50;
        dotY = lerp(250, 50, p);
        break;
      case 1: // Top-left -> Top-right (Hold)
        dotX = lerp(50, 250, p);
        dotY = 50;
        break;
      case 2: // Top-right -> Bottom-right (Exhale)
        dotX = 250;
        dotY = lerp(50, 250, p);
        break;
      default: // Bottom-right -> Bottom-left (Hold)
        dotX = lerp(250, 50, p);
        dotY = 250;
        break;
    }
  }

  const color = step.kind === 'inhale' ? '#38bdf8' : step.kind === 'exhale' ? '#2dd4bf' : '#a78bfa';

  return `
    <svg class="breath-svg" viewBox="0 0 300 300" role="img" aria-label="${step.title} breathing box">
      <defs>
        <radialGradient id="box-orb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9" />
          <stop offset="45%" stop-color="${color}" stop-opacity="0.65" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0.05" />
        </radialGradient>
      </defs>

      ${
        isTwoStep
          ? `
            <line x1="55" y1="245" x2="55" y2="55" stroke="rgba(255,255,255,0.16)" stroke-width="4" stroke-linecap="round" />
            <line x1="245" y1="55" x2="245" y2="245" stroke="rgba(255,255,255,0.16)" stroke-width="4" stroke-linecap="round" />
            <path d="M 55 55 Q 150 20 245 55" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="4 6" />
            <path d="M 245 245 Q 150 280 55 245" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="4 6" />
            <text x="32" y="154" fill="rgba(255,255,255,0.45)" font-size="11" transform="rotate(-90 32 154)" text-anchor="middle">INHALE</text>
            <text x="268" y="154" fill="rgba(255,255,255,0.45)" font-size="11" transform="rotate(90 268 154)" text-anchor="middle">EXHALE</text>
          `
          : `
            <rect x="50" y="50" width="200" height="200" rx="18" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="4" />
            <text x="30" y="154" fill="rgba(255,255,255,0.45)" font-size="11" transform="rotate(-90 30 154)" text-anchor="middle">INHALE</text>
            <text x="150" y="34" fill="rgba(255,255,255,0.45)" font-size="11" text-anchor="middle">HOLD</text>
            <text x="270" y="154" fill="rgba(255,255,255,0.45)" font-size="11" transform="rotate(90 270 154)" text-anchor="middle">EXHALE</text>
            <text x="150" y="274" fill="rgba(255,255,255,0.45)" font-size="11" text-anchor="middle">HOLD</text>
          `
      }

      <circle cx="150" cy="150" r="${orbR.toFixed(1)}" fill="url(#box-orb)" />
      <circle cx="150" cy="150" r="${(orbR * 0.45).toFixed(1)}" fill="${color}" fill-opacity="0.35" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.2" />

      <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="10" fill="${color}" stroke="#ffffff" stroke-width="2.5" />
    </svg>
  `;
}

export function renderNostrilVisual(step, progress) {
  const p = Math.max(0, Math.min(1, progress));
  const leftActive = step.nostril === 'left';
  const rightActive = step.nostril === 'right';
  const bothClosed = step.nostril === 'both-closed';
  const isTopHold = bothClosed && step.holdAt !== 'left' && step.holdAt !== 'right';
  const isLeftEmptyHold = bothClosed && step.holdAt === 'left';
  const isRightEmptyHold = bothClosed && step.holdAt === 'right';

  // Curve points: Left nostril (92, 240) -> Top center (150, 72) -> Right nostril (208, 240)
  let orbX = 150;
  let orbY = 72;

  if (isTopHold) {
    orbX = 150;
    orbY = 72;
  } else if (isRightEmptyHold) {
    orbX = 208;
    orbY = 240;
  } else if (isLeftEmptyHold) {
    orbX = 92;
    orbY = 240;
  } else if (leftActive) {
    const t = step.kind === 'inhale' ? p : 1 - p;
    orbX = lerp(92, 150, t);
    orbY = lerp(240, 72, t);
  } else if (rightActive) {
    const t = step.kind === 'inhale' ? p : 1 - p;
    orbX = lerp(208, 150, t);
    orbY = lerp(240, 72, t);
  }

  const orbColor =
    step.kind === 'hold' ? '#a78bfa' : leftActive ? '#38bdf8' : '#2dd4bf';

  // Subtle breathing pulse for hold states
  const holdPulseR = step.kind === 'hold' ? 22 + Math.sin(p * Math.PI) * 5 : 22;

  return `
    <svg class="breath-svg" viewBox="0 0 300 300" role="img" aria-label="${step.title} alternate nostril diagram">
      <defs>
        <radialGradient id="prana-orb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="60%" stop-color="${orbColor}" stop-opacity="0.7" />
          <stop offset="100%" stop-color="${orbColor}" stop-opacity="0" />
        </radialGradient>
      </defs>

      <!-- Top Third-Eye Arch -->
      <circle cx="150" cy="72" r="24" fill="${isTopHold ? 'rgba(167,139,250,0.28)' : 'rgba(255,255,255,0.05)'}" stroke="${isTopHold ? '#c4b5fd' : 'rgba(255,255,255,0.2)'}" stroke-width="2" />

      <!-- Left Channel (Ida) -->
      <line x1="92" y1="240" x2="150" y2="72"
            stroke="${leftActive ? '#38bdf8' : 'rgba(255,255,255,0.14)'}"
            stroke-width="${leftActive ? '6' : '3.5'}"
            stroke-linecap="round" />

      <!-- Right Channel (Pingala) -->
      <line x1="208" y1="240" x2="150" y2="72"
            stroke="${rightActive ? '#2dd4bf' : 'rgba(255,255,255,0.14)'}"
            stroke-width="${rightActive ? '6' : '3.5'}"
            stroke-linecap="round" />

      <!-- Left Nostril Base -->
      <circle cx="92" cy="240" r="22"
              fill="${leftActive ? 'rgba(56,189,248,0.24)' : isLeftEmptyHold ? 'rgba(167,139,250,0.22)' : 'rgba(255,255,255,0.04)'}"
              stroke="${leftActive ? '#7dd3fc' : isLeftEmptyHold ? '#c4b5fd' : 'rgba(255,255,255,0.22)'}"
              stroke-width="2" />

      <!-- Right Nostril Base -->
      <circle cx="208" cy="240" r="22"
              fill="${rightActive ? 'rgba(45,212,191,0.24)' : isRightEmptyHold ? 'rgba(167,139,250,0.22)' : 'rgba(255,255,255,0.04)'}"
              stroke="${rightActive ? '#99f6e4' : isRightEmptyHold ? '#c4b5fd' : 'rgba(255,255,255,0.22)'}"
              stroke-width="2" />

      <!-- Moving Prana Orb (rendered beneath nostril labels so text stays legible) -->
      <circle cx="${orbX.toFixed(1)}" cy="${orbY.toFixed(1)}" r="${holdPulseR.toFixed(1)}" fill="url(#prana-orb)" />
      <circle cx="${orbX.toFixed(1)}" cy="${orbY.toFixed(1)}" r="9" fill="${orbColor}" stroke="#ffffff" stroke-width="2" />

      <text x="92" y="244" text-anchor="middle" fill="#eef4f6" font-size="11" font-weight="600">
        ${leftActive ? 'OPEN' : 'CLOSED'}
      </text>
      <text x="92" y="278" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-size="12">Left Nostril</text>

      <text x="208" y="244" text-anchor="middle" fill="#eef4f6" font-size="11" font-weight="600">
        ${rightActive ? 'OPEN' : 'CLOSED'}
      </text>
      <text x="208" y="278" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-size="12">Right Nostril</text>
    </svg>
  `;
}

export function renderBufferVisual(progress) {
  const p = Math.max(0, Math.min(1, progress));
  const r = 104;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - p);
  const pulseR = 46 + Math.sin(p * Math.PI * 10) * 8;

  return `
    <svg class="breath-svg" viewBox="0 0 300 300" role="img" aria-label="1 minute starting buffer countdown">
      <defs>
        <radialGradient id="buffer-orb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85" />
          <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
        </radialGradient>
      </defs>

      <circle cx="150" cy="150" r="${r}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="5" />
      <circle cx="150" cy="150" r="${r}" fill="none" stroke="#7dd3fc" stroke-width="5"
              stroke-linecap="round"
              stroke-dasharray="${circumference.toFixed(1)}"
              stroke-dashoffset="${dashOffset.toFixed(1)}"
              transform="rotate(-90 150 150)" />

      <circle cx="150" cy="150" r="${pulseR.toFixed(1)}" fill="url(#buffer-orb)" />
      <circle cx="150" cy="150" r="18" fill="rgba(56, 189, 248, 0.35)" stroke="#cffafe" stroke-width="1.5" />
    </svg>
  `;
}
