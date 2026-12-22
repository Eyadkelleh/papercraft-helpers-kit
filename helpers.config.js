// Single source of truth for all 6 living 3D Papercraft work objects (Nod-style + expressive eyes).
// Visual tokens match the light dmTECH studio palette. Zero human bodies and zero human job titles in UI.
//
// Asset swap hook:
// Set `assetUrl: "./assets/custom.glb"` on any entry to swap in a Blender .glb model later;
// mount-helper.js automatically applies the Nod folded-paper shader.

import * as THREE from "./node_modules/three/build/three.module.js";
import { preparePaperGeometry, createPaperMaterial } from "./paper-shader.js";
import { createNodEyes } from "./nod-eyes.js";

export const THEME = {
  bg: "#fbfbfe",
  card: "#ffffff",
  hairline: "#e8e8f0",
  text: "#2c2d38",
  soft: "#5a5c6c",
  muted: "#828496",
  accent: "#49439b",
  lavender: "#eae8f7",
};

// Curated 4-stop matte cardstock ramps: [deepShadow, midShadow, bodyColor, sunlitHighlight]
export const PAPER_RAMPS = {
  ceramic: ["#c0c2d6", "#dcdde9", "#f4f4fa", "#ffffff"],
  cream: ["#cfc9be", "#e8e3d9", "#faf7f0", "#ffffff"],
  wood: ["#b88c5a", "#d9b080", "#f0cfa4", "#fae5c8"],
  coral: ["#b84f59", "#e0727c", "#f4979e", "#fcc4c8"],
  slate: ["#23223a", "#383659", "#53507d", "#7875a6"],
  screenDark: ["#18192c", "#242642", "#313457", "#464a75"],
  violet: ["#342c78", "#4e46a3", "#7264c9", "#a396e6"],
  lilac: ["#624fb0", "#8b74d4", "#b4a0eb", "#dfd6fa"],
  navy: ["#12245c", "#1e3e8f", "#345ec2", "#6c93e6"],
  cyan: ["#186e8a", "#309bbd", "#4ab7d3", "#a6e5f5"],
  mint: ["#1e7a6c", "#3ea898", "#6cc9ba", "#c2efe7"],
  mintLight: ["#8ecbc1", "#b3e0d8", "#d8f4ef", "#f2fcfa"],
  amber: ["#ad640a", "#de8a14", "#f5a623", "#fcd883"],
  glowMint: ["#4ab8a8", "#8ae0d2", "#cbf6ee", "#f4fffd"],
  glowCyan: ["#4ab7d3", "#8de0f2", "#ccf4fc", "#f5feff"],
  kraft: ["#ba9968", "#d6b788", "#f0d7b0", "#faf0dc"],
  sky: ["#2174a8", "#3a98d4", "#68b9eb", "#b8e3fa"],
  glass: ["#a8dcd7", "#c9eee9", "#e5f9f6", "#f7fffe"],
  silver: ["#9ea3ba", "#bfc4d9", "#e2e5f2", "#f9faff"],
};

export const DEFAULTS = {
  fov: 28,
  cameraPos: [0, 0.32, 6.2],
  cameraTarget: [0, -0.02, 0],
};

function makePart(geometry, rampKey, opts = {}) {
  const prepared = preparePaperGeometry(geometry, opts.seed ?? 1000);
  const mat = createPaperMaterial(PAPER_RAMPS[rampKey], opts);
  const mesh = new THREE.Mesh(prepared, mat);
  if (opts.pos) mesh.position.set(...opts.pos);
  if (opts.rot) mesh.rotation.set(...opts.rot);
  if (opts.scale) mesh.scale.set(...opts.scale);
  return mesh;
}

// ---------------------------------------------------------------------------
// 1. Stift (Schreiben · internalRole: Writer)
// Chunky hexagonal folded-paper pencil with violet barrel, wood tip, coral eraser,
// expressive eyes on front facet, and a cute floating folded note spark.
// ---------------------------------------------------------------------------
function buildStift() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Hexagonal barrel rotated so a flat facet faces directly +Z for clean eye mounting
  const barrel = makePart(new THREE.CylinderGeometry(0.46, 0.46, 1.38, 6, 1), "violet", {
    pos: [0, 0.06, 0],
    rot: [0, Math.PI / 6, 0],
    seed: 101,
  });
  // Metallic ceramic ferrule collar + embossed ring
  const ferrule = makePart(new THREE.CylinderGeometry(0.47, 0.47, 0.24, 10, 1), "ceramic", {
    pos: [0, 0.87, 0],
    seed: 102,
  });
  // Soft coral chunky eraser cap
  const eraser = makePart(new THREE.CylinderGeometry(0.44, 0.45, 0.34, 10, 1), "coral", {
    pos: [0, 1.15, 0],
    seed: 103,
  });
  // Faceted warm wood sharpening cone (inverted)
  const woodCone = makePart(new THREE.ConeGeometry(0.46, 0.64, 6, 1), "wood", {
    pos: [0, -0.95, 0],
    rot: [Math.PI, Math.PI / 6, 0],
    seed: 104,
  });
  // Crisp dark graphite tip
  const tip = makePart(new THREE.ConeGeometry(0.16, 0.24, 6, 1), "slate", {
    pos: [0, -1.27, 0],
    rot: [Math.PI, Math.PI / 6, 0],
    seed: 105,
  });

  // Two crisp Nod eyes on the flat +Z front facet of the barrel
  const eyes = createNodEyes({
    mode: "ivory",
    pos: [0, 0.14, 0.415],
    width: 0.72,
    height: 0.42,
    radius: 0.23,
    spacing: 0.50,
    tall: 1.28,
  });

  body.add(barrel, ferrule, eraser, woodCone, tip, eyes.group);
  body.rotation.z = -0.18; // jaunty playful writing tilt

  // Floating tiny folded paper note / spark beside the tip
  const noteGroup = new THREE.Group();
  const noteSheet = makePart(new THREE.BoxGeometry(0.54, 0.40, 0.06), "cream", { seed: 110 });
  const noteLine1 = makePart(new THREE.BoxGeometry(0.34, 0.05, 0.04), "cyan", { pos: [-0.03, 0.07, 0.04], seed: 111 });
  const noteLine2 = makePart(new THREE.BoxGeometry(0.24, 0.05, 0.04), "lilac", { pos: [-0.08, -0.05, 0.04], seed: 112 });
  noteGroup.add(noteSheet, noteLine1, noteLine2);
  noteGroup.position.set(0.92, -0.34, 0.14);
  noteGroup.rotation.set(0.08, -0.25, 0.16);

  root.add(body, noteGroup);
  root.scale.setScalar(0.98);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      noteGroup.position.y = -0.34 + Math.sin(pose.t * 2.3) * 0.07 + pose.lift * 0.16;
      noteGroup.rotation.z = 0.16 + Math.sin(pose.t * 1.7) * 0.08 + pose.swing * 0.35;
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Megafon (Berichten · internalRole: Reporter)
// Chunky folded-paper megaphone with ceramic horn, bright cyan rim, indigo grip,
// expressive eyes on the front cone, and pulsing folded paper sound-waves.
// ---------------------------------------------------------------------------
function buildMegafon() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Flared ceramic-white horn cone pointing slightly right-forward (+X)
  const horn = makePart(new THREE.CylinderGeometry(0.76, 0.30, 1.38, 10, 1), "ceramic", {
    pos: [0.16, 0.16, 0],
    rot: [0, 0, -Math.PI / 2],
    seed: 201,
  });
  // Bright cyan faceted mouth rim ring
  const rim = makePart(new THREE.TorusGeometry(0.76, 0.095, 5, 10), "cyan", {
    pos: [0.85, 0.16, 0],
    rot: [0, Math.PI / 2, 0],
    seed: 202,
  });
  // Dark recessed inner mouth disc so the opening has instant depth
  const mouth = makePart(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 10, 1), "navy", {
    pos: [0.82, 0.16, 0],
    rot: [0, 0, -Math.PI / 2],
    seed: 203,
  });
  // Inner cyan sound speaker dome
  const speakerCore = makePart(new THREE.OctahedronGeometry(0.22, 0), "glowCyan", {
    pos: [0.76, 0.16, 0],
    emissive: 0.72,
    seed: 204,
  });
  emissives.push(speakerCore.material);

  // Chunky indigo back cap
  const backCap = makePart(new THREE.CylinderGeometry(0.32, 0.26, 0.38, 10, 1), "violet", {
    pos: [-0.68, 0.16, 0],
    rot: [0, 0, -Math.PI / 2],
    seed: 205,
  });
  // Angled chunky handle grip underneath
  const grip = makePart(new THREE.BoxGeometry(0.26, 0.76, 0.24), "navy", {
    pos: [-0.30, -0.52, 0],
    rot: [0, 0, -0.22],
    seed: 206,
  });
  // Trigger button on grip
  const trigger = makePart(new THREE.BoxGeometry(0.14, 0.18, 0.14), "amber", {
    pos: [-0.12, -0.34, 0],
    seed: 207,
  });

  // Two expressive Nod eyes perched right on the front-facing side of the cone
  const eyes = createNodEyes({
    mode: "ink",
    pos: [-0.02, 0.20, 0.545],
    rot: [0, -0.18, 0],
    width: 0.80,
    height: 0.44,
    radius: 0.23,
    spacing: 0.52,
    tall: 1.26,
  });

  body.add(horn, rim, mouth, speakerCore, backCap, grip, trigger, eyes.group);
  body.rotation.y = -0.34; // turned nicely 3/4 toward viewer so horn + eyes both shine!
  body.rotation.z = 0.08;

  // Two floating folded-paper sound-wave bars pulsing in front of the horn
  const waveGroup = new THREE.Group();
  const wave1 = makePart(new THREE.BoxGeometry(0.12, 0.42, 0.12), "cyan", {
    pos: [1.14, 0.38, 0.22],
    rot: [0, -0.34, -0.32],
    seed: 210,
  });
  const wave2 = makePart(new THREE.BoxGeometry(0.12, 0.34, 0.12), "amber", {
    pos: [1.20, -0.06, 0.26],
    rot: [0, -0.34, 0.28],
    seed: 211,
  });
  waveGroup.add(wave1, wave2);

  root.add(body, waveGroup);
  root.scale.setScalar(0.95);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      const p = 0.5 + 0.5 * Math.sin(pose.t * 3.4);
      wave1.position.x = 1.12 + p * 0.14;
      wave1.scale.setScalar(0.92 + p * 0.18);
      wave2.position.x = 1.18 + (1 - p) * 0.14;
      wave2.scale.setScalar(0.92 + (1 - p) * 0.18);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Notizbuch (Festhalten · internalRole: Schreiber)
// Thick standing folded-paper hardcover notebook: mint-teal cover, navy spine,
// cream paper pages, swinging warm-amber bookmark ribbon, and expressive eyes.
// ---------------------------------------------------------------------------
function buildNotizbuch() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Front & back hardcover boards in fresh mint-teal
  const frontCover = makePart(new THREE.BoxGeometry(1.42, 1.84, 0.10), "mint", {
    pos: [0.06, 0.06, 0.22],
    seed: 301,
  });
  const backCover = makePart(new THREE.BoxGeometry(1.42, 1.84, 0.10), "mint", {
    pos: [0.06, 0.06, -0.22],
    seed: 302,
  });
  // Deep navy spine binding along left edge
  const spine = makePart(new THREE.BoxGeometry(0.24, 1.86, 0.54), "navy", {
    pos: [-0.66, 0.06, 0],
    seed: 303,
  });
  // Thick cream paper page block sandwiched inside
  const pages = makePart(new THREE.BoxGeometry(1.32, 1.74, 0.34), "cream", {
    pos: [0.06, 0.06, 0],
    seed: 304,
  });
  // Crisp white title label strip on lower half of front cover
  const labelStrip = makePart(new THREE.BoxGeometry(0.92, 0.26, 0.05), "cream", {
    pos: [0.10, -0.34, 0.28],
    seed: 305,
  });
  const labelAccent = makePart(new THREE.BoxGeometry(0.56, 0.06, 0.04), "navy", {
    pos: [0.02, -0.34, 0.31],
    seed: 306,
  });
  // Elastic band strap hugging the right side
  const band = makePart(new THREE.BoxGeometry(0.11, 1.88, 0.58), "violet", {
    pos: [0.58, 0.06, 0],
    seed: 307,
  });

  // Two crisp Nod eyes right on the upper front cover
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0.06, 0.30, 0.282],
    width: 0.90,
    height: 0.48,
    radius: 0.23,
    spacing: 0.54,
    tall: 1.26,
  });

  // Swinging warm-amber bookmark ribbon hanging from the bottom
  const ribbonPivot = new THREE.Group();
  ribbonPivot.position.set(0.24, -0.84, 0.06);
  const ribbonTop = makePart(new THREE.BoxGeometry(0.22, 0.40, 0.06), "amber", {
    pos: [0, -0.18, 0],
    seed: 310,
  });
  const ribbonTip = makePart(new THREE.ConeGeometry(0.14, 0.22, 4), "amber", {
    pos: [0, -0.44, 0],
    rot: [Math.PI, Math.PI / 4, 0],
    seed: 311,
  });
  ribbonPivot.add(ribbonTop, ribbonTip);

  body.add(frontCover, backCover, spine, pages, labelStrip, labelAccent, band, eyes.group, ribbonPivot);
  body.rotation.y = 0.22;
  body.rotation.z = -0.04;

  root.add(body);
  root.scale.setScalar(0.96);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      ribbonPivot.rotation.z = Math.sin(pose.t * 2.0) * 0.12 + pose.swing * 0.85;
      ribbonPivot.rotation.x = Math.cos(pose.t * 1.5) * 0.06;
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Rechner (Prüfen · internalRole: Controller)
// Chunky folded-paper calculator with ceramic body, navy frame, mint-tinted
// display housing two expressive eyes, and raised tactile folded buttons.
// ---------------------------------------------------------------------------
function buildRechner() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Deep navy outer shell frame
  const frame = makePart(new THREE.BoxGeometry(1.58, 1.96, 0.36), "navy", {
    pos: [0, 0.02, -0.04],
    seed: 401,
  });
  // Crisp ceramic-white front face plate
  const face = makePart(new THREE.BoxGeometry(1.44, 1.82, 0.12), "ceramic", {
    pos: [0, 0.02, 0.14],
    seed: 402,
  });
  // Soft mint-tinted display screen at the top
  const screen = makePart(new THREE.BoxGeometry(1.22, 0.56, 0.08), "mintLight", {
    pos: [0, 0.52, 0.21],
    seed: 403,
  });

  // Two crisp Nod eyes perched right inside the mint calculator screen
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0, 0.52, 0.262],
    width: 0.96,
    height: 0.46,
    radius: 0.22,
    spacing: 0.58,
    tall: 1.24,
  });

  // 3x3 chunky raised tactile folded-paper buttons + wide amber "=" key
  const buttons = [];
  const btnCols = [-0.40, 0.0, 0.40];
  const btnRows = [0.02, -0.32, -0.66];
  const rampGrid = [
    ["ceramic", "ceramic", "cyan"],
    ["ceramic", "ceramic", "lilac"],
    ["ceramic", "amber", "amber"],
  ];

  let bSeed = 410;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      // Merge bottom-middle & bottom-right into a wide chunky amber "=" key
      if (r === 2 && c === 1) {
        const eqBtn = makePart(new THREE.BoxGeometry(0.72, 0.24, 0.12), "amber", {
          pos: [0.20, btnRows[r], 0.23],
          seed: bSeed++,
        });
        eqBtn.userData.baseZ = 0.23;
        body.add(eqBtn);
        buttons.push(eqBtn);
        break;
      }
      const btn = makePart(new THREE.BoxGeometry(0.30, 0.24, 0.12), rampGrid[r][c], {
        pos: [btnCols[c], btnRows[r], 0.23],
        seed: bSeed++,
      });
      btn.userData.baseZ = 0.23;
      body.add(btn);
      buttons.push(btn);
    }
  }

  body.add(frame, face, screen, eyes.group);
  body.rotation.x = -0.14;
  body.rotation.y = -0.14;

  root.add(body);
  root.scale.setScalar(0.95);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      // Subtle sequential button press animation
      buttons.forEach((b, i) => {
        const press = Math.max(0, Math.sin(pose.t * 3.0 - i * 0.9) - 0.82) * 0.28;
        b.position.z = b.userData.baseZ - press;
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 5. To-Do-Liste (Planen · internalRole: Projektmanager)
// Iconic chunky folded-paper clipboard: indigo board, cream sheet, warm-amber
// clip, two expressive eyes near top, and 3 bold mint-checked task rows.
// ---------------------------------------------------------------------------
function buildTodoListe() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Deep indigo-violet clipboard backing board
  const board = makePart(new THREE.BoxGeometry(1.62, 2.04, 0.16), "violet", {
    pos: [0, -0.04, 0],
    seed: 501,
  });
  // Crisp warm-cream paper sheet mounted on front
  const sheet = makePart(new THREE.BoxGeometry(1.36, 1.72, 0.08), "cream", {
    pos: [0, -0.08, 0.10],
    seed: 502,
  });
  // Chunky warm-amber top binder clip + ceramic ring loop
  const clip = makePart(new THREE.BoxGeometry(0.68, 0.26, 0.22), "amber", {
    pos: [0, 0.94, 0.13],
    seed: 503,
  });
  const clipRing = makePart(new THREE.TorusGeometry(0.16, 0.05, 5, 8), "ceramic", {
    pos: [0, 1.12, 0.10],
    seed: 504,
  });

  // Two crisp Nod eyes peeking near the upper third of the cream paper sheet
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0, 0.45, 0.155],
    width: 0.92,
    height: 0.46,
    radius: 0.22,
    spacing: 0.56,
    tall: 1.26,
  });

  // 3 bold raised task rows with chunky mint checkboxes + folded task bars
  const rowYs = [0.02, -0.32, -0.66];
  const barWidths = [0.76, 0.62, 0.70];
  const barRamps = ["lilac", "cyan", "lilac"];
  const checks = [];

  rowYs.forEach((y, i) => {
    const box = makePart(new THREE.BoxGeometry(0.22, 0.22, 0.09), i < 2 ? "mint" : "glowMint", {
      pos: [-0.42, y, 0.17],
      emissive: i === 2 ? 0.55 : 0.0,
      seed: 510 + i,
    });
    if (i === 2) emissives.push(box.material);
    box.userData.baseZ = 0.17;
    checks.push(box);

    const bar = makePart(new THREE.BoxGeometry(barWidths[i], 0.14, 0.07), barRamps[i], {
      pos: [-0.18 + barWidths[i] * 0.5, y, 0.16],
      seed: 520 + i,
    });
    body.add(box, bar);
  });

  body.add(board, sheet, clip, clipRing, eyes.group);
  body.rotation.y = 0.16;
  body.rotation.z = 0.03;

  root.add(body);
  root.scale.setScalar(0.95);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      checks.forEach((c, i) => {
        const pop = Math.max(0, Math.sin(pose.t * 2.6 - i * 1.1) - 0.55) * 0.16;
        c.position.z = c.userData.baseZ + pop;
        c.scale.setScalar(1 + pop * 1.1);
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Terminal (Bauen · internalRole: Entwickler)
// Chunky folded-paper open mini-laptop / code terminal: navy clamshell lid,
// dark slate screen with two crisp expressive eyes + glowing code bars,
// and ceramic tactile keyboard deck.
// ---------------------------------------------------------------------------
function buildTerminal() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Keyboard base deck (tilted slightly forward so keycaps read clearly!)
  const baseGroup = new THREE.Group();
  baseGroup.position.set(0, -0.52, 0.30);
  baseGroup.rotation.x = 0.18;

  const baseDeck = makePart(new THREE.BoxGeometry(1.78, 0.18, 1.12), "ceramic", { seed: 601 });
  const baseRim = makePart(new THREE.BoxGeometry(1.82, 0.10, 1.16), "navy", { pos: [0, -0.07, 0], seed: 602 });
  // Chunky folded keyboard rows + cyan spacebar
  const keyRow1 = makePart(new THREE.BoxGeometry(1.42, 0.07, 0.16), "slate", { pos: [0, 0.11, -0.26], seed: 603 });
  const keyRow2 = makePart(new THREE.BoxGeometry(1.42, 0.07, 0.16), "slate", { pos: [0, 0.11, -0.04], seed: 604 });
  const spaceBar = makePart(new THREE.BoxGeometry(0.84, 0.07, 0.16), "cyan", { pos: [0, 0.11, 0.20], seed: 605 });
  const trackpad = makePart(new THREE.BoxGeometry(0.52, 0.04, 0.18), "lilac", { pos: [0, 0.10, 0.42], seed: 606 });
  baseGroup.add(baseDeck, baseRim, keyRow1, keyRow2, spaceBar, trackpad);

  // Hinged open clamshell screen lid
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.16, -0.24);
  lidGroup.rotation.x = -0.14;

  const lidBack = makePart(new THREE.BoxGeometry(1.78, 1.24, 0.14), "navy", { seed: 610 });
  const screenBezel = makePart(new THREE.BoxGeometry(1.56, 1.02, 0.06), "screenDark", {
    pos: [0, 0, 0.07],
    seed: 611,
  });

  // Two super-crisp bright white Nod eyes with subtle cyan rim on the dark screen!
  const eyes = createNodEyes({
    mode: "glow",
    pos: [0, 0.14, 0.115],
    width: 1.02,
    height: 0.50,
    radius: 0.23,
    spacing: 0.58,
    tall: 1.28,
  });

  // 3 colorful glowing code-bar accents below the eyes
  const code1 = makePart(new THREE.BoxGeometry(0.36, 0.08, 0.04), "glowMint", {
    pos: [-0.36, -0.28, 0.11],
    emissive: 0.85,
    seed: 615,
  });
  const code2 = makePart(new THREE.BoxGeometry(0.46, 0.08, 0.04), "glowCyan", {
    pos: [0.10, -0.28, 0.11],
    emissive: 0.85,
    seed: 616,
  });
  const code3 = makePart(new THREE.BoxGeometry(0.18, 0.08, 0.04), "amber", {
    pos: [0.48, -0.28, 0.11],
    emissive: 0.5,
    seed: 617,
  });
  emissives.push(code1.material, code2.material, code3.material);

  lidGroup.add(lidBack, screenBezel, eyes.group, code1, code2, code3);

  body.add(baseGroup, lidGroup);
  body.rotation.y = -0.16;

  root.add(body);
  root.scale.setScalar(0.94);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      // Subtle lively screen-lid nod & blinking cursor bar
      lidGroup.rotation.x = -0.14 + Math.sin(pose.t * 2.0) * 0.03 + pose.swing * 0.15;
      code3.scale.x = 0.65 + 0.55 * (0.5 + 0.5 * Math.sin(pose.t * 5.5));
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Lupe (Suchen · internalRole: Scout)
// Chunky folded-paper magnifying glass: bright cyan/navy faceted circular rim,
// soft pale-glass lens face with two crisp ink SDF eyes, and an angled indigo/amber handle.
// ---------------------------------------------------------------------------
function buildLupe() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  const lensGroup = new THREE.Group();
  lensGroup.position.set(-0.14, 0.24, 0);

  // Chunky faceted circular rim (outer navy backing + bright cyan front rim)
  const outerRim = makePart(new THREE.TorusGeometry(0.76, 0.16, 6, 14), "cyan", {
    pos: [0, 0, 0.02],
    seed: 701,
  });
  const backRim = makePart(new THREE.TorusGeometry(0.78, 0.12, 6, 14), "navy", {
    pos: [0, 0, -0.09],
    seed: 702,
  });

  // Soft pale-mint glass lens disc
  const lensDisc = makePart(new THREE.CylinderGeometry(0.67, 0.67, 0.10, 14, 1), "glass", {
    pos: [0, 0, -0.01],
    rot: [Math.PI / 2, 0, 0],
    seed: 703,
  });

  // Tiny crisp paper glint on upper-left of lens
  const glint = makePart(new THREE.BoxGeometry(0.11, 0.30, 0.03), "cream", {
    pos: [-0.39, 0.31, 0.052],
    rot: [0, 0, -0.52],
    seed: 704,
  });

  // Two crisp ink SDF eyes right on the lens face
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0.02, 0.02, 0.058],
    width: 0.78,
    height: 0.38,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.24,
  });

  // Chunky angled handle attached to lower-right of rim
  const handleGroup = new THREE.Group();
  handleGroup.position.set(0.58, -0.58, -0.02);
  handleGroup.rotation.z = 0.78;

  const collar = makePart(new THREE.CylinderGeometry(0.17, 0.18, 0.18, 6, 1), "amber", {
    pos: [0, -0.08, 0],
    seed: 705,
  });
  const grip = makePart(new THREE.CylinderGeometry(0.15, 0.19, 0.86, 6, 1), "navy", {
    pos: [0, -0.58, 0],
    seed: 706,
  });
  const cap = makePart(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 6, 1), "ceramic", {
    pos: [0, -1.04, 0],
    seed: 707,
  });
  handleGroup.add(collar, grip, cap);

  lensGroup.add(outerRim, backRim, lensDisc, glint, eyes.group, handleGroup);

  // Small floating amber discovery spark beside the lens
  const spark = makePart(new THREE.OctahedronGeometry(0.14, 0), "amber", {
    pos: [0.96, 0.78, 0.14],
    seed: 708,
  });

  body.add(lensGroup, spark);
  body.rotation.y = -0.14;
  root.add(body);
  root.scale.setScalar(0.92);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      lensGroup.rotation.z = Math.sin(pose.t * 1.9) * 0.04 + pose.swing * 0.24;
      spark.position.y = 0.78 + Math.sin(pose.t * 3.1) * 0.07 + pose.lift * 0.30;
      spark.rotation.y = pose.t * 1.6;
      spark.rotation.z = Math.sin(pose.t * 2.2) * 0.25;
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Briefumschlag (Vorsortieren · internalRole: Triage)
// Cute chunky folded-paper envelope: ceramic body, lilac inner lining, folded
// triangular top flap with coral wax-seal dot, peeking draft letter, ink SDF eyes.
// ---------------------------------------------------------------------------
function buildBriefumschlag() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Main chunky ceramic envelope body
  const envBack = makePart(new THREE.BoxGeometry(1.74, 1.14, 0.24), "ceramic", {
    pos: [0, -0.06, 0],
    seed: 801,
  });

  // Subtle lilac inner lining visible along the top opening
  const lining = makePart(new THREE.BoxGeometry(1.62, 0.16, 0.14), "lilac", {
    pos: [0, 0.48, -0.02],
    seed: 802,
  });

  // Peeking folded draft letter sliding slightly up on working/poke
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0, 0.44, -0.02);

  const letterSheet = makePart(new THREE.BoxGeometry(1.42, 0.72, 0.07), "cream", {
    pos: [0, 0.18, 0],
    seed: 803,
  });
  const line1 = makePart(new THREE.BoxGeometry(0.76, 0.07, 0.03), "violet", {
    pos: [-0.20, 0.36, 0.04],
    seed: 804,
  });
  const line2 = makePart(new THREE.BoxGeometry(0.56, 0.07, 0.03), "cyan", {
    pos: [-0.30, 0.22, 0.04],
    seed: 805,
  });
  letterGroup.add(letterSheet, line1, line2);

  // Folded triangular top flap (hinged along top front edge)
  const flapGroup = new THREE.Group();
  flapGroup.position.set(0, 0.51, 0.125);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.87, 0);
  flapShape.lineTo(0.87, 0);
  flapShape.lineTo(0, -0.44);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.055,
    bevelEnabled: false,
  });
  const flapMesh = makePart(flapGeo, "cream", {
    pos: [0, 0, -0.01],
    seed: 806,
  });

  // Coral wax-seal dot right at the flap tip
  const seal = makePart(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8, 1), "coral", {
    pos: [0, -0.39, 0.045],
    rot: [Math.PI / 2, 0, 0],
    seed: 807,
  });
  flapGroup.add(flapMesh, seal);

  // Subtle folded bottom seam accent
  const bottomTrim = makePart(new THREE.BoxGeometry(1.74, 0.09, 0.26), "lilac", {
    pos: [0, -0.59, 0],
    seed: 808,
  });

  // Two crisp ink SDF eyes cleanly centered on the front fold below the seal
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0, -0.22, 0.135],
    width: 0.86,
    height: 0.42,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.24,
  });

  body.add(envBack, lining, letterGroup, flapGroup, bottomTrim, eyes.group);
  body.rotation.y = 0.14;
  root.add(body);
  root.scale.setScalar(0.95);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      // Draft letter peeks up smoothly on working/poke
      letterGroup.position.y = 0.40 + Math.sin(pose.t * 2.2) * 0.04 + pose.lift * 0.45;
      letterGroup.rotation.z = Math.sin(pose.t * 1.8) * 0.02 + pose.swing * 0.10;
      flapGroup.rotation.x = -0.06 - pose.lift * 0.26;
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Paket (Ausliefern · internalRole: Release)
// Adorable chunky folded-paper shipping box: warm cream/sand-paper cube,
// crisp mint-cyan shipping tape ribbon, tiny shipping label, ink SDF eyes,
// and fluttering top flaps on working/done.
// ---------------------------------------------------------------------------
function buildPaket() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Warm matte sand-paper cardboard cube
  const box = makePart(new THREE.BoxGeometry(1.40, 1.22, 1.26), "kraft", {
    pos: [0, -0.06, 0],
    seed: 901,
  });

  // Two hinged top box flaps that gently flutter on working/done/poke
  const flapL = new THREE.Group();
  flapL.position.set(-0.70, 0.55, 0);
  const flapLMesh = makePart(new THREE.BoxGeometry(0.68, 0.075, 1.24), "kraft", {
    pos: [0.34, 0.03, 0],
    seed: 902,
  });
  flapL.add(flapLMesh);

  const flapR = new THREE.Group();
  flapR.position.set(0.70, 0.55, 0);
  const flapRMesh = makePart(new THREE.BoxGeometry(0.68, 0.075, 1.24), "kraft", {
    pos: [-0.34, 0.03, 0],
    seed: 903,
  });
  flapR.add(flapRMesh);

  // Crisp mint-cyan shipping tape ribbon across top + small front tab
  const topTape = makePart(new THREE.BoxGeometry(0.28, 0.06, 1.30), "mint", {
    pos: [0, 0.62, 0],
    seed: 904,
  });
  const frontTape = makePart(new THREE.BoxGeometry(0.28, 0.24, 0.05), "mint", {
    pos: [0, 0.48, 0.64],
    seed: 905,
  });

  // Tiny folded shipping label tag on lower-right front face
  const label = makePart(new THREE.BoxGeometry(0.44, 0.28, 0.04), "ceramic", {
    pos: [0.38, -0.36, 0.645],
    seed: 906,
  });
  const bar1 = makePart(new THREE.BoxGeometry(0.26, 0.045, 0.025), "slate", {
    pos: [0.34, -0.31, 0.672],
    seed: 907,
  });
  const bar2 = makePart(new THREE.BoxGeometry(0.18, 0.045, 0.025), "cyan", {
    pos: [0.30, -0.40, 0.672],
    seed: 908,
  });

  // Two crisp ink SDF eyes right on the warm front face
  const eyes = createNodEyes({
    mode: "ink",
    pos: [-0.02, 0.04, 0.652],
    width: 0.88,
    height: 0.42,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.24,
  });

  body.add(box, flapL, flapR, topTape, frontTape, label, bar1, bar2, eyes.group);
  body.rotation.y = -0.26;
  root.add(body);
  root.scale.setScalar(0.92);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      const flutter = Math.max(0, Math.sin(pose.t * 3.0) * 0.04 + pose.lift * 0.42 + Math.abs(pose.swing) * 0.24);
      flapL.rotation.z = flutter;
      flapR.rotation.z = -flutter;
      topTape.position.y = 0.62 + flutter * 0.14;
    },
  };
}

// ---------------------------------------------------------------------------
// 10. Vorhängeschloss (Absichern · internalRole: Security)
// Chunky sculptural folded-paper padlock: deep indigo-violet body, crisp ivory
// SDF eyes, thick ceramic-silver faceted U-shackle, mint/amber keyhole badge.
// ---------------------------------------------------------------------------
function buildVorhaengeschloss() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Deep dmTECH indigo-violet chunky padlock body
  const lockBody = makePart(new THREE.BoxGeometry(1.44, 1.18, 0.54), "violet", {
    pos: [0, -0.24, 0],
    seed: 1001,
  });
  // Faceted top & bottom trim ledges for crisp paper-fold silhouette
  const topLip = makePart(new THREE.BoxGeometry(1.36, 0.10, 0.50), "navy", {
    pos: [0, 0.36, 0],
    seed: 1002,
  });
  const bottomLip = makePart(new THREE.BoxGeometry(1.36, 0.10, 0.50), "navy", {
    pos: [0, -0.84, 0],
    seed: 1003,
  });

  // Thick ceramic-silver faceted U-shackle on top (animated click/bounce)
  const shackleGroup = new THREE.Group();
  shackleGroup.position.set(0, 0.36, 0);

  const legL = makePart(new THREE.CylinderGeometry(0.13, 0.13, 0.54, 8, 1), "silver", {
    pos: [-0.40, 0.24, 0],
    seed: 1004,
  });
  const legR = makePart(new THREE.CylinderGeometry(0.13, 0.13, 0.54, 8, 1), "silver", {
    pos: [0.40, 0.24, 0],
    seed: 1005,
  });
  const arch = makePart(new THREE.TorusGeometry(0.40, 0.13, 8, 14, Math.PI), "silver", {
    pos: [0, 0.50, 0],
    seed: 1006,
  });
  shackleGroup.add(legL, legR, arch);

  // Two crisp IVORY SDF eyes on the deep violet body
  const eyes = createNodEyes({
    mode: "ivory",
    pos: [0, -0.08, 0.29],
    width: 0.90,
    height: 0.44,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.26,
  });

  // Tiny mint/amber keyhole badge underneath the eyes
  const badge = makePart(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 8, 1), "mint", {
    pos: [0, -0.52, 0.28],
    rot: [Math.PI / 2, Math.PI / 8, 0],
    seed: 1007,
  });
  const keyhole = makePart(new THREE.BoxGeometry(0.08, 0.15, 0.05), "amber", {
    pos: [0, -0.52, 0.305],
    seed: 1008,
  });

  body.add(lockBody, topLip, bottomLip, shackleGroup, eyes.group, badge, keyhole);
  body.rotation.y = 0.16;
  root.add(body);
  root.scale.setScalar(0.92);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      // Shackle clicks/bounces cleanly on poke/done
      shackleGroup.position.y = 0.36 + Math.max(0, pose.lift * 0.34 + Math.abs(pose.swing) * 0.14);
      shackleGroup.rotation.z = pose.swing * 0.10;
    },
  };
}

// ---------------------------------------------------------------------------
// 11. Wecker (Takten · internalRole: Scheduler)
// Playful chunky folded-paper twin-bell alarm clock: ceramic round faceted dial,
// two crisp ink SDF eyes, angled violet/amber twin bells, folded feet, tiny hands.
// ---------------------------------------------------------------------------
function buildWecker() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Crisp ceramic round faceted dial face
  const dial = makePart(new THREE.CylinderGeometry(0.84, 0.84, 0.44, 14, 1), "ceramic", {
    pos: [0, -0.04, 0],
    rot: [Math.PI / 2, 0, 0],
    seed: 1101,
  });

  // Violet faceted outer bezel rim
  const bezel = makePart(new THREE.TorusGeometry(0.84, 0.10, 6, 14), "violet", {
    pos: [0, -0.04, 0.02],
    seed: 1102,
  });

  // Two cute angled twin bells on top
  const bellsGroup = new THREE.Group();
  bellsGroup.position.set(0, -0.04, 0);

  const bellL = new THREE.Group();
  bellL.position.set(-0.62, 0.84, 0);
  bellL.rotation.z = 0.56;
  const bellLDome = makePart(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), "amber", {
    pos: [0, -0.06, 0],
    seed: 1103,
  });
  const bellLStem = makePart(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6, 1), "silver", {
    pos: [0, -0.14, 0],
    seed: 1104,
  });
  bellL.add(bellLDome, bellLStem);

  const bellR = new THREE.Group();
  bellR.position.set(0.62, 0.84, 0);
  bellR.rotation.z = -0.56;
  const bellRDome = makePart(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), "amber", {
    pos: [0, -0.06, 0],
    seed: 1105,
  });
  const bellRStem = makePart(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6, 1), "silver", {
    pos: [0, -0.14, 0],
    seed: 1106,
  });
  bellR.add(bellRDome, bellRStem);

  // Tiny top hammer button between the bells
  const hammer = makePart(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 6, 1), "coral", {
    pos: [0, 1.02, 0],
    seed: 1107,
  });
  bellsGroup.add(bellL, bellR, hammer);

  // Two little folded feet at bottom
  const footL = makePart(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 6, 1), "navy", {
    pos: [-0.52, -0.88, 0],
    rot: [0, 0, -0.44],
    seed: 1108,
  });
  const footR = makePart(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 6, 1), "navy", {
    pos: [0.52, -0.88, 0],
    rot: [0, 0, 0.44],
    seed: 1109,
  });

  // Subtle rim tick marks (12, 3, 6, 9)
  const tickTop = makePart(new THREE.BoxGeometry(0.07, 0.14, 0.04), "lilac", { pos: [0, 0.62, 0.22], seed: 1110 });
  const tickBot = makePart(new THREE.BoxGeometry(0.07, 0.14, 0.04), "lilac", { pos: [0, -0.70, 0.22], seed: 1111 });
  const tickL = makePart(new THREE.BoxGeometry(0.14, 0.07, 0.04), "lilac", { pos: [-0.66, -0.04, 0.22], seed: 1112 });
  const tickR = makePart(new THREE.BoxGeometry(0.14, 0.07, 0.04), "lilac", { pos: [0.66, -0.04, 0.22], seed: 1113 });

  // Tiny playful clock hands sitting neatly below the eyes
  const handHub = makePart(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8, 1), "coral", {
    pos: [0, -0.34, 0.24],
    rot: [Math.PI / 2, 0, 0],
    seed: 1114,
  });
  const handMinute = makePart(new THREE.BoxGeometry(0.28, 0.055, 0.03), "navy", {
    pos: [0.12, -0.31, 0.24],
    rot: [0, 0, 0.24],
    seed: 1115,
  });
  const handHour = makePart(new THREE.BoxGeometry(0.20, 0.055, 0.03), "coral", {
    pos: [-0.09, -0.36, 0.245],
    rot: [0, 0, -0.32],
    seed: 1116,
  });

  // Two crisp ink SDF eyes right on the ceramic dial
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0, 0.10, 0.242],
    width: 0.86,
    height: 0.42,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.24,
  });

  body.add(dial, bezel, bellsGroup, footL, footR, tickTop, tickBot, tickL, tickR, handHub, handMinute, handHour, eyes.group);
  body.rotation.y = -0.14;
  root.add(body);
  root.scale.setScalar(0.92);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      // Twin bells wiggle on working/poke
      const energy = Math.min(1, Math.abs(pose.swing) * 3.0 + pose.lift * 2.2);
      const ring = Math.sin(pose.t * 16.0) * (0.04 + energy * 0.24);
      bellL.rotation.z = 0.56 + ring;
      bellR.rotation.z = -0.56 - ring;
      hammer.rotation.z = ring * 1.4;
    },
  };
}

// ---------------------------------------------------------------------------
// 12. Ordner (Ablegen · internalRole: Archivist)
// Chunky standing folded-paper ring-binder / archive folder: fresh sky/mint
// body, neat white/amber document tabs sticking out top, metal finger-ring,
// and two crisp ink SDF eyes on the front cover.
// ---------------------------------------------------------------------------
function buildOrdner() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const emissives = [];

  // Standing sky-blue archive folder cover
  const cover = makePart(new THREE.BoxGeometry(1.32, 1.50, 0.44), "sky", {
    pos: [0.06, -0.08, 0],
    seed: 1201,
  });

  // Deeper navy spine along left edge
  const spine = makePart(new THREE.BoxGeometry(0.24, 1.52, 0.48), "navy", {
    pos: [-0.56, -0.08, 0],
    seed: 1202,
  });

  // Crisp angled mint front pocket/tab bar near bottom
  const frontTab = makePart(new THREE.BoxGeometry(1.16, 0.34, 0.06), "mint", {
    pos: [0.12, -0.54, 0.24],
    seed: 1203,
  });

  // Crisp ceramic-silver metal finger-ring accent on lower spine
  const fingerRing = makePart(new THREE.TorusGeometry(0.11, 0.035, 6, 12), "silver", {
    pos: [-0.56, -0.44, 0.255],
    seed: 1204,
  });

  // Peeking organized document tabs sticking out the top
  const tabsGroup = new THREE.Group();
  tabsGroup.position.set(0.06, 0.70, 0);

  const tabWhite = makePart(new THREE.BoxGeometry(0.96, 0.26, 0.08), "cream", {
    pos: [-0.04, 0.06, -0.08],
    seed: 1205,
  });
  const tabAmber = makePart(new THREE.BoxGeometry(0.42, 0.24, 0.08), "amber", {
    pos: [-0.26, 0.14, 0.02],
    seed: 1206,
  });
  const tabMint = makePart(new THREE.BoxGeometry(0.38, 0.20, 0.08), "mintLight", {
    pos: [0.24, 0.10, 0.08],
    seed: 1207,
  });
  tabsGroup.add(tabWhite, tabAmber, tabMint);

  // Two crisp ink SDF eyes on the front cover
  const eyes = createNodEyes({
    mode: "ink",
    pos: [0.10, 0.08, 0.245],
    width: 0.84,
    height: 0.42,
    radius: 0.23,
    spacing: 0.56,
    tall: 1.24,
  });

  body.add(cover, spine, frontTab, fingerRing, tabsGroup, eyes.group);
  body.rotation.y = 0.22;
  root.add(body);
  root.scale.setScalar(0.93);

  return {
    root,
    eyes,
    emissives,
    animate(pose) {
      tabsGroup.position.y = 0.70 + Math.sin(pose.t * 2.1) * 0.03 + pose.lift * 0.26;
      tabAmber.rotation.z = pose.swing * 0.14;
      tabMint.rotation.z = -pose.swing * 0.12;
    },
  };
}

export const HELPERS = [
  // --- Set 1 (Helfer 1-6) ---
  {
    id: "stift",
    set: 1,
    name: "Stift",
    taskVerb: "Schreiben",
    tagline: "Schreibt E-Mails, Entwürfe und klare Texte.",
    trigger: "Rohe Stichpunkte, Brief oder offene Nachricht",
    result: "Fertiger Text-Entwurf im passenden Ton & Stil",
    boundary: "Erfindet keine Fakten und sendet nie ungefragt ab.",
    accent: "#49439b",
    halo: "rgba(131, 100, 201, 0.15)",
    pillBg: "#efedfa",
    pillText: "#49439b",
    internalRole: "Writer",
    examples: [
      "E-Mail-Antwort klar und freundlich formulieren",
      "Projekt-Update verständlich zusammenfassen",
      "Präsentations-Texte auf den Punkt schärfen",
    ],
    initialPose: { yaw: 0.06, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildStift,
  },
  {
    id: "megafon",
    set: 1,
    name: "Megafon",
    taskVerb: "Berichten",
    tagline: "Sammelt Infos und bringt Updates auf den Punkt.",
    trigger: "Freigegebener Stand, Meilenstein oder Wochen-Ende",
    result: "Kompaktes Update oder fertiger Post im Zielkanal",
    boundary: "Veröffentlicht erst nach Freigabe – behebt nichts selbst.",
    accent: "#288fad",
    halo: "rgba(74, 183, 211, 0.17)",
    pillBg: "#e8f6fa",
    pillText: "#1d748f",
    internalRole: "Reporter",
    examples: [
      "Wochen-Update aus dem Team kompakt bündeln",
      "Wichtige Änderungen sofort sichtbar melden",
      "Status-Kurzbericht für Stakeholder erstellen",
    ],
    initialPose: { yaw: 0.04, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildMegafon,
  },
  {
    id: "notizbuch",
    set: 1,
    name: "Notizbuch",
    taskVerb: "Festhalten",
    tagline: "Hält Protokolle, Beschlüsse und Notizen fest.",
    trigger: "Abgeschlossenes Gespräch, Termin oder Beschluss",
    result: "Sauberes Protokoll mit Datum, Grund und nächsten Schritten",
    boundary: "Schreibt keine Kunden-Texte – bewahrt Fakten sauber auf.",
    accent: "#238577",
    halo: "rgba(108, 201, 186, 0.18)",
    pillBg: "#e6f6f3",
    pillText: "#1c6e62",
    internalRole: "Schreiber",
    examples: [
      "Meeting-Protokoll sauber und knapp mitschreiben",
      "Entscheidungen mit Datum und Grund festhalten",
      "Wissens-Notizen geordnet und auffindbar ablegen",
    ],
    initialPose: { yaw: -0.06, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildNotizbuch,
  },
  {
    id: "rechner",
    set: 1,
    name: "Rechner",
    taskVerb: "Prüfen",
    tagline: "Prüft Zahlen, Budgets und Ergebnisse auf Fehler.",
    trigger: "Neuer Build, PR, Budget-Entwurf oder Datenstand",
    result: "Klares Prüfergebnis mit offenen Punkten und Abweichungen",
    boundary: "Repariert nichts selbst – meldet klar, was stimmt und was abweicht.",
    accent: "#1e3e8f",
    halo: "rgba(52, 94, 194, 0.15)",
    pillBg: "#eaf0fb",
    pillText: "#1e3e8f",
    internalRole: "Controller",
    examples: [
      "Zahlen, Budgets und Summen gegenchecken",
      "Abweichungen vor einer Freigabe erkennen",
      "Qualitäts-Checkliste Punkt für Punkt abhaken",
    ],
    initialPose: { yaw: 0.04, pitch: 0.04 },
    assetUrl: null,
    buildConstruct: buildRechner,
  },
  {
    id: "todo-liste",
    set: 1,
    name: "To-Do-Liste",
    taskVerb: "Planen",
    tagline: "Ordnet Aufgaben, Schritte und Fristen in klaren Fluss.",
    trigger: "Neues Vorhaben, offene Rückmeldung oder Wochenstart",
    result: "Priorisierte Schrittfolge mit klaren Fristen & Abhängigkeiten",
    boundary: "Erledigt die Aufgaben nicht selbst – sorgt für ruhigen Takt.",
    accent: "#b56c08",
    halo: "rgba(245, 166, 35, 0.16)",
    pillBg: "#fdf3e1",
    pillText: "#9e5c06",
    internalRole: "Projektmanager",
    examples: [
      "Großes Projekt in machbare Schritte teilen",
      "Offene Aufgaben und Fristen im Blick behalten",
      "Abhängigkeiten rechtzeitig sortieren und klären",
    ],
    initialPose: { yaw: -0.04, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildTodoListe,
  },
  {
    id: "terminal",
    set: 1,
    name: "Terminal",
    taskVerb: "Bauen",
    tagline: "Baut, testet und verbindet neue Funktionen.",
    trigger: "Klar zugeschnittenes Issue oder reproduzierter Fehler",
    result: "Lauffähiger Code-Stand oder geprüfter Pull Request",
    boundary: "Ändert keine Projektziele und deployt nicht ungeprüft live.",
    accent: "#383675",
    halo: "rgba(83, 80, 125, 0.15)",
    pillBg: "#ededf7",
    pillText: "#383675",
    internalRole: "Entwickler",
    examples: [
      "Neues Feature direkt umsetzen und testen",
      "Fehler sauber reproduzieren und beheben",
      "Schnittstellen, Tools und Abläufe verdrahten",
    ],
    initialPose: { yaw: 0.06, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildTerminal,
  },

  // --- Set 2 (Helfer 7-12) ---
  {
    id: "lupe",
    set: 2,
    name: "Lupe",
    taskVerb: "Suchen",
    tagline: "Scannt Quellen, Repos und Trends auf das Relevante.",
    trigger: "Täglich morgens oder bei neuem Thema",
    result: "Kurze Liste mit den 3–5 wichtigsten Treffern",
    boundary: "Fasst zusammen, entscheidet und postet nicht selbst.",
    accent: "#1d7e9e",
    halo: "rgba(74, 183, 211, 0.17)",
    pillBg: "#e6f6fa",
    pillText: "#166c88",
    internalRole: "Scout",
    examples: [
      "Jeden Morgen neue Repos, Trends und Quellen scannen",
      "Relevante Events und Entwicklungen kompakt herausfiltern",
      "Nur die 3–5 wichtigsten Treffer statt Link-Flut vorlegen",
    ],
    initialPose: { yaw: 0.06, pitch: 0.05 },
    assetUrl: null,
    buildConstruct: buildLupe,
  },
  {
    id: "briefumschlag",
    set: 2,
    name: "Briefumschlag",
    taskVerb: "Vorsortieren",
    tagline: "Bündelt Nachrichten und legt Antwort-Entwürfe bereit.",
    trigger: "Neue Mail, Slack-Nachricht oder Anfrage",
    result: "Bündelt Nachrichten & legt fertigen Antwort-Entwurf bereit",
    boundary: "Sendet niemals ungefragt ab.",
    accent: "#7255c2",
    halo: "rgba(139, 116, 212, 0.16)",
    pillBg: "#f0ecfb",
    pillText: "#5c42a8",
    internalRole: "Triage",
    examples: [
      "Eingehende Mails und Slack-Pings nach Dringlichkeit bündeln",
      "Antwort-Entwürfe passend zum Kontext vorbereiten",
      "Rückfragen sauber markieren statt direkt zu senden",
    ],
    initialPose: { yaw: -0.05, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildBriefumschlag,
  },
  {
    id: "paket",
    set: 2,
    name: "Paket",
    taskVerb: "Ausliefern",
    tagline: "Bringt geprüfte Stände über einen festen Weg live.",
    trigger: "Gemergter, geprüfter PR / Build",
    result: "Sauberer Release über genau einen festen Pfad + Live-Check",
    boundary: "Kein Deploy ohne grüne Checks und Freigabe.",
    accent: "#1f8575",
    halo: "rgba(108, 201, 186, 0.18)",
    pillBg: "#e6f6f3",
    pillText: "#1a7063",
    internalRole: "Release",
    examples: [
      "Geprüften Build über den festen Release-Pfad ausrollen",
      "App-Store- oder Web-Release sauber durchschleusen",
      "Direkt nach Auslieferung den Live-Status gegenchecken",
    ],
    initialPose: { yaw: 0.06, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildPaket,
  },
  {
    id: "vorhaengeschloss",
    set: 2,
    name: "Vorhängeschloss",
    taskVerb: "Absichern",
    tagline: "Bewacht Zugänge, Regeln und Freigabegrenzen.",
    trigger: "Vor jedem Versand, Deploy, Kauf oder Rechte-Zugriff",
    result: "Klare Freigabe-Prüfung & geschützte Zugänge",
    boundary: "Lässt nichts Kritisches ohne menschliches OK durch.",
    accent: "#49439b",
    halo: "rgba(78, 70, 163, 0.16)",
    pillBg: "#eeecfa",
    pillText: "#413a8c",
    internalRole: "Security",
    examples: [
      "Secrets, Zugänge und Read-only-Grenzen sauber trennen",
      "Vor Versand, Kauf oder Deploy verbindlich stoppen",
      "Klare Freigabe-Anforderung für den Menschen auslösen",
    ],
    initialPose: { yaw: -0.04, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildVorhaengeschloss,
  },
  {
    id: "wecker",
    set: 2,
    name: "Wecker",
    taskVerb: "Takten",
    tagline: "Führt feste Routinen aus und meldet nur Abweichungen.",
    trigger: "Fester Zeitplan (z. B. alle 3–4 Stunden oder wöchentlich)",
    result: "Kurze Meldung nur bei Abweichung",
    boundary: "Bleibt still, solange alles grün ist.",
    accent: "#b56c08",
    halo: "rgba(245, 166, 35, 0.17)",
    pillBg: "#fdf3e1",
    pillText: "#9e5c06",
    internalRole: "Scheduler",
    examples: [
      "Server-Health & Live-Status alle 3–4 Stunden prüfen",
      "30 Minuten nach jedem Release still nachkontrollieren",
      "Nur bei echter Störung oder Drift kurz anklopfen",
    ],
    initialPose: { yaw: 0.05, pitch: 0.05 },
    assetUrl: null,
    buildConstruct: buildWecker,
  },
  {
    id: "ordner",
    set: 2,
    name: "Ordner",
    taskVerb: "Ablegen",
    tagline: "Sortiert Dokumente, Slides und Belege sauber ein.",
    trigger: "Neues Dokument, Slide-Deck, Beleg oder Beschluss",
    result: "Sauber einsortiert und sofort wiederfindbar",
    boundary: "Ändert keine Inhalte, legt nur strukturiert ab.",
    accent: "#2174a8",
    halo: "rgba(104, 185, 235, 0.18)",
    pillBg: "#e8f4fc",
    pillText: "#1c6391",
    internalRole: "Archivist",
    examples: [
      "Slides, Rechnungen und Belege am richtigen Ort ablegen",
      "Projekt-Kontext nachvollziehbar und auffindbar halten",
      "Doppelte Ablagen vermeiden ohne Inhalte zu verändern",
    ],
    initialPose: { yaw: -0.06, pitch: 0.06 },
    assetUrl: null,
    buildConstruct: buildOrdner,
  },
];

// 3 real workflow chains illustrating "Aufgabe statt Berufsbezeichnung"
export const PRINCIPLE_CHAINS = [
  {
    id: "content-chain",
    insteadOf: "Social Media Manager",
    context: "Morgen-Briefing → Entwurf → Freigabe → Veröffentlichung",
    steps: [
      { kind: "helper", helperId: "lupe", note: "scannt Trends" },
      { kind: "helper", helperId: "stift", note: "schreibt Entwurf" },
      { kind: "human", label: "Mensch", verb: "Freigabe", note: "prüft & gibt frei" },
      { kind: "helper", helperId: "megafon", note: "veröffentlicht" },
    ],
  },
  {
    id: "release-chain",
    insteadOf: "DevOps Allrounder",
    context: "PR bauen → Checks prüfen → kontrolliert ausliefern → Live-Check",
    steps: [
      { kind: "helper", helperId: "terminal", note: "baut PR" },
      { kind: "helper", helperId: "rechner", note: "prüft Checks" },
      { kind: "helper", helperId: "paket", note: "liefert aus" },
      { kind: "helper", helperId: "wecker", note: "prüft nach 30 Min" },
    ],
  },
  {
    id: "backoffice-chain",
    insteadOf: "Backoffice Assistent",
    context: "Antwort vorbereiten → Belege ablegen → Zugänge trennen → OK einholen",
    steps: [
      { kind: "helper", helperId: "briefumschlag", note: "legt Entwurf hin" },
      { kind: "helper", helperId: "ordner", note: "sortiert Belege" },
      { kind: "helper", helperId: "vorhaengeschloss", note: "trennt Freigaben" },
      { kind: "human", label: "Mensch", verb: "Freigabe", note: "entscheidet & sendet" },
    ],
  },
];

export function getHelperConfig(id) {
  return HELPERS.find((h) => h.id === id) || null;
}

export function getHelpersBySet(setNum) {
  return HELPERS.filter((h) => h.set === setNum);
}
