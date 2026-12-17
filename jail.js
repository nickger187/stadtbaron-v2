// Gefängniszelle an der Polizeistation: Gitterkäfig mit Tür. Wer ins Gefängnis muss, springt hinein und
// die Tür schlägt zu; beim Freikommen geht sie auf. (Lage passend zu slotPos in scene.js: Zelle liegt von der
// Ecke aus Richtung +x / −z.)
import * as THREE from 'three';

const iron = new THREE.MeshStandardMaterial({ color: '#3b4148', metalness: 0.75, roughness: 0.35 });
const ironDark = new THREE.MeshStandardMaterial({ color: '#2a2e33', metalness: 0.6, roughness: 0.45 });
const brass = new THREE.MeshStandardMaterial({ color: '#c9a13b', metalness: 0.85, roughness: 0.3 });

// Käfig (Weltversatz von der Eckmitte): x −0.2 … 0.72, z −0.72 … 0.2, Höhe H
const X0 = -0.2; const X1 = 0.72; const Z0 = -0.72; const Z1 = 0.2; const H = 0.78;
// Tür in der Wand x = X0 (zur „Nur zu Besuch“-Seite), Scharnier bei z = DZ0
const DZ0 = -0.46; const DW = 0.4;

function bar(len, axis, r = 0.009) {
  const g = new THREE.CylinderGeometry(r, r, len, 6);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, iron);
}

export class JailCell {
  constructor(scene, corner, tween) {
    this.tween = tween;
    const g = new THREE.Group();
    g.position.set(corner.x, 0, corner.z);
    this.center = new THREE.Vector3(corner.x + (X0 + X1) / 2, 0, corner.z + (Z0 + Z1) / 2);
    const W = X1 - X0; const D = Z1 - Z0;
    // Sockel
    const curb = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.03, D + 0.06), new THREE.MeshStandardMaterial({ color: '#8d8f93', roughness: 0.9 }));
    curb.position.set((X0 + X1) / 2, 0.015, (Z0 + Z1) / 2);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.032, D - 0.03), new THREE.MeshStandardMaterial({ color: '#6b6e73', roughness: 0.95 }));
    inner.position.copy(curb.position); inner.position.y = 0.016;
    g.add(curb, inner);
    // Eckpfosten
    [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]].forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, H, 0.04), ironDark); p.position.set(x, H / 2, z); g.add(p);
    });
    // Rahmen oben und Querstreben in halber Höhe
    [H, H * 0.5, 0.05].forEach((y) => {
      [[Z0], [Z1]].forEach(([z]) => { const b = bar(W, 'x', 0.012); b.position.set((X0 + X1) / 2, y, z); g.add(b); });
      [[X1]].forEach(([x]) => { const b = bar(D, 'z', 0.012); b.position.set(x, y, (Z0 + Z1) / 2); g.add(b); });
      // Wand mit Tür: nur die Stücke neben der Tür
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, Z1 - (DZ0 + DW), 6).rotateX(Math.PI / 2), iron);
      a.position.set(X0, y, (Z1 + DZ0 + DW) / 2); g.add(a);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, DZ0 - Z0, 6).rotateX(Math.PI / 2), iron);
      c.position.set(X0, y, (Z0 + DZ0) / 2); g.add(c);
    });
    // Senkrechte Gitterstäbe
    const STEP = 0.085;
    const vert = (x, z) => { const b = bar(H, 'y'); b.position.set(x, H / 2, z); g.add(b); };
    for (let x = X0 + STEP; x < X1 - 0.02; x += STEP) { vert(x, Z0); vert(x, Z1); }
    for (let z = Z0 + STEP; z < Z1 - 0.02; z += STEP) {
      vert(X1, z);
      if (z < DZ0 - 0.02 || z > DZ0 + DW + 0.02) vert(X0, z);
    }
    // Dachgitter
    for (let x = X0 + STEP * 1.5; x < X1; x += STEP * 1.5) { const b = bar(D, 'z', 0.007); b.position.set(x, H, (Z0 + Z1) / 2); g.add(b); }
    // Schild „POLIZEI“ über der Tür
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#1d3f8f'; x.fillRect(0, 0, 256, 64);
    x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(5, 5, 246, 54);
    x.fillStyle = '#fff'; x.font = '900 40px "Segoe UI", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLIZEI', 128, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.36), [
      new THREE.MeshStandardMaterial({ color: '#1d3f8f' }), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }),
      new THREE.MeshStandardMaterial({ color: '#1d3f8f' }), new THREE.MeshStandardMaterial({ color: '#1d3f8f' }),
      new THREE.MeshStandardMaterial({ color: '#1d3f8f' }), new THREE.MeshStandardMaterial({ color: '#1d3f8f' }),
    ]);
    sign.position.set(X0 - 0.012, H + 0.065, DZ0 + DW / 2); // Schrift auf der Außenseite (−x)
    g.add(sign);
    this.signMat = sign.material[1];
    // Tür (dreht sich um das Scharnier bei z = DZ0)
    const door = new THREE.Group(); door.position.set(X0, 0, DZ0);
    [0.05, H * 0.5, H - 0.01].forEach((y) => { const b = bar(DW, 'z', 0.012); b.position.set(0, y, DW / 2); door.add(b); });
    for (let z = 0.0; z <= DW + 0.001; z += DW / 4) { const b = bar(H - 0.02, 'y', z === 0 || z > DW - 0.01 ? 0.013 : 0.009); b.position.set(0, H / 2, z); door.add(b); }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.05), brass); lock.position.set(0, H * 0.5, DW - 0.03); door.add(lock);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.052, 8).rotateZ(Math.PI / 2), ironDark); hole.position.copy(lock.position); door.add(hole);
    g.add(door);
    this.door = door;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
    this.group = g;
    this.openAngle = -1.75; // nach außen (−x) aufschwingen
    this.isOpen = false;
    // Hindernisse für die Würfel (Weltkoordinaten)
    this.colliders = [{ x: corner.x + (X0 + X1) / 2, y: H / 2, z: corner.z + (Z0 + Z1) / 2, hx: W / 2, hy: H / 2, hz: D / 2 }];
  }

  // Punkt vor der Tür (Weltkoordinaten)
  doorFront() {
    return new THREE.Vector3(this.group.position.x + X0 - 0.22, 0, this.group.position.z + DZ0 + DW / 2);
  }

  contains(p) {
    const dx = p.x - this.group.position.x; const dz = p.z - this.group.position.z;
    return dx > X0 && dx < X1 && dz > Z0 && dz < Z1;
  }

  async open() {
    if (this.isOpen) return;
    this.isOpen = true;
    const a0 = this.door.rotation.y;
    await this.tween(320, (k) => { this.door.rotation.y = a0 + (this.openAngle - a0) * (1 - (1 - k) ** 3); });
  }

  // Tür schlägt zu und federt kurz nach
  async close(slam = true) {
    if (!this.isOpen) return;
    this.isOpen = false;
    const a0 = this.door.rotation.y;
    await this.tween(slam ? 260 : 380, (k) => { this.door.rotation.y = a0 * (1 - k * k); });
    if (slam) {
      await this.tween(260, (k) => { this.door.rotation.y = Math.sin(k * Math.PI * 3) * 0.06 * (1 - k); });
      this.door.rotation.y = 0;
    }
  }

  // Käfig rüttelt kurz (Einsperren)
  shake() {
    const p0 = this.group.position.clone();
    return this.tween(300, (k) => { this.group.position.x = p0.x + Math.sin(k * Math.PI * 8) * 0.012 * (1 - k); }).then(() => this.group.position.copy(p0));
  }

  setNight(k) { this.signMat.emissiveIntensity = 0.15 + 1.1 * k; }
}
