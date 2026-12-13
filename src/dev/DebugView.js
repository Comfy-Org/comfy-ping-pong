import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { zoneAt } from '../world/Floor.js';

/**
 * Debug view (first part of the dev view in TODO.md): press ` (backtick) or open with ?debug.
 *
 *   red boxes      — collision boxes the walker can't enter (walls, furniture)
 *   green outline  — where the walker's centre may go
 *   yellow mesh    — the convex hull of every item you can sit in
 *   magenta ball   — each seat (where the hips go), with a line to the cushion's front edge
 *   cyan ball      — where you stand to sit down there
 *
 * Plus a corner readout: FPS, frame time, draw calls, triangles, player position and zone.
 */
export class DebugView {
  constructor(game) {
    this.game = game;
    this.on = false;
    this.group = null;
    this._fps = 0;
    this._ft = 0;
    this.hud = Object.assign(document.createElement('pre'), { className: 'debug-readout' });
    Object.assign(this.hud.style, {
      position: 'fixed', left: '8px', top: '8px', margin: 0, padding: '6px 8px', zIndex: 50,
      font: '11px/1.35 ui-monospace, Menlo, monospace', color: '#d8ffd8', background: 'rgba(0,0,0,0.6)',
      borderRadius: '6px', pointerEvents: 'none', display: 'none', whiteSpace: 'pre',
    });
    document.body.appendChild(this.hud);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Backquote' || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      this.toggle();
    });
    if (new URLSearchParams(location.search).has('debug')) this.toggle(true);
  }

  toggle(on = !this.on) {
    this.on = on;
    this.hud.style.display = on ? '' : 'none';
    if (on) this._build();
    else this._clear();
  }

  /** (Re)build the overlays from the current world: call again after the layout changes. */
  _build() {
    this._clear();
    const ex = this.game.explore;
    this._builtFor = ex?.seats;
    const g = (this.group = new THREE.Group());
    g.name = 'debug-view';
    const line = (color) => new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 });
    const red = line(0xff3b3b);
    const green = line(0x38e07b);
    // Collision boxes, as 1 m tall outlines.
    for (const c of ex?.colliders ?? []) {
      if (!c) continue;
      const box = new THREE.Box3(new THREE.Vector3(c.minX, 0, c.minZ), new THREE.Vector3(c.maxX, 1, c.maxZ));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo(box)), red));
    }
    // Walkable areas, on the floor.
    for (const r of ex?.rects ?? []) {
      const y = 0.03;
      const pts = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ], [r.minX, r.minZ]].map(([x, z]) => new THREE.Vector3(x, y, z));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), green));
    }
    // Seat hulls, seats and stand spots.
    const seats = ex?.seats;
    const hullMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, wireframe: true, transparent: true, opacity: 0.55, depthTest: false });
    for (const { hull } of seats?.hulls ?? []) {
      const verts = [];
      for (const face of hull.faces) {
        let e = face.edge;
        do {
          verts.push(e.head().point);
          e = e.next;
        } while (e !== face.edge);
      }
      if (verts.length >= 4) g.add(new THREE.Mesh(new ConvexGeometry(verts), hullMat));
    }
    const ball = new THREE.SphereGeometry(0.05, 10, 8);
    const magenta = new THREE.MeshBasicMaterial({ color: 0xff4dff, depthTest: false });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x3ec1ff, depthTest: false });
    const edge = line(0xff4dff);
    for (const s of seats?.list ?? []) {
      const m = new THREE.Mesh(ball, magenta);
      m.position.set(s.x, s.seatY, s.z);
      g.add(m);
      if (s.front != null) {
        const d = s.front - (s.f ?? 0);
        const tip = new THREE.Vector3(s.x + s.fx * d, s.seatY, s.z + s.fz * d);
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([m.position.clone(), tip]), edge));
      }
      if (s.stand) {
        const c = new THREE.Mesh(ball, cyan);
        c.position.set(s.stand.x, 0.05, s.stand.z);
        g.add(c);
      }
    }
    g.traverse((o) => (o.renderOrder = 999));
    this.game.scene.add(g);
  }

  _clear() {
    if (!this.group) return;
    this.game.scene.remove(this.group);
    this.group.traverse((o) => o.geometry?.dispose());
    this.group = null;
  }

  /** Per frame (after render, so renderer.info has this frame's numbers). */
  update(dt) {
    if (!this.on) return;
    // The office (and its seats) loads after the game starts: build again once it's there.
    const seats = this.game.explore?.seats;
    if (seats && this._builtFor !== seats) this._build();
    this._fps += (1 / Math.max(dt, 1e-3) - this._fps) * 0.05;
    this._ft += (dt * 1000 - this._ft) * 0.05;
    const info = this.game.renderer.info;
    const w = this.game.players[this.game.localSide].walk;
    const pos = w?.pos;
    const zone = pos ? zoneAt(pos.x, pos.z)?.name ?? '' : '';
    this.hud.textContent = [
      `${this._fps.toFixed(0)} fps  ${this._ft.toFixed(1)} ms`,
      `${info.render.calls} draws  ${(info.render.triangles / 1000).toFixed(0)}k tris`,
      `${this.game.renderer.getPixelRatio().toFixed(2)}x pixels`,
      `${info.memory.geometries} geo  ${info.memory.textures} tex`,
      pos ? `x ${pos.x.toFixed(2)}  z ${pos.z.toFixed(2)}  yaw ${w.yaw.toFixed(2)}${zone ? '  ' + zone : ''}` : 'at the table',
      w?.sit ? `seated  y ${w.sit.y.toFixed(2)}` : '',
      '` hides this',
    ].filter(Boolean).join('\n');
  }
}

function boxGeo(box) {
  const s = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  return new THREE.BoxGeometry(s.x, s.y, s.z).translate(c.x, c.y, c.z);
}
