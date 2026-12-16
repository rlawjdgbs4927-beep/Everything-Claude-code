// Blocky characters, bike with giant horn, cars.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { faceTexture } from './faces.js';

const geoCache = new Map();
export function rbox(w, h, d, r = 0.08) {
  const k = `${w}|${h}|${d}|${r}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)));
  return geoCache.get(k);
}
export function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.0, ...extra });
}
export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function limb(color, w, h, d, y) {
  const pivot = new THREE.Group();
  pivot.add(mesh(rbox(w, h, d, 0.12), mat(color), 0, -h / 2 + 0.1, 0));
  pivot.position.y = y;
  return pivot;
}

/**
 * Build a blocky character. Origin at the feet. Height ~5 units.
 * spec: { skin, shirt, pants, hair, hat, hatColor, glasses, bun, badge, cap }
 */
export function makeCharacter(spec) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const legL = limb(spec.pants, 0.95, 2, 0.95, 2);
  const legR = limb(spec.pants, 0.95, 2, 0.95, 2);
  legL.position.x = -0.5; legR.position.x = 0.5;
  if (spec.shoes) {
    for (const l of [legL, legR]) l.add(mesh(rbox(1.0, 0.35, 1.05, 0.1), mat(spec.shoes), 0, -1.8, 0.02));
  }
  body.add(legL, legR);

  const torso = mesh(rbox(2.0, 2.0, 1.0, 0.12), mat(spec.shirt), 0, 3, 0);
  body.add(torso);
  if (spec.collar) body.add(mesh(rbox(1.0, 0.3, 1.05, 0.08), mat(spec.collar), 0, 3.9, 0));
  if (spec.badge) body.add(mesh(rbox(0.35, 0.4, 0.08, 0.05), mat('#f5c542', { metalness: 0.6, roughness: 0.3 }), -0.5, 3.4, 0.52));
  if (spec.stripe) body.add(mesh(rbox(2.02, 0.3, 1.02, 0.05), mat(spec.stripe), 0, 2.6, 0));

  const armL = limb(spec.sleeve || spec.shirt, 0.95, 2, 0.95, 3.95);
  const armR = limb(spec.sleeve || spec.shirt, 0.95, 2, 0.95, 3.95);
  armL.position.x = -1.5; armR.position.x = 1.5;
  for (const a of [armL, armR]) a.add(mesh(rbox(0.9, 0.55, 0.9, 0.12), mat(spec.skin), 0, -1.75, 0));
  body.add(armL, armR);

  const head = new THREE.Group();
  head.position.y = 4.05;
  const skull = mesh(rbox(1.45, 1.35, 1.35, 0.22), mat(spec.skin), 0, 0.7, 0);
  head.add(skull);
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: faceTexture('neutral', spec.skin) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), faceMat);
  face.position.set(0, 0.68, 0.681);
  head.add(face);

  if (spec.hair) {
    const hm = mat(spec.hair, { roughness: 0.9 });
    head.add(mesh(rbox(1.55, 0.45, 1.45, 0.18), hm, 0, 1.42, -0.02));
    head.add(mesh(rbox(1.55, 0.9, 0.35, 0.12), hm, 0, 1.0, -0.62));
    if (!spec.hat) head.add(mesh(rbox(1.5, 0.3, 0.3, 0.1), hm, 0, 1.28, 0.62));
  }
  if (spec.bun) {
    const hm = mat('#eceae4', { roughness: 0.95 });
    head.add(mesh(rbox(1.6, 0.55, 1.5, 0.25), hm, 0, 1.45, -0.05));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), hm);
    b.position.set(0, 1.95, -0.2); b.castShadow = true; head.add(b);
    head.add(mesh(rbox(0.3, 0.8, 1.2, 0.12), hm, -0.78, 0.95, -0.1));
    head.add(mesh(rbox(0.3, 0.8, 1.2, 0.12), hm, 0.78, 0.95, -0.1));
  }
  if (spec.hat === 'cap') {
    const cm = mat(spec.hatColor);
    head.add(mesh(rbox(1.6, 0.55, 1.5, 0.22), cm, 0, 1.55, -0.02));
    head.add(mesh(rbox(1.5, 0.1, 0.75, 0.05), cm, 0, 1.32, 0.95));
    if (spec.hatLogo) {
      const lm = mat(spec.hatLogo);
      head.add(mesh(rbox(0.42, 0.34, 0.05, 0.03), lm, 0, 1.6, 0.75));
    }
  }
  if (spec.hat === 'police') {
    const cm = mat('#1d2a4d');
    head.add(mesh(rbox(1.7, 0.5, 1.6, 0.12), cm, 0, 1.6, 0));
    head.add(mesh(rbox(1.7, 0.08, 0.6, 0.03), mat('#111'), 0, 1.36, 0.95));
    head.add(mesh(rbox(0.36, 0.3, 0.05, 0.03), mat('#f5c542', { metalness: 0.6, roughness: 0.3 }), 0, 1.65, 0.81));
  }
  body.add(head);

  root.userData = { body, head, face, faceMat, armL, armR, legL, legR, torso, spec };
  root.traverse(o => { if (o.isMesh && o !== face) o.castShadow = true; });
  return root;
}

export function setFace(ch, expr) {
  const u = ch.userData;
  u.faceMat.map = faceTexture(expr, u.spec.skin, { glasses: u.spec.glasses, blush: u.spec.blush });
}

/** Reset limb rotations then apply a pose. */
export function pose(ch, p = {}) {
  const u = ch.userData;
  for (const k of ['armL', 'armR', 'legL', 'legR', 'head', 'body']) u[k].rotation.set(0, 0, 0);
  u.body.position.y = 0;
  if (p.walk !== undefined) {
    const s = Math.sin(p.walk) * (p.amp ?? 0.6);
    u.armL.rotation.x = s; u.armR.rotation.x = -s;
    u.legL.rotation.x = -s; u.legR.rotation.x = s;
    u.body.position.y = Math.abs(Math.cos(p.walk)) * 0.12;
  }
  if (p.sit) {
    u.legL.rotation.x = u.legR.rotation.x = -1.45;
    u.body.position.y = -0.9;
  }
  if (p.ride !== undefined) {
    u.legL.rotation.x = -1.1 + Math.sin(p.ride) * 0.45;
    u.legR.rotation.x = -1.1 - Math.sin(p.ride) * 0.45;
    u.armL.rotation.x = u.armR.rotation.x = -1.2;
    u.body.position.y = -0.4;
  }
  for (const k of ['armL', 'armR', 'legL', 'legR']) {
    if (p[k]) u[k].rotation.set(...p[k]);
  }
  if (p.head) u.head.rotation.set(...p.head);
  if (p.bodyRot) u.body.rotation.set(...p.bodyRot);
}

// ---------- Props ----------
const brass = () => mat('#e7b53c', { metalness: 0.75, roughness: 0.28 });

export function makeHorn(scale = 1) {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.05, 2.6, 32, 1, true), brass());
  bell.material.side = THREE.DoubleSide;
  bell.rotation.z = -Math.PI / 2; bell.position.x = 1.3; bell.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 10, 36), brass());
  rim.rotation.y = Math.PI / 2; rim.position.x = 2.6;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), mat('#d8262f', { roughness: 0.45 }));
  bulb.scale.set(1.15, 0.9, 0.9); bulb.position.x = -0.35; bulb.castShadow = true;
  g.add(bell, rim, bulb);
  g.scale.setScalar(scale);
  g.userData.bulb = bulb;
  return g;
}

export function makeBike() {
  const g = new THREE.Group();
  const frameM = mat('#2a6fd6', { metalness: 0.3, roughness: 0.4 });
  const tireM = mat('#1a1a1a', { roughness: 0.9 });
  const wheel = (x) => {
    const w = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.16, 12, 36), tireM);
    t.castShadow = true;
    w.add(t);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), mat('#cfcfcf', { metalness: 0.8, roughness: 0.3 }));
      sp.rotation.z = (i / 6) * Math.PI; w.add(sp);
    }
    w.position.set(x, 1.3, 0);
    return w;
  };
  const wf = wheel(1.9), wb = wheel(-1.9);
  g.add(wf, wb);
  const bar = (x1, y1, x2, y2, r = 0.11) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), frameM);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
    m.castShadow = true;
    g.add(m);
  };
  bar(-1.9, 1.3, -0.2, 1.4); bar(-0.2, 1.4, 1.5, 2.8); bar(-0.6, 3.0, 1.5, 2.8);
  bar(-1.9, 1.3, -0.6, 3.0); bar(-0.2, 1.4, -0.6, 3.0); bar(1.9, 1.3, 1.5, 2.8);
  bar(1.5, 2.8, 1.4, 3.6);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.8, 10), mat('#333'));
  hb.rotation.x = Math.PI / 2; hb.position.set(1.4, 3.6, 0); g.add(hb);
  const seat = mesh(rbox(0.9, 0.22, 0.6, 0.1), mat('#222'), -0.6, 3.15, 0); g.add(seat);
  const horn = makeHorn(0.75);
  horn.position.set(1.65, 3.85, 0.75);
  g.add(horn);
  // basket for mail (hidden until reveal)
  const basket = mesh(rbox(1.2, 0.8, 1.2, 0.06), mat('#a97842'), 2.4, 3.1, 0);
  basket.visible = false;
  g.add(basket);
  g.userData = { wf, wb, horn, basket };
  return g;
}

export function spinWheels(bike, dist) {
  bike.userData.wf.rotation.z = -dist / 1.15;
  bike.userData.wb.rotation.z = -dist / 1.15;
}

export function makeCar(body = '#e9e9ee', police = false, open = false) {
  const g = new THREE.Group();
  const bm = mat(body, { roughness: 0.35, metalness: 0.2 });
  g.add(mesh(rbox(7, 1.6, 3.4, 0.35), bm, 0, 1.4, 0));
  const roofM = police ? mat('#1c1c22', { roughness: 0.35 }) : bm;
  if (!open) g.add(mesh(rbox(3.9, 0.28, 3.15, 0.12), roofM, -0.4, 3.6, 0));
  if (!open) for (const [x, z] of [[1.4, 1.45], [1.4, -1.45], [-2.2, 1.45], [-2.2, -1.45]]) g.add(mesh(rbox(0.22, 1.3, 0.2, 0.05), roofM, x, 2.95, z));
  const glass = new THREE.MeshStandardMaterial({ color: '#9fd0ef', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32 });
  const gl = open ? new THREE.Mesh(rbox(0.12, 0.9, 3.0, 0.04), glass) : new THREE.Mesh(rbox(3.5, 1.25, 3.0, 0.05), glass);
  gl.position.set(open ? 1.3 : -0.4, open ? 2.6 : 2.95, 0); g.add(gl);
  if (open) g.add(mesh(rbox(0.7, 1.6, 2.8, 0.2), mat('#7a3b2a'), -1.6, 2.4, 0));
  if (police) {
    g.add(mesh(rbox(7.02, 0.5, 3.42, 0.1), mat('#1c1c22'), 0, 1.5, 0));
    const red = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff0000', emissiveIntensity: 0 });
    const blue = new THREE.MeshStandardMaterial({ color: '#2a6bff', emissive: '#0040ff', emissiveIntensity: 0 });
    const lr = mesh(rbox(0.6, 0.35, 1.2, 0.1), red, -0.4, 3.75, -0.65);
    const lb = mesh(rbox(0.6, 0.35, 1.2, 0.1), blue, -0.4, 3.75, 0.65);
    g.add(lr, lb);
    g.userData.lights = [red, blue];
  }
  const tm = mat('#18181b', { roughness: 0.9 });
  for (const [x, z] of [[2.3, 1.6], [-2.3, 1.6], [2.3, -1.6], [-2.3, -1.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 24), tm);
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.75, z); w.castShadow = true; g.add(w);
  }
  const hl = new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#fff3c0', emissiveIntensity: 0.6 });
  g.add(mesh(rbox(0.1, 0.4, 0.7, 0.05), hl, 3.5, 1.6, 1.1), mesh(rbox(0.1, 0.4, 0.7, 0.05), hl, 3.5, 1.6, -1.1));
  return g;
}

export function makeLetter() {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.3, 0.85, 0.05, 0.02), mat('#fbf7ec'), 0, 0, 0));
  g.add(mesh(rbox(0.25, 0.3, 0.06, 0.01), mat('#d8262f'), 0.4, 0.18, 0.01));
  return g;
}

export function makeMailbag() {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.4, 1.2, 0.6, 0.15), mat('#8a5a2b'), 0, 0, 0));
  g.add(mesh(rbox(1.42, 0.45, 0.64, 0.1), mat('#6e4520'), 0, 0.42, 0.02));
  const strap = mesh(rbox(0.25, 2.5, 0.08, 0.03), mat('#6e4520'), 1.05, 0.95, -0.02);
  strap.rotation.z = -1.13;
  g.add(strap);
  return g;
}
