// Face textures drawn on a 2D canvas, cached per expression.
import * as THREE from 'three';

const cache = new Map();
const S = 256;

function eye(ctx, x, y, r = 15) {
  ctx.fillStyle = '#1b1b1f';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.45, r * 0.32, 0, Math.PI * 2); ctx.fill();
}

function bigEye(ctx, x, y) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(x, y, 26, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  eye(ctx, x, y + 2, 11);
}

function lidEye(ctx, x, y) { // half-closed, deadpan
  eye(ctx, x, y + 4, 15);
  ctx.fillStyle = ctx.skin;
  ctx.fillRect(x - 22, y - 30, 44, 30);
  ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.stroke();
}

function arcEye(ctx, x, y, up) {
  ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  if (up) ctx.arc(x, y + 8, 16, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(x, y - 6, 16, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function brow(ctx, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#2a1d14';
  ctx.beginPath(); ctx.roundRect(-22, -5, 44, 10, 5); ctx.fill();
  ctx.restore();
}

function line(ctx, pts, w = 7) {
  ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
}

function mouthOpen(ctx, x, y, w, h) {
  ctx.fillStyle = '#5a1620';
  ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0626f';
  ctx.beginPath(); ctx.ellipse(x, y + h * 0.45, w * 0.6, h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
}

const DRAW = {
  neutral(ctx) { eye(ctx, 92, 118); eye(ctx, 164, 118); line(ctx, [110, 178, 146, 178]); },
  smug(ctx) {
    lidEye(ctx, 92, 120); lidEye(ctx, 164, 120);
    brow(ctx, 92, 86, -0.05); brow(ctx, 166, 80, -0.25);
    ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(104, 176); ctx.quadraticCurveTo(140, 192, 162, 166); ctx.stroke();
  },
  sleep(ctx) {
    arcEye(ctx, 92, 120, false); arcEye(ctx, 164, 120, false);
    ctx.fillStyle = '#5a1620'; ctx.beginPath(); ctx.ellipse(128, 180, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  },
  shock(ctx) {
    bigEye(ctx, 90, 112); bigEye(ctx, 166, 112);
    brow(ctx, 90, 66, 0.12); brow(ctx, 166, 66, -0.12);
    mouthOpen(ctx, 128, 186, 22, 26);
  },
  happy(ctx) {
    arcEye(ctx, 92, 118, true); arcEye(ctx, 164, 118, true);
    ctx.fillStyle = '#5a1620';
    ctx.beginPath(); ctx.moveTo(96, 164); ctx.quadraticCurveTo(128, 220, 160, 164); ctx.closePath(); ctx.fill();
  },
  calm(ctx) {
    arcEye(ctx, 92, 118, true); arcEye(ctx, 164, 118, true);
    ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(112, 172); ctx.quadraticCurveTo(128, 182, 144, 172); ctx.stroke();
  },
  angry(ctx) {
    eye(ctx, 92, 122); eye(ctx, 164, 122);
    brow(ctx, 94, 92, 0.38); brow(ctx, 162, 92, -0.38);
    line(ctx, [106, 184, 128, 174, 150, 184]);
  },
  confused(ctx) {
    eye(ctx, 92, 120, 13); eye(ctx, 164, 116, 17);
    brow(ctx, 92, 92, 0.1); brow(ctx, 166, 76, -0.2);
    line(ctx, [104, 180, 116, 174, 128, 182, 140, 174, 152, 180], 6);
  },
  deadpan(ctx) {
    lidEye(ctx, 92, 120); lidEye(ctx, 164, 120);
    line(ctx, [108, 180, 148, 180]);
  },
  determined(ctx) {
    eye(ctx, 92, 122); eye(ctx, 164, 122);
    brow(ctx, 94, 94, 0.22); brow(ctx, 162, 94, -0.22);
    ctx.strokeStyle = '#1b1b1f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(104, 172); ctx.quadraticCurveTo(136, 190, 160, 168); ctx.stroke();
  },
};

function glasses(ctx) {
  ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(90, 118, 28, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(166, 118, 28, 0, Math.PI * 2); ctx.stroke();
  line(ctx, [118, 116, 138, 116], 5);
}

export function faceTexture(expr, skin, opts = {}) {
  const key = `${expr}|${skin}|${opts.glasses ? 1 : 0}|${opts.blush ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.skin = skin;
  if (opts.blush) {
    ctx.fillStyle = 'rgba(240,120,120,0.35)';
    ctx.beginPath(); ctx.ellipse(62, 158, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(194, 158, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  (DRAW[expr] || DRAW.neutral)(ctx);
  if (opts.glasses) glasses(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
