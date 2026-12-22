// Shared WebGL2 Nod-style 3D papercraft character renderer & DOM mount helper.
// - Single shared Three.js WebGL2Renderer blitted to high-DPI canvases (zero WebGL context limits)
// - Expressive cursor-tracking eyes + natural blinking + spring states (idle, thinking, working, done, poke)
// - Direct 360deg drag-orbit + click poke
// - IntersectionObserver offscreen pause + prefers-reduced-motion: reduce static frame fallback
// - Optional .glb swap hook via Three.js GLTFLoader

import * as THREE from "./node_modules/three/build/three.module.js";
import { GLTFLoader } from "./node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { DEFAULTS, PAPER_RAMPS, getHelperConfig } from "./helpers.config.js";
import { createContactShadowMesh, createPaperMaterial, preparePaperGeometry } from "./paper-shader.js";
import { HelperRig } from "./spring-rig.js";

let sharedRenderer = null;
let sharedSize = 0;
const instances = new Set();
let rafId = null;
let lastTime = 0;

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let forceReducedMotion = false;

export function isReducedMotion() {
  return forceReducedMotion || reducedMotionQuery.matches;
}

export function setReducedMotionOverride(enabled) {
  forceReducedMotion = Boolean(enabled);
  syncAllReducedMotion();
}

function getSharedRenderer(pixelSize) {
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    sharedRenderer.setPixelRatio(1);
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedRenderer.setClearColor(0x000000, 0);
  }
  if (sharedSize !== pixelSize) {
    sharedRenderer.setSize(pixelSize, pixelSize, false);
    sharedSize = pixelSize;
  }
  return sharedRenderer;
}

function ensureLoop() {
  if (rafId !== null || isReducedMotion()) return;
  lastTime = performance.now();
  rafId = requestAnimationFrame(tick);
}

function stopLoopIfIdle() {
  if (rafId === null) return;
  const anyActive = [...instances].some((inst) => inst.visible && !inst.destroyed);
  if (!anyActive || isReducedMotion()) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function tick(now) {
  rafId = null;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  let anyVisible = false;
  for (const inst of instances) {
    if (inst.destroyed || !inst.visible) continue;
    anyVisible = true;
    inst.stepAndRender(dt);
  }

  if (anyVisible && !isReducedMotion()) {
    rafId = requestAnimationFrame(tick);
  }
}

function syncAllReducedMotion() {
  const reduced = isReducedMotion();
  for (const inst of instances) {
    if (!inst.destroyed) inst.applyReducedMotion(reduced);
  }
  if (reduced) stopLoopIfIdle();
  else ensureLoop();
}

reducedMotionQuery.addEventListener?.("change", syncAllReducedMotion);

export function setGlobalPointerLook(clientX, clientY) {
  if (isReducedMotion()) return;
  for (const inst of instances) {
    if (inst.destroyed || !inst.visible) continue;
    const rect = inst.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const nx = Math.max(-1, Math.min(1, (clientX - cx) / 360));
    const ny = Math.max(-1, Math.min(1, (clientY - cy) / 280));
    inst.rig.setLook(nx, ny);
  }
}

export function resetGlobalPointerLook() {
  for (const inst of instances) {
    if (!inst.destroyed) inst.rig.clearLook();
  }
}

export function mountHelper(anchorEl, helperId, options = {}) {
  const cfg = getHelperConfig(helperId);
  if (!cfg) throw new Error(`Unknown helper id: ${helperId}`);

  const cssSize = options.size ?? 204;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelSize = Math.round(cssSize * dpr);

  anchorEl.innerHTML = "";
  const canvas = document.createElement("canvas");
  canvas.className = "nod-canvas";
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${cfg.name} – ${cfg.taskVerb}`);
  anchorEl.appendChild(canvas);

  const ctx2d = canvas.getContext("2d");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(DEFAULTS.fov, 1, 0.1, 30);
  camera.position.set(...DEFAULTS.cameraPos);
  camera.lookAt(...DEFAULTS.cameraTarget);

  const stageGroup = new THREE.Group();
  const construct = cfg.buildConstruct();
  stageGroup.add(construct.root);

  const shadowMesh = createContactShadowMesh(0.96);
  shadowMesh.position.y = -1.20;
  scene.add(shadowMesh);
  scene.add(stageGroup);

  if (cfg.assetUrl) {
    const loader = new GLTFLoader();
    loader.load(cfg.assetUrl, (gltf) => {
      stageGroup.remove(construct.root);
      const loadedRoot = gltf.scene;
      loadedRoot.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry = preparePaperGeometry(obj.geometry, 777);
          obj.material = createPaperMaterial(PAPER_RAMPS.ceramic);
        }
      });
      stageGroup.add(loadedRoot);
      construct.root = loadedRoot;
      if (isReducedMotion()) inst.renderStaticFrame();
    });
  }

  const rig = new HelperRig(options.seed ?? Math.random());
  if (options.initialState) rig.setState(options.initialState);

  let userYaw = cfg.initialPose.yaw;
  let userPitch = cfg.initialPose.pitch;
  let dragging = false;
  let movedPx = 0;
  let lastX = 0;
  let lastY = 0;

  const inst = {
    id: helperId,
    canvas,
    rig,
    visible: true,
    destroyed: false,

    applyPose(pose) {
      const root = construct.root;
      root.position.y = pose.bob;
      root.scale.set(
        root.userData.baseScale * pose.scaleX,
        root.userData.baseScale * pose.scaleY,
        root.userData.baseScale * pose.scaleZ
      );
      stageGroup.rotation.y = userYaw + pose.turnY;
      stageGroup.rotation.x = Math.max(-0.55, Math.min(0.65, userPitch + pose.pitchX));
      stageGroup.rotation.z = pose.tiltZ;

      construct.eyes?.update(pose);
      construct.animate?.(pose);

      for (const mat of construct.emissives || []) {
        mat.uniforms.uPulse.value = pose.pulse;
      }
      shadowMesh.material.uniforms.uLift.value = Math.max(0, pose.bob * 1.4 + 0.12);
    },

    renderNow() {
      const renderer = getSharedRenderer(pixelSize);
      renderer.render(scene, camera);
      ctx2d.clearRect(0, 0, pixelSize, pixelSize);
      ctx2d.drawImage(renderer.domElement, 0, 0, pixelSize, pixelSize);
    },

    stepAndRender(dt) {
      const pose = rig.step(dt);
      this.applyPose(pose);
      this.renderNow();
    },

    renderStaticFrame() {
      const staticPose = {
        bob: 0.02,
        tiltZ: 0,
        pitchX: 0,
        turnY: 0,
        squash: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        swing: 0,
        lift: 0,
        secAngle: 0.25,
        pulse: 0.6,
        t: 0.4,
        eyeX: 0.12,
        eyeY: -0.05,
        openL: 1,
        openR: 1,
        eyeScale: 1,
        mood: 0,
      };
      this.applyPose(staticPose);
      this.renderNow();
    },

    applyReducedMotion(reduced) {
      if (reduced) this.renderStaticFrame();
    },

    setState(state) {
      rig.setState(state);
      if (isReducedMotion()) this.renderStaticFrame();
    },

    poke() {
      rig.poke();
      if (isReducedMotion()) this.renderStaticFrame();
    },

    destroy() {
      this.destroyed = true;
      observer?.disconnect();
      instances.delete(this);
      stopLoopIfIdle();
    },
  };

  construct.root.userData.baseScale = construct.root.scale.x || 1;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    movedPx = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    userYaw += dx * 0.013;
    userPitch = Math.max(-0.55, Math.min(0.65, userPitch + dy * 0.008));
    if (isReducedMotion()) inst.renderStaticFrame();
    e.stopPropagation();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    if (movedPx < 6) inst.poke();
    e.stopPropagation();
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener("pointerenter", () => rig.setHover(true));
  canvas.addEventListener("pointerleave", () => rig.setHover(false));

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            inst.visible = entries[0]?.isIntersecting ?? true;
            if (inst.visible && !isReducedMotion()) ensureLoop();
            else if (!inst.visible) stopLoopIfIdle();
          },
          { threshold: 0.05 }
        )
      : null;
  observer?.observe(anchorEl);

  instances.add(inst);

  if (isReducedMotion()) inst.renderStaticFrame();
  else {
    inst.stepAndRender(0.016);
    ensureLoop();
  }

  return inst;
}

/**
 * Declarative 1-line DOM-anchor placement:
 *   <div data-helper="paket" data-size="96" data-state="idle"></div>
 * Mounts every [data-helper] element under `root` and returns an array of instances
 * with a convenience `.destroyAll()` method.
 */
export function mountAllAnchors(root = document, options = {}) {
  const nodes = [...root.querySelectorAll("[data-helper]")];
  const mounted = [];
  nodes.forEach((el, idx) => {
    const helperId = el.getAttribute("data-helper");
    if (!helperId || !getHelperConfig(helperId)) return;
    const sizeAttr = Number(el.getAttribute("data-size"));
    const size = Number.isFinite(sizeAttr) && sizeAttr > 0 ? sizeAttr : (options.size ?? 96);
    const state = el.getAttribute("data-state") || options.initialState || "idle";
    const seedAttr = Number(el.getAttribute("data-seed"));
    const seed = Number.isFinite(seedAttr) ? seedAttr : 0.17 * (idx + 1);
    const inst = mountHelper(el, helperId, {
      ...options,
      size,
      initialState: state,
      seed,
    });
    mounted.push(inst);
  });
  mounted.destroyAll = () => {
    for (const inst of mounted) inst.destroy();
    mounted.length = 0;
  };
  return mounted;
}
