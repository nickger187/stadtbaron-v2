// Verkehr auf der Ringstraße innen am Brettrand: ein Stadtbus und ein paar Autos.
// Rechtsverkehr, zwei Spuren; nachts mit Scheinwerfern.
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });

// Punkt auf der Ringstraße (abgerundetes Quadrat): s = Weg entlang der Mittellinie
export function roadPoint(a, r, s) {
  const st = 2 * (a - r); const arc = (Math.PI * r) / 2; const seg = st + arc;
  const P = 4 * seg;
  s = ((s % P) + P) % P;
  const side = Math.floor(s / seg); let u = s - side * seg;
  // Seite 0: unten (z = +a) Richtung +x, dann rechts (x = +a) Richtung −z, oben Richtung −x, links Richtung +z
  const rot = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]; // Drehwinkel der Seite (Seiten lückenlos hintereinander)
  let x; let z; let tx; let tz; let nx; let nz;
  if (u < st) { x = -(a - r) + u; z = a; tx = 1; tz = 0; nx = 0; nz = 1; } else {
    u -= st;
    const th = Math.PI / 2 - u / r;
    x = (a - r) + r * Math.cos(th); z = (a - r) + r * Math.sin(th);
    tx = Math.sin(th); tz = -Math.cos(th); nx = Math.cos(th); nz = Math.sin(th);
  }
  // Seite drehen (Drehung um y: (x, z) → (x cos + z sin, −x sin + z cos))
  const c = Math.cos(rot); const sn = Math.sin(rot);
  const R = (px, pz) => [px * c + pz * sn, -px * sn + pz * c];
  [x, z] = R(x, z); [tx, tz] = R(tx, tz); [nx, nz] = R(nx, nz);
  return { x, z, tx, tz, nx, nz, P };
}

function wheels(g, len, wid) {
  const geo = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 10); geo.rotateX(Math.PI / 2);
  const m = std('#222', { roughness: 0.9 });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
    const w = new THREE.Mesh(geo, m); w.position.set(sx * len * 0.32, 0.022, sz * (wid / 2 - 0.004)); g.add(w);
  });
}

function lights(g, len, h, wid) {
  const head = new THREE.MeshStandardMaterial({ color: '#fffbe0', emissive: '#fff3b0', emissiveIntensity: 0.1 });
  const tail = new THREE.MeshStandardMaterial({ color: '#b71c1c', emissive: '#ff1744', emissiveIntensity: 0.1 });
  const geo = new THREE.BoxGeometry(0.006, 0.012, 0.018);
  [-1, 1].forEach((s) => {
    const a = new THREE.Mesh(geo, head); a.position.set(len / 2 + 0.002, h, s * wid * 0.32); g.add(a);
    const b = new THREE.Mesh(geo, tail); b.position.set(-len / 2 - 0.002, h, s * wid * 0.32); g.add(b);
  });
  // Lichtkegel nach vorn (nur nachts sichtbar)
  const cone = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshBasicMaterial({
    map: beamTex(), color: '#fff3c4', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(len / 2 + 0.11, 0.004, 0); g.add(cone);
  g.userData.lamps = { head, tail, cone };
}

let beamCache = null;
function beamTex() {
  if (beamCache) return beamCache;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 128, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.beginPath(); x.moveTo(0, 26); x.lineTo(128, 0); x.lineTo(128, 64); x.lineTo(0, 38); x.fill();
  beamCache = new THREE.CanvasTexture(c);
  return beamCache;
}

function makeBus() {
  const g = new THREE.Group();
  const len = 0.36; const wid = 0.1; const h = 0.1;
  const body = new THREE.Mesh(new THREE.BoxGeometry(len, h, wid), std('#f5c518'));
  body.position.y = 0.02 + h / 2; g.add(body);
  const glass = std('#33424f', { metalness: 0.3, roughness: 0.25 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(len * 0.94, h * 0.34, wid + 0.002), glass);
  band.position.set(0, 0.02 + h * 0.66, 0); g.add(band);
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.004, h * 0.45, wid * 0.86), glass);
  front.position.set(len / 2 + 0.001, 0.02 + h * 0.62, 0); g.add(front);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(len * 0.96, 0.006, wid * 0.9), std('#eeeeee'));
  roof.position.y = 0.023 + h; g.add(roof);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.014, wid * 0.6), new THREE.MeshStandardMaterial({ color: '#ff9800', emissive: '#ff9800', emissiveIntensity: 0.4 }));
  sign.position.set(len / 2 + 0.003, 0.02 + h * 0.9, 0); g.add(sign);
  wheels(g, len, wid); lights(g, len, 0.04, wid);
  g.userData.len = len;
  return g;
}

function makeCar(color) {
  const g = new THREE.Group();
  const len = 0.19; const wid = 0.09;
  const body = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, wid), std(color, { metalness: 0.35, roughness: 0.35 }));
  body.position.y = 0.04; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(len * 0.5, 0.034, wid * 0.86), std('#3b4954', { metalness: 0.3, roughness: 0.25 }));
  cab.position.set(-len * 0.05, 0.077, 0); g.add(cab);
  const top = new THREE.Mesh(new THREE.BoxGeometry(len * 0.46, 0.006, wid * 0.84), std(color, { metalness: 0.35, roughness: 0.35 }));
  top.position.set(-len * 0.05, 0.096, 0); g.add(top);
  wheels(g, len, wid); lights(g, len, 0.045, wid);
  g.userData.len = len;
  return g;
}

// ---------- Abkürzung über die Rahmedetalbrücke ----------
// Mittellinie der Brückenstraße (Weltkoordinaten, mit Höhe): verlässt die Ringstraße an der linken Seite,
// steigt über eine Rampe auf die Brücke (Ecke links unten, quer zur Diagonale) und mündet unten wieder ein.
export const BRIDGE_H = 0.3;
export function bypassCenterline(a) {
  const H = BRIDGE_H;
  const pts = [
    [-a, 0, 1.4], [-a + 0.03, 0, 1.8], [-3.98, 0.05, 2.1], [-3.8, 0.19, 2.32], [-3.6, H, 2.5],
    [-3.05, H, 3.05],
    [-2.5, H, 3.6], [-2.32, 0.19, 3.8], [-2.1, 0.05, 3.98], [-1.8, 0, a - 0.03], [-1.4, 0, a],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(180);
}

// Fahrspur als geschlossene Polylinie mit Bogenlänge: at(d) → Punkt
class Route {
  constructor(pts) {
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    this.P = this.cum[this.cum.length - 1] + pts[0].distanceTo(pts[pts.length - 1]);
  }

  at(d, out) {
    const P = this.P; d = ((d % P) + P) % P;
    const c = this.cum; let lo = 0; let hi = c.length - 1;
    if (d >= c[hi]) { // letztes Stück zurück zum Anfang
      const u = (d - c[hi]) / (P - c[hi]);
      return out.lerpVectors(this.pts[hi], this.pts[0], u);
    }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
    const u = (d - c[lo]) / (c[hi] - c[lo] || 1);
    return out.lerpVectors(this.pts[lo], this.pts[hi], u);
  }

  nearest(p) {
    let best = 0; let bd = Infinity;
    this.pts.forEach((q, i) => { const dd = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (q.y - p.y) ** 2; if (dd < bd) { bd = dd; best = i; } });
    return this.cum[best];
  }
}

// Spur: Mittellinie seitlich versetzt (positiv = rechts in Laufrichtung der Punkte)
function offsetLine(center, offs) {
  return center.map((p, i) => {
    const a = center[Math.max(0, i - 1)]; const b = center[Math.min(center.length - 1, i + 1)];
    let tx = b.x - a.x; let tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return new THREE.Vector3(p.x - tz * offs[i], p.y, p.z + tx * offs[i]);
  });
}

export class Traffic {
  constructor(scene, a, r, laneOff) {
    this.a = a; this.r = r; this.off = laneOff;
    this.P = roadPoint(a, r, 0).P;
    // Innenspur (Gegenrichtung): Ringstraße ganz herum oder mit Abkürzung über die Brücke
    const ring = [];
    const N = Math.round(this.P / 0.03);
    for (let i = 0; i < N; i++) { const p = roadPoint(a, r, (i / N) * this.P); ring.push(new THREE.Vector3(p.x, 0, p.z)); }
    const bridge = bypassCenterline(a);
    const near = (q) => { let bi = 0; let bd = Infinity; ring.forEach((p, i) => { const d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
    const iIn = near(bridge[bridge.length - 1]); const iOut = near(bridge[0]);
    const part = []; for (let i = (iIn + 1) % N; i !== iOut; i = (i + 1) % N) part.push(ring[i]);
    const nb = bridge.length;
    const viaOffs = part.map(() => -laneOff).concat(bridge.map((_, i) => {
      const e = Math.min(1, Math.min(i, nb - 1 - i) / 25); // auf der Brücke enger (schmalere Fahrbahn)
      return -(laneOff - (laneOff - 0.055) * e * e * (3 - 2 * e));
    }));
    this.routes = {
      ring: new Route(offsetLine(ring, ring.map(() => -laneOff))),
      bridge: new Route(offsetLine(part.concat(bridge), viaOffs)),
    };
    this.closed = false;
    this.cur = this.routes.bridge;
    // Spur +1: außen (nur der Bus, er hält an Haltestellen), Spur −1: innen, Gegenrichtung, alle gleich schnell.
    this.cars = [
      { m: makeBus(), lane: 1, s0: a - r, v: 0.32 },
      { m: makeCar('#c62828'), lane: -1, d: this.cur.P * 0.05, v: 0.45 },
      { m: makeCar('#1e5aa8'), lane: -1, d: this.cur.P * 0.3, v: 0.45 },
      { m: makeCar('#f2f2f0'), lane: -1, d: this.cur.P * 0.55, v: 0.45 },
      { m: makeCar('#2e7d32'), lane: -1, d: this.cur.P * 0.8, v: 0.45 },
    ];
    this.cars.forEach((c) => {
      c.m.rotation.order = 'YZX'; // erst Richtung, dann Neigung (Rampe)
      c.m.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
      scene.add(c.m);
    });
    this.tmpA = new THREE.Vector3(); this.tmpB = new THREE.Vector3();
  }

  // Brücke gesperrt (Stadt-Ereignis): die Autos fahren wieder die normale Kurve
  setClosed(closed) {
    closed = !!closed;
    if (closed === this.closed) return;
    this.closed = closed;
    const next = closed ? this.routes.ring : this.routes.bridge;
    this.cars.forEach((c) => {
      if (c.lane < 0) c.d = next.P - next.nearest(c.m.position); // an der nächstgelegenen Stelle weiterfahren
    });
    this.cur = next;
  }

  update(t, nightK) {
    const dt = Math.min(0.1, Math.max(0, t - (this.lastT ?? t)));
    this.lastT = t;
    this.cars.forEach((c) => {
      if (c.lane > 0) {
        // Bus: hält kurz an jeder Seitenmitte (Haltestelle)
        const seg = this.P / 4; const stop = 1.5; const drive = seg / c.v;
        const n = Math.floor(t / (drive + stop)); const u = t - n * (drive + stop);
        const s = c.s0 + n * seg + Math.min(u, drive) * c.v;
        const p = roadPoint(this.a, this.r, s);
        c.m.position.set(p.x + p.nx * this.off, 0, p.z + p.nz * this.off);
        c.m.rotation.y = Math.atan2(-p.tz, p.tx);
      } else {
        // Innenspur: entgegen der Routenrichtung; Höhe und Neigung folgen der Brückenrampe
        c.d += c.v * dt;
        const R = this.cur; const q = R.P - c.d;
        const A = R.at(q, this.tmpA); const B = R.at(q - 0.06, this.tmpB);
        c.m.position.copy(A);
        const dx = B.x - A.x; const dy = B.y - A.y; const dz = B.z - A.z;
        c.m.rotation.y = Math.atan2(-dz, dx);
        c.m.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
      }
      const L = c.m.userData.lamps;
      if (L) {
        L.head.emissiveIntensity = 0.1 + 2.2 * nightK;
        L.tail.emissiveIntensity = 0.1 + 1.4 * nightK;
        L.cone.material.opacity = c.m.position.y > 0.03 ? 0 : 0.5 * nightK; // auf der Brücke kein Lichtkegel am Boden
      }
    });
  }
}
