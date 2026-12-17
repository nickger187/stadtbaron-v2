// 3D-Symbole auf den Spielfeldern (statt Emojis): Zug, Kleeblatt, Schatztruhe, Blitz, Wassertropfen,
// Diamant, Geldsack, Polizeiauto, Polizist, Park. Modelle mit Meshy erzeugt (fi-*.glb).
// Lädt eine Datei nicht, steht an der Stelle das bisherige Emoji (als Sprite).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FIELDS } from './data.js';

// w: max. Breite/Tiefe, h: max. Höhe, yaw: Drehung des Modells, spin: dreht sich langsam
const MODELS = {
  zug: { file: 'fi-zug.glb', emoji: '🚂', w: 0.72, h: 0.48, yaw: Math.PI / 2 },
  klee: { file: 'fi-klee.glb', emoji: '🍀', w: 0.6, h: 0.68, spin: true },
  truhe: { file: 'fi-truhe.glb', emoji: '🏛️', w: 0.64, h: 0.52 },
  blitz: { file: 'fi-blitz.glb', emoji: '⚡', w: 0.56, h: 0.8, spin: true },
  tropfen: { file: 'fi-tropfen.glb', emoji: '💧', w: 0.52, h: 0.64, spin: true },
  diamant: { file: 'fi-diamant.glb', emoji: '💎', w: 0.56, h: 0.56, spin: true },
  geldsack: { file: 'fi-geldsack.glb', emoji: '🧾', w: 0.6, h: 0.6 },
  polizeiauto: { file: 'fi-polizeiauto.glb', emoji: '🚓', w: 0.44, h: 0.25, yaw: Math.PI / 4 },
  polizist: { file: 'fi-polizist.glb', emoji: '👮', w: 0.6, h: 0.8, yaw: -Math.PI / 4 },
  park: { file: 'fi-park.glb', emoji: '🌳', w: 0.9, h: 0.85 } // Ecke: etwas weniger als doppelt, damit er auf dem Brett bleibt,
};

// Welches Symbol auf welches Feld und wohin (v: Abstand von der Feldmitte Richtung Brettrand;
// bei Ecken: Versatz in Weltkoordinaten)
function iconFor(f) {
  if (f.type === 'station') return { key: 'zug', v: 0.2 };
  if (f.type === 'utility') return { key: f.icon === '💧' ? 'tropfen' : 'blitz', v: 0.2 };
  if (f.type === 'chance') return { key: 'klee', v: 0.22 };
  if (f.type === 'chest') return { key: 'truhe', v: 0.22 };
  if (f.type === 'tax') return { key: f.name === 'Luxussteuer' ? 'diamant' : 'geldsack', v: 0.2 };
  if (f.type === 'jail') return { key: 'polizeiauto', corner: [-0.55, 0.55] };
  if (f.type === 'gotojail') return { key: 'polizist', corner: [0.42, -0.42] };
  if (f.type === 'parking') return { key: 'park', corner: [-0.3, -0.3] };
  return null;
}

const cache = new Map();
function load(file) {
  if (!cache.has(file)) {
    cache.set(file, new GLTFLoader().loadAsync(file).then((g) => g.scene)
      .catch((e) => { console.warn(`Symbol ${file} nicht geladen – Emoji bleibt`, e); return null; }));
  }
  return cache.get(file);
}

function emojiSprite(emoji) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.font = '100px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t }));
  s.scale.setScalar(0.34); s.position.y = 0.18;
  return s;
}

export class FieldIcons {
  constructor(scene, fieldInfo) {
    this.spinners = [];
    this.colliders = [];
    FIELDS.forEach((f, i) => {
      const ic = iconFor(f);
      if (!ic) return;
      const m = MODELS[ic.key];
      const info = fieldInfo(i);
      const g = new THREE.Group();
      if (ic.corner) {
        g.position.set(info.x + ic.corner[0], 0.002, info.z + ic.corner[1]);
        // Ecken: Symbol schaut zur Brettmitte
        g.rotation.y = Math.atan2(-info.x, -info.z);
      } else {
        // „Richtung Brettrand“ = gegen inw
        g.position.set(info.x - info.inw.x * ic.v, 0.002, info.z - info.inw.z * ic.v);
        g.rotation.y = -info.rot;
      }
      scene.add(g);
      this.colliders.push({ x: g.position.x, y: m.h / 2, z: g.position.z, hx: m.w / 2, hz: m.w / 2, hy: m.h / 2 });
      load(m.file).then((src) => {
        if (!src) { g.add(emojiSprite(m.emoji)); return; }
        const obj = src.clone(true);
        obj.rotation.y = m.yaw || 0;
        const wrap = new THREE.Group(); wrap.add(obj);
        const box = new THREE.Box3().setFromObject(wrap);
        const size = box.getSize(new THREE.Vector3());
        const s = Math.min(m.w / Math.max(size.x, size.z), m.h / size.y);
        wrap.scale.setScalar(s);
        box.setFromObject(wrap);
        wrap.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
        wrap.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true; o.receiveShadow = true;
          o.material.roughness = Math.max(0.4, Math.min(o.material.roughness ?? 1, 0.7));
          o.material.metalness = Math.min(o.material.metalness ?? 0, 0.2);
        });
        const holder = new THREE.Group(); holder.add(wrap);
        g.add(holder);
        if (m.spin) this.spinners.push({ o: holder, ph: i * 0.7 });
      });
    });
  }

  // Leichtes Drehen und Schweben der „Glückssymbole“
  update(t) {
    this.spinners.forEach(({ o, ph }) => {
      o.rotation.y = t * 0.8 + ph;
      o.position.y = 0.015 + Math.sin(t * 2 + ph) * 0.012;
    });
  }
}
