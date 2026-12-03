export interface CrayonCosmosController {
  renderAt: (elapsedSec: number) => void;
  dispose: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type StarKind = 'five' | 'four' | 'dot';

interface HandStar {
  nx: number;
  ny: number;
  size: number;
  wakeAt: number;
  twinkleSpeed: number;
  twinklePhase: number;
  wobbleSpeed: number;
  baseAlpha: number;
  mobileKeep: boolean;
  sprite: HTMLCanvasElement;
}

interface FloatingPlanet {
  targetNx: number;
  targetNy: number;
  fromNx: number;
  fromNy: number;
  sizeDesktop: number;
  sizeMobile: number;
  enterStart: number;
  enterDur: number;
  bobSpeed: number;
  bobAmp: number;
  swayAmp: number;
  mobileKeep: boolean;
  sprite: HTMLCanvasElement;
}

interface CosmosWisp {
  nx: number;
  ny: number;
  scale: number;
  alpha: number;
  sprite: HTMLCanvasElement;
}

interface Constellation {
  points: Array<[number, number]>;
  wakeAt: number;
  mobileKeep: boolean;
}

function createStarSprite(
  kind: StarKind,
  color: string,
  outlineColor: string,
  rand: () => number
): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  if (kind === 'dot') {
    // Organic chalk/crayon dot
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.28 + rand() * 0.35;
      ctx.beginPath();
      ctx.arc(
        cx + (rand() - 0.5) * 3.5,
        cy + (rand() - 0.5) * 3.5,
        6 + rand() * 5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    return c;
  }

  const pts: Array<[number, number]> = [];
  if (kind === 'five') {
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5 + (rand() - 0.5) * 0.14;
      const r = i % 2 === 0 ? 20 + (rand() - 0.5) * 4 : 9 + (rand() - 0.5) * 2.5;
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
  } else {
    // Charming hand-drawn 4-point sparkle
    for (let i = 0; i < 8; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 4 + (rand() - 0.5) * 0.12;
      const r = i % 2 === 0 ? 21 + (rand() - 0.5) * 4 : 6.5 + (rand() - 0.5) * 2;
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.clip();

  // Internal crayon hatch texture
  for (let k = 0; k < 14; k++) {
    const sx = 8 + rand() * 48;
    const sy = 8 + rand() * 48;
    ctx.strokeStyle = outlineColor;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 2.5 + rand() * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 10, sy - 7);
    ctx.stroke();
  }
  ctx.restore();

  // Slightly irregular hand-drawn crayon outline
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + (rand() - 0.5) * 1.6, pts[0][1] + (rand() - 0.5) * 1.6);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0] + (rand() - 0.5) * 1.8, pts[i][1] + (rand() - 0.5) * 1.8);
  }
  ctx.closePath();
  ctx.strokeStyle = outlineColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.stroke();

  return c;
}

function createCrayonPlanetSprite(
  variant: 'saturn-peach' | 'butter-cream' | 'sky-blue',
  rand: () => number
): HTMLCanvasElement {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const radius = variant === 'saturn-peach' ? 42 : variant === 'butter-cream' ? 34 : 28;

  const palettes = {
    'saturn-peach': {
      base: '#F3AC7E',
      strokes: ['#E89261', '#F8C7A0', '#FADDBB', '#DF8355'],
      outline: '#FFE2BF',
    },
    'butter-cream': {
      base: '#F5E092',
      strokes: ['#E9CC6E', '#FAF0BD', '#DEC064', '#FFF7D6'],
      outline: '#FFF4C8',
    },
    'sky-blue': {
      base: '#8EC1F2',
      strokes: ['#70A9E3', '#B4D9FA', '#5E98D4', '#D7EBFF'],
      outline: '#CFE7FF',
    },
  }[variant];

  const drawRingHalf = (backHalf: boolean) => {
    if (variant !== 'saturn-peach') return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    const startAng = backHalf ? Math.PI : 0;
    const endAng = backHalf ? Math.PI * 2 : Math.PI;
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      ctx.ellipse(
        (rand() - 0.5) * 2,
        (rand() - 0.5) * 2,
        74 + (rand() - 0.5) * 3,
        20 + (rand() - 0.5) * 2,
        0,
        startAng,
        endAng
      );
      ctx.strokeStyle = pass === 0 ? '#FFE6A3' : '#FFF4CE';
      ctx.globalAlpha = pass === 0 ? 0.85 : 0.48;
      ctx.lineWidth = pass === 0 ? 7.5 : 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  };

  // Back half of Saturn ring
  drawRingHalf(true);

  // Hand-drawn organic planet circle path
  const planetPts: Array<[number, number]> = [];
  const segs = 28;
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const r = radius + (rand() - 0.5) * 2.6;
    planetPts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }

  ctx.save();
  ctx.beginPath();
  const last = planetPts[segs - 1];
  const first = planetPts[0];
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
  for (let i = 0; i < segs; i++) {
    const curr = planetPts[i];
    const next = planetPts[(i + 1) % segs];
    ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
  }
  ctx.closePath();
  ctx.fillStyle = palettes.base;
  ctx.fill();
  ctx.clip();

  // Overlapping curved crayon bands / shading inside planet
  for (let i = 0; i < 160; i++) {
    const sx = cx - radius + rand() * radius * 2;
    const sy = cy - radius + rand() * radius * 2;
    const len = 10 + rand() * 24;
    const ang = -0.32 + (rand() - 0.5) * 0.3;
    ctx.strokeStyle = palettes.strokes[Math.floor(rand() * palettes.strokes.length)];
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.lineWidth = 3 + rand() * 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Soft lower-right shadow crescent (matte wax shading)
  const shade = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    radius * 0.2,
    cx,
    cy,
    radius * 1.1
  );
  shade.addColorStop(0, 'rgba(255, 252, 240, 0.14)');
  shade.addColorStop(0.65, 'rgba(7, 29, 58, 0.0)');
  shade.addColorStop(1, 'rgba(7, 29, 58, 0.38)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(cx - radius - 4, cy - radius - 4, radius * 2 + 8, radius * 2 + 8);
  ctx.restore();

  // Sketched crayon outline
  ctx.save();
  ctx.beginPath();
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
  for (let i = 0; i < segs; i++) {
    const curr = planetPts[i];
    const next = planetPts[(i + 1) % segs];
    ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
  }
  ctx.closePath();
  ctx.strokeStyle = palettes.outline;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // Front half of Saturn ring
  drawRingHalf(false);

  return c;
}

function createCosmosWispSprite(color: string, rand: () => number): HTMLCanvasElement {
  const size = 240;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Textured chalk/crayon cloud smudges — warm organic washes with zero gradient banding
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * 54;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist * 0.62;
    const rx = 16 + rand() * 24;
    const ry = 10 + rand() * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.8);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.018 + rand() * 0.018;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return c;
}

export function createCrayonCosmosCanvas(container: HTMLDivElement): CrayonCosmosController {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d')!;
  let width = Math.max(container.clientWidth || window.innerWidth, 1);
  let height = Math.max(container.clientHeight || window.innerHeight, 1);
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    width = Math.max(container.clientWidth || window.innerWidth, 1);
    height = Math.max(container.clientHeight || window.innerHeight, 1);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const rand = seededRandom(88421);

  // 1. Soft crayon cosmos wisps in outer corners
  const wisps: CosmosWisp[] = [
    { nx: 0.14, ny: 0.22, scale: 1.35, alpha: 0.9, sprite: createCosmosWispSprite('rgba(52, 118, 194, 0.9)', rand) },
    { nx: 0.86, ny: 0.26, scale: 1.2, alpha: 0.8, sprite: createCosmosWispSprite('rgba(88, 152, 224, 0.8)', rand) },
    { nx: 0.18, ny: 0.80, scale: 1.15, alpha: 0.75, sprite: createCosmosWispSprite('rgba(64, 132, 208, 0.85)', rand) },
    { nx: 0.84, ny: 0.78, scale: 1.25, alpha: 0.85, sprite: createCosmosWispSprite('rgba(116, 174, 232, 0.75)', rand) },
  ];

  // 2. Cute crayon planets entering from outer edges (keep central Earth & text box completely clear!)
  const planets: FloatingPlanet[] = [
    {
      // Peach-orange ringed Saturn on upper-left
      targetNx: 0.14,
      targetNy: 0.24,
      fromNx: -0.08,
      fromNy: 0.18,
      sizeDesktop: 112,
      sizeMobile: 74,
      enterStart: 0.12,
      enterDur: 0.95,
      bobSpeed: 1.45,
      bobAmp: 7,
      swayAmp: 0.06,
      mobileKeep: true,
      sprite: createCrayonPlanetSprite('saturn-peach', rand),
    },
    {
      // Butter-cream planet on lower-right
      targetNx: 0.86,
      targetNy: 0.72,
      fromNx: 1.08,
      fromNy: 0.78,
      sizeDesktop: 76,
      sizeMobile: 52,
      enterStart: 0.18,
      enterDur: 0.9,
      bobSpeed: 1.2,
      bobAmp: 6,
      swayAmp: 0.05,
      mobileKeep: true,
      sprite: createCrayonPlanetSprite('butter-cream', rand),
    },
    {
      // Soft sky-blue planetoid on upper-right (desktop/tablet)
      targetNx: 0.85,
      targetNy: 0.22,
      fromNx: 1.06,
      fromNy: 0.16,
      sizeDesktop: 64,
      sizeMobile: 42,
      enterStart: 0.24,
      enterDur: 0.85,
      bobSpeed: 1.6,
      bobAmp: 5,
      swayAmp: 0.05,
      mobileKeep: false,
      sprite: createCrayonPlanetSprite('sky-blue', rand),
    },
  ];

  // 3. Unique hand-drawn stars & crayon stardust scattered strictly around safe outer margins
  const starColors: Array<[string, string]> = [
    ['#FFE68F', '#F4BE4A'], // cream yellow
    ['#FFF8E3', '#EADDB6'], // warm off-white
    ['#A7D3FF', '#77B2F0'], // soft sky blue
  ];

  const stars: HandStar[] = [];
  // Curated outer-ring positions + organic jitter so center Earth & 3-line typography remain clean
  const anchorCoords: Array<[number, number, StarKind, number, boolean]> = [
    [0.08, 0.11, 'five', 22, true],
    [0.24, 0.11, 'four', 18, true],
    [0.42, 0.08, 'dot', 9, false],
    [0.64, 0.09, 'five', 19, true],
    [0.79, 0.12, 'four', 17, false],
    [0.92, 0.13, 'five', 21, true],
    [0.07, 0.42, 'four', 16, true],
    [0.19, 0.39, 'dot', 10, false],
    [0.82, 0.40, 'five', 20, true],
    [0.93, 0.46, 'dot', 11, true],
    [0.09, 0.62, 'five', 20, true],
    [0.17, 0.78, 'four', 18, true],
    [0.11, 0.88, 'dot', 10, false],
    [0.29, 0.87, 'five', 17, true],
    [0.52, 0.90, 'dot', 9, true],
    [0.73, 0.88, 'four', 18, true],
    [0.91, 0.86, 'five', 21, true],
    [0.90, 0.59, 'four', 16, false],
    [0.26, 0.25, 'dot', 8, false],
    [0.74, 0.27, 'dot', 8, false],
    [0.22, 0.56, 'dot', 9, false],
    [0.78, 0.57, 'dot', 9, false],
  ];

  anchorCoords.forEach(([ax, ay, kind, size, mobileKeep], idx) => {
    const pair = starColors[idx % starColors.length];
    stars.push({
      nx: ax + (rand() - 0.5) * 0.03,
      ny: ay + (rand() - 0.5) * 0.03,
      size: size + (rand() - 0.5) * 4,
      wakeAt: 0.04 + (idx / anchorCoords.length) * 0.55,
      twinkleSpeed: 2.1 + rand() * 2.2,
      twinklePhase: rand() * Math.PI * 2,
      wobbleSpeed: 1.2 + rand() * 1.4,
      baseAlpha: kind === 'dot' ? 0.55 + rand() * 0.25 : 0.78 + rand() * 0.18,
      mobileKeep,
      sprite: createStarSprite(kind, pair[0], pair[1], rand),
    });
  });

  // 4. Subtle hand-drawn constellation lines connecting corner stars cleanly
  const constellations: Constellation[] = [
    {
      points: [
        [0.08, 0.11],
        [0.24, 0.11],
        [0.26, 0.25],
      ],
      wakeAt: 0.42,
      mobileKeep: true,
    },
    {
      points: [
        [0.73, 0.88],
        [0.91, 0.86],
        [0.90, 0.59],
      ],
      wakeAt: 0.52,
      mobileKeep: false,
    },
  ];

  // Dedicated shooting star sprite
  const shootingStarSprite = createStarSprite('five', '#FFF4BE', '#F4BE4A', rand);

  let disposed = false;

  const renderAt = (elapsedSec: number) => {
    if (disposed) return;

    ctx.clearRect(0, 0, width, height);
    const isMobile = width < 640;

    // Global Stage 1 wake-up & Stage 6 smooth exit fade
    let globalAlpha = 1;
    if (elapsedSec >= 4.75) {
      globalAlpha = 1 - easeInOutCubic((elapsedSec - 4.75) / 0.58);
    }
    if (globalAlpha <= 0.005) return;

    // 1. Hand-drawn soft cosmos wisps (Stage 1: 0.05s - 0.85s)
    const wispFade = easeOutCubic((elapsedSec - 0.05) / 0.8);
    for (const w of wisps) {
      const sz = (isMobile ? 180 : 260) * w.scale;
      ctx.save();
      ctx.globalAlpha = w.alpha * wispFade * globalAlpha;
      ctx.drawImage(w.sprite, w.nx * width - sz / 2, w.ny * height - sz / 2, sz, sz);
      ctx.restore();
    }

    // 2. Subtle hand-drawn chalk constellation lines
    for (const con of constellations) {
      if (isMobile && !con.mobileKeep) continue;
      const cFade = easeOutCubic((elapsedSec - con.wakeAt) / 0.55);
      if (cFade <= 0.01) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(205, 228, 255, 0.26)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 7]);
      ctx.lineCap = 'round';
      ctx.globalAlpha = cFade * globalAlpha;
      ctx.beginPath();
      con.points.forEach(([px, py], i) => {
        const x = px * width;
        const y = py * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 3. Unique hand-drawn stars waking sequentially (Stage 1) & gently twinkling/swaying
    for (const st of stars) {
      if (isMobile && !st.mobileKeep) continue;
      const wake = easeOutCubic((elapsedSec - st.wakeAt) / 0.38);
      if (wake <= 0.01) continue;

      // Subtle playful nudge outward as Earth arrives around 0.35s - 1.1s
      const arrivalNudge =
        elapsedSec >= 0.3 && elapsedSec <= 1.25
          ? Math.sin(((elapsedSec - 0.3) / 0.95) * Math.PI) * 5
          : 0;
      const dirX = st.nx < 0.5 ? -1 : 1;
      const dirY = st.ny < 0.5 ? -1 : 1;

      const twinkle = 0.72 + 0.28 * Math.sin(elapsedSec * st.twinkleSpeed + st.twinklePhase);
      const scalePop = 0.55 + 0.45 * wake;
      const sz = st.size * scalePop * (isMobile ? 0.88 : 1);
      const rot = Math.sin(elapsedSec * st.wobbleSpeed + st.twinklePhase) * 0.18;

      ctx.save();
      ctx.translate(st.nx * width + dirX * arrivalNudge, st.ny * height + dirY * arrivalNudge * 0.6);
      ctx.rotate(rot);
      ctx.globalAlpha = st.baseAlpha * wake * twinkle * globalAlpha;
      ctx.drawImage(st.sprite, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }

    // 4. Cute crayon planets drifting gently in from edges
    for (const pl of planets) {
      if (isMobile && !pl.mobileKeep) continue;
      const enterP = easeOutCubic((elapsedSec - pl.enterStart) / pl.enterDur);
      if (enterP <= 0.01) continue;

      const nx = pl.fromNx + (pl.targetNx - pl.fromNx) * enterP;
      const ny = pl.fromNy + (pl.targetNy - pl.fromNy) * enterP;
      const bobY = Math.sin(elapsedSec * pl.bobSpeed + pl.enterStart * 4) * pl.bobAmp;
      const swayRot = Math.sin(elapsedSec * pl.bobSpeed * 0.75) * pl.swayAmp;
      const sz = isMobile ? pl.sizeMobile : pl.sizeDesktop;

      // On mobile keep planets slightly tucked in corners so center stays spacious
      const mobileShiftX = isMobile ? (pl.targetNx < 0.5 ? 0.14 : 0.86) : nx;
      const mobileShiftY = isMobile ? (pl.targetNy < 0.5 ? 0.14 : 0.84) : ny;
      const drawX = (isMobile ? pl.fromNx + (mobileShiftX - pl.fromNx) * enterP : nx) * width;
      const drawY = (isMobile ? pl.fromNy + (mobileShiftY - pl.fromNy) * enterP : ny) * height + bobY;

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(swayRot);
      ctx.globalAlpha = enterP * 0.94 * globalAlpha;
      ctx.drawImage(pl.sprite, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }

    // 5. Stage 3 Hand-Drawn Crayon Shooting Star gliding softly across upper sky (1.28s - 2.18s)
    if (elapsedSec >= 1.28 && elapsedSec <= 2.22) {
      const mP = easeInOutCubic((elapsedSec - 1.28) / 0.92);
      const headX = width * (0.94 - mP * 0.34);
      const headY = height * (0.09 + mP * 0.14 + Math.sin(mP * Math.PI) * -0.02);
      const tailAlpha = Math.sin(mP * Math.PI) * globalAlpha;

      // Hand-sketched crayon streak lines behind shooting star (no laser beam!)
      ctx.save();
      ctx.lineCap = 'round';
      for (let t = 0; t < 3; t++) {
        const offsetY = (t - 1) * 4.5;
        const len = 34 + t * 14;
        ctx.strokeStyle = t === 1 ? '#FFF4C2' : '#FFE084';
        ctx.globalAlpha = tailAlpha * (0.72 - t * 0.15);
        ctx.lineWidth = t === 1 ? 2.6 : 1.7;
        ctx.setLineDash([12, 6, 7, 5]);
        ctx.beginPath();
        ctx.moveTo(headX + 6, headY + offsetY);
        ctx.quadraticCurveTo(
          headX + len * 0.55,
          headY - len * 0.16 + offsetY,
          headX + len,
          headY - len * 0.32 + offsetY
        );
        ctx.stroke();
      }
      ctx.restore();

      // Star head
      const sSize = isMobile ? 22 : 28;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(mP * 2.4);
      ctx.globalAlpha = tailAlpha * 0.95;
      ctx.drawImage(shootingStarSprite, -sSize / 2, -sSize / 2, sSize, sSize);
      ctx.restore();
    }
  };

  renderAt(0);

  return {
    renderAt,
    dispose: () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    },
  };
}
