// EP4 acts 1-2: bored in jail, the duck delivery, the jailbreak, the chase into the bushes.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { JAIL } from './world.js';

export const BUSH_X = [10, 16, 22, 28]; // the row of big bushes Bob hides in (z = -10.6)
export const BUSH_Z = -10.6;

export default function episodeFourA(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, ride, place, honkText } = kit;
  const { bob, cop, bike, fx, bushes, duck, grandmaCop, police, overlays, jail, mailbag } = A;
  const t0 = n => L(n).start;
  const bars = jail.userData.bars;
  const cell = (face, p = { sit: true }) => {
    place(bob, JAIL.x, p.sit ? 1.95 : 0.3, JAIL.z - (p.sit ? 3.4 : 0), 0);
    pose(bob, p); setFace(bob, face);
  };
  const duckInHands = (x, y, z, ry, on = 0) => {
    duck.visible = true; duck.position.set(x, y, z); duck.rotation.set(0, ry, 0);
    duck.userData.body.scale.set(1 + on * 0.25, 1 - on * 0.4, 1 + on * 0.25);
  };
  const duckOnBike = () => {
    bike.userData.horn.visible = false;
    const f = V(2.7, 0, 0).applyAxisAngle(V(0, 1, 0), bike.rotation.y);
    duckInHands(bike.position.x + f.x, 3.0, bike.position.z + f.z, bike.rotation.y);
  };
  const lights = lt => {
    const on = Math.floor(lt * 8) % 2;
    police.userData.lights[0].emissiveIntensity = on ? 3 : 0.1;
    police.userData.lights[1].emissiveIntensity = on ? 0.1 : 3;
  };
  const bushRow = () => BUSH_X.forEach((x, i) => { const b = bushes[i]; b.visible = true; b.position.set(x, 0, BUSH_Z); });

  return [
    // 1 "Bob had been in jail for three whole days."
    { to: L(2).start - 0.1, sky: 'room', run(lt, d) {
      cell('deadpan');
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(14, 11, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 2), 48);
      overlays.score = { g: 4, b: 2, t: lt };
      fx.push({ text: 'DAY 3', x: 0.5, y: 0.82, size: 110, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 2 "And he was bored."
    { to: L(3).start - 0.1, sky: 'room', run(lt, d) {
      cell('deadpan', { sit: true, head: [0.1, 0, 0.3], armR: [-2.4, 0, -0.5] });
      cam(V(JAIL.x, 4.8, JAIL.z + lerp(7.2, 6.4, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 3.4), 40);
    } },
    // 3 "Very, very bored."
    { to: L(4).start - 0.1, sky: 'room', run(lt) {
      place(bob, JAIL.x + 2.6, 3.5 + Math.sin(lt * 1.2) * 0.05, JAIL.z - 3.6, 0);
      bob.rotation.set(0, 0, Math.PI / 2);
      pose(bob, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] }); setFace(bob, 'deadpan');
      cam(V(JAIL.x + 0.3, 5.4, JAIL.z + 8.0), V(JAIL.x + 0.3, 3.8, JAIL.z - 3.6), 52);
      fx.push({ text: '😑', x: 0.66, y: 0.3, size: 110, rot: 0, color: '#ffffff' });
      fx.push({ text: 'tick... tock...', x: 0.5, y: 0.16, size: 90, rot: -0.03, color: '#ffffff', comic: true });
    } },
    // 4 "But every morning, the new mailman came by."
    { to: L(5).start - 0.1, sky: 'morning', run(lt) {
      const x = -10 + lt * 6;
      ride(x, 1.8, 0, lt, 8, cop); setFace(cop, 'happy');
      cam(V(x + 10, 4.4, -4.0), V(x, 4.8, 1.8), 48);
      fx.push({ text: '✉️', x: 0.36, y: 0.3 - (lt % 1) * 0.05, size: 90, rot: -0.2, color: '#ffffff' });
    } },
    // 5 "And today, he had a special delivery."
    { to: L(6).start - 0.1, sky: 'room', run(lt) {
      cell('neutral', { sit: false });
      place(cop, JAIL.x + 0.8, 0.3, JAIL.z + 6.4, Math.PI);
      pose(cop, { armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(cop, 'smug');
      fx.push({ text: '🎁', x: 0.58, y: 0.42, size: 120, rot: 0.05, color: '#ffffff' });
      cam(V(JAIL.x + 4, 5.6, JAIL.z + 13), V(JAIL.x + 0.4, 4.6, JAIL.z + 3), 46);
    } },
    // 6 "It was Bob's duck."
    { to: L(7).start - 0.1, sky: 'room', sparkle: true, run(lt) {
      place(bob, JAIL.x, 0.3, JAIL.z + 2.4, 0);
      pose(bob, { armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3] }); setFace(bob, 'happy');
      duckInHands(JAIL.x, 2.8, JAIL.z + 4.8, -Math.PI / 2);
      cam(V(JAIL.x + 2, 5.4, JAIL.z + 11), V(JAIL.x, 4.6, JAIL.z + 3), 44);
    } },
    // 7 "Bob took a deep breath..."  8 "and squeezed."
    { to: L(9).start - 0.04, sky: 'room', run(lt) {
      place(bob, JAIL.x, 0.3, JAIL.z + 2.4, 0);
      const breath = Math.min(1, lt / 1.2);
      bob.scale.set(1 + breath * 0.08, 1, 1 + breath * 0.12);
      pose(bob, { armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3] }); setFace(bob, 'determined');
      duckInHands(JAIL.x, 2.0, JAIL.z + 4.8, -Math.PI / 2, lt + t0(7) > t0(8) ? 0.3 : 0);
      cam(V(JAIL.x + 1.2, 6.8, JAIL.z + lerp(11.0, 10.0, ease(lt / 2))), V(JAIL.x, 5.2, JAIL.z + 2.4), 42);
    } },
    // 9 "SQUEAK!"
    { to: L(10).start - 0.1, sky: 'room', shake: 0.6, run(lt) {
      place(bob, JAIL.x, 0.3, JAIL.z + 2.4, 0);
      pose(bob, { armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3] }); setFace(bob, 'happy');
      duckInHands(JAIL.x, 2.8, JAIL.z + 4.8, -Math.PI / 2, lt < 0.7 ? 1 : 0);
      cam(V(JAIL.x + 3, 5.6, JAIL.z + 12), V(JAIL.x, 4.6, JAIL.z + 3), 48);
      honkText(fx, lt, { text: 'SQUEAK!', color: '#ffe066', size: 250 });
    } },
    // 10 "The bars shook."  11 "The walls shook."
    { to: L(12).start - 0.1, sky: 'room', shake: 0.8, run(lt) {
      bars.rotation.x = Math.sin(lt * 40) * 0.02;
      place(bob, JAIL.x, 0.3, JAIL.z + 2.4, 0); setFace(bob, 'shock');
      pose(bob, { armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3] });
      duckInHands(JAIL.x, 2.8, JAIL.z + 4.8, -Math.PI / 2);
      const walls = lt + t0(10) > t0(11);
      cam(walls ? V(JAIL.x - 5, 7, JAIL.z + 14) : V(JAIL.x + 1.5, 5.4, JAIL.z + 10), V(JAIL.x, walls ? 6 : 4.8, JAIL.z + (walls ? 0 : 3.5)), walls ? 52 : 44);
      fx.push({ text: walls ? 'RUMBLE' : 'RATTLE', x: 0.5, y: 0.2, size: 120, rot: walls ? -0.06 : 0.06, color: '#ffffff', comic: true });
    } },
    // 12 "And the whole door fell right off."
    { to: L(13).start - 0.1, sky: 'room', run(lt, d) {
      const k = Math.min(1, Math.max(0, (lt - 0.3) / 0.6));
      bars.rotation.x = k * k * Math.PI / 2;
      place(bob, JAIL.x, 0.3, JAIL.z + 2.0, 0); setFace(bob, k > 0.5 ? 'shock' : 'determined');
      pose(bob, { armL: [-1.4, 0, 0.3], armR: [-1.4, 0, -0.3] });
      duckInHands(JAIL.x, 2.8, JAIL.z + 4.4, -Math.PI / 2);
      cam(V(JAIL.x + 9, 6.5, JAIL.z + 13), V(JAIL.x, 3.8, JAIL.z + 4), 50);
      if (k >= 1) fx.push({ text: 'CRASH!', x: 0.5, y: 0.2, size: 170, rot: -0.08, color: '#ff5a3c', comic: true });
    } },
    // 13 "Bob was free."
    { to: L(14).start - 0.1, sky: 'room', sparkle: true, run(lt) {
      bars.rotation.x = Math.PI / 2;
      place(bob, JAIL.x, 0.6, JAIL.z + lerp(2.0, 9.0, ease(lt / 1.6)), 0);
      pose(bob, { walk: lt * 12, amp: 0.7, armL: [0, 0, -2.6], armR: [0, 0, 2.6] }); setFace(bob, 'happy');
      cam(V(JAIL.x + 1, 5.2, JAIL.z + 17), V(JAIL.x, 4.8, JAIL.z + 5), 46);
    } },
    // 14 "But Grandma heard it all the way across town."
    { to: L(15).start - 0.1, sky: 'day', run(lt, d) {
      place(grandmaCop, 128, 0.5, -11.8, 0);
      pose(grandmaCop, { head: [0, lerp(0, -0.6, ease(lt / 0.6)), 0] }); setFace(grandmaCop, lt > 0.6 ? 'shock' : 'calm');
      cam(V(128.5, lerp(4.4, 5.0, ease(lt / d)), -6.0), V(128, 5.2, -11.8), 42);
      if (lt > 0.6) fx.push({ text: '❗', x: 0.64, y: 0.26, size: 130, rot: 0.1, color: '#ffffff' });
    } },
    // 15 Grandma: "Not again!"
    { to: L(16).start - 0.1, sky: 'day', shake: 0.3, run(lt) {
      place(grandmaCop, 128, 0.5, -11.8, 0);
      pose(grandmaCop, { armL: [0, 0, -2.6], armR: [0, 0, 2.6] }); setFace(grandmaCop, 'angry');
      cam(V(128.3, 5.0, -7.0), V(128, 5.4, -11.8), 44);
      fx.push({ text: '💢', x: 0.66, y: 0.26, size: 120, rot: 0, color: '#ff4040' });
    } },
    // 16 "The chase was on."
    { to: L(17).start - 0.1, sky: 'day', speed: true, run(lt) {
      const x = -20 + lt * 12;
      ride(x, -1.2, 0, lt, 12); mailbag.visible = true; duckOnBike(); setFace(bob, 'shock');
      police.visible = true; police.position.set(x - 12, 0, -1.6); kit.seat(grandmaCop, police); setFace(grandmaCop, 'angry');
      lights(lt);
      cam(V(x + 14, 3.0, -7.0), V(x - 5, 4.0, -1.3), 48);
    } },
    // 17 "Bob pedaled as fast as he could."
    { to: L(18).start - 0.1, sky: 'day', speed: true, run(lt) {
      const x = 20 + lt * 14;
      ride(x, 1.8, 0, lt, 18); mailbag.visible = true; duckOnBike(); setFace(bob, 'determined');
      pose(bob, { ride: lt * 30, head: [0.2, 0, 0] });
      cam(V(x + 7, 4.4, -4.5), V(x, 5.2, 1.8), 46);
      fx.push({ text: '💨', x: 0.2, y: 0.5, size: 130, rot: 0, color: '#ffffff' });
    } },
    // 18 "Grandma was right behind him."
    { to: L(19).start - 0.1, sky: 'day', run(lt) {
      const x = 40 + lt * 10;
      police.visible = true; police.position.set(x, 0, -1.6); kit.seat(grandmaCop, police); setFace(grandmaCop, 'determined');
      lights(lt);
      cam(V(x + 9, 3.0, 2.5), V(x, 2.6, -1.6), 40);
    } },
    // 19 "So Bob jumped into a bush."
    { to: L(20).start - 0.1, sky: 'day', run(lt, d) {
      bushRow();
      const k = Math.min(1, lt / 0.7);
      place(bob, lerp(BUSH_X[1] - 4, BUSH_X[1], k), 0.3 + Math.sin(k * Math.PI) * 4 - (k >= 1 ? 2 : 0), lerp(-4, BUSH_Z, k), -Math.PI / 2);
      bob.rotation.z = k * 0.6;
      mailbag.visible = true;
      pose(bob, { armL: [0, 0, -2.6], armR: [0, 0, 2.6] }); setFace(bob, 'shock');
      kit.parkBike(BUSH_X[1] - 6, -2.4, 0.3);
      cam(V(BUSH_X[1] + 2, 5.0, 4), V(BUSH_X[1] - 1, 3.6, -8), 48);
      if (k >= 1) fx.push({ text: 'RUSTLE', x: 0.5, y: 0.22, size: 110, rot: 0.05, color: '#7dff8a', comic: true });
    } },
    // 20 "But Grandma knew every bush in town."
    { to: L(21).start - 0.1, sky: 'day', run(lt, d) {
      bushRow();
      place(grandmaCop, lerp(11, 13, ease(lt / d)), 0.3, -5.6, Math.PI / 2);
      pose(grandmaCop, { walk: lt * 6, amp: 0.3 }); setFace(grandmaCop, 'smug');
      cam(V(7, 6.0, 6), V(14, 3.8, -7), 50);
      fx.push({ text: '🔍', x: 0.3, y: 0.32, size: 120, rot: -0.2, color: '#ffffff' });
    } },
    // 21-24 first and second bush: "Nothing."
    ...[[21, 0], [23, 1]].flatMap(([n, i]) => [
      { to: L(n + 1).start - 0.1, sky: 'day', run(lt) {
        bushRow();
        place(grandmaCop, BUSH_X[i], 0.3, BUSH_Z + 4, Math.PI - 0.9);
        pose(grandmaCop, { armL: [-1.9, 0, 0.4], armR: [-1.9, 0, -0.4] }); setFace(grandmaCop, 'determined');
        bushes[i].rotation.z = Math.sin(lt * 30) * 0.04;
        cam(V(BUSH_X[i] + 5, 5.6, BUSH_Z + 13), V(BUSH_X[i] - 0.4, 4.2, BUSH_Z + 2.6), 46);
        fx.push({ text: ['#1', '#2'][i], x: 0.5, y: 0.17, size: 120, rot: -0.05, color: '#ffd23c', comic: true });
      } },
      { to: L(n + 2).start - 0.1, sky: 'day', run(lt) {
        bushRow();
        place(grandmaCop, BUSH_X[i], 0.3, BUSH_Z + 4, 0.3);
        pose(grandmaCop, { armL: [0, 0, -0.5], armR: [0, 0, 0.5] }); setFace(grandmaCop, 'confused');
        cam(V(BUSH_X[i] + 0.8, 5.0, BUSH_Z + 9), V(BUSH_X[i], 5.0, BUSH_Z + 4), 40);
        fx.push({ text: '❌', x: 0.66, y: 0.26, size: 110, rot: 0, color: '#ffffff' });
      } },
    ]),
  ];
}
