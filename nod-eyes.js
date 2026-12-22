// Sleek, soulful GLSL SDF Eyes modeled directly on n8n-io/nod's paper-gl.js oneEye() SDF.
// Zero cartoonish white googly-eye outlines!
// - Razor-sharp fwidth()-antialiased vertical-oval / rounded-capsule SDF eyes
// - Smooth SDF morphing: vertical oval -> rounded squint/blink bar -> happy ^ ^ crescent arcs
// - Subtle paper-cut drop shadow underneath (on light/colored cardstock) or soft display glow (on dark screen)
// - Subtle shifting catchlight + smooth gaze translation tracking the cursor

import * as THREE from "./node_modules/three/build/three.module.js";

const EYE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    // Map quad UV to symmetric local coordinates in [-1, 1] x [-0.6, 0.6]
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const EYE_FRAG = /* glsl */ `
  uniform vec2 uGaze;        // [-1, 1] cursor/gaze direction (x right, y up)
  uniform vec2 uOpen;        // [openL, openR] 0..1
  uniform float uScale;      // poke / hover scale pop
  uniform float uMood;       // 0 = normal, 1 = happy ^ ^ arcs
  uniform float uAspect;     // quad width / height
  uniform float uSpacing;    // half-spacing between eyes in quad height units
  uniform float uRadius;     // base eye radius in quad height units
  uniform float uTall;       // vertical elongation (~1.24 for soulful vertical oval)
  uniform vec3 uColor;       // main eye color (deep ink, warm ivory, or luminous mint-white)
  uniform vec3 uShadowColor; // subtle paper drop-shadow or display glow color
  uniform float uShadowAlpha;// drop-shadow strength (0 for dark glow mode)
  uniform float uGlowAlpha;  // soft display halo strength (for Terminal screen)
  uniform float uCatchAlpha; // tiny crisp catchlight sparkle strength

  varying vec2 vUv;

  // Authentic Nod oneEye SDF: vertical oval -> rounded squint bar -> happy crescent arc
  float oneEye(vec2 q, bool isLeft, out vec2 eyeLocal) {
    float side = isLeft ? -1.0 : 1.0;
    vec2 center = vec2(side * uSpacing, 0.0) + uGaze * vec2(0.14, 0.11);
    vec2 e = q - center;
    eyeLocal = e;

    float R = uRadius * uScale;
    float open = isLeft ? uOpen.x : uOpen.y;
    float shut = clamp(uMood, 0.0, 1.0);
    float effOpen = max(open * (1.0 - shut), 0.08);
    float tall = uTall * effOpen;

    // Friendly vertical oval SDF
    float ball = (length(e / vec2(1.0, tall)) - R) * min(tall, 1.0);

    // Smoothly morph into a sleek rounded horizontal bar when blinking/squinting
    float squint = smoothstep(0.92, 0.68, effOpen);
    if (squint > 0.001) {
      vec2 halfBox = vec2(R * 1.08, R * tall);
      float roundR = min(halfBox.x, halfBox.y);
      vec2 d = abs(e) - halfBox + roundR;
      float bar = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - roundR;
      ball = mix(ball, bar, squint);
    }

    if (shut <= 0.35) return ball;

    // Charming smooth upward-curving happy ^ arc (done state)
    vec2 t = vec2(e.x, e.y + R * 0.42);
    float arc = abs(length(t) - R * 1.06) - R * 0.31 * smoothstep(0.35, 1.0, shut);
    arc = max(arc, -t.y + R * 0.24);
    return shut > 0.68 ? arc : min(ball, arc);
  }

  float eyesOnly(vec2 q) {
    vec2 dummy;
    return min(oneEye(q, true, dummy), oneEye(q, false, dummy));
  }

  void main() {
    vec2 q = vec2(vUv.x * uAspect, vUv.y);

    vec2 eL, eR;
    float dL = oneEye(q, true, eL);
    float dR = oneEye(q, false, eR);
    float d = min(dL, dR);
    vec2 eNear = dL < dR ? eL : eR;
    float openNear = dL < dR ? uOpen.x : uOpen.y;

    float aa = max(fwidth(d), 0.004);
    float eyeAlpha = 1.0 - smoothstep(-aa, aa, d);

    // Subtle paper-cut drop shadow slightly offset down-left (Nod sticker feel)
    float shAlpha = 0.0;
    if (uShadowAlpha > 0.001) {
      float dSh = eyesOnly(q + vec2(0.018, 0.028));
      shAlpha = (1.0 - smoothstep(-aa * 1.4, aa * 2.2 + 0.024, dSh)) * uShadowAlpha;
    }

    // Soft luminous screen glow for Terminal dark display
    float glowAlpha = 0.0;
    if (uGlowAlpha > 0.001) {
      glowAlpha = exp(-max(d, 0.0) * 9.5) * uGlowAlpha;
    }

    // Subtle upper-right catchlight + whisper-soft lower-left sheen (hidden during blink/happy arc)
    vec3 col = uColor;
    if (uCatchAlpha > 0.001 && uMood < 0.35 && openNear > 0.45) {
      float R = uRadius * uScale;
      vec2 sparklePos = vec2(R * 0.30, R * 0.42) + uGaze * (R * 0.16);
      float sp1 = 1.0 - smoothstep(R * 0.18, R * 0.28, length(eNear - sparklePos));

      vec2 softPos = vec2(-R * 0.28, -R * 0.38) + uGaze * (R * 0.10);
      float sp2 = (1.0 - smoothstep(R * 0.14, R * 0.36, length(eNear - softPos))) * 0.26;

      float catchAmt = clamp(sp1 + sp2, 0.0, 1.0) * uCatchAlpha * smoothstep(0.45, 0.85, openNear);
      col = mix(col, vec3(1.0), catchAmt);
    }

    // Composite glow/shadow underneath the crisp main eye silhouette
    float underAlpha = max(shAlpha, glowAlpha);
    float outAlpha = eyeAlpha + (1.0 - eyeAlpha) * underAlpha;
    if (outAlpha < 0.004) discard;

    vec3 outCol = mix(uShadowColor, col, eyeAlpha / max(outAlpha, 1e-4));
    gl_FragColor = vec4(outCol, outAlpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Creates a crisp, soulful Nod-style GLSL SDF paired-eye plane.
 * Modes:
 * - "ink":   Velvety deep-ink (#1a1634) eyes with subtle paper drop-shadow & crisp white catchlight (light/colored surfaces)
 * - "ivory": Warm luminous ivory (#fbfaff) eyes with subtle dark-violet shadow (deep violet Stift barrel)
 * - "glow":  Luminous soft-mint-white (#f0fdfa) display eyes with gentle cyan-mint halo (Terminal dark screen)
 */
export function createNodEyes(opts = {}) {
  const mode = opts.mode ?? "ink";
  const width = opts.width ?? 0.92;
  const height = opts.height ?? 0.48;
  const aspect = width / height;

  const presets = {
    ink: {
      color: "#1b1736",
      shadowColor: "#221c44",
      shadowAlpha: 0.18,
      glowAlpha: 0.0,
      catchAlpha: 0.88,
    },
    ivory: {
      color: "#fcfbff",
      shadowColor: "#1d1747",
      shadowAlpha: 0.28,
      glowAlpha: 0.0,
      catchAlpha: 0.0,
    },
    glow: {
      color: "#f2fdfb",
      shadowColor: "#6fe0d2",
      shadowAlpha: 0.0,
      glowAlpha: 0.34,
      catchAlpha: 0.0,
    },
  };
  const p = presets[mode] || presets.ink;

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uGaze: { value: new THREE.Vector2(0, 0) },
      uOpen: { value: new THREE.Vector2(1, 1) },
      uScale: { value: 1.0 },
      uMood: { value: 0.0 },
      uAspect: { value: aspect },
      uSpacing: { value: opts.spacing ?? 0.56 },
      uRadius: { value: opts.radius ?? 0.23 },
      uTall: { value: opts.tall ?? 1.26 },
      uColor: { value: new THREE.Color(opts.color ?? p.color) },
      uShadowColor: { value: new THREE.Color(opts.shadowColor ?? p.shadowColor) },
      uShadowAlpha: { value: p.shadowAlpha },
      uGlowAlpha: { value: p.glowAlpha },
      uCatchAlpha: { value: p.catchAlpha },
    },
    vertexShader: EYE_VERT,
    fragmentShader: EYE_FRAG,
  });

  const geom = new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.renderOrder = 4;

  const group = new THREE.Group();
  group.add(mesh);
  if (opts.pos) group.position.set(...opts.pos);
  if (opts.rot) group.rotation.set(...opts.rot);

  return {
    group,
    update(pose) {
      mat.uniforms.uGaze.value.set(pose.eyeX ?? 0, -(pose.eyeY ?? 0));
      mat.uniforms.uOpen.value.set(pose.openL ?? 1, pose.openR ?? 1);
      mat.uniforms.uScale.value = pose.eyeScale ?? 1.0;
      mat.uniforms.uMood.value = pose.mood ?? 0.0;
    },
  };
}
