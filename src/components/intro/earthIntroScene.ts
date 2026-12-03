import * as THREE from 'three';

export interface EarthIntroController {
  renderAt: (elapsedSec: number) => void;
  dispose: () => void;
  isSoftwareRenderer: boolean;
}

export const INTRO_TOTAL_DURATION_SEC = 5.5;

function easeOutCubic(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

// Gentle picture-book bounce settle (very subtle ~4% overshoot)
function easeOutSoftBack(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  const c1 = 0.85;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function isSoftwareWebGLContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return false;
    const rendererStr = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

// Deterministic pseudo-random helper so crayon textures are crisp and consistent
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function lonLatToXY(lon: number, lat: number, width: number, height: number): [number, number] {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

// Build an organically jittered hand-drawn polygon path so coastlines look sketched, not geometric
function buildHandDrawnContinentPath(
  ctx: CanvasRenderingContext2D,
  coords: Array<[number, number]>,
  width: number,
  height: number,
  rand: () => number,
  jitterPx = 3.2
) {
  if (coords.length < 3) return;
  const rawPts = coords.map(([lon, lat]) => lonLatToXY(lon, lat, width, height));
  const pts: Array<[number, number]> = [];

  for (let i = 0; i < rawPts.length; i++) {
    const a = rawPts[i];
    const b = rawPts[(i + 1) % rawPts.length];
    pts.push([
      a[0] + (rand() - 0.5) * jitterPx,
      a[1] + (rand() - 0.5) * jitterPx,
    ]);
    // Subdivide longer coastline spans for natural crayon wobble
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dist > 18) {
      pts.push([
        (a[0] + b[0]) * 0.5 + (rand() - 0.5) * jitterPx * 1.15,
        (a[1] + b[1]) * 0.5 + (rand() - 0.5) * jitterPx * 1.15,
      ]);
    }
  }

  ctx.beginPath();
  const last = pts[pts.length - 1];
  const first = pts[0];
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
  }
  ctx.closePath();
}

function drawCrayonStrokeLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  baseWidth: number,
  alpha: number,
  rand: () => number
) {
  const steps = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 6));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalAlpha = alpha * (pass === 0 ? 0.85 : 0.45);
    ctx.lineWidth = Math.max(1, baseWidth * (0.7 + rand() * 0.55));
    ctx.beginPath();
    ctx.moveTo(x1 + (rand() - 0.5) * 2.2, y1 + (rand() - 0.5) * 2.2);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const px = x1 + (x2 - x1) * t + (rand() - 0.5) * 2.8;
      const py = y1 + (y2 - y1) * t + (rand() - 0.5) * 2.8;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America & Central America
  [
    [-166, 65], [-156, 71], [-134, 69], [-115, 69], [-96, 70], [-82, 64],
    [-64, 58], [-55, 51], [-66, 44], [-74, 40], [-81, 31], [-81, 25],
    [-84, 29], [-96, 28], [-97, 21], [-89, 21], [-84, 11], [-78, 8],
    [-82, 9], [-92, 14], [-105, 19], [-110, 24], [-116, 32], [-124, 41],
    [-125, 49], [-135, 57], [-149, 60], [-162, 55],
  ],
  // Greenland
  [
    [-53, 60], [-43, 60], [-32, 68], [-19, 73], [-21, 81], [-45, 83],
    [-68, 77], [-56, 70],
  ],
  // South America
  [
    [-77, 10], [-70, 12], [-61, 10], [-50, 1], [-35, -6], [-38, -15],
    [-41, -22], [-48, -28], [-54, -35], [-63, -41], [-67, -50], [-68, -55],
    [-74, -53], [-75, -43], [-72, -31], [-71, -18], [-81, -5], [-80, 2],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [9, 57],
    [5, 60], [11, 65], [20, 70], [31, 70], [42, 67], [44, 56], [40, 46],
    [34, 45], [28, 41], [23, 37], [16, 39], [13, 44], [6, 43], [1, 41],
    [-5, 36],
  ],
  // UK & Ireland
  [
    [-6, 50], [1, 51], [-2, 58], [-7, 57], [-10, 52],
  ],
  // Africa
  [
    [-6, 35], [10, 37], [22, 32], [32, 31], [38, 22], [43, 12], [51, 12],
    [45, 2], [40, -5], [40, -16], [35, -25], [28, -33], [18, -34],
    [14, -22], [12, -10], [9, 4], [-3, 5], [-13, 8], [-17, 15], [-16, 23],
    [-10, 31],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -14], [47, -14], [44, -20],
  ],
  // Asia Mainland
  [
    [27, 40], [36, 37], [36, 31], [43, 13], [59, 22], [55, 26], [50, 29],
    [60, 25], [68, 24], [73, 15], [77, 8], [82, 16], [89, 22], [95, 16],
    [101, 12], [104, 2], [109, 12], [108, 21], [116, 23], [121, 31],
    [120, 38], [126, 38], [128, 35], [131, 41], [140, 52], [156, 52],
    [162, 60], [178, 66], [160, 70], [130, 73], [103, 77], [78, 73],
    [62, 69], [52, 66], [44, 56], [48, 46], [53, 41], [42, 42], [32, 41],
  ],
  // Taiwan
  [
    [120.0, 21.8], [121.2, 21.7], [122.1, 25.3], [120.7, 25.4],
  ],
  // Japan Archipelago
  [
    [130, 32], [136, 34], [141, 38], [145, 44], [141, 45], [138, 39], [131, 34],
  ],
  // Philippines
  [
    [120, 18], [123, 14], [126, 7], [122, 7], [120, 14],
  ],
  // Borneo & Maritime SE Asia
  [
    [109, -3], [117, -3], [119, 5], [114, 6], [110, 2],
  ],
  [
    [96, 5], [104, -2], [114, -8], [105, -7], [98, 1],
  ],
  // Papua New Guinea
  [
    [132, -2], [142, -3], [150, -10], [143, -9], [134, -5],
  ],
  // Australia
  [
    [114, -22], [123, -16], [131, -12], [137, -14], [142, -11], [146, -18],
    [153, -27], [150, -37], [140, -38], [134, -33], [124, -33], [115, -34],
    [113, -27],
  ],
  // New Zealand
  [
    [167, -46], [173, -42], [178, -37], [175, -36], [171, -43],
  ],
];

interface CrayonEarthAssets {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  starMap: THREE.CanvasTexture;
}

let cachedCrayonCanvases: {
  albedo: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  star: HTMLCanvasElement;
} | null = null;

function createCrayonEarthAssets(maxAnisotropy: number): CrayonEarthAssets {
  const width = 1024;
  const height = 512;

  if (!cachedCrayonCanvases) {
    const rand = seededRandom(202607);

    // 1. Albedo Canvas: Hand-colored wax crayon ocean + green/pale-yellow continents
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = width;
    albedoCanvas.height = height;
    const aCtx = albedoCanvas.getContext('2d')!;

    // Warm base ocean tone
    const oceanBase = aCtx.createLinearGradient(0, 0, 0, height);
    oceanBase.addColorStop(0.0, '#2C5C96');
    oceanBase.addColorStop(0.28, '#3B74B5');
    oceanBase.addColorStop(0.5, '#4A89C9');
    oceanBase.addColorStop(0.72, '#3B74B5');
    oceanBase.addColorStop(1.0, '#2C5C96');
    aCtx.fillStyle = oceanBase;
    aCtx.fillRect(0, 0, width, height);

    // Overlapping directional crayon strokes across the ocean
    const oceanPalette = ['#25548C', '#346BA8', '#5697D6', '#6AAAE3', '#2B619D', '#4381BF'];
    for (let i = 0; i < 1600; i++) {
      const cx = rand() * width;
      const cy = rand() * height;
      const len = 18 + rand() * 52;
      const angle = -0.38 + (rand() - 0.5) * 0.42;
      const dx = Math.cos(angle) * len;
      const dy = Math.sin(angle) * len;
      aCtx.strokeStyle = oceanPalette[Math.floor(rand() * oceanPalette.length)];
      aCtx.globalAlpha = 0.14 + rand() * 0.24;
      aCtx.lineWidth = 3 + rand() * 8;
      aCtx.lineCap = 'round';
      aCtx.beginPath();
      aCtx.moveTo(cx, cy);
      aCtx.lineTo(cx + dx, cy + dy);
      aCtx.stroke();
    }
    aCtx.globalAlpha = 1;

    // Gentle hand-sketched crayon wave ripples & subtle map lines
    for (let i = 0; i < 65; i++) {
      const wx = rand() * width;
      const wy = 42 + rand() * (height - 84);
      drawCrayonStrokeLine(
        aCtx,
        wx,
        wy,
        wx + 24 + rand() * 28,
        wy + (rand() - 0.5) * 4,
        '#8BC4F5',
        1.8,
        0.22,
        rand
      );
    }

    // Soft hand-drawn crayon continents (warm meadow green + sunlit pale yellow shading)
    const landHatchColors = ['#6BB66E', '#83C77B', '#A2D67E', '#DFDF88', '#EFE79B', '#589E5D'];
    for (let pIdx = 0; pIdx < CONTINENT_POLYGONS.length; pIdx++) {
      const poly = CONTINENT_POLYGONS[pIdx];

      // Slight uneven under-coloring halo outside coastline like real hand coloring
      aCtx.save();
      buildHandDrawnContinentPath(aCtx, poly, width, height, rand, 3.8);
      aCtx.strokeStyle = 'rgba(218, 232, 165, 0.35)';
      aCtx.lineWidth = 6;
      aCtx.lineJoin = 'round';
      aCtx.stroke();
      aCtx.restore();

      // Main continent fill + clipped directional crayon strokes
      aCtx.save();
      buildHandDrawnContinentPath(aCtx, poly, width, height, rand, 2.8);
      const landGrad = aCtx.createLinearGradient(0, 40, width, height - 40);
      landGrad.addColorStop(0.0, '#96CF82');
      landGrad.addColorStop(0.45, '#CFE08D');
      landGrad.addColorStop(1.0, '#7AC076');
      aCtx.fillStyle = landGrad;
      aCtx.fill();
      aCtx.clip();

      // Overlapping wax-crayon hatching strokes inside each continent
      for (let s = 0; s < 320; s++) {
        const sx = rand() * width;
        const sy = rand() * height;
        const slen = 14 + rand() * 34;
        const ang = 0.55 + (rand() - 0.5) * 0.45;
        aCtx.strokeStyle = landHatchColors[Math.floor(rand() * landHatchColors.length)];
        aCtx.globalAlpha = 0.28 + rand() * 0.32;
        aCtx.lineWidth = 3.5 + rand() * 7;
        aCtx.lineCap = 'round';
        aCtx.beginPath();
        aCtx.moveTo(sx, sy);
        aCtx.lineTo(sx + Math.cos(ang) * slen, sy + Math.sin(ang) * slen);
        aCtx.stroke();
      }
      aCtx.restore();

      // Hand-sketched uneven crayon outline around continent
      aCtx.save();
      for (let pass = 0; pass < 2; pass++) {
        buildHandDrawnContinentPath(aCtx, poly, width, height, rand, 2.6);
        aCtx.strokeStyle = pass === 0 ? '#467F54' : '#F3EBAD';
        aCtx.globalAlpha = pass === 0 ? 0.62 : 0.32;
        aCtx.lineWidth = pass === 0 ? 2.4 : 1.5;
        aCtx.lineJoin = 'round';
        aCtx.stroke();
      }
      aCtx.restore();
    }

    // Soft warm cream-white crayon polar snow caps
    for (let i = 0; i < 180; i++) {
      const px = rand() * width;
      const py = rand() * 28;
      aCtx.fillStyle = rand() > 0.3 ? '#F4F1DE' : '#DCEEFF';
      aCtx.globalAlpha = 0.35 + rand() * 0.35;
      aCtx.beginPath();
      aCtx.arc(px, py, 3 + rand() * 6, 0, Math.PI * 2);
      aCtx.fill();

      const spy = height - rand() * 28;
      aCtx.beginPath();
      aCtx.arc(px, spy, 3 + rand() * 6, 0, Math.PI * 2);
      aCtx.fill();
    }
    aCtx.globalAlpha = 1;

    // Paper tooth & wax grain speckles across the whole Earth surface
    const imgData = aCtx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    const bCtx = bumpCanvas.getContext('2d')!;
    const bumpImg = bCtx.createImageData(width, height);
    const bData = bumpImg.data;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        // Organic cold-press paper tooth & wax micro-grain
        const paperWave =
          Math.sin(x * 0.42 + y * 0.19) * 0.5 +
          Math.cos(x * 0.17 - y * 0.48) * 0.5;
        const grain = (rand() - 0.5) * 26 + paperWave * 11;

        // Occasional tiny paper peak showing warm cream tooth through wax
        const toothBreak = rand() > 0.945 ? 18 : 0;

        data[idx] = THREE.MathUtils.clamp(data[idx] + grain + toothBreak, 0, 255);
        data[idx + 1] = THREE.MathUtils.clamp(data[idx + 1] + grain + toothBreak * 0.95, 0, 255);
        data[idx + 2] = THREE.MathUtils.clamp(data[idx + 2] + grain * 0.85 + toothBreak * 0.85, 0, 255);

        const bumpVal = THREE.MathUtils.clamp(128 + grain * 2.4 + paperWave * 22, 20, 240);
        bData[idx] = bumpVal;
        bData[idx + 1] = bumpVal;
        bData[idx + 2] = bumpVal;
        bData[idx + 3] = 255;
      }
    }
    aCtx.putImageData(imgData, 0, 0);
    bCtx.putImageData(bumpImg, 0, 0);

    // 2. Hand-Drawn Crayon Star Canvas (warm butter yellow & cream outline)
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 128;
    starCanvas.height = 128;
    const sCtx = starCanvas.getContext('2d')!;
    const cx = 64;
    const cy = 64;

    const starPts: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5 + (rand() - 0.5) * 0.08;
      const r = i % 2 === 0 ? 44 + (rand() - 0.5) * 5 : 21 + (rand() - 0.5) * 3;
      starPts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }

    // Soft warm glow smudge behind star (crayon chalk smudge, not neon!)
    const smudge = sCtx.createRadialGradient(cx, cy, 8, cx, cy, 56);
    smudge.addColorStop(0, 'rgba(255, 232, 138, 0.45)');
    smudge.addColorStop(0.6, 'rgba(255, 224, 118, 0.14)');
    smudge.addColorStop(1, 'rgba(255, 224, 118, 0)');
    sCtx.fillStyle = smudge;
    sCtx.fillRect(0, 0, 128, 128);

    // Fill star in warm crayon yellow with internal hatch strokes
    sCtx.save();
    sCtx.beginPath();
    sCtx.moveTo(starPts[0][0], starPts[0][1]);
    for (let i = 1; i < starPts.length; i++) {
      sCtx.lineTo(starPts[i][0], starPts[i][1]);
    }
    sCtx.closePath();
    sCtx.fillStyle = '#FFE484';
    sCtx.fill();
    sCtx.clip();

    for (let k = 0; k < 28; k++) {
      const sx1 = 16 + rand() * 96;
      const sy1 = 16 + rand() * 96;
      sCtx.strokeStyle = rand() > 0.4 ? '#FFD054' : '#FFF4C2';
      sCtx.globalAlpha = 0.55;
      sCtx.lineWidth = 4 + rand() * 4;
      sCtx.lineCap = 'round';
      sCtx.beginPath();
      sCtx.moveTo(sx1, sy1);
      sCtx.lineTo(sx1 + 18, sy1 - 12);
      sCtx.stroke();
    }
    sCtx.restore();

    // Sketched crayon outline of the star
    for (let pass = 0; pass < 2; pass++) {
      sCtx.beginPath();
      sCtx.moveTo(starPts[0][0] + (rand() - 0.5) * 2, starPts[0][1] + (rand() - 0.5) * 2);
      for (let i = 1; i < starPts.length; i++) {
        sCtx.lineTo(starPts[i][0] + (rand() - 0.5) * 2.5, starPts[i][1] + (rand() - 0.5) * 2.5);
      }
      sCtx.closePath();
      sCtx.strokeStyle = pass === 0 ? '#F4B942' : '#FFF7D6';
      sCtx.globalAlpha = pass === 0 ? 0.9 : 0.65;
      sCtx.lineWidth = pass === 0 ? 3.2 : 1.8;
      sCtx.lineJoin = 'round';
      sCtx.stroke();
    }

    cachedCrayonCanvases = {
      albedo: albedoCanvas,
      bump: bumpCanvas,
      star: starCanvas,
    };
  }

  const albedoMap = new THREE.CanvasTexture(cachedCrayonCanvases.albedo);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(cachedCrayonCanvases.bump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const starMap = new THREE.CanvasTexture(cachedCrayonCanvases.star);
  starMap.colorSpace = THREE.SRGBColorSpace;

  return { albedoMap, bumpMap, starMap };
}

function sphericalArcPoints(
  radius: number,
  segments: number,
  startLatDeg: number,
  startLonDeg: number,
  endLatDeg: number,
  endLonDeg: number,
  elevationLift: number
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const lat1 = THREE.MathUtils.degToRad(startLatDeg);
  const lon1 = THREE.MathUtils.degToRad(startLonDeg);
  const lat2 = THREE.MathUtils.degToRad(endLatDeg);
  const lon2 = THREE.MathUtils.degToRad(endLonDeg);

  const v1 = new THREE.Vector3(
    Math.cos(lat1) * Math.sin(lon1),
    Math.sin(lat1),
    Math.cos(lat1) * Math.cos(lon1)
  ).normalize();

  const v2 = new THREE.Vector3(
    Math.cos(lat2) * Math.sin(lon2),
    Math.sin(lat2),
    Math.cos(lat2) * Math.cos(lon2)
  ).normalize();

  const angle = Math.acos(THREE.MathUtils.clamp(v1.dot(v2), -1, 1));
  const sinAngle = Math.sin(angle);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let dir: THREE.Vector3;
    if (sinAngle < 0.001) {
      dir = v1.clone().lerp(v2, t).normalize();
    } else {
      const a = Math.sin((1 - t) * angle) / sinAngle;
      const b = Math.sin(t * angle) / sinAngle;
      dir = new THREE.Vector3()
        .addScaledVector(v1, a)
        .addScaledVector(v2, b)
        .normalize();
    }
    // Slight organic hand-drawn wave along route
    const wave = Math.sin(t * Math.PI * 5.0) * 0.007;
    const arcRadius = radius + Math.sin(t * Math.PI) * elevationLift + wave;
    points.push(dir.multiplyScalar(arcRadius));
  }
  return points;
}

export function createEarthIntroScene(container: HTMLDivElement): EarthIntroController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const gl = renderer.getContext();
  const isSoftwareRenderer = isSoftwareWebGLContext(gl);

  const width = Math.max(container.clientWidth || window.innerWidth, 1);
  const height = Math.max(container.clientHeight || window.innerHeight, 1);

  renderer.setPixelRatio(isSoftwareRenderer ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  const computeCameraDistance = (aspect: number): number => {
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(38 / 2));
    const minHalfWidth = 1.48;
    const neededZ = minHalfWidth / (tanHalfFov * Math.max(aspect, 0.42));
    return Math.max(5.8, neededZ);
  };
  let currentAspect = width / height;
  camera.position.set(0, 0, computeCameraDistance(currentAspect));

  // Warm picture-book illustration lighting: soft diffuse shading, ZERO plastic specular glare
  const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.45);
  keyLight.position.set(4.2, 2.8, 4.4);
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x16345e, 1.35);
  scene.add(hemiLight);

  const fillLight = new THREE.DirectionalLight(0xaad2ff, 0.55);
  fillLight.position.set(-4.0, -1.5, 2.2);
  scene.add(fillLight);

  // Composite Crayon Earth Root
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  const tiltedEarthGroup = new THREE.Group();
  tiltedEarthGroup.rotation.z = THREE.MathUtils.degToRad(15);
  tiltedEarthGroup.rotation.x = THREE.MathUtils.degToRad(10);
  heroRoot.add(tiltedEarthGroup);

  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const { albedoMap, bumpMap, starMap } = createCrayonEarthAssets(maxAniso);

  // 1. Primary Matte Crayon 3D Earth Sphere (MeshLambertMaterial = zero plastic shine, authentic paper/wax depth)
  const earthGeo = new THREE.SphereGeometry(1, 52, 36);
  const earthMat = new THREE.MeshLambertMaterial({
    map: albedoMap,
    bumpMap,
    bumpScale: 0.032,
    emissive: new THREE.Color('#0B2242'),
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 1,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  tiltedEarthGroup.add(earthMesh);

  // 2. Organic Hand-Sketched Crayon Outer Contour (Inverted-Hull BackSide with wavy vertex displacement & wax grain alpha)
  const outlineGeo = new THREE.SphereGeometry(1.036, 48, 36);
  const outlineMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#CBE4FF') },
      uOpacity: { value: 1.0 },
      uTimeStep: { value: 0.0 },
    },
    vertexShader: `
      uniform float uTimeStep;
      varying vec3 vObjPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        // Gentle hand-drawn contour irregularity so silhouette is not a perfect machine circle
        float wobble =
          sin(position.x * 6.0 + position.y * 4.5 + uTimeStep * 0.4) * 0.012 +
          cos(position.y * 8.0 - position.z * 5.0) * 0.008;
        vec3 displaced = position + normal * wobble;
        vObjPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vObjPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        // BackSide normal points outward; rim highlight where silhouette turns
        float ndv = abs(dot(normalize(vNormal), viewDir));
        float band = smoothstep(0.05, 0.34, ndv) * (1.0 - smoothstep(0.44, 0.72, ndv));
        // Crayon tooth texture along the hand-drawn outline
        float tooth = 0.68 + 0.32 * hash(floor(vObjPos.xy * 55.0));
        float alpha = band * tooth * 0.72 * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
  tiltedEarthGroup.add(outlineMesh);

  // 3. Hand-Drawn Crayon Dashed Travel Route (Act 2 across front hemisphere)
  const orbitPts = sphericalArcPoints(1.04, 96, -24, -62, 22, 66, 0.036);
  const orbitCurve = new THREE.CatmullRomCurve3(orbitPts);
  const orbitTubeGeo = new THREE.TubeGeometry(orbitCurve, 100, 0.015, 6, false);
  const orbitDashMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uColor: { value: new THREE.Color('#FFF0B2') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      void main() {
        if (vUv.x > uProgress || uProgress <= 0.001) discard;
        // Hand-drawn uneven dashed strokes
        float dashPos = vUv.x * 16.5 + sin(vUv.x * 23.0) * 0.14;
        float dashFrac = fract(dashPos);
        if (dashFrac > 0.58) discard;

        float grain = 0.65 + 0.35 * hash(floor(vUv * vec2(220.0, 24.0)));
        float edgeSoft = smoothstep(0.0, 0.1, dashFrac) * (1.0 - smoothstep(0.46, 0.58, dashFrac));
        float fadeStart = smoothstep(0.0, 0.08, vUv.x);
        float alpha = edgeSoft * grain * fadeStart * 0.92 * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const orbitArcMesh = new THREE.Mesh(orbitTubeGeo, orbitDashMat);
  heroRoot.add(orbitArcMesh);

  // 4. Hand-Drawn Crayon Little Star Explorer + 2 Twinkle Companion Stars
  const starMat = new THREE.SpriteMaterial({
    map: starMap,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const explorerStar = new THREE.Sprite(starMat);
  explorerStar.scale.set(0.24, 0.24, 1);
  heroRoot.add(explorerStar);

  const twinkleStarMatA = new THREE.SpriteMaterial({
    map: starMap,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const twinkleStarA = new THREE.Sprite(twinkleStarMatA);
  twinkleStarA.scale.set(0.14, 0.14, 1);
  heroRoot.add(twinkleStarA);

  const twinkleStarMatB = new THREE.SpriteMaterial({
    map: starMap,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const twinkleStarB = new THREE.Sprite(twinkleStarMatB);
  twinkleStarB.scale.set(0.11, 0.11, 1);
  heroRoot.add(twinkleStarB);

  // 5. Act 4 Outer Crayon Dashed Horizon Arc
  const horizonPts = sphericalArcPoints(1.18, 84, -26, -54, 24, 60, 0.025);
  const horizonCurve = new THREE.CatmullRomCurve3(horizonPts);
  const horizonGeo = new THREE.TubeGeometry(horizonCurve, 84, 0.011, 6, false);
  const horizonMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uColor: { value: new THREE.Color('#DCEEFF') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      void main() {
        if (vUv.x > uProgress || uProgress <= 0.001) discard;
        float dashPos = vUv.x * 15.0;
        float dashFrac = fract(dashPos);
        if (dashFrac > 0.52) discard;
        float grain = 0.65 + 0.35 * hash(floor(vUv * vec2(180.0, 20.0)));
        float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(uProgress, max(0.0, uProgress - 0.15), vUv.x);
        gl_FragColor = vec4(uColor, edgeFade * grain * 0.72 * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const horizonArcMesh = new THREE.Mesh(horizonGeo, horizonMat);
  horizonArcMesh.rotation.z = THREE.MathUtils.degToRad(-12);
  heroRoot.add(horizonArcMesh);

  // Pre-allocated vectors for zero per-frame allocations
  const _starPos = new THREE.Vector3();
  const _twinklePos = new THREE.Vector3();
  const _zAxis = new THREE.Vector3(0, 0, 1);

  const handleResize = () => {
    const w = Math.max(container.clientWidth || window.innerWidth, 1);
    const h = Math.max(container.clientHeight || window.innerHeight, 1);
    currentAspect = w / h;
    camera.aspect = currentAspect;
    camera.position.z = computeCameraDistance(currentAspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize);

  const initialSpinY = THREE.MathUtils.degToRad(115);
  let disposed = false;

  // --- 5.5-Second Crayon Cosmic Adventure Choreography ---
  const renderAt = (rawElapsedSec: number) => {
    if (disposed) return;

    const elapsedSec = THREE.MathUtils.clamp(rawElapsedSec, 0, INTRO_TOTAL_DURATION_SEC);
    const isPortrait = currentAspect < 0.85;
    const upperTargetY = isPortrait ? 0.90 : 0.68;
    const upperTargetScale = isPortrait ? 0.63 : 0.59;
    const centerScale = isPortrait ? 0.94 : 0.96;

    // --- STAGE 2 (0.18s - 1.22s): Crayon Earth approaches after starry sky awakens ---
    let earthZ = 0;
    let earthY = 0;
    let earthScale = centerScale;
    let earthOpacity = 1.0;
    let wobbleZ = 0;

    if (elapsedSec < 0.18) {
      earthZ = -5.4;
      earthScale = 0.42;
      earthOpacity = 0.0;
    } else if (elapsedSec < 1.22) {
      const tArr = (elapsedSec - 0.18) / 1.04;
      const p1 = easeOutSoftBack(tArr);
      earthZ = THREE.MathUtils.lerp(-5.4, 0, easeOutCubic(tArr));
      earthScale = THREE.MathUtils.lerp(0.42, centerScale, p1);
      earthOpacity = easeOutQuart(Math.min((elapsedSec - 0.18) / 0.24, 1));
      wobbleZ = Math.sin(tArr * Math.PI * 2.2) * 0.055 * (1 - tArr);
    } else if (elapsedSec < 2.22) {
      // --- STAGE 3 (1.22s - 2.22s): Holds centered while hand-drawn star explores globe ---
      earthZ = 0;
      earthY = Math.sin((elapsedSec - 1.22) * 3.8) * 0.015;
      earthScale = centerScale;
      wobbleZ = Math.sin((elapsedSec - 1.22) * 3.2) * 0.025;
    } else if (elapsedSec < 2.68) {
      // --- STAGE 4 (2.22s - 2.68s): Gently scales down & lifts to upper-center ---
      const p3 = easeInOutCubic((elapsedSec - 2.22) / 0.46);
      earthY = THREE.MathUtils.lerp(0, upperTargetY, p3);
      earthScale = THREE.MathUtils.lerp(centerScale, upperTargetScale, p3);
      wobbleZ = Math.sin(p3 * Math.PI) * 0.035;
    } else if (elapsedSec < 4.75) {
      // --- STAGE 4 & 5 (2.68s - 4.75s): Calm storybook rotation in upper-center ---
      earthY = upperTargetY + Math.sin((elapsedSec - 2.68) * 2.1) * 0.012;
      earthScale = upperTargetScale;
    } else {
      // --- STAGE 6 (4.75s - 5.50s): Shrinks gently & fades seamlessly out ---
      const p6 = easeInOutCubic((elapsedSec - 4.75) / 0.62);
      earthY = upperTargetY;
      earthScale = upperTargetScale * THREE.MathUtils.lerp(1.0, 0.82, p6);
      earthOpacity = 1.0 - p6;
    }

    heroRoot.position.set(0, earthY, earthZ);
    heroRoot.scale.setScalar(earthScale);

    // Continuous Earth self-rotation across all acts
    const spinAct1 = Math.max(0, Math.min(elapsedSec - 0.18, 1.04)) * 0.74;
    const spinAct2 = Math.max(0, Math.min(elapsedSec - 1.22, 1.0)) * 0.36;
    const spinCalm = Math.max(0, elapsedSec - 2.22) * 0.17;
    earthMesh.rotation.y = initialSpinY + spinAct1 + spinAct2 + spinCalm;

    // Subtle stop-motion paper boil (~6 fps) on contour outline for true hand-drawn animation feel
    outlineMat.uniforms.uTimeStep.value = Math.floor(elapsedSec * 6.0);
    outlineMat.uniforms.uOpacity.value = earthOpacity;

    tiltedEarthGroup.rotation.z = THREE.MathUtils.degToRad(15) + wobbleZ;
    tiltedEarthGroup.rotation.x = THREE.MathUtils.degToRad(10) + Math.sin(elapsedSec * 1.3) * 0.024;
    earthMat.opacity = earthOpacity;

    // --- Hand-Drawn Crayon Star & Dashed Travel Route (Stage 3: 1.18s - 2.22s) ---
    if (elapsedSec >= 1.18 && elapsedSec <= 2.85) {
      const orbitP = easeInOutCubic((elapsedSec - 1.18) / 1.0);
      orbitDashMat.uniforms.uProgress.value = orbitP;

      let arcAlpha = 1.0;
      if (elapsedSec > 2.22) {
        arcAlpha = 1.0 - easeOutCubic((elapsedSec - 2.22) / 0.58);
      }
      orbitDashMat.uniforms.uOpacity.value = arcAlpha * earthOpacity;

      if (elapsedSec <= 2.28) {
        orbitCurve.getPointAt(THREE.MathUtils.clamp(orbitP, 0, 1), _starPos);
        explorerStar.position.copy(_starPos);
        const bob = 1 + Math.sin(elapsedSec * 12) * 0.1;
        explorerStar.scale.setScalar(0.24 * bob);
        starMat.rotation = elapsedSec * 1.4;

        const fadeIn = Math.min((elapsedSec - 1.18) / 0.14, 1);
        const fadeOut = elapsedSec > 2.08 ? 1.0 - Math.min((elapsedSec - 2.08) / 0.2, 1) : 1.0;
        starMat.opacity = fadeIn * fadeOut * earthOpacity;
      } else {
        starMat.opacity = 0;
      }
    } else {
      orbitDashMat.uniforms.uProgress.value = 0;
      orbitDashMat.uniforms.uOpacity.value = 0;
      starMat.opacity = 0;
    }

    // --- Playful Crayon Companion Star Twinkles (Stage 3 climax & Stage 4/5 orbit) ---
    if (elapsedSec >= 1.98 && elapsedSec <= 2.58) {
      const twP = (elapsedSec - 1.98) / 0.6;
      orbitCurve.getPointAt(0.92, _twinklePos);
      twinkleStarA.position.set(_twinklePos.x + 0.14, _twinklePos.y + 0.16, _twinklePos.z + 0.08);
      twinkleStarMatA.opacity = Math.sin(twP * Math.PI) * 0.92 * earthOpacity;
      twinkleStarMatA.rotation = -elapsedSec * 1.2;

      twinkleStarB.position.set(_twinklePos.x - 0.16, _twinklePos.y + 0.22, _twinklePos.z + 0.05);
      twinkleStarMatB.opacity = Math.sin(twP * Math.PI) * 0.78 * earthOpacity;
      twinkleStarMatB.rotation = elapsedSec * 1.5;
    } else if (elapsedSec >= 2.95) {
      const act4P = Math.min((elapsedSec - 2.95) / 0.55, 1);
      horizonCurve.getPointAt(THREE.MathUtils.clamp(act4P * 0.88, 0, 1), _twinklePos);
      twinkleStarA.position.copy(_twinklePos).applyAxisAngle(_zAxis, THREE.MathUtils.degToRad(-12));
      twinkleStarMatA.opacity = act4P * 0.88 * earthOpacity;
      twinkleStarMatA.rotation = elapsedSec * 0.75;
      twinkleStarMatB.opacity = 0;
    } else {
      twinkleStarMatA.opacity = 0;
      twinkleStarMatB.opacity = 0;
    }

    // --- Stage 4 Outer Crayon Dashed Horizon Arc (2.82s - 5.4s) ---
    if (elapsedSec >= 2.82) {
      const horP = easeOutCubic((elapsedSec - 2.82) / 0.8);
      horizonMat.uniforms.uProgress.value = horP;
      horizonMat.uniforms.uOpacity.value = Math.min(horP * 1.4, 1.0) * earthOpacity;
    } else {
      horizonMat.uniforms.uProgress.value = 0;
      horizonMat.uniforms.uOpacity.value = 0;
    }

    renderer.render(scene, camera);
  };

  renderAt(0);

  return {
    renderAt,
    isSoftwareRenderer,
    dispose: () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);

      earthGeo.dispose();
      earthMat.dispose();
      albedoMap.dispose();
      bumpMap.dispose();
      starMap.dispose();

      outlineGeo.dispose();
      outlineMat.dispose();
      orbitTubeGeo.dispose();
      orbitDashMat.dispose();
      starMat.dispose();
      twinkleStarMatA.dispose();
      twinkleStarMatB.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();

      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
