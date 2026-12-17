// Brettmitte: Laternen und Bäume an der Ringstraße, Lichtshow auf dem Logo (nachts), Versetalsperre mit Boot,
// Rahmedetalbrücke über einem Tal, Sauerland-Hügel mit Tannen, Heißluftballon, Vögel, Wolkenschatten und
// ein Brunnen, aus dem beim Gewinn der Stadtpark-Kasse Münzen aufsteigen.
// colliders: Hindernisse für die Würfelphysik (scene.js → simulateDice).
import * as THREE from 'three';
import { bypassCenterline, BRIDGE_H } from './traffic.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const rnd = (n) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };

// Ecken innerhalb der Ringstraße (das Logo liegt auf der anderen Diagonale, die Kartenstapel bei ±2.3)
const LAKE = { x: 2.95, z: -2.95 };
const BRIDGE = { x: -3.05, z: 3.05 };
const FOUNTAIN = { x: -1.3, z: -1.3 };
const FORESTS = [{ x: 3.35, z: 3.35 }, { x: -3.4, z: -3.4 }];

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

const glowTex = canvasTex(128, 128, (g) => {
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
});

// Wasser: helle Wellenlinien auf Blau, wird langsam verschoben
function waterTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3f8fc4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = rnd(i) * w; const y = rnd(i + 50) * h; const l = 10 + rnd(i + 99) * 30;
      g.strokeStyle = `rgba(210,240,255,${0.25 + rnd(i + 7) * 0.4})`; g.lineWidth = 1.5 + rnd(i + 3) * 1.5;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke();
    }
  }, true);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fir(h = 0.3) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, h * 0.25, 6), std('#6d4c33'));
  trunk.position.y = h * 0.125; g.add(trunk);
  const green = std(rnd(h * 100) > 0.5 ? '#2f6b3a' : '#285c33');
  [[0.5, 0.42, 0.3], [0.36, 0.34, 0.55], [0.22, 0.26, 0.78]].forEach(([r, hh, y]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(h * r, h * hh, 8), green);
    c.position.y = h * y; g.add(c);
  });
  return g;
}

function roundTree(h = 0.24, seed = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, h * 0.45, 6), std('#6d4c33'));
  trunk.position.y = h * 0.22; g.add(trunk);
  const cols = ['#5a9e3d', '#4f8f36', '#6aa84f', '#7aa83a'];
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(h * 0.33, 1), std(cols[Math.floor(rnd(seed) * cols.length)], { flatShading: true }));
  crown.position.y = h * 0.66; crown.scale.y = 1.1; g.add(crown);
  return g;
}

function hill(r, h, color = '#6f9e4f') {
  const geo = new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(geo, std(color, { flatShading: true }));
  m.scale.y = h / r; m.receiveShadow = true; m.castShadow = true;
  return m;
}

export class Scenery {
  constructor(scene, road) {
    this.scene = scene;
    this.colliders = []; // { x, y, z, hx, hy, hz, ry }
    this.root = new THREE.Group();
    scene.add(this.root);
    this.event = null;
    this.water = waterTex();
    this.bypass = bypassCenterline(road.a); // Straße über die Rahmedetalbrücke
    this.buildStreet(road);
    this.buildLightShow();
    this.buildLake();
    this.buildBridge();
    this.buildForests();
    this.buildFountain();
    this.buildSky();
    this.root.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
  }

  collide(x, z, hx, hz, hy, y = hy, ry = 0) { this.colliders.push({ x, y, z, hx, hy, hz, ry }); }

  setEvent(ev) { this.event = ev || null; }

  // ---------- Laternen und Bäume an der Ringstraße ----------
  buildStreet({ a, r, w, point }) {
    this.lamps = [];
    const P = point(a, r, 0).P;
    const n = 20;
    const poleMat = std('#3c434a', { metalness: 0.5, roughness: 0.4 });
    for (let i = 0; i < n * 2; i++) {
      const s = (i / (n * 2)) * P + 0.35;
      const p = point(a, r, s);
      const off = w / 2 + 0.09; // innen neben der Straße
      const x = p.x - p.nx * off; const z = p.z - p.nz * off;
      if ([[LAKE, 1.0], [BRIDGE, 1.05], ...FORESTS.map((f) => [f, 0.8])].some(([c, d]) => Math.hypot(x - c.x, z - c.z) < d)) continue;
      if (this.bypass.some((q) => Math.hypot(x - q.x, z - q.z) < 0.2)) continue;
      if (i % 2 === 0) {
        const g = new THREE.Group(); g.position.set(x, 0, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.32, 6), poleMat);
        pole.position.y = 0.16; g.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.008), poleMat);
        arm.position.set(0.025, 0.315, 0); g.add(arm);
        const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffcf7a', emissiveIntensity: 0 });
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.025, 8), poleMat); head.position.set(0.05, 0.312, 0); g.add(head);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), bulbMat); bulb.position.set(0.05, 0.297, 0); g.add(bulb);
        // Arm zeigt zur Straße
        g.rotation.y = Math.atan2(-p.nz, p.nx);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshBasicMaterial({
          map: glowTex, color: '#ffc477', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        glow.rotation.x = -Math.PI / 2; glow.position.set(x + p.nx * 0.06, 0.007, z + p.nz * 0.06); glow.renderOrder = 2;
        this.root.add(g); this.root.add(glow);
        this.lamps.push({ bulbMat, glow, on: 0, th: 0.2 + (i / (n * 2)) * 0.5 });
        this.collide(x, z, 0.03, 0.03, 0.17);
      } else {
        const t = roundTree(0.2 + rnd(i) * 0.08, i); t.position.set(x, 0, z); t.rotation.y = rnd(i + 5) * 6;
        this.root.add(t);
        this.collide(x, z, 0.06, 0.06, 0.13);
      }
    }
  }

  // ---------- Lichtshow (LichtRouten) auf dem Logo ----------
  buildLightShow() {
    const SIZE = 8; const C = 1024; const px = C / SIZE;
    const mask = canvasTex(C, C, (g) => {
      g.translate(C / 2, C / 2); g.rotate(-Math.PI / 4);
      const bw = 5.2 * px; const bh = 1.15 * px;
      g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 40 * px / 335); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${Math.round(0.72 * px)}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      g.fillText('STADTBARON', 0, 0.04 * px);
      g.font = `800 ${Math.round(0.26 * px)}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      g.globalAlpha = 0.7; g.fillText('LÜDENSCHEID · STADT DES LICHTS', 0, 0.95 * px);
    });
    this.showMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uMask: { value: mask } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uTime; uniform float uK; uniform sampler2D uMask; varying vec2 vUv;
        vec3 hsv(float h){ vec3 k = abs(fract(vec3(h) + vec3(0.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0); return clamp(k - 1.0, 0.0, 1.0); }
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float fall = smoothstep(1.0, 0.45, r);
          float w = sin(p.x * 5.0 + uTime * 1.2) * sin(p.y * 5.0 - uTime * 0.9);
          float rings = sin(r * 12.0 - uTime * 2.2);
          float v = smoothstep(0.45, 1.0, 0.5 + 0.5 * (w * 0.55 + rings * 0.45));
          float h = fract(uTime * 0.06 + r * 0.35 + atan(p.y, p.x) / 6.2832);
          vec3 col = hsv(h) * 0.85 + 0.15;
          float m = texture2D(uMask, vUv).a;
          float sweep = 0.6 + 0.4 * sin((p.x - p.y) * 3.0 - uTime * 3.0);
          float a = (v * 0.28 * fall + m * 0.95 * sweep) * uK;
          gl_FragColor = vec4(col * a, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), this.showMat);
    plane.rotation.x = -Math.PI / 2; plane.position.y = 0.006; plane.renderOrder = 1; plane.userData.noShadow = true;
    plane.visible = false;
    this.showPlane = plane;
    this.root.add(plane);
  }

  // ---------- Versetalsperre: See mit Staumauer, Segelboot und Tannen ----------
  buildLake() {
    const g = new THREE.Group(); g.position.set(LAKE.x, 0, LAKE.z);
    const blob = (R, k) => {
      const s = new THREE.Shape();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const rr = R * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + k));
        const x = Math.cos(a) * rr * 1.15; const z = Math.sin(a) * rr * 0.85;
        if (i === 0) s.moveTo(x, z); else s.lineTo(x, z);
      }
      return s;
    };
    const shore = new THREE.Mesh(new THREE.ShapeGeometry(blob(0.62, 2)), std('#cdbb8c'));
    shore.rotation.x = -Math.PI / 2; shore.position.y = 0.004; shore.receiveShadow = true;
    const lakeGeo = new THREE.ShapeGeometry(blob(0.53, 2));
    // UVs aus der Lage, damit die Wellen-Textur gleichmäßig liegt
    const pos = lakeGeo.attributes.position; const uv = lakeGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 1.2, pos.getY(i) * 1.2);
    const lake = new THREE.Mesh(lakeGeo, new THREE.MeshStandardMaterial({ map: this.water, roughness: 0.15, metalness: 0.2, emissive: '#1a4d70', emissiveIntensity: 0 }));
    lake.rotation.x = -Math.PI / 2; lake.position.y = 0.008; lake.receiveShadow = true;
    this.lakeMat = lake.material;
    g.add(shore, lake);
    // Staumauer auf der Seite zur Brettmitte
    const damA = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 24, 1, true, -0.6, 1.2), std('#b9b6ad', { side: THREE.DoubleSide }));
    damA.position.set(0.0, 0.06, 0); damA.rotation.y = -Math.PI / 4; // Bogen zeigt zur Brettmitte
    g.add(damA);
    // Hügel und Tannen auf der Außenseite
    [[0.48, -0.48, 0.3, 0.16], [0.66, 0.12, 0.2, 0.12], [-0.12, -0.66, 0.2, 0.12]].forEach(([x, z, r, h], i) => {
      const m = hill(r, h, i % 2 ? '#678f48' : '#739f52'); m.position.set(x, 0, z); g.add(m);
      for (let k = 0; k < 3; k++) {
        const t = fir(0.2 + rnd(i * 7 + k) * 0.12);
        const a = rnd(i * 3 + k) * Math.PI * 2; const d = r * 0.45 * rnd(i + k * 5);
        t.position.set(x + Math.cos(a) * d, h * 0.7, z + Math.sin(a) * d); g.add(t);
      }
      this.collide(LAKE.x + x, LAKE.z + z, r * 0.8, r * 0.8, h + 0.12);
    });
    // Segelboot fährt im Kreis
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.04), std('#f2efe6')); hull.position.y = 0.015; boat.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.1, 4), std('#6d4c33')); mast.position.y = 0.07; boat.add(mast);
    const sailGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(-0.05, 0.03, 0)]);
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, std('#e53935', { side: THREE.DoubleSide })); boat.add(sail);
    g.add(boat);
    this.boat = boat;
    this.root.add(g);
    this.lakeGroup = g;
  }

  // ---------- Rahmedetalbrücke über einem Tal mit Bach ----------
  buildBridge() {
    const g = new THREE.Group(); g.position.set(BRIDGE.x, 0, BRIDGE.z);
    g.rotation.y = -Math.PI / 4; // Brücke läuft quer zur Diagonale, der Bach entlang der Diagonale
    // Talboden und Bach (lokal: Brücke entlang x, Bach entlang z)
    const valley = new THREE.Mesh(new THREE.CircleGeometry(0.68, 32), std('#7aa35a'));
    valley.rotation.x = -Math.PI / 2; valley.position.y = 0.003; valley.receiveShadow = true; g.add(valley);
    const riverGeo = new THREE.PlaneGeometry(0.16, 1.3, 1, 12);
    const rp = riverGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) rp.setX(i, rp.getX(i) + Math.sin(rp.getY(i) * 4) * 0.06);
    const river = new THREE.Mesh(riverGeo, new THREE.MeshStandardMaterial({ map: this.water, roughness: 0.15, metalness: 0.2, emissive: '#1a4d70', emissiveIntensity: 0 }));
    river.rotation.x = -Math.PI / 2; river.position.y = 0.006; g.add(river);
    this.riverMat = river.material;
    // Talhänge an beiden Enden
    [-1, 1].forEach((s) => {
      const m = hill(0.28, 0.26, '#6f9a4c'); m.position.set(s * 0.72, 0, 0); m.scale.z = 1.3; g.add(m);
      for (let k = 0; k < 4; k++) {
        const t = fir(0.18 + rnd(k + s * 9) * 0.1);
        t.position.set(s * (0.66 + rnd(k * 3 + s) * 0.1), 0.1, (k % 2 ? 1 : -1) * (0.17 + rnd(k * 7 + s) * 0.18)); g.add(t); // neben der Fahrbahn
      }
    });
    // Brückenstraße: Rampen von der Ringstraße hinauf, Fahrbahn auf hohen Pfeilern (Verlauf aus traffic.js)
    this.root.add(g);
    this.buildBridgeRoad();
    const ry = -Math.PI / 4;
    const W = (lx, lz) => ({ x: BRIDGE.x + lx * Math.cos(ry) + lz * Math.sin(ry), z: BRIDGE.z - lx * Math.sin(ry) + lz * Math.cos(ry) });
    [-1, 1].forEach((s) => { const c = W(s * 0.72, 0); this.collide(c.x, c.z, 0.28, 0.36, 0.26, 0.26, ry); });
  }

  buildBridgeRoad() {
    const pts = this.bypass; const n = pts.length; const RW = 0.24; const H = BRIDGE_H;
    const tan = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(n - 1, i + 1)];
      const v = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
      return v;
    });
    const right = tan.map((t) => new THREE.Vector3(-t.z, 0, t.x));
    // Fahrbahn (oben) mit Mittelstreifen
    const asphalt = canvasTex(64, 64, (c) => {
      c.fillStyle = '#5d646b'; c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#f1efe6'; c.fillRect(0, 30, 36, 4);
      c.fillStyle = '#a7b2a9'; c.fillRect(0, 0, 64, 3); c.fillRect(0, 61, 64, 3);
    }, true);
    const top = []; const uv = []; const idx = []; const side = []; const sideIdx = [];
    let len = 0;
    pts.forEach((p, i) => {
      if (i) len += p.distanceTo(pts[i - 1]);
      const y = p.y + 0.004;
      [-1, 1].forEach((s) => {
        top.push(p.x + right[i].x * s * RW / 2, y, p.z + right[i].z * s * RW / 2);
        uv.push(len / 0.36, s < 0 ? 0 : 1);
      });
      // seitliche Wände der Rampe bzw. Brückenplatte
      const yb = Math.max(0.002, p.y - 0.04);
      [-1, 1].forEach((s) => {
        const x = p.x + right[i].x * s * RW / 2; const z = p.z + right[i].z * s * RW / 2;
        side.push(x, y, z, x, yb, z);
      });
      if (i < n - 1) {
        const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        const q = i * 4; const q2 = q + 4;
        sideIdx.push(q, q + 1, q2, q2, q + 1, q2 + 1); // linke Wand
        sideIdx.push(q + 2, q2 + 2, q + 3, q + 3, q2 + 2, q2 + 3); // rechte Wand
      }
    });
    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    topGeo.setIndex(idx); topGeo.computeVertexNormals();
    const road = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85, side: THREE.DoubleSide }));
    road.receiveShadow = true; this.root.add(road);
    const sideGeo = new THREE.BufferGeometry();
    sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(side, 3));
    sideGeo.setIndex(sideIdx); sideGeo.computeVertexNormals();
    const concrete = std('#c5c3bd', { roughness: 0.9, side: THREE.DoubleSide });
    this.root.add(new THREE.Mesh(sideGeo, concrete));
    // Brückenplatte: von Rampenkopf zu Rampenkopf gerade
    const deckIdx = pts.map((p, i) => (p.y > H - 0.002 ? i : -1)).filter((i) => i >= 0);
    const A = pts[deckIdx[0]]; const B = pts[deckIdx[deckIdx.length - 1]];
    const mid = A.clone().add(B).multiplyScalar(0.5); const span = A.distanceTo(B);
    const ry = Math.atan2(-(B.z - A.z), B.x - A.x);
    const rail = std('#8d9399', { metalness: 0.4 });
    [-1, 1].forEach((s) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(span + 0.3, 0.025, 0.008), rail);
      const rv = right[deckIdx[0]];
      r.position.set(mid.x + rv.x * s * (RW / 2 - 0.004), H + 0.017, mid.z + rv.z * s * (RW / 2 - 0.004)); r.rotation.y = ry;
      this.root.add(r);
    });
    // Pfeiler unter der Platte und unter den Rampen
    const pillar = (p, h, w) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), concrete);
      m.position.set(p.x, h / 2, p.z); m.rotation.y = ry; this.root.add(m);
    };
    [0.2, 0.5, 0.8].forEach((f) => pillar(A.clone().lerp(B, f), H - 0.035, 0.06));
    pts.forEach((p, i) => { if (i % 14 === 7 && p.y > 0.09 && p.y < H - 0.01) pillar(p, p.y - 0.035, 0.045); });
    // Absperrung an beiden Rampenfüßen (Stadt-Ereignis „Brücke gesperrt“)
    const barrier = new THREE.Group();
    const stripe = canvasTex(64, 16, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : '#d32f2f'; c.fillRect(i * 8, 0, 8, 16); } });
    barrier.userData.lights = [];
    [16, n - 17].forEach((i) => {
      const p = pts[i]; const t = tan[i];
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, RW), new THREE.MeshStandardMaterial({ map: stripe }));
      b.position.set(p.x, p.y + 0.03, p.z); b.rotation.y = Math.atan2(-t.z, t.x); barrier.add(b);
      [-1, 1].forEach((s) => {
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), new THREE.MeshStandardMaterial({ color: '#ff5252', emissive: '#ff1744', emissiveIntensity: 1.2 }));
        light.position.set(p.x + right[i].x * s * RW / 2, p.y + 0.06, p.z + right[i].z * s * RW / 2); barrier.add(light);
        barrier.userData.lights.push(light);
      });
    });
    barrier.visible = false; this.root.add(barrier);
    this.barrier = barrier;
    // Hindernisse für die Würfel: Brückenplatte und Rampen
    this.collide(mid.x, mid.z, span / 2 + 0.05, RW / 2, H / 2 + 0.02, H / 2 + 0.02, ry);
    pts.forEach((p, i) => {
      if (i % 10 === 5 && p.y > 0.04 && p.y < H - 0.01) this.collide(p.x, p.z, 0.09, RW / 2, p.y / 2 + 0.02, p.y / 2 + 0.02, Math.atan2(-tan[i].z, tan[i].x));
    });
  }

  // ---------- Sauerland-Hügel mit Tannen ----------
  buildForests() {
    FORESTS.forEach((f, fi) => {
      const g = new THREE.Group(); g.position.set(f.x, 0, f.z);
      [[0, 0, 0.36, 0.17], [0.32, -0.2, 0.24, 0.11], [-0.2, 0.3, 0.22, 0.1]].forEach(([x, z, r, h], i) => {
        const m = hill(r, h, ['#6f9e4f', '#77a556', '#678f48'][i]); m.position.set(x, 0, z); g.add(m);
        const n = i === 0 ? 4 : 2;
        for (let k = 0; k < n; k++) {
          const t = fir(0.2 + rnd(fi * 13 + i * 5 + k) * 0.14);
          const a = rnd(fi + i * 3 + k * 7) * Math.PI * 2; const d = r * 0.5 * rnd(i * 11 + k + fi);
          t.position.set(x + Math.cos(a) * d, h * 0.75, z + Math.sin(a) * d); g.add(t);
        }
      });
      this.root.add(g);
      this.collide(f.x, f.z, 0.5, 0.5, 0.3);
    });
  }

  // ---------- Brunnen (Stadtpark-Kasse) ----------
  buildFountain() {
    const g = new THREE.Group(); g.position.set(FOUNTAIN.x, 0, FOUNTAIN.z);
    const stone = std('#cfc7b5', { roughness: 0.85 });
    const basin = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0), new THREE.Vector2(0.4, 0), new THREE.Vector2(0.42, 0.03), new THREE.Vector2(0.41, 0.09),
      new THREE.Vector2(0.37, 0.09), new THREE.Vector2(0.36, 0.03), new THREE.Vector2(0.0, 0.03),
    ], 32), stone);
    g.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.365, 32), new THREE.MeshStandardMaterial({ map: this.water, roughness: 0.1, metalness: 0.2, emissive: '#3aa0ff', emissiveIntensity: 0 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.07; g.add(water);
    this.fountainWaterMat = water.material;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.18, 10), stone); column.position.y = 0.12; g.add(column);
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0.13, 0.045), new THREE.Vector2(0.11, 0.045), new THREE.Vector2(0, 0.025),
    ], 20), stone);
    bowl.position.y = 0.2; g.add(bowl);
    // Wasserspiel: Tropfen als Punkte
    const N = 140;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.drops = { geo, N, seeds: Array.from({ length: N }, (_, i) => [rnd(i) * Math.PI * 2, 0.6 + rnd(i + 200) * 0.5, rnd(i + 400)]) };
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#d6efff', map: glowTex, size: 0.045, transparent: true, opacity: 0.9, depthWrite: false }));
    pts.frustumCulled = false; g.add(pts);
    // Münzen für den Kassen-Gewinn
    const coinGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.007, 14);
    const coinMat = new THREE.MeshStandardMaterial({ color: '#f6c445', metalness: 0.9, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.3, transparent: true });
    this.coins = Array.from({ length: 26 }, (_, i) => {
      const c = new THREE.Mesh(coinGeo, coinMat); c.visible = false; g.add(c);
      return { m: c, a: rnd(i + 31) * Math.PI * 2, v: 1.6 + rnd(i + 77) * 1.2, r: 0.4 + rnd(i + 5) * 0.6, d: rnd(i + 9) * 0.5 };
    });
    this.coinMat = coinMat;
    this.burstAt = -99;
    this.root.add(g);
    this.collide(FOUNTAIN.x, FOUNTAIN.z, 0.4, 0.4, 0.15);
  }

  fountainBurst() { this.burstAt = this.lastT ?? 0; }

  // ---------- Himmel: Heißluftballon, Vögel, Wolkenschatten ----------
  buildSky() {
    const stripes = canvasTex(256, 64, (c) => {
      const cols = ['#e53935', '#fdd835', '#1e88e5', '#fdd835'];
      for (let i = 0; i < 16; i++) { c.fillStyle = cols[i % 4]; c.fillRect(i * 16, 0, 16, 64); }
    });
    stripes.colorSpace = THREE.SRGBColorSpace;
    const prof = [[0.0, -0.55], [0.1, -0.5], [0.28, -0.32], [0.44, -0.05], [0.47, 0.18], [0.41, 0.4], [0.24, 0.55], [0.0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
    const balloon = new THREE.Group();
    const env = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), std('#fff', { map: stripes, roughness: 0.6 }));
    balloon.add(env);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), std('#8d6e4a')); basket.position.y = -0.78; balloon.add(basket);
    const ropeMat = new THREE.LineBasicMaterial({ color: '#5d4a36' });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx * 0.055, -0.74, sz * 0.055), new THREE.Vector3(sx * 0.08, -0.52, sz * 0.08)]), ropeMat);
      balloon.add(l);
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 8), new THREE.MeshBasicMaterial({ color: '#ffb300', transparent: true, opacity: 0.9 }));
    flame.position.y = -0.62; flame.visible = false; balloon.add(flame);
    balloon.scale.setScalar(1.1);
    this.balloon = { g: balloon, flame };
    this.root.add(balloon);
    // Vögel (V-Formation)
    const birdMat = new THREE.MeshBasicMaterial({ color: '#2b2f33', side: THREE.DoubleSide });
    const wing = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.0), new THREE.Vector3(-0.03, 0, 0.08), new THREE.Vector3(0.03, 0, 0.0)]);
    this.birds = new THREE.Group();
    this.birdList = Array.from({ length: 7 }, (_, i) => {
      const b = new THREE.Group();
      const l = new THREE.Mesh(wing, birdMat); const r = new THREE.Mesh(wing, birdMat); r.scale.z = -1;
      b.add(l, r);
      const row = Math.ceil(i / 2); const side = i === 0 ? 0 : (i % 2 ? 1 : -1);
      b.position.set(-row * 0.22, 0, side * row * 0.2);
      this.birds.add(b);
      return { b, l, r, ph: rnd(i) * 6 };
    });
    this.birds.visible = false;
    this.root.add(this.birds);
    // Wolkenschatten (nur am Tag)
    const clouds = canvasTex(512, 512, (c) => {
      for (let i = 0; i < 14; i++) {
        const x = rnd(i * 3) * 512; const y = rnd(i * 3 + 1) * 512; const R = 50 + rnd(i * 3 + 2) * 70;
        for (let k = 0; k < 5; k++) {
          const cx = x + (rnd(i * 17 + k) - 0.5) * R * 1.4; const cy = y + (rnd(i * 19 + k) - 0.5) * R * 0.8; const rr = R * (0.5 + rnd(i * 23 + k) * 0.5);
          [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]].forEach(([dx, dy]) => {
            const grd = c.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rr);
            grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = grd; c.fillRect(cx + dx - rr, cy + dy - rr, rr * 2, rr * 2);
          });
        }
      }
    }, true);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 12.2), new THREE.MeshBasicMaterial({ map: clouds, transparent: true, opacity: 0.2, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2; shade.position.y = 0.005; shade.renderOrder = 1; shade.userData.noShadow = true;
    this.clouds = { mesh: shade, tex: clouds };
    this.root.add(shade);
  }

  // ---------- jedes Bild ----------
  update(t, k) {
    this.lastT = t;
    const ev = this.event && this.event.id;
    // Laternen gehen abends nacheinander an
    this.lamps.forEach((l) => {
      const target = k > l.th ? 1 : 0;
      l.on += (target - l.on) * 0.08;
      l.bulbMat.emissiveIntensity = l.on * 2.2;
      l.glow.material.opacity = l.on * 0.55;
      l.glow.visible = l.on > 0.01;
    });
    // Lichtshow
    const fest = ev === 'lichtrouten';
    const show = Math.min(1.6, k * (fest ? 1.6 : 1) + (fest ? 0.3 : 0));
    this.showMat.uniforms.uTime.value = t;
    this.showMat.uniforms.uK.value = show;
    this.showPlane.visible = show > 0.01;
    // Wasser
    this.water.offset.set(t * 0.02, Math.sin(t * 0.3) * 0.05);
    [this.lakeMat, this.riverMat, this.fountainWaterMat].forEach((m) => { m.emissiveIntensity = k * 0.35; });
    // Segelboot fährt eine Ellipse
    const ba = t * 0.25;
    this.boat.position.set(Math.cos(ba) * 0.38, 0.008, Math.sin(ba) * 0.26);
    this.boat.rotation.y = -ba - Math.PI / 2;
    this.boat.rotation.z = Math.sin(t * 1.7) * 0.06;
    // Brücke: gesperrt oder ein Auto fährt ab und zu hinüber
    this.barrier.visible = ev === 'bruecke';
    if (this.barrier.visible) this.barrier.userData.lights.forEach((l, i) => { l.visible = Math.sin(t * 6 + i * Math.PI) > 0; });
    // Brunnen
    this.updateFountain(t, k);
    // Heißluftballon schwebt langsam übers Brett
    const B = this.balloon;
    B.g.position.set(Math.sin(t * 0.031) * 3.4, 3.3 + Math.sin(t * 0.37) * 0.25, Math.sin(t * 0.022 + 1.3) * 3.0);
    B.g.rotation.y = t * 0.05;
    B.flame.visible = Math.sin(t * 0.8) > 0.75 && Math.random() > 0.2;
    B.g.visible = k < 0.85 || fest; // nachts landet er
    // Vögel: alle 40 s ein Schwarm quer übers Brett
    const fc = t % 40;
    if (fc < 12 && k < 0.6) {
      const seedDir = Math.floor(t / 40);
      const a = rnd(seedDir) * Math.PI * 2;
      const u = fc / 12;
      const from = new THREE.Vector3(Math.cos(a) * 11, 2.4, Math.sin(a) * 11);
      this.birds.visible = true;
      this.birds.position.copy(from).lerp(new THREE.Vector3(-from.x, 2.6, -from.z), u);
      this.birds.rotation.y = Math.atan2(from.z, -from.x);
      this.birdList.forEach((b) => { const f = Math.sin(t * 9 + b.ph) * 0.7; b.l.rotation.x = f; b.r.rotation.x = -f; });
    } else this.birds.visible = false;
    // Wolkenschatten ziehen
    this.clouds.tex.offset.set(t * 0.006, t * 0.0025);
    this.clouds.mesh.material.opacity = 0.2 * (1 - k);
    this.clouds.mesh.visible = k < 0.95;
  }

  updateFountain(t, k) {
    const { geo, N, seeds } = this.drops;
    const arr = geo.attributes.position.array;
    const since = t - this.burstAt;
    const boost = since >= 0 && since < 3 ? 2.2 - since * 0.4 : 1;
    for (let i = 0; i < N; i++) {
      const [a, sp, ph] = seeds[i];
      const T = 0.9; const u = ((t / T + ph) % 1) * T;
      const vr = 0.22 * sp; const vy = 0.75 * sp * boost;
      const r = 0.02 + vr * u; const y = 0.25 + vy * u - 2.2 * u * u;
      arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = Math.max(0.07, y); arr[i * 3 + 2] = Math.sin(a) * r;
    }
    geo.attributes.position.needsUpdate = true;
    // Münzen steigen beim Kassen-Gewinn auf und regnen zurück
    const on = since >= 0 && since < 2.6;
    this.coins.forEach((c) => {
      const s = since - c.d;
      if (!on || s < 0) { c.m.visible = false; return; }
      c.m.visible = true;
      c.m.position.set(Math.cos(c.a) * c.r * s, 0.25 + c.v * s - 1.6 * s * s, Math.sin(c.a) * c.r * s);
      c.m.rotation.set(s * 9 + c.a, s * 5, 0);
    });
    this.coinMat.opacity = on ? Math.min(1, (2.6 - since) / 0.6) : 1;
  }
}
