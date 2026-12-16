// Shot list: each shot positions actors + camera for a local time.
import * as THREE from 'three';
import { pose, setFace, spinWheels } from './chars.js';
import { BEDROOM } from './world.js';

const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(tl, A) {
  const L = i => tl.lines[i - 1];
  const W = (i, j) => tl.lines[i - 1].words[j].t;
  const { camera, bob, grandma, cop, driver, driver2, npcs, bike, car1, car2, police, sign, mailbox, letters, mailbag, bedroom, light, fx } = A;

  const cam = (p, look, fov = 42, roll = 0) => {
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.copy(p);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(look);
    light.focus(look);
  };
  const ride = (x, z, dir, lt, speed = 8) => {
    bike.visible = true; bob.visible = true;
    bike.position.set(x, 0, z); bike.rotation.y = dir;
    spinWheels(bike, lt * speed);
    const off = V(-0.75, 0, 0).applyAxisAngle(V(0, 1, 0), dir);
    bob.position.set(x + off.x, 2.44, z + off.z);
    bob.rotation.set(0, dir + Math.PI / 2, 0);
    pose(bob, { ride: lt * speed * 0.9 });
  };
  const seat = (ch, car, dx = -0.5, dz = 0.7) => {
    ch.visible = true;
    ch.scale.setScalar(0.5);
    ch.position.set(car.position.x + dx, 1.25, car.position.z + dz);
    ch.rotation.set(0, Math.PI / 2, 0);
    pose(ch, { sit: true, armL: [-1.1, 0, 0], armR: [-1.1, 0, 0] });
  };

  const shots = [
    { // aerial establishing
      to: W(1, 3) - 0.05, sky: 'day', run(lt, d) {
        const k = ease(lt / d);
        car1.visible = car2.visible = true;
        car1.position.set(-30 + lt * 7, 0, -2.2); car2.position.set(18 - lt * 6, 0, 2.2); car2.rotation.y = Math.PI;
        seat(driver, car1);
        for (const [i, n] of npcs.entries()) { n.visible = true; n.position.set(-14 + i * 9, 0.3, 7 - (i % 2) * 14); n.rotation.y = i % 2 ? 0 : Math.PI; pose(n, { walk: lt * 6 + i, amp: 0.5 }); n.position.x += lt * 1.2; }
        cam(V(lerp(-38, -18, k), lerp(52, 30, k), lerp(55, 34, k)), V(0, 3, -6), 46);
      },
    },
    { // sign
      to: L(2).start - 0.12, sky: 'day', run(lt, d) {
        sign.visible = true;
        const k = ease(lt / d);
        cam(V(lerp(-2.2, -3.5, k), lerp(5.4, 6.0, k), lerp(1.2, -1.0, k)), V(-5, 6.2, -6.6), 40, 0.04);
      },
    },
    { // cars driving silently
      to: W(2, 3) - 0.05, sky: 'day', run(lt) {
        car1.visible = car2.visible = true;
        car1.position.set(-22 + lt * 9, 0, -2.2); car1.rotation.y = 0;
        car2.position.set(-36 + lt * 9, 0, -2.2); car2.rotation.y = 0;
        seat(driver, car1); seat(driver2, car2);
        setFace(driver, 'calm'); setFace(driver2, 'calm');
        cam(V(6, 1.4, 7.5), V(-12, 2.6, -2), 38);
      },
    },
    { // driver close-up
      to: L(3).start - 0.1, sky: 'day', run(lt) {
        car1.visible = true;
        car1.position.set(lt * 6, 0, -2.2); car1.rotation.y = 0;
        seat(driver, car1); setFace(driver, 'calm');
        driver.userData.head.rotation.y = 0.5;
        const p = car1.position;
        cam(V(p.x + 6.0, 4.6, p.z + 4.2), V(p.x - 0.5, 3.3, p.z + 0.7), 34);
      },
    },
    { // neighbours, calm
      to: W(3, 1) - 0.05, sky: 'day', run(lt) {
        for (const [i, n] of npcs.entries()) {
          n.visible = true; n.scale.setScalar(1);
          n.position.set(-3.6 + i * 3.6, 0.3, 7); n.rotation.set(0, Math.PI, 0);
          pose(n, { armL: [0, 0, -0.08], armR: [0, 0, 0.08], head: [0, Math.sin(lt * 2 + i) * 0.1, 0] });
          setFace(n, 'calm');
        }
        cam(V(-1 + lt * 1.2, 4.2, -6.5), V(lt * 1.2, 4.0, 7), 54);
      },
    },
    { // Bob hero shot
      to: L(4).start - 0.1, sky: 'day', run(lt, d) {
        bob.visible = true; bob.position.set(0, 0.3, 6.6); bob.rotation.set(0, Math.PI, 0);
        pose(bob, { armL: [0, 0, -0.45], armR: [0, 0, 0.45], head: [0.08, 0, 0.06] });
        setFace(bob, 'smug');
        const k = ease(lt / d);
        cam(V(0.8, lerp(1.6, 2.2, k), lerp(-1.5, 0.4, k)), V(0, 4.9, 6.6), 40, -0.06);
      },
    },
    { // bike with giant horn
      to: L(5).start - 0.1, sky: 'day', run(lt, d) {
        bike.visible = true; bike.position.set(0, 0, 3); bike.rotation.y = 0; spinWheels(bike, 0);
        bob.visible = true; bob.position.set(-0.4, 0, 6.4); bob.rotation.set(0, Math.PI * 1.08, 0);
        const sq = Math.max(0, 1 - Math.abs(lt - (W(4, 4) - L(4).start)) * 4);
        bike.userData.horn.userData.bulb.scale.set(1.15 - sq * 0.4, 0.9 + sq * 0.2, 0.9 + sq * 0.2);
        pose(bob, { armR: [-1.0, 0, 0.3], armL: [0, 0, -0.1] });
        setFace(bob, sq > 0.2 ? 'happy' : 'smug');
        const a = lerp(0.5, 1.05, ease(lt / d));
        const c = V(1.2, 3.6, 3);
        cam(V(c.x + Math.sin(a) * 13, 5.2, c.z - Math.cos(a) * 13), V(0.6, 4.2, 4.5), 50);
        if (sq > 0.05) fx.push({ text: 'honk', x: 0.68, y: 0.38, size: 90 + sq * 40, rot: -0.15, color: '#ffd23c' });
      },
    },
    { // riding through town
      to: W(5, 5) - 0.05, sky: 'morning', run(lt) {
        const x = -16 + lt * 7;
        ride(x, 1.8, 0, lt);
        setFace(bob, 'determined');
        cam(V(x + 11, 4.4, -3.2), V(x, 4.4, 1.8), 50);
      },
    },
    { // grandma asleep
      to: L(6).start - 0.05, sky: 'room', run(lt) {
        grandma.visible = true;
        grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
        grandma.rotation.set(-Math.PI / 2, 0, 0);
        pose(grandma, { armL: [0, 0, -0.2], armR: [0, 0, 0.2] });
        setFace(grandma, 'sleep');
        const h = BEDROOM.clone().add(V(0, 3.4, -4.1));
        cam(V(h.x + 3.6 - lt * 0.3, h.y + 8.5 - lt * 0.5, h.z + 4.0), h.clone().add(V(0, 0, 1.2)), 46, 0.35);
        fx.push({ text: 'z', x: 0.62, y: 0.36 - (lt % 1) * 0.06, size: 70, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
        fx.push({ text: 'Z', x: 0.7, y: 0.28 - ((lt + 0.5) % 1) * 0.06, size: 96, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
      },
    },
    { // HONK!
      to: L(7).start - 0.1, sky: 'morning', shake: 0.35, run(lt) {
        ride(0, 1.8, 0, 0);
        const sq = lt < 0.5 ? 1 : 0;
        bike.userData.horn.userData.bulb.scale.set(1.15 - sq * 0.5, 0.9 + sq * 0.25, 0.9 + sq * 0.25);
        pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] });
        setFace(bob, 'happy');
        cam(V(9.5, 6.6, 7.0), V(0.3, 5.6, 1.4), 48);
        const pop = Math.min(1, lt / 0.12);
        fx.push({ text: 'HONK!', x: 0.5, y: 0.27, size: 250 * (0.6 + pop * 0.4) * (1 + Math.sin(lt * 40) * 0.03), rot: -0.12, color: '#ffd23c', comic: true });
      },
    },
    { // grandma launches from the house
      to: W(7, 3) - 0.05, sky: 'morning', shake: 0.15, run(lt) {
        grandma.visible = true; grandma.rotation.set(0, 0, lt * 6);
        grandma.position.set(Math.sin(lt * 3) * 0.5, 9 + lt * 26, -18);
        pose(grandma, { armL: [0, 0, -2.6], armR: [0, 0, 2.6], legL: [0.4, 0, 0], legR: [-0.4, 0, 0] });
        setFace(grandma, 'shock');
        cam(V(4, 3.0, 2), V(0, 12 + lt * 9, -18), 44);
        fx.push({ text: 'WHOOSH', x: 0.36, y: 0.42, size: 120, rot: -0.3, color: '#ffffff', comic: true, alpha: Math.max(0, 1 - lt * 1.5) });
      },
    },
    { // grandma flying in the sky
      to: L(8).start - 0.1, sky: 'day', speed: true, run(lt) {
        grandma.visible = true;
        const y = 60 + lt * 8;
        grandma.position.set(0, y, -30); grandma.rotation.set(0.2, lt * 1.2, Math.sin(lt * 5) * 0.3);
        pose(grandma, { armL: [0, 0, -2.7 + Math.sin(lt * 18) * 0.3], armR: [0, 0, 2.7 - Math.sin(lt * 18) * 0.3], legL: [0.5, 0, 0], legR: [-0.5, 0, 0] });
        setFace(grandma, 'shock');
        cam(V(1, y + 2.6, -18.5), V(0, y + 4.2, -30), 40);
      },
    },
    { // police chase
      to: L(9).start - 0.1, sky: 'day', run(lt) {
        const x = -10 + lt * 10;
        ride(x, -1.2, 0, lt, 10);
        setFace(bob, 'happy');
        police.visible = true; police.position.set(x - 11 + Math.sin(lt * 2) * 0.6, 0, -1.6); police.rotation.y = 0;
        seat(cop, police); setFace(cop, 'angry');
        const on = Math.floor(lt * 8) % 2;
        police.userData.lights[0].emissiveIntensity = on ? 3 : 0.1;
        police.userData.lights[1].emissiveIntensity = on ? 0.1 : 3;
        cam(V(x + 14, 3.0, -7.0), V(x - 4, 4.0, -1.3), 48);
      },
    },
    { // cop confused, bob zips past
      to: L(10).start - 0.1, sky: 'day', run(lt, d) {
        cop.visible = true; cop.scale.setScalar(1); cop.position.set(0, 0, -1); cop.rotation.set(0, 0, 0);
        pose(cop, { head: [0, Math.sin(lt * 5) * 0.6, 0], armL: [0, 0, -0.3], armR: [-0.4, 0, 0.6] });
        setFace(cop, 'confused');
        police.visible = true; police.position.set(-9, 0, 2.5); police.rotation.y = -0.3;
        police.userData.lights[0].emissiveIntensity = 0.1; police.userData.lights[1].emissiveIntensity = 0.1;
        const bx = -30 + Math.max(0, lt - d * 0.45) * 60;
        ride(bx, -6.5, 0, lt, 14);
        setFace(bob, 'happy');
        cam(V(0.5, 4.8, 9.5), V(0, 4.4, -1), 46);
        fx.push({ text: '?', x: 0.66, y: 0.3, size: 150, rot: 0.15, color: '#ffffff', comic: true });
      },
    },
    { // "Because Bob..." slow turn
      to: L(11).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
        bob.visible = true; bob.scale.setScalar(1); bob.position.set(0, 0.3, 6.5);
        const k = ease((lt - 0.3) / (d - 0.4));
        bob.rotation.set(0, lerp(0, Math.PI, k), 0);
        pose(bob, { head: [0, lerp(0, 0.4, k) * (1 - k), 0] });
        setFace(bob, 'smug');
        cam(V(0.3, 4.6, lerp(-3.2, -1.5, ease(lt / d))), V(0, 4.6, 6.5), 40);
      },
    },
    { // mailman reveal
      to: tl.finalHonk - 0.08, sky: 'day', sparkle: true, run(lt, d) {
        bob.visible = true; bob.position.set(0, 0.3, 6.5); bob.rotation.set(0, Math.PI, 0);
        mailbag.visible = true;
        const k = ease(lt / 0.35);
        pose(bob, { armR: [0, 0, lerp(0.1, 2.75, k)], armL: [0, 0, -0.15] });
        letters[0].visible = true;
        setFace(bob, 'happy');
        mailbox.visible = true; mailbox.position.set(-3.2, 0.3, 6.0); mailbox.rotation.y = Math.PI / 2;
        mailbox.userData.flag.rotation.x = k * -1.4;
        cam(V(0.6, 3.6, lerp(-5.0, -3.4, ease(lt / d))), V(-0.6, 5.2, 6.5), 56);
      },
    },
    { // final HONK at camera
      to: L(12).start - 0.1, sky: 'day', shake: 0.45, run(lt) {
        ride(0, 1.8, 0, 0);
        mailbag.visible = true;
        bike.userData.basket.visible = true;
        const sq = lt < 0.6 ? 1 : 0;
        bike.userData.horn.userData.bulb.scale.set(1.15 - sq * 0.5, 0.9 + sq * 0.25, 0.9 + sq * 0.25);
        pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] });
        setFace(bob, 'happy');
        cam(V(7.5, 6.2, 3.2), V(0.4, 5.6, 1.4), 52);
        const pop = Math.min(1, lt / 0.1);
        fx.push({ text: 'HONK!', x: 0.5, y: 0.26, size: 290 * (0.6 + pop * 0.4) * (1 + Math.sin(lt * 40) * 0.03), rot: 0.1, color: '#ff5a3c', comic: true });
      },
    },
    { // grandma + cop with their mail, deadpan
      to: W(12, 5) - 0.05, sky: 'day', run(lt, d) {
        for (const [ch, x] of [[grandma, -1.9], [cop, 1.9]]) {
          ch.visible = true; ch.scale.setScalar(1); ch.position.set(x, 0.3, 7); ch.rotation.set(0, Math.PI, 0);
          pose(ch, { armR: [-1.2, 0, 0.1], armL: [-1.2, 0, -0.1] });
          setFace(ch, 'deadpan');
        }
        letters[1].visible = letters[2].visible = true;
        mailbox.visible = true; mailbox.position.set(5.2, 0.3, 7.4); mailbox.rotation.y = Math.PI / 2;
        cam(V(0, 4.4, lerp(-4.8, -3.4, ease(lt / d))), V(0, 4.3, 7), 54);
      },
    },
    { // ride off
      to: tl.total, sky: 'sunset', run(lt) {
        const x = -2 - lt * 6;
        ride(x, -1.2, Math.PI, lt, 9);
        mailbag.visible = true;
        bike.userData.basket.visible = true;
        pose(bob, { ride: lt * 8, armL: [0, 0, -2.6 + Math.sin(lt * 9) * 0.35], armR: [-1.2, 0, 0] });
        setFace(bob, 'happy');
        for (let i = 3; i < letters.length; i++) {
          const lt0 = (i - 3) * 0.45;
          const u = lt - lt0;
          if (u < 0) continue;
          const l = letters[i];
          l.visible = true;
          l.position.set(-2 - lt0 * 6 + 1 + u * 1.5, 5 + u * 3 - u * u * 2.5, -1.2 + u * (i % 2 ? 1.8 : -1.8));
          l.rotation.set(u * 4, u * 3, u * 2);
        }
        cam(V(9, 5.2, 5), V(-6 - lt * 2, 4, -1.2), 48);
      },
    },
  ];
  let from = 0;
  for (const s of shots) { s.from = from; from = s.to; }
  return shots;
}
