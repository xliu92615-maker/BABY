import * as THREE from 'three';

export interface EarthIntroController {
  renderAt: (elapsedSec: number) => void;
  dispose: () => void;
  isSoftwareRenderer: boolean;
}

const TOTAL_TIMELINE_SEC = 8.0;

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

function lonLatToXY(lon: number, lat: number, width: number, height: number): [number, number] {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

function drawSmoothContinent(
  ctx: CanvasRenderingContext2D,
  coords: Array<[number, number]>,
  width: number,
  height: number
) {
  if (coords.length < 3) return;
  const pts = coords.map(([lon, lat]) => lonLatToXY(lon, lat, width, height));
  ctx.beginPath();
  const last = pts[pts.length - 1];
  const first = pts[0];
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const midX = (curr[0] + next[0]) * 0.5;
    const midY = (curr[1] + next[1]) * 0.5;
    ctx.quadraticCurveTo(curr[0], curr[1], midX, midY);
  }
  ctx.closePath();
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
    [120.2, 22.0], [121.0, 21.9], [121.9, 25.1], [120.9, 25.2],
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

interface EarthTextures {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

let cachedCanvases: {
  albedo: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  bump: HTMLCanvasElement;
} | null = null;

function createEarthTextures(maxAnisotropy: number): EarthTextures {
  const width = 1024;
  const height = 512;

  if (!cachedCanvases) {
    // 1. Albedo Canvas: rich deep sapphire ocean + luminous soft blue-white continents
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = width;
    albedoCanvas.height = height;
    const aCtx = albedoCanvas.getContext('2d')!;

  const oceanGrad = aCtx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0.0, '#0A254B');
  oceanGrad.addColorStop(0.24, '#0F3870');
  oceanGrad.addColorStop(0.5, '#154B91');
  oceanGrad.addColorStop(0.76, '#0F3870');
  oceanGrad.addColorStop(1.0, '#0A254B');
  aCtx.fillStyle = oceanGrad;
  aCtx.fillRect(0, 0, width, height);

  // Subtle oceanic depth variation
  for (let i = 0; i < 14; i++) {
    const cx = (i * 173) % width;
    const cy = 64 + ((i * 97) % (height - 128));
    const rad = 75 + (i % 4) * 32;
    const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, 'rgba(56, 134, 226, 0.22)');
    g.addColorStop(1, 'rgba(15, 56, 112, 0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Subtle cartographic parallels & meridians so 3D rotation is unmistakably clear
  aCtx.strokeStyle = 'rgba(165, 208, 255, 0.14)';
  aCtx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = lonLatToXY(0, lat, width, height);
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(width, y);
    aCtx.stroke();
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const [x] = lonLatToXY(lon, 0, width, height);
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    aCtx.lineTo(x, height);
    aCtx.stroke();
  }

  // Soft coastal shallow-water shelf around landmasses
  aCtx.strokeStyle = 'rgba(130, 198, 255, 0.38)';
  aCtx.lineWidth = 7;
  aCtx.lineJoin = 'round';
  for (const poly of CONTINENT_POLYGONS) {
    drawSmoothContinent(aCtx, poly, width, height);
    aCtx.stroke();
  }

  // Crisp luminous blue-white continents
  const landGrad = aCtx.createLinearGradient(0, 30, width, height - 30);
  landGrad.addColorStop(0, '#EDF6FF');
  landGrad.addColorStop(0.5, '#CFE6FF');
  landGrad.addColorStop(1, '#E4F1FF');
  aCtx.fillStyle = landGrad;
  aCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  aCtx.lineWidth = 1.6;
  for (const poly of CONTINENT_POLYGONS) {
    drawSmoothContinent(aCtx, poly, width, height);
    aCtx.fill();
    aCtx.stroke();
  }

  // Polar ice rim
  const northCap = aCtx.createLinearGradient(0, 0, 0, 28);
  northCap.addColorStop(0, 'rgba(226, 242, 255, 0.48)');
  northCap.addColorStop(1, 'rgba(226, 242, 255, 0)');
  aCtx.fillStyle = northCap;
  aCtx.fillRect(0, 0, width, 28);

  const southCap = aCtx.createLinearGradient(0, height - 30, 0, height);
  southCap.addColorStop(0, 'rgba(226, 242, 255, 0)');
  southCap.addColorStop(1, 'rgba(226, 242, 255, 0.55)');
  aCtx.fillStyle = southCap;
  aCtx.fillRect(0, height - 30, width, 30);

  // 2. Roughness Canvas (oceans smoother ~0.35, continents matte ~0.78)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(92, 92, 92)';
  rCtx.fillRect(0, 0, width, height);
  rCtx.fillStyle = 'rgb(202, 202, 202)';
  for (const poly of CONTINENT_POLYGONS) {
    drawSmoothContinent(rCtx, poly, width, height);
    rCtx.fill();
  }

  // 3. Bump Canvas (continents gently raised)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = 'rgb(70, 70, 70)';
  bCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = 'rgb(198, 198, 198)';
  for (const poly of CONTINENT_POLYGONS) {
    drawSmoothContinent(bCtx, poly, width, height);
    bCtx.fill();
  }

    cachedCanvases = {
      albedo: albedoCanvas,
      roughness: roughCanvas,
      bump: bumpCanvas,
    };
  }

  const albedoMap = new THREE.CanvasTexture(cachedCanvases.albedo);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(cachedCanvases.roughness);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(cachedCanvases.bump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { albedoMap, roughnessMap, bumpMap };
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
    const arcRadius = radius + Math.sin(t * Math.PI) * elevationLift;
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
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

  // Fast, high-contrast 3-point space cinema lighting (no slow PMREM shader pre-pass)
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.85);
  keyLight.position.set(4.5, 2.4, 4.4);
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(0x96cbff, 0x092042, 1.05);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x7cc4ff, 1.7);
  rimLight.position.set(-4.2, -1.2, -3.6);
  scene.add(rimLight);

  // Composite 3D Earth Group
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  const tiltedEarthGroup = new THREE.Group();
  tiltedEarthGroup.rotation.z = THREE.MathUtils.degToRad(16);
  tiltedEarthGroup.rotation.x = THREE.MathUtils.degToRad(10);
  heroRoot.add(tiltedEarthGroup);

  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const { albedoMap, roughnessMap, bumpMap } = createEarthTextures(maxAniso);

  // 1. Primary 3D Earth Sphere
  const earthGeo = new THREE.SphereGeometry(1, 52, 36);
  const earthMat = new THREE.MeshStandardMaterial({
    map: albedoMap,
    roughnessMap,
    bumpMap,
    bumpScale: 0.025,
    roughness: 0.9,
    metalness: 0.06,
    emissive: new THREE.Color('#08234A'),
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 1,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  tiltedEarthGroup.add(earthMesh);

  // 2. Subtle Inner Atmospheric Limb Rim (Fresnel front shell)
  const atmoInnerGeo = new THREE.SphereGeometry(1.03, 48, 32);
  const atmoInnerMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#80C6FF') },
      uOpacity: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float rim = 1.0 - max(0.0, dot(viewDir, normalize(vNormal)));
        float glow = pow(rim, 2.9) * 0.56;
        gl_FragColor = vec4(uColor, glow * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const atmoInnerMesh = new THREE.Mesh(atmoInnerGeo, atmoInnerMat);
  tiltedEarthGroup.add(atmoInnerMesh);

  // 3. Soft Outer Atmospheric Halo (BackSide subtle rim aura)
  const atmoOuterGeo = new THREE.SphereGeometry(1.11, 40, 28);
  const atmoOuterMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#5AA6F2') },
      uOpacity: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float ndv = clamp(dot(normalize(vNormal), -viewDir), 0.0, 1.0);
        float intensity = pow(ndv, 3.8) * 0.42;
        gl_FragColor = vec4(uColor, intensity * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const atmoOuterMesh = new THREE.Mesh(atmoOuterGeo, atmoOuterMat);
  tiltedEarthGroup.add(atmoOuterMesh);

  // 4. Act 2 Orbital Explorer Light Trail (sweeps across visible front hemisphere)
  const orbitPts = sphericalArcPoints(1.036, 96, -24, -64, 24, 68, 0.035);
  const orbitCurve = new THREE.CatmullRomCurve3(orbitPts);
  const orbitTubeGeo = new THREE.TubeGeometry(orbitCurve, 100, 0.0135, 8, false);
  const orbitTubeMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uColorHead: { value: new THREE.Color('#FFFFFF') },
      uColorTail: { value: new THREE.Color('#70BEFF') },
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
      uniform vec3 uColorHead;
      uniform vec3 uColorTail;
      varying vec2 vUv;
      void main() {
        if (vUv.x > uProgress || uProgress <= 0.001) discard;
        float distFromHead = clamp((uProgress - vUv.x) / 0.6, 0.0, 1.0);
        float tailFade = pow(1.0 - distFromHead, 1.5);
        float residualArc = smoothstep(0.0, 0.15, vUv.x) * 0.28;
        float alpha = max(tailFade, residualArc) * 0.95 * uOpacity;
        vec3 col = mix(uColorHead, uColorTail, distFromHead);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbitArcMesh = new THREE.Mesh(orbitTubeGeo, orbitTubeMat);
  heroRoot.add(orbitArcMesh);

  // 5. Explorer Luminous Dot + Soft Halo + Completion Pulse Ring
  const explorerGroup = new THREE.Group();
  heroRoot.add(explorerGroup);

  const dotCoreGeo = new THREE.SphereGeometry(0.036, 16, 16);
  const dotCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    transparent: true,
    opacity: 0,
  });
  const dotCoreMesh = new THREE.Mesh(dotCoreGeo, dotCoreMat);
  explorerGroup.add(dotCoreMesh);

  const dotHaloGeo = new THREE.SphereGeometry(0.105, 16, 16);
  const dotHaloMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#92CEFF') },
      uOpacity: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float rim = max(0.0, dot(normalize(vViewPos), normalize(vNormal)));
        float glow = pow(rim, 2.2) * 0.95;
        gl_FragColor = vec4(uColor, glow * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dotHaloMesh = new THREE.Mesh(dotHaloGeo, dotHaloMat);
  explorerGroup.add(dotHaloMesh);

  // Completion pulse ring around globe / explorer climax
  const pulseRingGeo = new THREE.RingGeometry(0.96, 1.04, 64);
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#A6D6FF'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRingMesh = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  heroRoot.add(pulseRingMesh);

  // 6. Act 4 Soft Outer Horizon Light Arc
  const horizonPts = sphericalArcPoints(1.16, 84, -28, -55, 24, 62, 0.02);
  const horizonCurve = new THREE.CatmullRomCurve3(horizonPts);
  const horizonGeo = new THREE.TubeGeometry(horizonCurve, 84, 0.007, 8, false);
  const horizonMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uColor: { value: new THREE.Color('#95CCFF') },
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
      void main() {
        if (vUv.x > uProgress || uProgress <= 0.001) discard;
        float edgeFade = smoothstep(0.0, 0.2, vUv.x) * smoothstep(uProgress, max(0.0, uProgress - 0.15), vUv.x);
        gl_FragColor = vec4(uColor, edgeFade * 0.6 * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const horizonArcMesh = new THREE.Mesh(horizonGeo, horizonMat);
  horizonArcMesh.rotation.z = THREE.MathUtils.degToRad(-12);
  heroRoot.add(horizonArcMesh);

  // Pre-allocated vector for zero per-frame allocations
  const _explorerPos = new THREE.Vector3();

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

  const renderAt = (rawElapsedSec: number) => {
    if (disposed) return;

    const elapsedSec = THREE.MathUtils.clamp(rawElapsedSec, 0, TOTAL_TIMELINE_SEC);
    const isPortrait = currentAspect < 0.85;
    const upperTargetY = isPortrait ? 0.90 : 0.68;
    const upperTargetScale = isPortrait ? 0.63 : 0.59;
    const centerScale = isPortrait ? 0.94 : 0.96;

    // --- ACT 1 (0.0s - 1.5s): Earth approaches from far distance & settles at center ---
    let earthZ = 0;
    let earthY = 0;
    let earthScale = centerScale;
    let earthOpacity = 1.0;

    if (elapsedSec < 1.5) {
      const p1 = easeOutCubic(elapsedSec / 1.5);
      earthZ = THREE.MathUtils.lerp(-5.4, 0, p1);
      earthScale = THREE.MathUtils.lerp(0.42, centerScale, p1);
      earthOpacity = THREE.MathUtils.lerp(0.25, 1.0, easeOutQuart(Math.min(elapsedSec / 0.25, 1)));
    } else if (elapsedSec < 3.0) {
      // --- ACT 2 (1.5s - 3.0s): Holds centered while explorer light dot orbits ---
      earthZ = 0;
      earthY = 0;
      earthScale = centerScale;
    } else if (elapsedSec < 3.65) {
      // --- ACT 3 (3.0s - 3.65s): Scales down slightly & glides cleanly to upper-center ---
      const p3 = easeInOutCubic((elapsedSec - 3.0) / 0.65);
      earthY = THREE.MathUtils.lerp(0, upperTargetY, p3);
      earthScale = THREE.MathUtils.lerp(centerScale, upperTargetScale, p3);
    } else if (elapsedSec < 7.0) {
      // --- ACT 4 & 5 (3.65s - 7.0s): Calmly rotates in upper-center ---
      earthY = upperTargetY;
      earthScale = upperTargetScale;
    } else {
      // --- ACT 6 (7.0s - 8.0s): Shrinks gently & fades seamlessly out ---
      const p6 = easeInOutCubic((elapsedSec - 7.0) / 0.82);
      earthY = upperTargetY;
      earthScale = upperTargetScale * THREE.MathUtils.lerp(1.0, 0.82, p6);
      earthOpacity = 1.0 - p6;
    }

    heroRoot.position.set(0, earthY, earthZ);
    heroRoot.scale.setScalar(earthScale);

    // Continuous Earth self-rotation across all acts
    const spinAct1 = Math.min(elapsedSec, 1.5) * 0.56;
    const spinAct2 = Math.max(0, Math.min(elapsedSec - 1.5, 1.5)) * 0.28;
    const spinCalm = Math.max(0, elapsedSec - 3.0) * 0.13;
    earthMesh.rotation.y = initialSpinY + spinAct1 + spinAct2 + spinCalm;

    // Gentle axial breathing tilt
    const breathTilt = Math.sin(elapsedSec * 0.9) * 0.025;
    tiltedEarthGroup.rotation.x = THREE.MathUtils.degToRad(10) + breathTilt;

    earthMat.opacity = earthOpacity;
    atmoInnerMat.uniforms.uOpacity.value = earthOpacity;
    atmoOuterMat.uniforms.uOpacity.value = earthOpacity;

    // --- Explorer Light Dot & Surface Arc Trail (Act 2: 1.5s - 3.0s) ---
    if (elapsedSec >= 1.48 && elapsedSec <= 3.9) {
      const orbitP = easeInOutCubic((elapsedSec - 1.48) / 1.42);
      orbitTubeMat.uniforms.uProgress.value = orbitP;

      let arcAlpha = 1.0;
      if (elapsedSec > 3.0) {
        arcAlpha = 1.0 - easeOutCubic((elapsedSec - 3.0) / 0.85);
      }
      orbitTubeMat.uniforms.uOpacity.value = arcAlpha * earthOpacity;

      if (elapsedSec <= 3.05) {
        orbitCurve.getPointAt(THREE.MathUtils.clamp(orbitP, 0, 1), _explorerPos);
        explorerGroup.position.copy(_explorerPos);
        const dotFadeIn = Math.min((elapsedSec - 1.48) / 0.18, 1);
        const dotFadeOut = elapsedSec > 2.85 ? 1.0 - Math.min((elapsedSec - 2.85) / 0.2, 1) : 1.0;
        const dotOpacity = dotFadeIn * dotFadeOut * earthOpacity;
        dotCoreMat.opacity = dotOpacity;
        dotHaloMat.uniforms.uOpacity.value = dotOpacity;
      } else {
        dotCoreMat.opacity = 0;
        dotHaloMat.uniforms.uOpacity.value = 0;
      }
    } else {
      orbitTubeMat.uniforms.uProgress.value = 0;
      orbitTubeMat.uniforms.uOpacity.value = 0;
      dotCoreMat.opacity = 0;
      dotHaloMat.uniforms.uOpacity.value = 0;
    }

    // --- Soft Climax Aura Pulse at end of Act 2 (2.78s - 3.45s) ---
    if (elapsedSec >= 2.78 && elapsedSec <= 3.5) {
      const pulseP = (elapsedSec - 2.78) / 0.72;
      const ringScale = THREE.MathUtils.lerp(1.0, 1.38, easeOutCubic(pulseP));
      pulseRingMesh.scale.setScalar(ringScale);
      pulseRingMat.opacity = Math.sin(pulseP * Math.PI) * 0.36 * earthOpacity;
    } else {
      pulseRingMat.opacity = 0;
    }

    // --- Act 4 Outer Horizon Arc (4.45s - 7.7s) ---
    if (elapsedSec >= 4.45) {
      const horP = easeOutCubic((elapsedSec - 4.45) / 1.05);
      horizonMat.uniforms.uProgress.value = horP;
      horizonMat.uniforms.uOpacity.value = Math.min(horP * 1.4, 1.0) * earthOpacity;
    } else {
      horizonMat.uniforms.uProgress.value = 0;
      horizonMat.uniforms.uOpacity.value = 0;
    }

    renderer.render(scene, camera);
  };

  // Render initial t=0 frame immediately so canvas is active on first paint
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
      roughnessMap.dispose();
      bumpMap.dispose();

      atmoInnerGeo.dispose();
      atmoInnerMat.dispose();
      atmoOuterGeo.dispose();
      atmoOuterMat.dispose();

      orbitTubeGeo.dispose();
      orbitTubeMat.dispose();
      dotCoreGeo.dispose();
      dotCoreMat.dispose();
      dotHaloGeo.dispose();
      dotHaloMat.dispose();
      pulseRingGeo.dispose();
      pulseRingMat.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();

      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
