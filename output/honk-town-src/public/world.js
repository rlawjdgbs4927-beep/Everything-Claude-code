// Town, signs, bedroom interior, sky and lighting.
import * as THREE from 'three';
import { rbox, mat, mesh } from './chars.js';

export const BEDROOM = new THREE.Vector3(400, 0, 0);

function prism(w, h, d, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.8 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

function windowBox(w, h, lit = false) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w + 0.35, h + 0.35, 0.2, 0.05), mat('#ffffff'), 0, 0, 0));
  g.add(mesh(rbox(w, h, 0.25, 0.03), lit ? mat('#ffe9a3', { emissive: '#ffd35c', emissiveIntensity: 0.5 }) : mat('#9fc7e6', { roughness: 0.15, metalness: 0.3 }), 0, 0, 0.02));
  g.add(mesh(rbox(0.12, h, 0.3, 0.02), mat('#ffffff'), 0, 0, 0.05));
  g.add(mesh(rbox(w, 0.12, 0.3, 0.02), mat('#ffffff'), 0, 0, 0.05));
  g.add(mesh(rbox(0.45, h + 0.2, 0.15, 0.03), mat('#2b2b30'), -w / 2 - 0.45, 0, 0));
  g.add(mesh(rbox(0.45, h + 0.2, 0.15, 0.03), mat('#2b2b30'), w / 2 + 0.45, 0, 0));
  return g;
}

export function makeHouse(color, roof = '#5b4a45', opts = {}) {
  const g = new THREE.Group();
  const W = 11, D = 9, H = 8;
  g.add(mesh(rbox(W, H, D, 0.05), mat(color, { roughness: 0.85 }), 0, H / 2, 0));
  // siding lines
  for (let y = 0.8; y < H; y += 0.8) g.add(mesh(rbox(W + 0.04, 0.06, D + 0.04, 0.01), mat(new THREE.Color(color).multiplyScalar(0.85)), 0, y, 0));
  const r = prism(W + 1.2, 4.2, D + 1.2, roof);
  r.position.y = H; g.add(r);
  const gable = prism(W - 0.4, 3.8, D - 0.2, color); gable.position.y = H; g.add(gable);
  g.add(mesh(rbox(W + 0.3, 0.35, D + 0.3, 0.05), mat('#ffffff'), 0, H, 0));
  // door + porch
  g.add(mesh(rbox(1.8, 3.2, 0.3, 0.05), mat(opts.door || '#3d2b22'), 0, 1.9, D / 2 + 0.05));
  g.add(mesh(rbox(0.18, 0.18, 0.2, 0.05), mat('#f5c542', { metalness: 0.7 }), 0.6, 1.8, D / 2 + 0.25));
  g.add(mesh(rbox(5, 0.4, 2.4, 0.05), mat('#c9c3b8'), 0, 0.2, D / 2 + 1.2));
  g.add(mesh(rbox(5.4, 0.25, 2.8, 0.05), mat('#ffffff'), 0, 4.0, D / 2 + 1.3));
  for (const x of [-2.4, 2.4]) g.add(mesh(rbox(0.3, 3.6, 0.3, 0.05), mat('#ffffff'), x, 2.2, D / 2 + 2.3));
  // windows
  const lit = !!opts.lit;
  for (const [x, y] of [[-3.4, 2.6], [3.4, 2.6], [-3.4, 6.0], [3.4, 6.0], [0, 6.0]]) {
    const w = windowBox(1.8, 2.0, lit); w.position.set(x, y, D / 2 + 0.05); g.add(w);
  }
  const round = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), mat('#9fc7e6', { roughness: 0.15 }));
  round.position.set(0, H + 1.6, D / 2 + 0.1); g.add(round);
  g.userData.size = { W, D, H };
  return g;
}

export function makeTree(s = 1) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.6, 3, 0.6, 0.1), mat('#7a5232'), 0, 1.5, 0));
  const leaf = mat('#58b04a', { roughness: 0.9, flatShading: true });
  for (const [x, y, z, r] of [[0, 4.2, 0, 2.0], [0.9, 3.6, 0.4, 1.4], [-0.9, 3.7, -0.3, 1.5], [0.2, 5.2, 0.2, 1.3]]) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf);
    b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b);
  }
  g.scale.setScalar(s);
  return g;
}

function bush(x, z, s = 1) {
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 1), mat('#4f9f43', { flatShading: true }));
  b.position.set(x, 0.6 * s, z); b.castShadow = b.receiveShadow = true;
  return b;
}

export function textTexture(draw, w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function makeNoHonkSign() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.25, 7, 0.25, 0.05), mat('#8d9299', { metalness: 0.6, roughness: 0.4 }), 0, 3.5, 0));
  const tex = textTexture((ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d32027'; ctx.lineWidth = 26; ctx.strokeRect(13, 13, w - 26, h - 26);
    // horn icon
    ctx.save(); ctx.translate(w / 2, 175);
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.moveTo(-70, -22); ctx.lineTo(40, -60); ctx.lineTo(40, 60); ctx.lineTo(-70, 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-92, 0, 34, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d32027'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(-20, 0, 115, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-101, -81); ctx.lineTo(61, 81); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#d32027'; ctx.font = '900 92px Lilita One, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NO', w / 2, 380); ctx.fillText('HONKING', w / 2, 470);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 0.15), [mat('#ddd'), mat('#ddd'), mat('#ddd'), mat('#ddd'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), mat('#ccc')]);
  board.position.set(0, 6.2, 0.2); board.castShadow = true;
  g.add(board);
  return g;
}

export function makeMailbox() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.3, 3, 0.3, 0.05), mat('#5b4636'), 0, 1.5, 0));
  g.add(mesh(rbox(1.0, 0.9, 1.8, 0.4), mat('#2856b8', { roughness: 0.4, metalness: 0.3 }), 0, 3.3, 0));
  const flag = mesh(rbox(0.08, 0.8, 0.35, 0.02), mat('#e02b2b'), 0.55, 3.7, -0.4);
  g.add(flag);
  g.userData.flag = flag;
  return g;
}

function cloud(x, y, z, s) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 });
  for (const [dx, dy, r] of [[0, 0, 3], [3, -0.5, 2.3], [-3, -0.6, 2.2], [1.2, 1.4, 2.2]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
    b.position.set(dx, dy, 0); g.add(b);
  }
  g.position.set(x, y, z); g.scale.setScalar(s);
  return g;
}

export function buildTown(scene) {
  const town = new THREE.Group();
  const stud = textTexture((ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w * 0.45, h * 0.45, 2, w / 2, h / 2, w * 0.32);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#f1f1f1'); g.addColorStop(1, '#d4d4d4');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2; ctx.stroke();
  }, 64, 64);
  stud.wrapS = stud.wrapT = THREE.RepeatWrapping;
  stud.repeat.set(300, 300);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat('#6cc35a', { roughness: 0.85, map: stud }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; town.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 9), mat('#3d4148', { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; town.add(road);
  for (let x = -300; x < 300; x += 6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.3), mat('#f4f4f4'));
    dash.rotation.x = -Math.PI / 2; dash.position.set(x, 0.03, 0); dash.receiveShadow = true; town.add(dash);
  }
  for (const z of [-6.5, 6.5]) {
    const sw = mesh(new THREE.BoxGeometry(600, 0.3, 4), mat('#d3d4d6', { roughness: 0.9 }), 0, 0.15, z);
    town.add(sw);
    town.add(mesh(new THREE.BoxGeometry(600, 0.32, 0.25), mat('#b9babd'), 0, 0.16, z + Math.sign(z) * -2.1));
  }
  const colors = ['#e8879b', '#d9534f', '#f2cf63', '#6f93d6', '#8fd1b5', '#f0a35e', '#b98be0'];
  let i = 0;
  const houses = [];
  for (let x = -96; x <= 96; x += 16) {
    for (const side of [-1, 1]) {
      const c = (x === 0 && side === -1) ? '#ee8fa6' : colors[(i++) % colors.length];
      const h = makeHouse(c);
      h.position.set(x, 0, side * 18);
      if (side === 1) h.rotation.y = Math.PI;
      town.add(h);
      houses.push(h);
      // front walk + bushes
      town.add(mesh(new THREE.BoxGeometry(2, 0.1, 5), mat('#cfc9bf'), x, 0.05, side * 11));
      town.add(bush(x - 4, side * 12.2), bush(x + 4, side * 12.2, 1.1));
      if ((x / 16) % 2 === 0) { const t = makeTree(1.1); t.position.set(x + 8, 0, side * 13); town.add(t); }
      // fence
      for (let fx = x - 7.5; fx <= x + 7.5; fx += 1) {
        if (Math.abs(fx - x) < 1.5) continue;
        town.add(mesh(rbox(0.18, 1.2, 0.18, 0.04), mat('#ffffff'), fx, 0.6, side * 9));
      }
      town.add(mesh(new THREE.BoxGeometry(5.6, 0.15, 0.12), mat('#ffffff'), x - 4.5, 0.95, side * 9));
      town.add(mesh(new THREE.BoxGeometry(5.6, 0.15, 0.12), mat('#ffffff'), x + 4.5, 0.95, side * 9));
    }
  }
  // street lamps
  for (let x = -88; x <= 88; x += 24) {
    for (const side of [-1, 1]) {
      const p = mesh(rbox(0.25, 7.5, 0.25, 0.05), mat('#2c2f36', { metalness: 0.5 }), x, 3.75, side * 8);
      town.add(p);
      town.add(mesh(rbox(0.7, 0.5, 0.7, 0.1), mat('#fff3c4', { emissive: '#ffe39a', emissiveIntensity: 0.4 }), x, 7.6, side * 8));
    }
  }
  for (const [x, y, z, s] of [[-40, 45, -120, 1.6], [10, 55, -140, 2], [60, 48, -110, 1.4], [-80, 60, -150, 2.2], [30, 40, 120, 1.5], [-20, 50, 140, 2]]) {
    town.add(cloud(x, y, z, s));
  }
  scene.add(town);
  return { town, houses };
}

export function buildBedroom(scene) {
  const g = new THREE.Group();
  g.position.copy(BEDROOM);
  const wallM = mat('#f3b8c6', { roughness: 0.95 });
  g.add(mesh(new THREE.BoxGeometry(20, 0.2, 20), mat('#b07a4f', { roughness: 0.8 }), 0, 0, 0));
  for (let x = -9; x <= 9; x += 1.5) g.add(mesh(new THREE.BoxGeometry(0.05, 0.22, 20), mat('#94643e'), x, 0.01, 0));
  g.add(mesh(new THREE.BoxGeometry(20, 12, 0.3), wallM, 0, 6, -6));
  g.add(mesh(new THREE.BoxGeometry(0.3, 12, 20), wallM, -7, 6, 0));
  // window on back wall
  const w = new THREE.Group();
  w.add(mesh(rbox(4.4, 3.4, 0.3, 0.05), mat('#ffffff'), 0, 0, 0));
  w.add(mesh(rbox(4, 3, 0.35, 0.02), mat('#bfe3ff', { emissive: '#bfe3ff', emissiveIntensity: 0.6 }), 0, 0, 0.02));
  w.add(mesh(rbox(0.15, 3, 0.4, 0.02), mat('#ffffff'), 0, 0, 0.04));
  w.position.set(3.5, 6.5, -5.8); g.add(w);
  // picture frame
  g.add(mesh(rbox(2.4, 1.8, 0.15, 0.03), mat('#c9a14a', { metalness: 0.5 }), -3.0, 7.2, -5.8));
  g.add(mesh(rbox(2.0, 1.4, 0.18, 0.02), mat('#7fb3d5'), -3.0, 7.2, -5.78));
  // bed (head at back wall)
  const bed = new THREE.Group();
  bed.add(mesh(rbox(5.4, 1.2, 9, 0.15), mat('#8b5a3c'), 0, 0.9, 0));
  bed.add(mesh(rbox(5.6, 3.6, 0.5, 0.15), mat('#8b5a3c'), 0, 2.0, -4.6));
  bed.add(mesh(rbox(5.0, 0.8, 8.4, 0.3), mat('#ffffff'), 0, 1.8, 0));
  bed.add(mesh(rbox(3.4, 0.7, 1.6, 0.35), mat('#ffffff'), 0, 2.45, -3.3));
  const blanket = mesh(rbox(5.3, 0.7, 5.8, 0.3), mat('#c84d6b', { roughness: 0.95 }), 0, 3.0, 1.2);
  bed.add(blanket);
  bed.position.set(0, 0, -1);
  g.add(bed);
  g.add(mesh(rbox(1.8, 2, 1.8, 0.1), mat('#a8714c'), -4.3, 1, -4.2));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 0.9, 20), mat('#fff1c9', { emissive: '#ffd98a', emissiveIntensity: 0.6 }));
  lamp.position.set(-4.3, 2.9, -4.2); g.add(lamp);
  g.add(mesh(rbox(0.15, 0.9, 0.15, 0.03), mat('#555'), -4.3, 2.3, -4.2));
  scene.add(g);
  return { group: g, blanket, bed };
}

export function setupLights(scene) {
  const hemi = new THREE.HemisphereLight('#cfe8ff', '#6b8f4e', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d8', 2.6);
  sun.position.set(40, 70, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  return { hemi, sun };
}

export function skyTexture(top, bottom) {
  return textTexture((ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  }, 4, 256);
}

export const STATION = new THREE.Vector3(128, 0, -20);

export function makePoliceStation() {
  const g = new THREE.Group();
  g.position.copy(STATION);
  const wall = mat('#d9dde4', { roughness: 0.8 });
  g.add(mesh(rbox(22, 9, 11, 0.05), wall, 0, 4.5, 0));
  g.add(mesh(rbox(22.6, 0.8, 11.6, 0.05), mat('#2c3e73'), 0, 9.2, 0));
  g.add(mesh(rbox(23, 0.5, 12, 0.05), mat('#ffffff'), 0, 0.25, 0));
  const sign = textTexture((ctx, w, h) => {
    ctx.fillStyle = '#1f3a8a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.font = '170px Lilita One, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', w / 2, h / 2 + 8);
  }, 1024, 256);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshStandardMaterial({ map: sign, emissive: '#1f3a8a', emissiveIntensity: 0.2 }));
  board.position.set(0, 7.4, 5.56); g.add(board);
  const glass = mat('#9fc7e6', { roughness: 0.1, metalness: 0.4 });
  g.add(mesh(rbox(4.4, 4.6, 0.3, 0.05), mat('#2c3e73'), 0, 2.6, 5.5));
  g.add(mesh(rbox(1.9, 4.0, 0.35, 0.03), glass, -1.0, 2.5, 5.55), mesh(rbox(1.9, 4.0, 0.35, 0.03), glass, 1.0, 2.5, 5.55));
  for (const x of [-7.5, -4.5, 4.5, 7.5]) {
    g.add(mesh(rbox(2.2, 2.6, 0.3, 0.05), mat('#ffffff'), x, 4.2, 5.5));
    g.add(mesh(rbox(1.9, 2.3, 0.35, 0.03), glass, x, 4.2, 5.55));
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshStandardMaterial({ color: '#3d7bff', emissive: '#2f6bff', emissiveIntensity: 1.2 }));
  lamp.position.set(-3.0, 5.4, 5.8); g.add(lamp);
  g.add(mesh(rbox(0.2, 12, 0.2, 0.05), mat('#cfd3da', { metalness: 0.7 }), 9.5, 6, 7.5));
  const flag = textTexture((ctx, w, h) => {
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#d23b3b'; ctx.fillRect(0, (i * h) / 7, w, h / 7 + 1); }
    ctx.fillStyle = '#2c3e8f'; ctx.fillRect(0, 0, w * 0.45, h * 0.55);
  }, 128, 80);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide }));
  f.position.set(11.0, 11.0, 7.5); g.add(f);
  return g;
}

export const JAIL = new THREE.Vector3(-400, 0, 0);

export function buildJail(scene) {
  const g = new THREE.Group();
  g.position.copy(JAIL);
  const wall = mat('#9aa0a8', { roughness: 0.95 });
  g.add(mesh(new THREE.BoxGeometry(20, 0.2, 16), mat('#6f747b'), 0, 0, 0));
  g.add(mesh(new THREE.BoxGeometry(16, 12, 0.4), wall, 0, 6, -5));
  g.add(mesh(new THREE.BoxGeometry(0.4, 12, 9), wall, -7.5, 6, -0.5));
  g.add(mesh(new THREE.BoxGeometry(0.4, 12, 9), wall, 7.5, 6, -0.5));
  for (let y = 1; y < 12; y += 1.2) g.add(mesh(new THREE.BoxGeometry(16, 0.06, 0.42), mat('#8a9098'), 0, y, -4.98));
  g.add(mesh(rbox(10, 0.6, 2.2, 0.1), mat('#7a5232'), 0, 2.3, -3.6));
  for (const x of [-4.5, 4.5]) g.add(mesh(rbox(0.5, 2.0, 1.8, 0.05), mat('#5b3b22'), x, 1.0, -3.6));
  // barred window
  g.add(mesh(rbox(3, 2.2, 0.3, 0.05), mat('#cfe8ff', { emissive: '#cfe8ff', emissiveIntensity: 0.8 }), 3.5, 8.5, -4.8));
  for (let x = 2.4; x <= 4.6; x += 0.55) g.add(mesh(rbox(0.12, 2.2, 0.4, 0.05), mat('#333'), x, 8.5, -4.7));
  // bars across the front
  const barM = mat('#3d4148', { metalness: 0.7, roughness: 0.35 });
  // the bar wall is one group pivoting on its bottom edge so it can fall over
  const bars = new THREE.Group();
  bars.position.set(0, 0, 4);
  for (let x = -7.2; x <= 7.2; x += 0.9) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 12, 10), barM);
    b.position.set(x, 6, 0); b.castShadow = true; bars.add(b);
  }
  for (const y of [0.4, 6, 11.6]) bars.add(mesh(rbox(15, 0.3, 0.3, 0.05), barM, 0, y, 0));
  g.add(bars);
  g.userData.bars = bars;
  const bulb = new THREE.PointLight('#ffe9b0', 40, 30, 1.5);
  bulb.position.set(0, 10, 0); g.add(bulb);
  scene.add(g);
  return g;
}
