// Lightweight procedural 2D canvas motifs (1920 x 1080 design space).
// Pure functions of (time, palette, seed) — safe for parallel renders
// and smooth on Intel HD Graphics 4600 at 540p/720p.

const { sin, cos, PI } = Math;

const MOTIFS_BY_SUBJECT = {
  technology: ["circuit-traces", "neural-mesh"],
  finance: ["candlestick-flow", "growth-curve"],
  nature: ["mountain-parallax", "wind-ribbons"],
  health: ["dna-helix", "pulse-ecg"],
  history: ["arch-pillars", "timeline-axis"],
  education: ["book-pages", "compass-grid"],
  sports: ["stadium-arc", "speed-seams"],
  general: ["horizon-strata", "geometric-drift"],
};

const ALLOWED_MOTIFS = Object.values(MOTIFS_BY_SUBJECT).flat();

function hashSeed(value) {
  let h = 2166136261;
  const s = String(value || "framewrite");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function withAlpha(hex, alphaHex) {
  if (typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex + alphaHex;
  }
  return `rgba(125,211,252,${parseInt(alphaHex, 16) / 255})`;
}

const SUBJECT_PATTERNS = {
  sports: /\b(cricket|sport|sports|stadium|match|ipl|bat|bowl|athlete|football|kohli|dhoni|olympic|race|player)\b|क्रिकेट|खेल|मैच|खिलाड़ी/g,
  finance: /\b(finance|business|market|revenue|stock|invest|bank|profit|economy|startup|company|sales|storefront|commerce|growth|trade)\b|व्यापार|व्यवसाय|बाजार|वित्त|कंपनी|अर्थव्यवस्था/g,
  health: /\b(health|medical|medicine|hospital|doctor|heart|pulse|dna|gene|bio|vaccine|disease|wellness|brain|cell)\b|स्वास्थ्य|चिकित्सा|दवा|दिल|रोग|जीवन/g,
  nature: /\b(nature|forest|mountain|mountains|ocean|river|climate|earth|tree|wildlife|green|rain|sky|wind|winds|desert|eco|solar|plant)\b|प्रकृति|पर्यावरण|पर्वत|नदी|जंगल|समुद्र|हवा|धरती|पौधे/g,
  history: /\b(history|ancient|empire|empires|dynasty|century|heritage|war|king|queen|monument|monuments|temple|ruins|archaeology|civilization|era|past|timeline|nalanda)\b|इतिहास|प्राचीन|विरासत|सदी|साम्राज्य|युग|अतीत|नालंदा/g,
  education: /\b(education|school|college|university|student|teacher|learn|book|study|exam|course|knowledge|library|science|research|academy)\b|शिक्षा|स्कूल|कॉलेज|विश्वविद्यालय|छात्र|किताब|अध्ययन|ज्ञान|शोध/g,
  technology: /\b(tech|technology|ai|software|code|api|web|server|chip|circuit|circuits|cloud|data|digital|internet|network|networks|robot|app|algorithm|cyber|computer|space|rocket|orbit|satellite|moon|isro|nasa)\b|तकनीक|प्रौद्योगिकी|सॉफ्टवेयर|डेटा|इंटरनेट|डिजिटल|अंतरिक्ष/g,
};

function inferSubject(text = "") {
  const t = String(text || "").toLowerCase();
  let best = "general";
  let bestScore = 0;
  for (const [subject, regex] of Object.entries(SUBJECT_PATTERNS)) {
    const matches = t.match(regex);
    const score = matches ? matches.length : 0;
    if (score > bestScore) {
      bestScore = score;
      best = subject;
    }
  }
  return best;
}

function pickMotif({ explicit, subjectText = "", sceneIndex = 0, seed = "" } = {}) {
  if (explicit && ALLOWED_MOTIFS.includes(explicit)) return explicit;
  const subject = inferSubject(subjectText);
  const pair = MOTIFS_BY_SUBJECT[subject] || MOTIFS_BY_SUBJECT.general;
  const h = hashSeed(seed);
  return pair[(sceneIndex + (h % 2)) % pair.length];
}

// --- TECHNOLOGY ---
function drawCircuitTraces(ctx, t, p, dir) {
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y0 = 110 + i * 108;
    const kneeX = 320 + ((i * 217) % 1200);
    const stepY = i % 2 === 0 ? 48 : -48;
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? p.accent : p.secondary, "2e");
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(kneeX, y0);
    ctx.lineTo(kneeX + 90, y0 + stepY);
    ctx.lineTo(1920, y0 + stepY);
    ctx.stroke();

    const prog = ((t * (0.22 + (i % 3) * 0.06) * dir + i * 0.17) % 1 + 1) % 1;
    const px = prog * 1920;
    let py = y0;
    if (px > kneeX + 90) py = y0 + stepY;
    else if (px > kneeX) py = y0 + ((px - kneeX) / 90) * stepY;

    ctx.fillStyle = withAlpha(p.highlight, "b0");
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha(p.accent, "36");
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, PI * 2);
    ctx.fill();
  }
}

function drawNeuralMesh(ctx, t, p, dir) {
  const nodes = [];
  for (let i = 0; i < 20; i += 1) {
    const bx = 120 + (i % 5) * 420 + (i % 2 ? 70 : -50);
    const by = 140 + Math.floor(i / 5) * 255;
    nodes.push({
      x: bx + sin(t * 0.6 * dir + i * 1.3) * 42,
      y: by + cos(t * 0.45 + i * 1.7) * 28,
      phase: i * 0.45,
    });
  }
  ctx.lineWidth = 1.4;
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      if (dx * dx + dy * dy < 480 * 480) {
        const wave = 0.5 + 0.5 * sin(t * 1.4 - (nodes[i].x + nodes[j].x) * 0.0025 * dir);
        ctx.strokeStyle = withAlpha(p.accent, wave > 0.72 ? "54" : "1c");
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
        ctx.stroke();
      }
    }
  }
  for (const n of nodes) {
    const pulse = 0.5 + 0.5 * sin(t * 2.1 + n.phase);
    ctx.fillStyle = withAlpha(p.highlight, pulse > 0.65 ? "b8" : "58");
    ctx.beginPath();
    ctx.arc(n.x, n.y, 3.2 + pulse * 3.2, 0, PI * 2);
    ctx.fill();
  }
}

// --- FINANCE / BUSINESS ---
function drawCandlestickFlow(ctx, t, p, dir) {
  const count = 24;
  const spacing = 90;
  const drift = ((t * 36 * dir) % spacing + spacing) % spacing;
  for (let i = -1; i <= count; i += 1) {
    const x = i * spacing + drift;
    const hVal = 90 + 130 * (0.5 + 0.5 * sin(i * 0.8 + t * 0.35));
    const bodyTop = 640 - hVal - 90 * sin(i * 0.45);
    const wickTop = bodyTop - 38 - (i % 3) * 18;
    const wickBot = bodyTop + hVal + 32 + ((i + 1) % 3) * 16;
    const up = sin(i * 1.7 + 0.5) >= 0;
    const color = up ? p.accent : p.secondary;
    ctx.strokeStyle = withAlpha(color, "42");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, wickTop);
    ctx.lineTo(x, wickBot);
    ctx.stroke();
    ctx.fillStyle = withAlpha(color, "28");
    ctx.fillRect(x - 12, bodyTop, 24, hVal);
  }
}

function drawGrowthCurve(ctx, t, p, dir) {
  const drawProg = 0.35 + 0.65 * (0.5 + 0.5 * sin(t * 0.45 - PI / 2));
  const maxX = 120 + 1680 * drawProg;
  const yAt = (x) => {
    const u = (x - 120) / 1680;
    const trend = dir > 0 ? 860 - u * 540 : 780 - u * 360 + sin(u * PI * 3) * 70;
    return trend + sin(u * 10 + t * 0.8) * 28;
  };
  ctx.lineWidth = 1;
  ctx.strokeStyle = withAlpha(p.secondary, "1e");
  for (let gy = 240; gy <= 900; gy += 165) {
    ctx.beginPath();
    ctx.moveTo(120, gy);
    ctx.lineTo(1800, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(p.accent, "6e");
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let x = 120; x <= maxX; x += 24) {
    const y = yAt(x);
    if (x === 120) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const hx = maxX;
  const hy = yAt(hx);
  ctx.fillStyle = withAlpha(p.highlight, "cc");
  ctx.beginPath();
  ctx.arc(hx, hy, 6, 0, PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(p.accent, "34");
  ctx.beginPath();
  ctx.arc(hx, hy, 22, 0, PI * 2);
  ctx.fill();
}

// --- NATURE ---
function drawMountainParallax(ctx, t, p, dir) {
  const layers = [
    { y: 690, amp: 130, speed: 12, alpha: "30", col: p.secondary },
    { y: 780, amp: 105, speed: 24, alpha: "42", col: p.accent },
    { y: 880, amp: 78, speed: 40, alpha: "5c", col: p.bgB },
  ];
  for (let l = 0; l < layers.length; l += 1) {
    const L = layers[l];
    ctx.fillStyle = withAlpha(L.col, L.alpha);
    ctx.beginPath();
    ctx.moveTo(0, 1080);
    for (let x = 0; x <= 1920; x += 48) {
      const k = (x + t * L.speed * dir) * 0.0042 + l * 2.1;
      const y = L.y - Math.abs(sin(k)) * L.amp - sin(k * 2.3) * (L.amp * 0.25);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1920, 1080);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWindRibbons(ctx, t, p, dir) {
  for (let i = 0; i < 8; i += 1) {
    const baseY = 140 + i * 118;
    const shift = t * (0.55 + (i % 3) * 0.14) * dir;
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? p.accent : p.secondary, "3c");
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    for (let x = -40; x <= 1960; x += 40) {
      const u = x * 0.0032 - shift;
      const y = baseY + sin(u + i) * 58 + cos(u * 0.5 + i * 0.6) * 26;
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// --- HEALTH / SCIENCE ---
function drawDnaHelix(ctx, t, p, dir) {
  const cy = 540;
  for (let x = 60; x <= 1860; x += 48) {
    const phase = x * 0.0065 - t * 1.1 * dir;
    const y1 = cy + sin(phase) * 195;
    const y2 = cy - sin(phase) * 195;
    const depth = 0.5 + 0.5 * cos(phase);
    ctx.strokeStyle = withAlpha(p.secondary, "30");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.stroke();

    ctx.fillStyle = withAlpha(p.accent, depth > 0.5 ? "82" : "3a");
    ctx.beginPath();
    ctx.arc(x, y1, 4 + depth * 4, 0, PI * 2);
    ctx.fill();

    ctx.fillStyle = withAlpha(p.highlight, depth < 0.5 ? "82" : "3a");
    ctx.beginPath();
    ctx.arc(x, y2, 4 + (1 - depth) * 4, 0, PI * 2);
    ctx.fill();
  }
}

function drawPulseEcg(ctx, t, p, dir) {
  const cy = 560;
  const scroll = ((t * 260 * dir) % 480 + 480) % 480;
  ctx.strokeStyle = withAlpha(p.accent, "5e");
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 1920; x += 8) {
    const local = (((x - scroll) % 480) + 480) % 480;
    let dy = 0;
    if (local > 160 && local < 195) dy = -22 * sin(((local - 160) / 35) * PI);
    else if (local >= 205 && local < 220) dy = 26;
    else if (local >= 220 && local < 238) dy = -165;
    else if (local >= 238 && local < 258) dy = 68;
    else if (local >= 285 && local < 340) dy = -34 * sin(((local - 285) / 55) * PI);
    if (x === 0) ctx.moveTo(x, cy + dy);
    else ctx.lineTo(x, cy + dy);
  }
  ctx.stroke();
  const hx = ((t * 260) % 1920);
  ctx.fillStyle = withAlpha(p.highlight, "a8");
  ctx.beginPath();
  ctx.arc(hx, cy, 5.5, 0, PI * 2);
  ctx.fill();
}

// --- HISTORY ---
function drawArchPillars(ctx, t, p, dir) {
  const xs = [160, 350, 1570, 1760];
  for (let i = 0; i < xs.length; i += 1) {
    const rise = sin(t * 0.35 + i * 1.1) * 14;
    const x = xs[i];
    ctx.fillStyle = withAlpha(p.bgB, "70");
    ctx.strokeStyle = withAlpha(p.accent, "34");
    ctx.lineWidth = 1.6;
    ctx.fillRect(x - 28, 170 + rise, 56, 820);
    ctx.strokeRect(x - 28, 170 + rise, 56, 820);
    ctx.fillStyle = withAlpha(p.accent, "2e");
    ctx.fillRect(x - 42, 154 + rise, 84, 18);
  }
  // Rising warm dust motes
  for (let i = 0; i < 26; i += 1) {
    const prog = ((t * 0.08 + i * 0.13) % 1);
    const mx = 80 + ((i * 173 + sin(t * 0.5 + i) * 35 * dir) % 1760 + 1760) % 1760;
    const my = 1040 - prog * 980;
    ctx.fillStyle = withAlpha(i % 2 === 0 ? p.accent : p.highlight, "4a");
    ctx.beginPath();
    ctx.arc(mx, my, 2 + (i % 3), 0, PI * 2);
    ctx.fill();
  }
}

function drawTimelineAxis(ctx, t, p, dir) {
  const y = 840;
  ctx.strokeStyle = withAlpha(p.accent, "44");
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(1840, y);
  ctx.stroke();

  const shift = ((t * 48 * dir) % 160 + 160) % 160;
  for (let x = -shift; x <= 1920; x += 160) {
    const major = Math.round((x + shift) / 160) % 2 === 0;
    const h = major ? 58 : 26;
    ctx.strokeStyle = withAlpha(major ? p.highlight : p.secondary, major ? "5c" : "2c");
    ctx.lineWidth = major ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x, y + h * 0.45);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = withAlpha(p.accent, "6e");
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, PI * 2);
      ctx.fill();
    }
  }
}

// --- EDUCATION ---
function drawBookPages(ctx, t, p, dir) {
  ctx.save();
  ctx.translate(960, 960);
  for (let i = 0; i < 8; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const fan = 0.14 + Math.floor(i / 2) * 0.19 + sin(t * 0.65 * dir + i * 0.4) * 0.05;
    ctx.save();
    ctx.rotate(side * fan);
    ctx.strokeStyle = withAlpha(i % 3 === 0 ? p.accent : p.secondary, "32");
    ctx.fillStyle = withAlpha(p.accent, "0c");
    ctx.lineWidth = 1.6;
    ctx.fillRect(-16, -680, 32, 680);
    ctx.strokeRect(-16, -680, 32, 680);
    ctx.restore();
  }
  ctx.restore();
}

function drawCompassGrid(ctx, t, p, dir) {
  ctx.strokeStyle = withAlpha(p.secondary, "1c");
  ctx.lineWidth = 1;
  for (let x = 160; x < 1920; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1080);
    ctx.stroke();
  }
  for (let y = 135; y < 1080; y += 135) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1920, y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(960, 540);
  for (let i = 0; i < 3; i += 1) {
    const r = 240 + i * 150;
    const start = t * 0.16 * dir * (i % 2 ? -1 : 1) + i;
    ctx.strokeStyle = withAlpha(i === 1 ? p.accent : p.secondary, "38");
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, start, start + PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

// --- SPORTS ---
function drawStadiumArc(ctx, t, p, dir) {
  ctx.strokeStyle = withAlpha(p.accent, "2c");
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(960, 960, 860, 140, 0, PI, PI * 2);
  ctx.stroke();

  const prog = ((t * 0.34) % 1 + 1) % 1;
  const u = dir > 0 ? prog : 1 - prog;
  ctx.setLineDash([12, 16]);
  ctx.strokeStyle = withAlpha(p.secondary, "38");
  ctx.beginPath();
  ctx.moveTo(180, 860);
  ctx.quadraticCurveTo(960, -140, 1740, 860);
  ctx.stroke();
  ctx.setLineDash([]);

  const bx = 180 + u * 1560;
  const by = 860 - sin(u * PI) * 520;
  ctx.fillStyle = withAlpha(p.accent, "38");
  ctx.beginPath();
  ctx.arc(bx, by, 20, 0, PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(p.highlight, "d0");
  ctx.beginPath();
  ctx.arc(bx, by, 6.5, 0, PI * 2);
  ctx.fill();
}

function drawSpeedSeams(ctx, t, p, dir) {
  for (let i = 0; i < 14; i += 1) {
    const prog = ((t * (0.38 + (i % 4) * 0.08) + i / 14) % 1);
    const u = dir > 0 ? prog : 1 - prog;
    const x1 = -260 + u * 2440;
    const y1 = 100 + ((i * 79) % 900);
    const len = 180 + (i % 4) * 85;
    const fade = sin(prog * PI);
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? p.accent : p.secondary, fade > 0.45 ? "46" : "20");
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + len, y1 - len * 0.16);
    ctx.stroke();
  }
}

// --- GENERAL ---
function drawHorizonStrata(ctx, t, p, dir) {
  for (let i = 0; i < 7; i += 1) {
    const y0 = 160 + i * 130;
    ctx.fillStyle = withAlpha(i % 2 === 0 ? p.accent : p.secondary, "14");
    ctx.beginPath();
    ctx.moveTo(0, y0 + 24);
    for (let x = 0; x <= 1920; x += 64) {
      const wave = sin(x * 0.0028 + t * 0.45 * dir + i * 0.9) * 32;
      ctx.lineTo(x, y0 + wave);
    }
    ctx.lineTo(1920, y0 + 24);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGeometricDrift(ctx, t, p, dir) {
  for (let i = 0; i < 10; i += 1) {
    const prog = ((t * (0.06 + (i % 3) * 0.025) + i * 0.11) % 1);
    const x = dir > 0 ? -160 + prog * 2240 : 2080 - prog * 2240;
    const y = 130 + ((i * 197) % 820) + sin(t * 0.5 + i) * 30;
    const w = 90 + (i % 4) * 55;
    const h = 42 + (i % 3) * 32;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sin(t * 0.25 + i) * 0.12);
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? p.accent : p.secondary, "32");
    ctx.fillStyle = withAlpha(p.accent, "0c");
    ctx.lineWidth = 1.6;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

const MOTIF_DRAWERS = {
  "circuit-traces": drawCircuitTraces,
  "neural-mesh": drawNeuralMesh,
  "candlestick-flow": drawCandlestickFlow,
  "growth-curve": drawGrowthCurve,
  "mountain-parallax": drawMountainParallax,
  "wind-ribbons": drawWindRibbons,
  "dna-helix": drawDnaHelix,
  "pulse-ecg": drawPulseEcg,
  "arch-pillars": drawArchPillars,
  "timeline-axis": drawTimelineAxis,
  "book-pages": drawBookPages,
  "compass-grid": drawCompassGrid,
  "stadium-arc": drawStadiumArc,
  "speed-seams": drawSpeedSeams,
  "horizon-strata": drawHorizonStrata,
  "geometric-drift": drawGeometricDrift,
};

function drawMotif(ctx, motifId, time, palette = {}, seedValue = 0) {
  const fn = MOTIF_DRAWERS[motifId] || MOTIF_DRAWERS["horizon-strata"];
  const safePalette = {
    bgA: palette.bgA || "#08091c",
    bgB: palette.bgB || "#14102b",
    accent: palette.accent || "#7dd3fc",
    secondary: palette.secondary || "#a5b4fc",
    highlight: palette.highlight || "#e0f2fe",
  };
  const dir = hashSeed(seedValue) % 2 === 0 ? 1 : -1;
  ctx.save();
  fn(ctx, time, safePalette, dir);
  ctx.restore();
}

module.exports = {
  MOTIFS_BY_SUBJECT,
  ALLOWED_MOTIFS,
  inferSubject,
  pickMotif,
  drawMotif,
};
