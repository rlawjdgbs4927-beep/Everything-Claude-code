// Shared helpers for the shot lists.
import * as THREE from 'three';
import { pose, setFace, spinWheels } from './chars.js';

export const ease = x => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { pose, setFace };

export function makeKit(tl, A) {
  const L = i => tl.lines[i - 1];
  const W = (i, j) => tl.lines[i - 1].words[j].t;
  const E = i => tl.lines[i - 1].end;
  const { camera, bob, bike, light } = A;

  const cam = (p, look, fov = 42, roll = 0) => {
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.copy(p);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(look);
    light.focus(look);
  };

  // Bob on his bike; dir is the bike heading (0 = +x).
  const ride = (x, z, dir, lt, speed = 8, rider = bob) => {
    bike.visible = true; rider.visible = true;
    bike.position.set(x, 0, z); bike.rotation.y = dir;
    spinWheels(bike, lt * speed);
    const off = V(-0.75, 0, 0).applyAxisAngle(V(0, 1, 0), dir);
    rider.position.set(x + off.x, 2.44, z + off.z);
    rider.rotation.set(0, dir + Math.PI / 2, 0);
    pose(rider, { ride: lt * speed * 0.9 });
  };
  const parkBike = (x, z, dir) => {
    bike.visible = true; bike.position.set(x, 0, z); bike.rotation.y = dir; spinWheels(bike, 0);
  };
  const seat = (ch, car, dx = -0.5, dz = 0.7) => {
    ch.visible = true;
    ch.scale.setScalar(0.5);
    ch.position.set(car.position.x + dx, 1.25, car.position.z + dz);
    ch.rotation.set(0, Math.PI / 2, 0);
    pose(ch, { sit: true, armL: [-1.1, 0, 0], armR: [-1.1, 0, 0] });
  };
  const place = (ch, x, y, z, ry = 0) => {
    ch.visible = true; ch.position.set(x, y, z); ch.rotation.set(0, ry, 0);
  };
  const squeeze = (horn, on, amt = 1) => {
    const s = on ? amt : 0;
    horn.userData.bulb.scale.set(1.15 - s * 0.5, 0.9 + s * 0.25, 0.9 + s * 0.25);
  };
  const honkText = (fx, lt, opts = {}) => {
    const pop = Math.min(1, lt / 0.12);
    fx.push({ text: opts.text || 'HONK!', x: 0.5, y: opts.y ?? 0.26, size: (opts.size || 250) * (0.6 + pop * 0.4) * (1 + Math.sin(lt * 40) * 0.03), rot: opts.rot ?? -0.12, color: opts.color || '#ffd23c', comic: true });
  };
  return { L, W, E, cam, ride, parkBike, seat, place, squeeze, honkText };
}
