/**
 * Generates animated SVG lotus petal mandalas and traditional inner yantras
 * for each chakra, plus serene visuals for Gentle Intro and Silence Meditation.
 */

/**
 * Creates a continuous ring of touching, traditional ogee-curved lotus petals
 * where each petal's base meets its neighbors seamlessly along `innerR`.
 */
function createPetalRing(count, innerR, outerR, color, softColor, opacity = 0.82) {
  const halfStep = Math.PI / count;
  const shoulderR = innerR + (outerR - innerR) * 0.58;
  const tipCtrlR = innerR + (outerR - innerR) * 0.82;
  // Slightly wider shoulder for high petal counts so petals stay lush and continuous
  const shoulderSpread = count <= 6 ? halfStep * 0.98 : halfStep * 1.08;
  const tipSpread = halfStep * 0.15;

  const paths = [];
  for (let i = 0; i < count; i++) {
    const rad = ((360 / count) * i - 90) * (Math.PI / 180);
    const radStart = rad - halfStep;
    const radEnd = rad + halfStep;

    const b1X = 160 + Math.cos(radStart) * innerR;
    const b1Y = 160 + Math.sin(radStart) * innerR;

    const b2X = 160 + Math.cos(radEnd) * innerR;
    const b2Y = 160 + Math.sin(radEnd) * innerR;

    const tipX = 160 + Math.cos(rad) * outerR;
    const tipY = 160 + Math.sin(rad) * outerR;

    const c1aX = 160 + Math.cos(rad - shoulderSpread) * shoulderR;
    const c1aY = 160 + Math.sin(rad - shoulderSpread) * shoulderR;
    const c1bX = 160 + Math.cos(rad - tipSpread) * tipCtrlR;
    const c1bY = 160 + Math.sin(rad - tipSpread) * tipCtrlR;

    const c2aX = 160 + Math.cos(rad + tipSpread) * tipCtrlR;
    const c2aY = 160 + Math.sin(rad + tipSpread) * tipCtrlR;
    const c2bX = 160 + Math.cos(rad + shoulderSpread) * shoulderR;
    const c2bY = 160 + Math.sin(rad + shoulderSpread) * shoulderR;

    paths.push(`
      <path
        d="M ${b1X.toFixed(1)} ${b1Y.toFixed(1)}
           C ${c1aX.toFixed(1)} ${c1aY.toFixed(1)}, ${c1bX.toFixed(1)} ${c1bY.toFixed(1)}, ${tipX.toFixed(1)} ${tipY.toFixed(1)}
           C ${c2aX.toFixed(1)} ${c2aY.toFixed(1)}, ${c2bX.toFixed(1)} ${c2bY.toFixed(1)}, ${b2X.toFixed(1)} ${b2Y.toFixed(1)}
           A ${innerR} ${innerR} 0 0 0 ${b1X.toFixed(1)} ${b1Y.toFixed(1)} Z"
        fill="${color}"
        fill-opacity="${opacity}"
        stroke="${softColor}"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
    `);
  }
  return paths.join('');
}

function renderYantra(chakra) {
  const c = chakra.colorSoft;
  switch (chakra.yantra) {
    case 'square':
      return `
        <rect x="122" y="122" width="76" height="76" fill="none" stroke="${c}" stroke-width="1.8" opacity="0.9" />
        <polygon points="160,185 130,136 190,136" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.85" />
      `;
    case 'crescent':
      return `
        <circle cx="160" cy="160" r="42" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.85" />
        <path d="M 132 166 A 30 30 0 0 0 188 166 A 26 22 0 0 1 132 166 Z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.4" />
      `;
    case 'triangle':
      return `
        <polygon points="160,198 118,132 202,132" fill="${chakra.color}" fill-opacity="0.18" stroke="${c}" stroke-width="1.8" />
      `;
    case 'hexagram':
      return `
        <polygon points="160,114 198,180 122,180" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.92" />
        <polygon points="160,206 122,140 198,140" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.92" />
      `;
    case 'circle-triangle':
      return `
        <polygon points="160,202 117,132 203,132" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.88" />
        <circle cx="160" cy="156" r="24" fill="${chakra.color}" fill-opacity="0.16" stroke="${c}" stroke-width="1.7" />
      `;
    case 'ajna':
      return `
        <polygon points="160,196 126,136 194,136" fill="none" stroke="${c}" stroke-width="1.7" opacity="0.9" />
      `;
    case 'crown':
      return `
        <circle cx="160" cy="160" r="34" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.85" />
        <circle cx="160" cy="160" r="18" fill="${c}" fill-opacity="0.2" stroke="#ffffff" stroke-width="1.2" opacity="0.9" />
      `;
    default:
      return '';
  }
}

export function createChakraSVG(chakra, { showMantraGlyph = true } = {}) {
  const gradId = `grad-${chakra.id}-${Math.random().toString(36).slice(2, 7)}`;
  let petalsMarkup = '';

  if (chakra.petals === 2) {
    // Ajna: 2 wide continuous lotus petals flanking the central circle
    petalsMarkup = `
      <g class="breathe-layer">
        <path d="M 160 104 C 110 92, 56 120, 20 160 C 56 200, 110 228, 160 216 A 56 56 0 0 1 160 104 Z"
              fill="url(#${gradId})" fill-opacity="0.88" stroke="${chakra.colorSoft}" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M 160 104 C 210 92, 264 120, 300 160 C 264 200, 210 228, 160 216 A 56 56 0 0 0 160 104 Z"
              fill="url(#${gradId})" fill-opacity="0.88" stroke="${chakra.colorSoft}" stroke-width="1.8" stroke-linejoin="round" />
      </g>
    `;
  } else if (chakra.petals === 1000) {
    // Sahasrara: multi-tiered continuous thousand-petal crown mandala
    const outer = createPetalRing(48, 92, 148, chakra.color, chakra.colorSoft, 0.42);
    const mid = createPetalRing(24, 68, 124, chakra.colorSoft, '#ffffff', 0.52);
    const inner = createPetalRing(12, 48, 96, chakra.color, '#f3e5f5', 0.68);
    petalsMarkup = `
      <g class="slow-spin">${outer}</g>
      <g class="slow-spin-reverse">${mid}</g>
      <g class="breathe-layer">${inner}</g>
    `;
  } else {
    const outer = createPetalRing(chakra.petals, 56, 140, `url(#${gradId})`, chakra.colorSoft, 0.88);
    const innerAccent = createPetalRing(chakra.petals, 56, 114, chakra.colorSoft, chakra.colorSoft, 0.16);
    petalsMarkup = `
      <g class="slow-spin">
        <g class="breathe-layer">${outer}${innerAccent}</g>
      </g>
    `;
  }

  return `
    <svg class="mandala-svg" viewBox="0 0 320 320" role="img" aria-label="${chakra.sanskrit} ${chakra.name} with ${chakra.petalLabel}">
      <defs>
        <radialGradient id="${gradId}" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="${chakra.colorSoft}" stop-opacity="0.95" />
          <stop offset="70%" stop-color="${chakra.color}" stop-opacity="0.72" />
          <stop offset="100%" stop-color="${chakra.color}" stop-opacity="0.28" />
        </radialGradient>
        <radialGradient id="${gradId}-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${chakra.color}" stop-opacity="0.45" />
          <stop offset="65%" stop-color="${chakra.color}" stop-opacity="0.12" />
          <stop offset="100%" stop-color="${chakra.color}" stop-opacity="0" />
        </radialGradient>
      </defs>

      <circle cx="160" cy="160" r="150" fill="url(#${gradId}-halo)" class="breathe-layer" />
      ${petalsMarkup}

      <circle cx="160" cy="160" r="56" fill="#0d1020" fill-opacity="0.82" stroke="${chakra.colorSoft}" stroke-width="1.8" />
      <g class="breathe-layer">
        ${renderYantra(chakra)}
      </g>

      ${
        showMantraGlyph
          ? `<text x="160" y="169" text-anchor="middle" fill="#ffffff" font-size="30" font-weight="600" opacity="0.94">${chakra.mantraDevanagari}</text>`
          : ''
      }
    </svg>
  `;
}

export function createIntroSVG() {
  return `
    <svg class="mandala-svg" viewBox="0 0 320 320" role="img" aria-label="Gentle breathing introduction mandala">
      <defs>
        <radialGradient id="intro-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#b39ddb" stop-opacity="0.45" />
          <stop offset="65%" stop-color="#7e57c2" stop-opacity="0.14" />
          <stop offset="100%" stop-color="#7e57c2" stop-opacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="160" r="145" fill="url(#intro-glow)" class="breathe-layer" />
      <g class="breathe-layer">
        <circle cx="160" cy="160" r="102" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />
        <circle cx="160" cy="160" r="72" fill="none" stroke="rgba(179,157,219,0.55)" stroke-width="1.8" />
        <circle cx="160" cy="160" r="42" fill="rgba(156,124,244,0.16)" stroke="#e1bee7" stroke-width="1.5" />
      </g>
      <g opacity="0.88">
        <circle cx="160" cy="84" r="5" fill="#AB47BC" />
        <circle cx="160" cy="109" r="5" fill="#5E35B1" />
        <circle cx="160" cy="134" r="5" fill="#039BE5" />
        <circle cx="160" cy="160" r="5.5" fill="#43A047" />
        <circle cx="160" cy="186" r="5" fill="#FDD835" />
        <circle cx="160" cy="211" r="5" fill="#FB8C00" />
        <circle cx="160" cy="236" r="5" fill="#E53935" />
      </g>
    </svg>
  `;
}

export function createSilenceSVG() {
  return `
    <svg class="mandala-svg" viewBox="0 0 320 320" role="img" aria-label="Silence meditation stillness halo">
      <defs>
        <radialGradient id="silence-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#e8eaf6" stop-opacity="0.34" />
          <stop offset="55%" stop-color="#9fa8da" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#090b14" stop-opacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="160" r="148" fill="url(#silence-glow)" class="silence-halo" />
      <g class="silence-halo">
        <circle cx="160" cy="160" r="108" fill="none" stroke="rgba(232,234,246,0.22)" stroke-width="1.2" stroke-dasharray="4 8" />
        <circle cx="160" cy="160" r="68" fill="none" stroke="rgba(232,234,246,0.38)" stroke-width="1.4" />
        <circle cx="160" cy="160" r="10" fill="#f4efe6" opacity="0.88" />
      </g>
      <g fill="#f4efe6" opacity="0.55">
        <circle cx="66" cy="82" r="1.6" />
        <circle cx="252" cy="92" r="1.8" />
        <circle cx="240" cy="236" r="1.5" />
        <circle cx="80" cy="242" r="1.8" />
        <circle cx="160" cy="44" r="1.4" />
      </g>
    </svg>
  `;
}
