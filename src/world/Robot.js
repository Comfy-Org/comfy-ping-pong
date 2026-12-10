import * as THREE from 'three';

/**
 * Rivet, the bartender: a little hovering robot with a screen for a face. It bobs, watches whoever
 * comes near, waves the first time you walk up, polishes a glass when there's nothing to do,
 * and mixes you a drink (shaker and all) when you ask.
 */
const LINES = [
  'Welcome up! One sunset spritz, coming right up.',
  'Shaken, not stirred. I don’t have the wrists for stirring.',
  'Best view in the city. I’d know — it’s the only one I’ve seen.',
  'The tip jar is for oil changes.',
  'See that red button? Don’t press it. I mean it. Probably.',
  'I make a great old fashioned. Mostly because I’m old-fashioned.',
  'The gulls don’t tip either.',
  'Last call is never. I don’t sleep.',
];

export class Robot {
  constructor(game, parent, { x, z, yaw = 0, barTop = 1.08 }) {
    this.game = game;
    this.home = new THREE.Vector3(x, 0, z);
    this.yaw = yaw;
    this.barTop = barTop;
    this.root = new THREE.Group();
    this.root.position.copy(this.home);
    this.root.rotation.y = yaw;
    parent.add(this.root);
    this._t = Math.random() * 10;
    this._line = 0;
    this._waved = false;
    this._action = null; // { kind: 'wave' | 'shake', t }
    this._blink = 2;
    this._mood = 'happy';
    this._build();
    this._drawFace();
  }

  spot() {
    const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    return { id: 'robot', label: 'Order a drink', x: this.home.x + f.x * 1.45, z: this.home.z + f.z * 1.45, r: 1.1, act: () => this.order() };
  }

  _build() {
    const shell = new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.35, metalness: 0.1 });
    const trim = new THREE.MeshStandardMaterial({ color: '#e0663d', roughness: 0.45, metalness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2c2f36', roughness: 0.4, metalness: 0.5 });
    const glow = new THREE.MeshBasicMaterial({ color: '#7ff3ff' });
    const r = this.root;
    // Hover base with a glowing ring under it.
    this.body = new THREE.Group();
    r.add(this.body);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 28), dark);
    base.position.y = 0.42;
    this.body.add(base);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 32), glow);
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.35;
    this.body.add(this.ring);
    const hover = new THREE.PointLight('#7ff3ff', 1.2, 1.6, 2);
    hover.position.y = 0.25;
    this.body.add(hover);
    // Torso: a rounded capsule with an orange belly band.
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 8, 24), shell);
    torso.position.y = 0.88;
    torso.castShadow = true;
    this.body.add(torso);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.08, 28), trim);
    band.position.y = 0.78;
    this.body.add(band);
    // A bow tie.
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), trim);
      wing.rotation.z = (s * Math.PI) / 2;
      wing.position.set(s * 0.045, 1.2, 0.235);
      this.body.add(wing);
    }
    // Neck and head (a rounded box with a screen face).
    this.head = new THREE.Group();
    this.head.position.y = 1.38;
    this.body.add(this.head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 12), dark);
    neck.position.y = -0.1;
    this.head.add(neck);
    const skull = new THREE.Mesh(roundedBox(0.46, 0.34, 0.34, 0.09), shell);
    skull.position.y = 0.12;
    skull.castShadow = true;
    this.head.add(skull);
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 256;
    this.faceCanvas.height = 160;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.225), new THREE.MeshBasicMaterial({ map: this.faceTex }));
    face.position.set(0, 0.12, 0.172);
    this.head.add(face);
    // Ear discs and an antenna with a blinking tip.
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), trim);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(s * 0.24, 0.12, 0);
      this.head.add(ear);
    }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), dark);
    stalk.position.y = 0.36;
    this.head.add(stalk);
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff4b3a' }));
    this.tip.position.y = 0.45;
    this.head.add(this.tip);
    // Arms: shoulder → upper arm → forearm → a two-finger claw.
    this.arms = [-1, 1].map((s) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.3, 1.1, 0);
      this.body.add(shoulder);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), trim);
      shoulder.add(ball);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 10), dark);
      upper.position.y = -0.13;
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.27;
      shoulder.add(elbow);
      elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), trim));
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 10), shell);
      fore.position.y = -0.12;
      elbow.add(fore);
      const hand = new THREE.Group();
      hand.position.y = -0.27;
      elbow.add(hand);
      for (const f of [-1, 1]) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.03), dark);
        finger.position.set(f * 0.025, -0.03, 0);
        finger.rotation.z = f * 0.25;
        hand.add(finger);
      }
      return { shoulder, elbow, hand, side: s };
    });
    // Right claw: a glass to polish, or the shaker.
    this.glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.032, 0.11, 16, 1, true),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0.9, roughness: 0.05, thickness: 0.01, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    this.glass.position.y = -0.09;
    this.arms[1].hand.add(this.glass);
    this.shaker = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.2, 18), new THREE.MeshStandardMaterial({ color: '#d0d4d8', metalness: 0.9, roughness: 0.2 }));
    this.shaker.position.y = -0.12;
    this.shaker.visible = false;
    this.arms[1].hand.add(this.shaker);
  }

  /** The drink it puts on the bar, glowing. */
  _serve() {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.035, 0.14, 18, 1, true),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    cup.position.y = 0.07;
    g.add(cup);
    const hue = [0.03, 0.08, 0.9, 0.52, 0.14][Math.floor(Math.random() * 5)];
    const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.033, 0.1, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hue, 0.9, 0.55) }));
    drink.position.y = 0.055;
    g.add(drink);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), new THREE.MeshBasicMaterial({ color: '#ff4f7b' }));
    straw.position.set(0.015, 0.12, 0);
    straw.rotation.z = 0.25;
    g.add(straw);
    const light = new THREE.PointLight(new THREE.Color().setHSL(hue, 0.9, 0.6), 0.6, 1.2, 2);
    light.position.y = 0.1;
    g.add(light);
    const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this._served = (this._served ?? 0) + 1;
    const slot = ((this._served % 5) - 2) * 0.22;
    g.position.copy(this.home).addScaledVector(f, 0.7).addScaledVector(side, slot);
    g.position.y = this.barTop;
    this.root.parent.add(g);
    this._drinks = this._drinks ?? [];
    this._drinks.push(g);
    if (this._drinks.length > 5) {
      const old = this._drinks.shift();
      old.parent.remove(old);
    }
  }

  order() {
    if (this._action?.kind === 'shake') return;
    const g = this.game;
    this._action = { kind: 'shake', t: 0 };
    this.glass.visible = false;
    this.shaker.visible = true;
    this._mood = 'focus';
    this._drawFace();
    g.sfx.robot(5);
    g.sfx.shaker();
    g.hud.message('Rivet', LINES[this._line++ % LINES.length], 3.2);
    g.emit('spot', { id: 'robot' });
  }

  /** Something it wants to say (the red button, the fireworks…). */
  say(text, mood = 'happy') {
    this._mood = mood;
    this._drawFace();
    this.game.sfx.robot(4);
    this.game.hud.message('Rivet', text, 3);
    this._moodT = 3;
  }

  update(dt, playerPos) {
    this._t += dt;
    const t = this._t;
    // Hover bob.
    this.body.position.y = Math.sin(t * 2.1) * 0.03;
    this.ring.material.color.setHSL(0.52, 0.9, 0.6 + 0.1 * Math.sin(t * 5));
    this.tip.material.color.setHSL(0.01, 1, Math.sin(t * 3) > 0.6 ? 0.6 : 0.25);
    // Look at whoever is close (head turns more than the body).
    const near = playerPos && playerPos.distanceTo(this.root.position) < 5;
    let want = 0;
    if (near) {
      const local = this.root.worldToLocal(_v.copy(playerPos));
      want = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.1, 1.1);
      if (!this._waved) {
        this._waved = true;
        this._action = { kind: 'wave', t: 0 };
        this.game.sfx.robot(3);
      }
    }
    this.head.rotation.y += (want - this.head.rotation.y) * Math.min(1, dt * 4);
    this.head.rotation.z = Math.sin(t * 0.7) * 0.05;
    // Blink.
    this._blink -= dt;
    if (this._blink < 0) {
      this._eyesShut = true;
      this._drawFace();
      if (this._blink < -0.12) {
        this._eyesShut = false;
        this._blink = 2 + Math.random() * 3;
        this._drawFace();
      }
    }
    if (this._moodT > 0 && (this._moodT -= dt) <= 0) {
      this._mood = 'happy';
      this._drawFace();
    }
    // Arms.
    const [L, R] = this.arms;
    const a = this._action;
    if (a) a.t += dt;
    if (a?.kind === 'wave') {
      R.shoulder.rotation.set(0, 0, 2.6);
      R.elbow.rotation.z = 0.4 + Math.sin(a.t * 12) * 0.5;
      L.shoulder.rotation.set(0.2, 0, -0.1);
      L.elbow.rotation.x = -0.6;
      if (a.t > 1.6) this._action = null;
    } else if (a?.kind === 'shake') {
      const k = Math.sin(a.t * 24);
      R.shoulder.rotation.set(-1.2 + k * 0.25, 0, 0.5);
      R.elbow.rotation.set(-0.9 + k * 0.2, 0, 0);
      L.shoulder.rotation.set(-1.1 - k * 0.25, 0, -0.5);
      L.elbow.rotation.set(-1.0 - k * 0.2, 0, 0);
      if (a.t > 1.1) {
        this._action = null;
        this.shaker.visible = false;
        this.glass.visible = true;
        this._mood = 'happy';
        this._drawFace();
        this._serve();
      }
    } else {
      // Idle: polish the glass with the other claw.
      const k = Math.sin(t * 4);
      R.shoulder.rotation.set(-0.9, 0, 0.35);
      R.elbow.rotation.set(-1.0, 0, 0);
      L.shoulder.rotation.set(-0.95 + k * 0.08, 0, -0.45 + k * 0.05);
      L.elbow.rotation.set(-1.05, 0, k * 0.2);
    }
  }

  _drawFace() {
    const x = this.faceCanvas.getContext('2d');
    x.fillStyle = '#0b1720';
    x.fillRect(0, 0, 256, 160);
    x.strokeStyle = x.fillStyle = '#7ff3ff';
    x.shadowColor = '#3fe0ff';
    x.shadowBlur = 16;
    x.lineWidth = 10;
    x.lineCap = 'round';
    const eye = (cx) => {
      if (this._eyesShut) {
        x.beginPath();
        x.moveTo(cx - 22, 70);
        x.lineTo(cx + 22, 70);
        x.stroke();
      } else if (this._mood === 'happy') {
        x.beginPath();
        x.arc(cx, 78, 22, Math.PI * 1.1, Math.PI * 1.9);
        x.stroke();
      } else if (this._mood === 'shock') {
        x.beginPath();
        x.arc(cx, 70, 20, 0, Math.PI * 2);
        x.stroke();
      } else {
        x.fillRect(cx - 18, 58, 36, 22);
      }
    };
    eye(82);
    eye(174);
    x.beginPath();
    if (this._mood === 'shock') x.arc(128, 122, 12, 0, Math.PI * 2);
    else x.arc(128, 104, 26, Math.PI * 0.2, Math.PI * 0.8);
    x.stroke();
    x.shadowBlur = 0;
    this.faceTex.needsUpdate = true;
  }
}

const _v = new THREE.Vector3();

function roundedBox(w, h, d, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, -(d - r) / 2);
  return g;
}
