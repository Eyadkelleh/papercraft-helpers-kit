// Second-order spring-physics state & eye rig modeled on n8n-io/nod's rig.js.
// Drives body bounce/squash/tilt, trailing secondary motion, AND expressive Nod-style eyes
// (natural blinking, idle glances, cursor tracking, thinking squint, working scan, done ^ ^ arcs, poke pop).

const TAU = Math.PI * 2;
const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));

export const STATES = ["idle", "thinking", "working", "done"];

class Spring {
  constructor(initial = 0) {
    this.x = initial;
    this.v = 0;
  }

  step(target, freq, zeta, dt) {
    const clampedDt = Math.min(dt, 0.05);
    const steps = clampedDt > 0.02 ? 2 : 1;
    const h = clampedDt / steps;
    for (let i = 0; i < steps; i++) {
      this.v += (freq * freq * (target - this.x) - 2 * zeta * freq * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }

  kick(impulse) {
    this.v += impulse;
  }
}

export class HelperRig {
  constructor(seed = 0.25) {
    this.state = "idle";
    this.t = seed * 12;
    this.st = 0;
    this.breathPhase = seed * TAU;

    this.hasPointer = false;
    this.lookX = 0;
    this.lookY = 0;
    this.hover = 0;

    // Eye dynamics
    this.eyeX = 0;
    this.eyeY = 0;
    this.nextBlink = this.t + 1.8 + seed * 3.0;
    this.blinkPhase = 1.0; // >=1 means not blinking
    this.nextGlance = this.t + 2.2 + seed * 2.0;
    this.glanceX = 0;
    this.glanceY = 0;
    this.pokeTimer = 9.0;

    this.sBob = new Spring(0);
    this.sTiltZ = new Spring(0);
    this.sPitchX = new Spring(0);
    this.sTurnY = new Spring(0);
    this.sSquash = new Spring(0);
    this.sSwing = new Spring(0);
    this.sLift = new Spring(0);
    this.sEyeScale = new Spring(1);
    this.secAngle = seed * TAU;
  }

  setState(next) {
    if (!STATES.includes(next) || next === this.state) return;
    this.state = next;
    this.st = 0;
    if (next === "done") {
      this.sBob.kick(3.8);
      this.sSquash.kick(-2.4);
      this.sTurnY.kick(2.4);
    } else if (next === "working") {
      this.sSquash.kick(1.5);
    } else if (next === "thinking") {
      this.sTiltZ.kick(1.8);
    }
  }

  setLook(nx, ny) {
    this.hasPointer = true;
    this.lookX = Math.max(-1, Math.min(1, nx));
    this.lookY = Math.max(-1, Math.min(1, ny));
  }

  clearLook() {
    this.hasPointer = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  setHover(active) {
    this.hover = active ? 1 : 0;
  }

  poke() {
    this.pokeTimer = 0;
    this.sSquash.kick(5.0);
    this.sBob.kick(4.0);
    this.sTurnY.kick((Math.random() < 0.5 ? -1 : 1) * 4.2);
    this.sTiltZ.kick((Math.random() < 0.5 ? -1 : 1) * 3.0);
    this.sSwing.kick(4.4);
    this.sEyeScale.kick(3.6);
  }

  step(dt) {
    const d = Math.min(dt, 0.05);
    this.t += d;
    this.st += d;
    this.pokeTimer += d;

    // Natural blinking scheduler
    if (this.t >= this.nextBlink) {
      this.blinkPhase = 0;
      this.nextBlink = this.t + 2.6 + Math.random() * 3.4;
    }
    if (this.blinkPhase < 1) {
      this.blinkPhase = Math.min(1, this.blinkPhase + d / 0.16);
    }
    const blinkAmt = this.blinkPhase < 1 ? Math.sin(this.blinkPhase * Math.PI) : 0;

    // Occasional organic idle glances when pointer is away
    if (this.t >= this.nextGlance) {
      this.nextGlance = this.t + 2.0 + Math.random() * 2.8;
      if (Math.random() < 0.4) {
        this.glanceX = 0;
        this.glanceY = 0;
      } else {
        this.glanceX = (Math.random() * 2 - 1) * 0.55;
        this.glanceY = (Math.random() * 2 - 1) * 0.35;
      }
    }

    let targetBob = 0;
    let targetTiltZ = 0;
    let targetPitchX = 0;
    let targetTurnY = 0;
    let targetSquash = 0;
    let secSpeed = 0.55;
    let pulse = 0.5 + 0.5 * Math.sin(this.t * 2.2);

    let targetEyeX = this.hasPointer ? this.lookX : this.glanceX;
    let targetEyeY = this.hasPointer ? this.lookY : this.glanceY;
    let openL = 1 - blinkAmt * 0.92;
    let openR = 1 - blinkAmt * 0.92;
    let targetEyeScale = this.pokeTimer < 0.35 ? 1.22 : 1.0 + this.hover * 0.05;
    let mood = 0;

    if (this.state === "idle") {
      const breath = Math.sin(this.t * 1.7 + this.breathPhase);
      targetBob = breath * 0.055 + this.hover * 0.055;
      targetTiltZ = Math.sin(this.t * 1.0 + this.breathPhase) * 0.045 - targetEyeX * 0.06;
      targetPitchX = Math.cos(this.t * 1.15) * 0.025 + targetEyeY * 0.14;
      targetTurnY = targetEyeX * 0.24;
      targetSquash = -breath * 0.025;
      secSpeed = 0.55;
    } else if (this.state === "thinking") {
      const sway = Math.sin(this.t * 1.45);
      targetBob = 0.05 + Math.sin(this.t * 2.2) * 0.04;
      targetTiltZ = sway * 0.13;
      targetPitchX = -0.07 + Math.cos(this.t * 1.45) * 0.05;
      targetTurnY = sway * 0.2;
      targetSquash = Math.sin(this.t * 2.8) * 0.02;
      secSpeed = 1.05;
      // Quizzical Nod thinking look: eyes up-and-wandering, right eye slightly squinted
      targetEyeX = Math.sin(this.t * 1.1) * 0.65;
      targetEyeY = -0.52 + Math.cos(this.t * 1.6) * 0.18;
      openR = Math.min(openR, 0.56);
    } else if (this.state === "working") {
      const beat = Math.sin(this.t * 5.6);
      targetBob = 0.025 + Math.abs(beat) * 0.045;
      targetTiltZ = Math.sin(this.t * 2.8) * 0.055;
      targetPitchX = 0.08 + beat * 0.04;
      targetTurnY = Math.sin(this.t * 2.2) * 0.12;
      targetSquash = beat * 0.055;
      secSpeed = 1.85;
      // Focused reading/scanning motion
      targetEyeX = Math.sin(this.t * 4.4) * 0.62;
      targetEyeY = 0.34;
    } else if (this.state === "done") {
      const cycle = this.st % 2.2;
      const hop1 = cycle < 0.42 ? Math.sin((cycle / 0.42) * Math.PI) : 0;
      const hop2 = cycle >= 0.52 && cycle < 0.90 ? Math.sin(((cycle - 0.52) / 0.38) * Math.PI) * 0.72 : 0;
      const hop = hop1 + hop2;
      targetBob = 0.05 + hop * 0.18;
      targetTiltZ = Math.sin(this.t * 2.6) * 0.06;
      targetPitchX = -hop * 0.1;
      targetTurnY = targetEyeX * 0.18;
      targetSquash = hop > 0.05 ? -hop * 0.11 : 0.03 * Math.sin(this.t * 3.2);
      secSpeed = 0.9;
      mood = 1.0; // happy ^ ^ arcs
    }

    const bob = this.sBob.step(targetBob, 9.5, 0.56, d);
    const tiltZ = this.sTiltZ.step(targetTiltZ, 10.0, 0.55, d);
    const pitchX = this.sPitchX.step(targetPitchX, 10.5, 0.60, d);
    const turnY = this.sTurnY.step(targetTurnY, 9.0, 0.54, d);
    const squash = this.sSquash.step(targetSquash, 13.5, 0.44, d);
    const eyeScale = this.sEyeScale.step(targetEyeScale, 14.0, 0.52, d);

    const swing = this.sSwing.step(tiltZ * 1.45 + this.sTurnY.v * 0.04, 7.5, 0.45, d);
    const lift = this.sLift.step(bob * 1.25 - this.sBob.v * 0.05, 8.0, 0.5, d);

    this.eyeX = damp(this.eyeX, targetEyeX, 14, d);
    this.eyeY = damp(this.eyeY, targetEyeY, 14, d);
    this.secAngle += secSpeed * d;

    const sy = Math.max(0.76, Math.min(1.26, 1 - squash * 0.65));
    const sxz = 1 / Math.sqrt(sy);

    return {
      bob,
      tiltZ,
      pitchX,
      turnY,
      squash,
      scaleX: sxz,
      scaleY: sy,
      scaleZ: sxz,
      swing,
      lift,
      secAngle: this.secAngle,
      pulse,
      t: this.t,
      eyeX: this.eyeX,
      eyeY: this.eyeY,
      openL,
      openR,
      eyeScale,
      mood,
    };
  }
}
