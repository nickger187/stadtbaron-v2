// Lüdenscheid-Gebäude: Häuser im Stil ihrer Farbgruppe, Hotels als Wahrzeichen.
// Alles prozedural (Canvas-Texturen + einfache Geometrie), keine Modelldateien.
// Markierungen für den Nachtmodus: userData.windows (leuchtende Fenster), userData.beacon (Leuchtschilder).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadSTL } from './figures.js';

// Stil je Farbgruppe
const STYLES = {
  brown: { tex: 'fachwerk', roof: 'gable', roofColor: '#8d3b2a' },
  lightblue: { tex: 'slate', roof: 'gable', roofColor: '#46505d' },
  pink: { tex: 'plaster', wall: '#f0c8cf', roof: 'mansard', roofColor: '#55606d' },
  orange: { tex: 'brick', roof: 'gable', roofColor: '#463830' },
  red: { tex: 'fachwerk', roof: 'hip', roofColor: '#6d2a20' },
  yellow: { tex: 'slate', roof: 'hip', roofColor: '#46505d' },
  green: { tex: 'glass', wall: '#e8edf1', roof: 'flat', roofColor: '#9aa5ae' },
  darkblue: { tex: 'city', wall: '#d9cfbd', roof: 'flat', roofColor: '#7d746a', tall: true },
};

// ---------- Texturen ----------
const texCache = new Map();
function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Fassade mit Fenstern: day = Farbtextur, night = Leuchttextur (nur beleuchtete Fenster)
function facade(tex, cols, rows, wall = '#ddd') {
  const key = `${tex}|${cols}|${rows}|${wall}`;
  if (texCache.has(key)) return texCache.get(key);
  const cw = 32; const ch = 32;
  const make = (night) => {
    const c = document.createElement('canvas');
    c.width = cols * cw; c.height = rows * ch;
    const g = c.getContext('2d');
    const W = c.width; const H = c.height;
    if (night) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } else {
      switch (tex) {
        case 'fachwerk': {
          g.fillStyle = '#f1ead9'; g.fillRect(0, 0, W, H);
          g.strokeStyle = '#4b2e1d'; g.lineWidth = 3;
          g.strokeRect(1.5, 1.5, W - 3, H - 3);
          for (let y = 1; y < rows; y++) { g.beginPath(); g.moveTo(0, y * ch); g.lineTo(W, y * ch); g.stroke(); }
          for (let x = 0; x <= cols; x++) { g.beginPath(); g.moveTo(x * cw, 0); g.lineTo(x * cw, H); g.stroke(); }
          // Andreaskreuze unter den Fenstern
          g.lineWidth = 2.5;
          for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
            const x0 = x * cw; const y0 = y * ch + 24;
            g.beginPath(); g.moveTo(x0 + 3, y0); g.lineTo(x0 + cw - 3, y * ch + ch - 2);
            g.moveTo(x0 + cw - 3, y0); g.lineTo(x0 + 3, y * ch + ch - 2); g.stroke();
          }
          break;
        }
        case 'slate': {
          g.fillStyle = '#5f6a78'; g.fillRect(0, 0, W, H);
          g.strokeStyle = '#748090'; g.lineWidth = 1;
          for (let y = 2; y < H; y += 4) {
            for (let x = (y / 4) % 2 ? 0 : 3; x < W; x += 6) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI); g.stroke(); }
          }
          break;
        }
        case 'brick': {
          g.fillStyle = '#9b4a32'; g.fillRect(0, 0, W, H);
          g.fillStyle = '#7a3624';
          for (let y = 0; y < H; y += 4) {
            g.fillRect(0, y, W, 1);
            for (let x = (y / 4) % 2 ? 0 : 4; x < W; x += 8) g.fillRect(x, y, 1, 4);
          }
          break;
        }
        case 'glass': {
          g.fillStyle = wall; g.fillRect(0, 0, W, H);
          break;
        }
        default: { // plaster, city
          g.fillStyle = wall; g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(255,255,255,.55)';
          for (let y = 0; y < rows; y++) g.fillRect(0, y * ch, W, 2);
          g.fillStyle = 'rgba(0,0,0,.12)';
          g.fillRect(0, H - 4, W, 4);
        }
      }
    }
    // Fenster
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const lit = (x * 7 + y * 3 + cols + rows) % 5 !== 0;
        let wx = x * cw + 10; let wy = y * ch + 6; let ww = 12; let wh = 15;
        if (tex === 'glass') { wx = x * cw + 2; wy = y * ch + 3; ww = cw - 4; wh = ch - 6; }
        if (tex === 'city') { wx = x * cw + 11; ww = 10; wh = 19; }
        if (night) {
          g.fillStyle = lit ? (tex === 'glass' ? '#ffe6b0' : '#ffd27a') : '#000';
          g.fillRect(wx, wy, ww, wh);
          continue;
        }
        if (tex === 'slate') { g.fillStyle = '#2f8a45'; g.fillRect(wx - 6, wy - 1, 4, wh + 2); g.fillRect(wx + ww + 2, wy - 1, 4, wh + 2); }
        if (tex !== 'glass') { g.fillStyle = tex === 'brick' ? '#d8cbb0' : '#fbfbf6'; g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4); }
        g.fillStyle = tex === 'glass' ? '#5d7f97' : '#34495c';
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.35)';
        if (tex === 'glass') { g.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); g.fillRect(wx, wy + wh / 2, ww, 1); } else { g.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); }
      }
    }
    return canvasTex(c);
  };
  const res = { day: make(false), night: make(true) };
  texCache.set(key, res);
  return res;
}

function signTex(text, bg, fg = '#fff') {
  const key = `sign|${text}|${bg}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 32);
  g.fillStyle = fg; g.font = '900 22px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 17);
  const t = canvasTex(c);
  texCache.set(key, t);
  return t;
}

function clockTex() {
  if (texCache.has('clock')) return texCache.get('clock');
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f3e6'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillStyle = '#2b2b2b'; g.fillRect(32 + Math.sin(a) * 24 - 1.5, 32 - Math.cos(a) * 24 - 1.5, 3, 3);
  }
  g.lineWidth = 3.5; g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 14); g.moveTo(32, 32); g.lineTo(44, 36); g.stroke();
  const t = canvasTex(c);
  texCache.set('clock', t);
  return t;
}

// ---------- Bausteine ----------
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

function body(w, h, d, style, cols, rows, y0 = 0) {
  const f = facade(style.tex, cols, rows, style.wall);
  const mat = new THREE.MeshStandardMaterial({ map: f.day, roughness: 0.55, emissive: '#ffffff', emissiveMap: f.night, emissiveIntensity: 0 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.y = y0 + h / 2;
  m.userData.windows = true;
  return m;
}

function roof(type, w, d, h, color, y) {
  let geo;
  if (type === 'gable') {
    // Satteldach, First parallel zur Straße
    const s = new THREE.Shape();
    s.moveTo(-d / 2 - 0.012, 0); s.lineTo(d / 2 + 0.012, 0); s.lineTo(0, h); s.lineTo(-d / 2 - 0.012, 0);
    geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.02, bevelEnabled: false });
    geo.translate(0, 0, -(w + 0.02) / 2);
    geo.rotateY(Math.PI / 2);
  } else if (type === 'hip' || type === 'mansard') {
    const top = type === 'mansard' ? 0.55 : 0;
    geo = new THREE.CylinderGeometry(Math.max(w, d) * 0.72 * top, Math.max(w, d) * 0.74, h, 4, 1);
    geo.rotateY(Math.PI / 4);
    geo.scale(w / Math.max(w, d), 1, d / Math.max(w, d));
    geo.translate(0, h / 2, 0);
  } else {
    // Flachdach mit Attika
    geo = new THREE.BoxGeometry(w + 0.01, 0.014, d + 0.01);
    geo.translate(0, 0.007, 0);
  }
  const m = new THREE.Mesh(geo, std(color, { roughness: 0.7 }));
  m.position.y = y;
  return m;
}

function chimney(x, z, y, h = 0.05) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.022, h, 0.022), std('#6b4a3a'));
  m.position.set(x, y + h / 2, z);
  return m;
}

// Schild vorne und hinten (Vorder-/Rückseite der Box zeigen zur Straße bzw. zum Rand)
function sign(text, bg, w, h, y, d) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: signTex(text, bg), emissive: '#ffffff', emissiveMap: signTex(text, bg), emissiveIntensity: 0.15 });
  [1, -1].forEach((s) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    p.position.set(0, y, s * (d / 2 + 0.003));
    if (s < 0) p.rotation.y = Math.PI;
    p.userData.beacon = true;
    g.add(p);
  });
  return g;
}

function finish(g) {
  g.traverse((o) => { if (o.isMesh && !o.userData.beacon) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- Häuser ----------
export function makeHouse(group) {
  const st = STYLES[group] || STYLES.brown;
  const g = new THREE.Group();
  const w = 0.16; const d = 0.14;
  const h = st.tall ? 0.22 : 0.13;
  g.add(body(w, h, d, st, 2, st.tall ? 3 : 2));
  if (st.roof === 'flat') {
    g.add(roof('flat', w, d, 0, st.roofColor, h));
    if (st.tex === 'glass') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.03, d * 0.6), std('#f4f6f7'));
      cap.position.set(-w * 0.18, h + 0.029, 0); g.add(cap);
    }
  } else {
    g.add(roof(st.roof, w, d, st.roof === 'gable' ? 0.075 : 0.07, st.roofColor, h));
    if (st.tex === 'brick' || st.tex === 'slate') g.add(chimney(w * 0.28, -d * 0.12, h + 0.02));
  }
  return finish(g);
}

// ---------- Hotels / Wahrzeichen ----------
function rathausAlt() {
  const st = { tex: 'plaster', wall: '#efe4cc' };
  const g = new THREE.Group();
  g.add(body(0.42, 0.17, 0.22, st, 6, 2));
  g.add(roof('hip', 0.42, 0.22, 0.07, '#4d5a63', 0.17));
  // Turm mit Uhr
  const tw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.1), std('#e6d9bd'));
  tw.position.set(0, 0.17 + 0.1, 0); g.add(tw);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.12, 4), std('#4f8f7a', { metalness: 0.3 }));
  cap.rotation.y = Math.PI / 4; cap.position.set(0, 0.37 + 0.06, 0); g.add(cap);
  const clockMat = new THREE.MeshStandardMaterial({ map: clockTex(), emissive: '#fff2c8', emissiveIntensity: 0, transparent: true });
  [1, -1].forEach((s) => {
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), clockMat);
    c.position.set(0, 0.32, s * 0.0515); if (s < 0) c.rotation.y = Math.PI;
    c.userData.beacon = true; g.add(c);
  });
  return g;
}

// Phänomenta: verdrehter Dreiecksturm aus figur-turm.stl (dasselbe Modell wie die Spielfigur), mit Warnlicht auf der Spitze.
// Lädt die Datei nicht, steht der alte runde Turm da.
const TURM_H = 0.56;
function phaenomenta() {
  const g = new THREE.Group();
  loadSTL({ file: 'figur-turm.stl', height: TURM_H, maxWidth: 0.26, flat: true }).then((geo) => {
    if (!geo) { g.add(finish(phaenomentaAlt())); return; }
    const tower = new THREE.Mesh(geo, std('#b9cad6', { metalness: 0.55, roughness: 0.28, flatShading: true }));
    tower.castShadow = true; tower.receiveShadow = true;
    g.add(tower);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff5252', emissive: '#ff1744', emissiveIntensity: 0.3 }));
    light.position.y = TURM_H + 0.01; light.userData.beacon = true; g.add(light);
    g.userData.relight?.();
  });
  return g;
}

function phaenomentaAlt() {
  const g = new THREE.Group();
  g.add(body(0.3, 0.11, 0.2, { tex: 'glass', wall: '#eef2f5' }, 4, 1));
  g.add(roof('flat', 0.3, 0.2, 0, '#9aa5ae', 0.11));
  // Schlanker Turm
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.52, 10), std('#f1f1ee', { metalness: 0.2 }));
  tower.position.set(0.1, 0.26, 0); g.add(tower);
  for (let i = 1; i <= 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), std('#d32f2f'));
    ring.rotation.x = Math.PI / 2; ring.position.set(0.1, 0.12 + i * 0.12, 0); g.add(ring);
  }
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff5252', emissive: '#ff1744', emissiveIntensity: 0.3 }));
  light.position.set(0.1, 0.535, 0); light.userData.beacon = true; g.add(light);
  return g;
}

function sternCenterAlt() {
  const g = new THREE.Group();
  g.add(body(0.44, 0.12, 0.24, { tex: 'glass', wall: '#dfe5ea' }, 6, 1));
  g.add(roof('flat', 0.44, 0.24, 0, '#8d98a1', 0.12));
  // Stern auf dem Dach
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.022 : 0.055; const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
  }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#ffc928', emissive: '#ffb300', emissiveIntensity: 0.3, metalness: 0.3 }));
  star.position.set(0, 0.134 + 0.055, -0.006); star.userData.beacon = true; g.add(star);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.03, 0.01), std('#777'));
  post.position.set(0, 0.149, 0); g.add(post);
  return g;
}

// Nattenberg-Stadion: Tribünen um ein Spielfeld, Flutlichtmasten
function stadionAlt() {
  const g = new THREE.Group();
  const W = 0.42; const D = 0.24;
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.008, D - 0.08), std('#3f9b4a'));
  pitch.position.y = 0.004; g.add(pitch);
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.009, D - 0.1), std('#f4f4f4'));
  line.position.y = 0.005; g.add(line);
  // Tribünen (schräg ansteigend)
  const stand = (w, d, x, z, ry) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(d, 0); s.lineTo(d, 0.07); s.lineTo(0, 0.02); s.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    const m = new THREE.Mesh(geo, std('#c9ccd1'));
    m.rotation.y = ry; m.position.set(x, 0, z); g.add(m);
    const seats = new THREE.Mesh(new THREE.BoxGeometry(d * 0.9, 0.004, w * 0.96), std('#c62828'));
    seats.position.set(0, 0.046, 0); seats.rotation.z = Math.atan2(0.05, d);
    const pivot = new THREE.Group(); pivot.add(seats); seats.position.x = d / 2;
    pivot.rotation.y = ry; pivot.position.set(x, 0, z); g.add(pivot);
  };
  stand(W - 0.08, 0.04, 0, -(D / 2 - 0.04), Math.PI / 2);
  stand(W - 0.08, 0.04, 0, D / 2 - 0.04, -Math.PI / 2);
  stand(D - 0.08, 0.04, -(W / 2 - 0.04), 0, Math.PI);
  stand(D - 0.08, 0.04, W / 2 - 0.04, 0, 0);
  // Flutlicht
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.26, 6), std('#8a9097', { metalness: 0.5 }));
    mast.position.set(sx * (W / 2 - 0.01), 0.13, sz * (D / 2 - 0.01)); g.add(mast);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.008),
      new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff4c2', emissiveIntensity: 0.2 }));
    lamp.position.set(sx * (W / 2 - 0.01), 0.27, sz * (D / 2 - 0.01));
    lamp.lookAt(0, 0, 0); lamp.userData.beacon = true; g.add(lamp);
  });
  return g;
}

// Klinikum Hellersen: weißer Bettenturm, rotes Kreuz, Hubschrauberlandeplatz
function klinikumAlt() {
  const g = new THREE.Group();
  g.add(body(0.4, 0.09, 0.22, { tex: 'glass', wall: '#f2f4f5' }, 6, 1));
  g.add(roof('flat', 0.4, 0.22, 0, '#b8bec4', 0.09));
  const tower = body(0.18, 0.24, 0.16, { tex: 'city', wall: '#f5f6f7' }, 3, 5, 0.09);
  tower.position.x = 0.08; g.add(tower);
  const tr = roof('flat', 0.18, 0.16, 0, '#9aa3ab', 0.33);
  tr.position.x = 0.08; g.add(tr);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 20), std('#37474f'));
  pad.position.set(0.08, 0.336, 0); g.add(pad);
  const hTex = signTex('H', '#37474f');
  const h = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshStandardMaterial({ map: hTex, transparent: true }));
  h.rotation.x = -Math.PI / 2; h.position.set(0.08, 0.34, 0); g.add(h);
  // Rotes Kreuz (leuchtet nachts)
  const crossMat = new THREE.MeshStandardMaterial({ color: '#e53935', emissive: '#ff1744', emissiveIntensity: 0.25 });
  [1, -1].forEach((s) => {
    const c = new THREE.Group();
    c.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.004), crossMat));
    c.add(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.05, 0.004), crossMat));
    c.position.set(-0.08, 0.06, s * 0.112);
    c.children.forEach((m) => { m.userData.beacon = true; });
    g.add(c);
  });
  return g;
}

// Christuskirche: Kirchenschiff mit Satteldach und spitzem Turm
function kircheAlt() {
  const g = new THREE.Group();
  const nave = body(0.28, 0.12, 0.15, { tex: 'brick', wall: '#b5654a' }, 4, 1);
  nave.position.x = -0.05; g.add(nave);
  const r = roof('gable', 0.28, 0.15, 0.09, '#4a525a', 0.12);
  r.position.x = -0.05; g.add(r);
  const tw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.09), std('#a85b42'));
  tw.position.set(0.14, 0.13, 0); g.add(tw);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.2, 4), std('#3f6f61', { metalness: 0.3 }));
  spire.rotation.y = Math.PI / 4; spire.position.set(0.14, 0.36, 0); g.add(spire);
  const cross = new THREE.Group();
  cross.add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.004), std('#d4af37', { metalness: 0.6 })));
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.004), std('#d4af37', { metalness: 0.6 }));
  arm.position.y = 0.008; cross.add(arm);
  cross.position.set(0.14, 0.485, 0); g.add(cross);
  // Rosette (leuchtet nachts)
  const rose = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshStandardMaterial({ color: '#5c6bc0', emissive: '#ffcc80', emissiveIntensity: 0 }));
  [1, -1].forEach((s) => {
    const m = rose.clone(); m.position.set(0.14, 0.19, s * 0.0465); if (s < 0) m.rotation.y = Math.PI;
    m.userData.beacon = true; g.add(m);
  });
  return g;
}

function kulturhausAlt() {
  const g = new THREE.Group();
  g.add(body(0.4, 0.12, 0.22, { tex: 'glass', wall: '#e3e0d8' }, 5, 1));
  g.add(roof('flat', 0.4, 0.22, 0, '#8f8a80', 0.12));
  // Bühnenturm
  const fly = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.15), std('#b9b2a5'));
  fly.position.set(0.08, 0.12 + 0.055, 0); g.add(fly);
  // Vordach
  const can = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.05), std('#c62828'));
  can.position.set(-0.04, 0.07, 0.135); g.add(can);
  return g;
}

function genericHotel(group) {
  const st = STYLES[group] || STYLES.brown;
  const g = new THREE.Group();
  const w = 0.42; const d = 0.24;
  const h = st.tall ? 0.28 : 0.2;
  g.add(body(w, h, d, st, 6, st.tall ? 4 : 3));
  if (st.roof === 'flat') g.add(roof('flat', w, d, 0, st.roofColor, h));
  else g.add(roof(st.roof, w, d, st.roof === 'gable' ? 0.1 : 0.09, st.roofColor, h));
  g.add(sign('HOTEL', '#c62828', 0.16, 0.04, h * 0.72, d));
  return g;
}

// ---------- Wahrzeichen aus 3D-Modellen (Meshy, wz-*.glb) ----------
// Jede Datei wird einmal geladen und dann pro Wahrzeichen geklont. Lädt sie nicht, steht die
// alte selbstgebaute Form (…Alt) da. Leuchtteile (beacon) kommen als kleine Zusatzteile dazu.
const glbCache = new Map();
function loadGLB(file) {
  if (!glbCache.has(file)) {
    glbCache.set(file, new GLTFLoader().loadAsync(file).then((gltf) => gltf.scene)
      .catch((e) => { console.warn(`Modell ${file} nicht geladen – eingebaute Form bleibt`, e); return null; }));
  }
  return glbCache.get(file);
}
// Schon beim Seitenstart vorladen, damit das erste Hotel gleich als Modell erscheint
const WZ_FILES = ['wz-kulturhaus.glb', 'wz-kirche.glb', 'wz-stadion.glb', 'wz-klinikum.glb', 'wz-rathaus.glb', 'wz-stern.glb'];
WZ_FILES.forEach(loadGLB);

const glowMat = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.15 });

// Höchster Punkt eines Modells (in Koordinaten von g) – dort sitzt z. B. das Warnlicht
function topPoint(g, obj) {
  g.updateMatrixWorld(true);
  const v = new THREE.Vector3(); const top = new THREE.Vector3(0, -Infinity, 0);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y > top.y) top.copy(v);
    }
  });
  return g.worldToLocal(top);
}

// ---------- Kleine Animationen an den Wahrzeichen ----------
// Jedes Wahrzeichen kann g.userData.tick(t, nightK) setzen; scene.js ruft das jedes Bild auf.
// Koordinaten unten sind „Modell auf dem Feld“: Mitte = 0, Boden = 0 (wie nach modelLandmark).

// Rathaus: Uhr mit der echten Uhrzeit
function clockFaceTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { min: -1 };
  tex.draw = () => {
    const now = new Date();
    const m = now.getHours() * 60 + now.getMinutes();
    if (m === tex.userData.min) return;
    tex.userData.min = m;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 128, 128);
    x.fillStyle = '#fbf6e6'; x.strokeStyle = '#2f2a22'; x.lineWidth = 8;
    x.beginPath(); x.arc(64, 64, 58, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#2f2a22';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      x.save(); x.translate(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); x.rotate(a);
      x.fillRect(-2.5, -6, 5, i % 3 ? 8 : 12); x.restore();
    }
    const hand = (a, len, wdt) => {
      x.save(); x.translate(64, 64); x.rotate(a); x.lineCap = 'round'; x.lineWidth = wdt;
      x.beginPath(); x.moveTo(0, 6); x.lineTo(0, -len); x.stroke(); x.restore();
    };
    hand(((m % 720) / 720) * Math.PI * 2, 28, 8);
    hand(((m % 60) / 60) * Math.PI * 2, 42, 5);
    x.beginPath(); x.arc(64, 64, 5, 0, Math.PI * 2); x.fill();
    tex.needsUpdate = true;
  };
  tex.draw();
  return tex;
}

function addRathausClock(g) {
  const tex = clockFaceTex();
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: '#fff2c8', emissiveMap: tex, emissiveIntensity: 0.15 });
  const geo = new THREE.CircleGeometry(0.019, 24);
  // Turm steht vorne rechts (x ≈ 0.045…0.114, z ≈ 0.04…0.11): Uhr vorne und an der Seite
  const front = new THREE.Mesh(geo, mat); front.position.set(0.079, 0.152, 0.119);
  const side = new THREE.Mesh(geo, mat); side.position.set(0.124, 0.152, 0.074); side.rotation.y = Math.PI / 2;
  [front, side].forEach((m) => { m.userData.beacon = true; g.add(m); });
  g.userData.tick = () => tex.draw();
}

// Stern-Center: der Stern auf dem Dach wird aus dem Modell herausgelöst und dreht sich
function spinStar(g, wrap, minY) {
  let mesh = null; wrap.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
  if (!mesh || !mesh.geometry.index) return;
  mesh.geometry = mesh.geometry.clone(); // Geometrie wird zwischen Klonen geteilt – nicht das Original ändern
  g.updateMatrixWorld(true);
  const toG = new THREE.Matrix4().copy(g.matrixWorld).invert().multiply(mesh.matrixWorld);
  const geo = mesh.geometry; const pos = geo.attributes.position; const idx = geo.index.array;
  const ys = new Float32Array(pos.count); const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) ys[i] = v.fromBufferAttribute(pos, i).applyMatrix4(toG).y;
  const rest = []; const star = [];
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    (Math.min(ys[t[0]], ys[t[1]], ys[t[2]]) > minY ? star : rest).push(...t);
  }
  if (!star.length) return;
  const starGeo = geo.clone(); starGeo.setIndex(star);
  const box = new THREE.Box3(); const used = new Set(star);
  used.forEach((i) => box.expandByPoint(v.fromBufferAttribute(pos, i)));
  const c = box.getCenter(new THREE.Vector3());
  starGeo.translate(-c.x, -c.y, -c.z);
  geo.setIndex(rest);
  const sm = new THREE.Mesh(starGeo, mesh.material);
  sm.position.copy(c); sm.castShadow = true; sm.userData.nightTex = true;
  mesh.add(sm);
  g.userData.tick = (t) => { sm.rotation.y = t * 0.9; };
}

// Nattenberg-Stadion: vier Flutlichtmasten, nachts gehen die Lichtkegel an (mit kurzem Flackern)
function addFloodlights(g) {
  const pole = std('#8a9097', { metalness: 0.5 });
  const beams = [];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const x = sx * 0.165; const z = sz * 0.165; const H = 0.17;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.005, H, 6), pole);
    mast.position.set(x, H / 2, z); g.add(mast);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, 0.006), glowMat('#fffbe6', '#fff4c2'));
    lamp.position.set(x, H + 0.006, z); lamp.lookAt(0, 0, 0); lamp.userData.beacon = true; g.add(lamp);
    const from = new THREE.Vector3(x, H, z); const to = new THREE.Vector3(x * 0.25, 0, z * 0.25);
    const len = from.distanceTo(to);
    const geo = new THREE.ConeGeometry(0.075, len, 18, 1, true);
    geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2);
    const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: '#fff6d8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    beam.position.copy(from); beam.lookAt(to); beam.renderOrder = 2; beam.visible = false;
    g.add(beam); beams.push(beam);
  });
  let onSince = null;
  g.userData.tick = (t, k) => {
    const on = k > 0.35;
    if (on && onSince === null) onSince = t;
    if (!on) onSince = null;
    beams.forEach((b, i) => {
      let o = on ? 0.16 * k : 0;
      // beim Einschalten flackern die Lampen kurz nacheinander auf
      const dt = onSince === null ? 9 : t - onSince - i * 0.25;
      if (on && dt < 0) o = 0;
      else if (on && dt < 0.9) o *= Math.sin(dt * 40) > 0 ? 1 : 0.15;
      b.material.opacity = o; b.visible = o > 0.002;
    });
  };
}

// Klinikum Hellersen: Rettungshubschrauber fliegt an, landet auf dem Dach und startet wieder
function makeHelicopter() {
  const h = new THREE.Group();
  const red = std('#d32f2f'); const white = std('#f4f4f4'); const dark = std('#37474f');
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), red);
  body.scale.set(1.5, 1, 1); body.position.y = 0.018; h.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), std('#90caf9', { metalness: 0.3, roughness: 0.2 }));
  glass.position.set(0.012, 0.021, 0); h.add(glass);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.045, 6), white);
  tail.rotation.z = Math.PI / 2; tail.position.set(-0.04, 0.021, 0); h.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.002), red);
  fin.position.set(-0.061, 0.026, 0); h.add(fin);
  [-1, 1].forEach((s) => {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.002, 0.002), dark);
    skid.position.set(0, 0.002, s * 0.011); h.add(skid);
  });
  const rotor = new THREE.Group(); rotor.position.y = 0.036;
  rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.006, 6), dark));
  [0, Math.PI / 2].forEach((a) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.0012, 0.005), dark);
    blade.rotation.y = a; blade.position.y = 0.003; rotor.add(blade);
  });
  h.add(rotor);
  const blink = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff1744' }));
  blink.position.set(-0.062, 0.034, 0); h.add(blink);
  h.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  h.userData = { rotor, blink };
  return h;
}

function addHelicopter(g) {
  const heli = makeHelicopter(); g.add(heli);
  const pad = new THREE.Vector3(0.066, 0.236, -0.004);
  const away = new THREE.Vector3(-1.4, 1.1, -0.9); // Anflug schräg von hinten links
  const CYCLE = 26; const offset = Math.random() * CYCLE;
  const ease = (k) => k * k * (3 - 2 * k);
  g.userData.tick = (t) => {
    const c = (t + offset) % CYCLE;
    let p; let spin = 1;
    if (c < 5) { // Anflug
      const k = ease(c / 5);
      p = pad.clone().add(away.clone().multiplyScalar(1 - k));
      p.y += Math.sin(k * Math.PI) * 0.05;
    } else if (c < 15) { // gelandet – Rotor läuft langsamer
      p = pad.clone(); spin = 0.35;
    } else if (c < 20) { // Start
      const k = (c - 15) / 5;
      const up = Math.min(1, k * 3) * 0.12;
      p = pad.clone().add(new THREE.Vector3(1.2, 0.9, 1.0).multiplyScalar(ease(Math.max(0, k - 0.25) / 0.75)));
      p.y += up;
    } else { heli.visible = false; return; }
    heli.visible = true;
    // Blickrichtung = Flugrichtung (beim Landen zur Mitte des Daches)
    const dir = c < 5 ? away.clone().negate() : c >= 15 ? new THREE.Vector3(1.2, 0, 1.0) : new THREE.Vector3(-1, 0, 0.3);
    heli.rotation.y = Math.atan2(-dir.z, dir.x);
    heli.position.copy(p);
    heli.userData.rotor.rotation.y = t * 38 * spin;
    heli.userData.blink.visible = Math.sin(t * 6) > 0.6;
  };
}

// w/d: maximale Grundfläche (x quer zum Feld, z Richtung Straße), h: maximale Höhe,
// rotY: Drehung des Modells, damit die Vorderseite zur Straße (+z) zeigt.
// extras(g, top): Zusatzteile (Leuchten); top = höchster Punkt des Modells. anim(g, wrap): Animation einrichten.
function modelLandmark(file, fallback, { w = 0.5, d = 0.32, h = 0.4, rotY = 0, extras, anim } = {}) {
  return () => {
    const g = new THREE.Group();
    loadGLB(file).then((scene) => {
      if (!scene) { g.add(finish(fallback())); g.userData.relight?.(); return; }
      const m = scene.clone(true);
      m.rotation.y = rotY;
      const wrap = new THREE.Group(); wrap.add(m);
      const box = new THREE.Box3().setFromObject(wrap);
      const size = box.getSize(new THREE.Vector3());
      const s = Math.min(w / size.x, d / size.z, h / size.y);
      wrap.scale.setScalar(s);
      box.setFromObject(wrap);
      wrap.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
      wrap.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        o.material.roughness = Math.max(o.material.roughness ?? 1, 0.55);
        o.material.metalness = Math.min(o.material.metalness ?? 0, 0.15);
        // Nachts leuchtet das Modell leicht von innen (scene.js: lightBuilding, userData.nightTex)
        if (o.material.map && !o.material.emissiveMap) {
          o.material.emissiveMap = o.material.map; o.material.emissive.set('#ffd9a0'); o.material.emissiveIntensity = 0;
          o.material.needsUpdate = true;
        }
        o.userData.nightTex = true;
      });
      g.add(wrap);
      if (extras) extras(g, topPoint(g, wrap));
      if (anim) anim(g, wrap);
      g.userData.relight?.(); // Nachtbeleuchtung auf die neuen Teile anwenden
    });
    return g;
  };
}

const kulturhaus = modelLandmark('wz-kulturhaus.glb', kulturhausAlt, { h: 0.24, rotY: Math.PI });
const kirche = modelLandmark('wz-kirche.glb', kircheAlt, { h: 0.5, rotY: Math.PI / 2 }); // Schiff längs zur Straße
const stadion = modelLandmark('wz-stadion.glb', stadionAlt, { h: 0.2, anim: addFloodlights });
const klinikum = modelLandmark('wz-klinikum.glb', klinikumAlt, {
  h: 0.36,
  extras: (g, top) => {
    // Warnlicht ganz oben (Landeplatz)
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), glowMat('#ff5252', '#ff1744'));
    light.position.copy(top).y += 0.01; light.userData.beacon = true; g.add(light);
  },
  anim: addHelicopter,
});
const rathaus = modelLandmark('wz-rathaus.glb', rathausAlt, { h: 0.42, anim: addRathausClock });
const sternCenter = modelLandmark('wz-stern.glb', sternCenterAlt, { h: 0.3, anim: (g, wrap) => spinStar(g, wrap, 0.19) });

// Statt Hotels: Wahrzeichen auf den passenden Feldern
const LANDMARKS = {
  6: kulturhaus,   // Parktheater (Bühnenturm, rotes Vordach)
  14: kirche,      // Christuskirche
  31: stadion,     // Nattenberg-Stadion
  32: klinikum,    // Klinikum Hellersen
  34: phaenomenta, // Phänomenta
  37: rathaus,     // Rathausplatz
  39: sternCenter, // Stern-Center
};

export function makeHotel(idx, group) {
  return finish(LANDMARKS[idx] ? LANDMARKS[idx]() : genericHotel(group));
}
