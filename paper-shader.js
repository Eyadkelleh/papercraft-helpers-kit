// Nod-inspired tactile folded-paper shader & geometry crease analyzer for Three.js.
// Adopted techniques from n8n-io/nod (Apache 2.0):
// - 4-stop curated tonal color ramps (never muddy linear RGB multiply)
// - 3-point matte studio lighting (warm key lamp + room ambient + sky hemisphere + cool fill; zero plastic specular)
// - Dual-octave procedural paper-fiber tooth & mottle texture
// - Per-face micro-tonal variation + directional paper-sheet drift
// - Dihedral-angle crease & seam detection with fwidth() anti-aliased fold highlights & valleys
// - Dual-Gaussian soft contact + spill floor shadow

import * as THREE from "./node_modules/three/build/three.module.js";

// Deterministic PRNG for repeatable paper fiber texture and per-face variation
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedGrainTex = null;

/**
 * Generates a tileable 256x256 tactile paper fiber texture:
 * - R: fine paper tooth (high-frequency grain)
 * - G: subtle fiber directional streak
 * - B: broader warm/cool paper mottle
 */
export function getPaperGrainTexture() {
  if (cachedGrainTex) return cachedGrainTex;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const rand = mulberry32(0x50415045);

  // Base white noise + low-pass mottle grid (16x16 bilinear)
  const grid = 16;
  const mottleGrid = new Float32Array(grid * grid);
  for (let i = 0; i < mottleGrid.length; i++) mottleGrid[i] = rand();

  const sampleGrid = (u, v) => {
    const gx = u * grid;
    const gy = v * grid;
    const x0 = Math.floor(gx) % grid;
    const y0 = Math.floor(gy) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = mottleGrid[y0 * grid + x0];
    const b = mottleGrid[y0 * grid + x1];
    const c = mottleGrid[y1 * grid + x0];
    const d = mottleGrid[y1 * grid + x1];
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };

  // Horizontal micro-fiber streaks
  const rowBias = new Float32Array(size);
  for (let y = 0; y < size; y++) rowBias[y] = (rand() - 0.5) * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const tooth = rand();
      const fiber = Math.max(0, Math.min(1, 0.5 + rowBias[y] + (rand() - 0.5) * 0.65));
      const mottle = sampleGrid(x / size, y / size);
      data[idx] = Math.round(tooth * 255);
      data[idx + 1] = Math.round(fiber * 255);
      data[idx + 2] = Math.round(mottle * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  cachedGrainTex = tex;
  return tex;
}

/**
 * Converts any BufferGeometry into flat-shaded non-indexed papercraft geometry
 * with barycentric coords, true triangle heights, per-face variation, and
 * automatic dihedral-angle crease classification:
 *   0 = coplanar interior diagonal (invisible)
 *   1 = convex origami fold ridge (bright paper-edge catchlight)
 *   2 = sharp corner / silhouette / open seam (delicate dark seam + edge lip)
 *   3 = concave valley fold (soft valley darkening + crease line)
 */
export function preparePaperGeometry(inputGeom, seed = 1337) {
  const geom = inputGeom.index ? inputGeom.toNonIndexed() : inputGeom.clone();
  geom.computeVertexNormals();

  const pos = geom.attributes.position;
  const count = pos.count;
  const triCount = Math.floor(count / 3);

  const aBary = new Float32Array(count * 3);
  const aHeight = new Float32Array(count * 3);
  const aEdge = new Float32Array(count * 3);
  const aFace = new Float32Array(count * 3); // [randTone, randDrift, aoHint]
  const aSheet = new Float32Array(count * 2); // planar sheet UV per face for grain

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e0 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const triNormals = new Array(triCount);
  const triCenters = new Array(triCount);

  // Quantize vertex key so welded faces share edge keys reliably
  const qKey = (v) =>
    Math.round(v.x * 2000) + "," + Math.round(v.y * 2000) + "," + Math.round(v.z * 2000);

  // Map undirected edge -> list of { tri, edgeSlot, pA, pB }
  const edgeMap = new Map();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    v0.fromBufferAttribute(pos, i0);
    v1.fromBufferAttribute(pos, i0 + 1);
    v2.fromBufferAttribute(pos, i0 + 2);

    e0.subVectors(v1, v0);
    e1.subVectors(v2, v0);
    faceN.crossVectors(e0, e1).normalize();
    triNormals[t] = faceN.clone();
    triCenters[t] = new THREE.Vector3().add(v0).add(v1).add(v2).multiplyScalar(1 / 3);

    // Opposite edge of vertex 0 is (1,2), of vertex 1 is (2,0), of vertex 2 is (0,1)
    const verts = [v0.clone(), v1.clone(), v2.clone()];
    const keys = verts.map(qKey);
    const pairs = [
      [1, 2, 0], // edge opposite corner 0
      [2, 0, 1], // edge opposite corner 1
      [0, 1, 2], // edge opposite corner 2
    ];
    for (const [a, b, slot] of pairs) {
      const ka = keys[a];
      const kb = keys[b];
      const ek = ka < kb ? ka + "|" + kb : kb + "|" + ka;
      let list = edgeMap.get(ek);
      if (!list) {
        list = [];
        edgeMap.set(ek, list);
      }
      list.push({ tri: t, slot, mid: new THREE.Vector3().addVectors(verts[a], verts[b]).multiplyScalar(0.5) });
    }
  }

  // Classify each triangle's 3 opposite edges
  const triEdges = new Array(triCount);
  for (let t = 0; t < triCount; t++) triEdges[t] = [0, 0, 0];

  for (const list of edgeMap.values()) {
    if (list.length === 1) {
      // Open boundary / paper sheet edge -> crisp seam
      triEdges[list[0].tri][list[0].slot] = 2.0;
    } else if (list.length >= 2) {
      const a = list[0];
      const b = list[1];
      const nA = triNormals[a.tri];
      const nB = triNormals[b.tri];
      const dot = Math.max(-1, Math.min(1, nA.dot(nB)));
      const angle = Math.acos(dot); // radians

      let kind = 0.0;
      if (angle > 0.24) {
        // Check convex vs concave using vector from face A center to face B center
        const dirAB = new THREE.Vector3().subVectors(triCenters[b.tri], triCenters[a.tri]);
        const convexCheck = dirAB.dot(nA);
        if (convexCheck > 0.002) {
          kind = 3.0; // concave valley fold
        } else if (angle > 1.25) {
          kind = 2.0; // sharp 72deg+ corner seam
        } else {
          kind = 1.0; // crisp convex origami fold ridge
        }
      }
      for (const item of list) {
        triEdges[item.tri][item.slot] = kind;
      }
    }
  }

  const rand = mulberry32(seed);
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3(1, 0, 0);
  const tanU = new THREE.Vector3();
  const tanV = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    v0.fromBufferAttribute(pos, i0);
    v1.fromBufferAttribute(pos, i0 + 1);
    v2.fromBufferAttribute(pos, i0 + 2);

    const n = triNormals[t];
    // Overwrite vertex normals to strict flat face normal
    geom.attributes.normal.setXYZ(i0, n.x, n.y, n.z);
    geom.attributes.normal.setXYZ(i0 + 1, n.x, n.y, n.z);
    geom.attributes.normal.setXYZ(i0 + 2, n.x, n.y, n.z);

    // Triangle area * 2 and opposite edge lengths -> exact perpendicular heights
    e0.subVectors(v2, v1); // opposite v0
    e1.subVectors(v0, v2); // opposite v1
    e2.subVectors(v1, v0); // opposite v2
    const area2 = new THREE.Vector3().crossVectors(e2, e1).length();
    const h0 = area2 / Math.max(e0.length(), 1e-5);
    const h1 = area2 / Math.max(e1.length(), 1e-5);
    const h2 = area2 / Math.max(e2.length(), 1e-5);

    const edgeKinds = triEdges[t];
    const rTone = rand();
    const rDrift = rand();
    // Subtle downward AO hint for undersides
    const aoHint = 0.84 + 0.16 * Math.max(0, n.y * 0.5 + 0.5);

    // Build orthonormal tangent frame on face for consistent world-scale paper grain
    const ref = Math.abs(n.y) < 0.9 ? up : right;
    tanU.crossVectors(ref, n).normalize();
    tanV.crossVectors(n, tanU).normalize();

    const verts = [v0, v1, v2];
    for (let c = 0; c < 3; c++) {
      const vi = (i0 + c) * 3;
      aBary[vi] = c === 0 ? 1 : 0;
      aBary[vi + 1] = c === 1 ? 1 : 0;
      aBary[vi + 2] = c === 2 ? 1 : 0;

      aHeight[vi] = h0;
      aHeight[vi + 1] = h1;
      aHeight[vi + 2] = h2;

      aEdge[vi] = edgeKinds[0];
      aEdge[vi + 1] = edgeKinds[1];
      aEdge[vi + 2] = edgeKinds[2];

      aFace[vi] = rTone;
      aFace[vi + 1] = rDrift;
      aFace[vi + 2] = aoHint;

      const si = (i0 + c) * 2;
      aSheet[si] = verts[c].dot(tanU);
      aSheet[si + 1] = verts[c].dot(tanV);
    }
  }

  geom.attributes.normal.needsUpdate = true;
  geom.setAttribute("aBary", new THREE.BufferAttribute(aBary, 3));
  geom.setAttribute("aHeight", new THREE.BufferAttribute(aHeight, 3));
  geom.setAttribute("aEdge", new THREE.BufferAttribute(aEdge, 3));
  geom.setAttribute("aFace", new THREE.BufferAttribute(aFace, 3));
  geom.setAttribute("aSheet", new THREE.BufferAttribute(aSheet, 2));

  return geom;
}

const PAPER_VERT = /* glsl */ `
  attribute vec3 aBary;
  attribute vec3 aHeight;
  attribute vec3 aEdge;
  attribute vec3 aFace;
  attribute vec2 aSheet;

  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;
  varying vec3 vBary;
  varying vec3 vHeight;
  varying vec3 vEdge;
  varying vec3 vFace;
  varying vec2 vSheet;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vObjPos = position;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vBary = aBary;
    vHeight = aHeight;
    vEdge = aEdge;
    vFace = aFace;
    vSheet = aSheet;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PAPER_FRAG = /* glsl */ `
  uniform sampler2D uGrain;
  uniform vec3 uRamp[4];
  uniform vec3 uLampDir;
  uniform vec3 uFillDir;
  uniform float uGrainStrength;
  uniform float uGrainScale;
  uniform float uFoldStrength;
  uniform float uSeamStrength;
  uniform float uEmissive;
  uniform float uPulse;

  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;
  varying vec3 vBary;
  varying vec3 vHeight;
  varying vec3 vEdge;
  varying vec3 vFace;
  varying vec2 vSheet;

  vec3 sampleRamp(float t) {
    float x = clamp(t, 0.0, 1.0);
    vec3 c = mix(uRamp[0], uRamp[1], clamp(x / 0.34, 0.0, 1.0));
    c = mix(c, uRamp[2], clamp((x - 0.34) / 0.32, 0.0, 1.0));
    return mix(c, uRamp[3], clamp((x - 0.66) / 0.34, 0.0, 1.0));
  }

  float edgeLine(float d, float w, float fw) {
    return clamp((d + w) / fw + 0.5, 0.0, 1.0) - clamp((d - w) / fw + 0.5, 0.0, 1.0);
  }

  void main() {
    vec3 n = normalize(vNormalW);
    if (!gl_FrontFacing) n = -n;

    // 3-point matte studio lighting (Nod STYLE.light weights)
    float key = max(dot(n, uLampDir), 0.0);
    float sky = 0.5 + 0.5 * n.y;
    float fill = max(dot(n, uFillDir), 0.0);
    float light = 0.52 * key + 0.19 + 0.21 * sky + 0.12 * fill;

    // Subtle matte Fresnel rim lift so folded silhouettes read cleanly against light tile
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 2.6);

    // Dual-octave paper grain & mottle
    vec2 uv = vSheet * uGrainScale;
    vec3 g1 = texture2D(uGrain, uv).rgb;
    vec3 g2 = texture2D(uGrain, uv * 2.63 + 0.37).rgb;
    float tooth = (g1.r - 0.5) * 0.62 + (g2.r - 0.5) * 0.38;
    float mottle = (g1.b - 0.5) * 0.065 + (g2.g - 0.5) * 0.045;

    // Per-face tonal variation + directional paper-sheet drift
    float t = light + (vFace.x - 0.5) * 0.085;
    float driftAng = vFace.y * 6.283185;
    t += dot(vObjPos, vec3(cos(driftAng), sin(driftAng), cos(driftAng * 1.7))) * 0.045;
    t += vObjPos.y * 0.035;
    t *= vFace.z; // subtle underside AO

    // Anti-aliased origami folds, seams & valley creases
    vec3 d = vBary * vHeight;
    vec3 fw = max(fwidth(d), vec3(1e-4));
    float fold = 0.0;
    float seam = 0.0;
    float valley = 0.0;
    float lip = 0.0;

    for (int i = 0; i < 3; i++) {
      float kind = vEdge[i];
      if (kind > 2.5) {
        // Concave valley fold
        valley = max(valley, 1.0 - smoothstep(0.0, 0.085, d[i]));
        seam = max(seam, edgeLine(d[i], 0.011, fw[i] * 1.25));
      } else if (kind > 1.5) {
        // Sharp corner / paper sheet seam + tiny light-catching lip
        float w = 0.010 * (0.72 + 0.55 * g1.b);
        seam = max(seam, edgeLine(d[i], w, fw[i] * 1.2));
        lip = max(lip, edgeLine(d[i] - 0.024, 0.012, fw[i] * 1.6));
      } else if (kind > 0.5) {
        // Convex origami fold ridge -> crisp paper highlight
        fold = max(fold, edgeLine(d[i], 0.013, fw[i] * 1.3));
      }
    }

    t -= valley * 0.14;
    t += lip * 0.055;
    t += fold * uFoldStrength;
    t -= seam * uSeamStrength;
    t += rim * 0.065;

    // Tactile paper tooth (slightly stronger in shadows, just like real matte cardstock)
    t += (tooth * mix(0.14, 0.075, clamp(light, 0.0, 1.0)) + mottle) * uGrainStrength;

    // Emissive core boost (for luminous crystal cores)
    if (uEmissive > 0.01) {
      t = mix(t, 0.86 + 0.14 * uPulse + rim * 0.12, uEmissive);
    }

    vec3 col = sampleRamp(t);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Creates a Nod-style folded-paper ShaderMaterial from a 4-stop hex ramp:
 * [deepShadow, midShadow, bodyColor, highlightColor]
 */
export function createPaperMaterial(rampHex4, options = {}) {
  const ramp = rampHex4.map((hex) => new THREE.Color(hex));
  return new THREE.ShaderMaterial({
    uniforms: {
      uGrain: { value: getPaperGrainTexture() },
      uRamp: { value: ramp },
      uLampDir: { value: new THREE.Vector3(-0.52, 0.74, 0.68).normalize() },
      uFillDir: { value: new THREE.Vector3(0.62, 0.12, 0.58).normalize() },
      uGrainStrength: { value: options.grainStrength ?? 0.92 },
      uGrainScale: { value: options.grainScale ?? 1.45 },
      uFoldStrength: { value: options.foldStrength ?? 0.15 },
      uSeamStrength: { value: options.seamStrength ?? 0.16 },
      uEmissive: { value: options.emissive ?? 0.0 },
      uPulse: { value: 0.0 },
    },
    vertexShader: PAPER_VERT,
    fragmentShader: PAPER_FRAG,
    side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/**
 * Dual-Gaussian soft contact + offset spill shadow plane (Nod SHADOW_FRAG style).
 */
export function createContactShadowMesh(radius = 1.15) {
  const geom = new THREE.PlaneGeometry(radius * 2.8, radius * 2.8);
  geom.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uLift: { value: 0.0 },
      uColor: { value: new THREE.Color("#2b265c") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLift;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float spread = 1.0 + uLift * 0.28;
        vec2 a = vUv / (vec2(0.56, 0.48) * spread);
        vec2 b = (vUv - vec2(0.11, -0.04)) / (vec2(0.84, 0.72) * spread);
        float core = exp(-dot(a, a) * 2.2) * 0.22;
        float spill = exp(-dot(b, b) * 1.6) * 0.10;
        float alpha = (core + spill) * clamp(1.0 - uLift * 0.22, 0.45, 1.0);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = -1.28;
  return mesh;
}
