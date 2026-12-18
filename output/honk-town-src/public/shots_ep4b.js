// EP4 acts 3-4: the duck decoy, the ticket book, Grandma's snore, the double ticket.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION, JAIL } from './world.js';
import { WINDOW } from './shots_ep3a.js';
import { BUSH_X, BUSH_Z } from './shots_ep4a.js';

export default function episodeFourB(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, place, honkText } = kit;
  const { bob, grandma, fx, bushes, duck, grandmaCop, overlays, jail, mailbag } = A;
  const S = STATION;
  const t0 = n => L(n).start;
  const bars = jail.userData.bars;
  const bushRow = () => BUSH_X.forEach((x, i) => { const b = bushes[i]; b.visible = true; b.position.set(x, 0, BUSH_Z); });
  const B3 = BUSH_X[2];
  const inBed = face => {
    grandma.visible = true;
    grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
    grandma.rotation.set(-Math.PI / 2, 0, 0);
    pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
    setFace(grandma, face);
  };
  const H = BEDROOM.clone().add(V(0, 3.4, -4.1)); // Grandma's head on the pillow
  const bedCam = (lt, near = false) => {
    if (near) cam(V(H.x + 1.6, H.y + 4.6, H.z + 2.4), H.clone().add(V(0, 0, 0.6)), 40, 0.3);
    else cam(V(H.x + 3.4 - lt * 0.2, H.y + 8.2 - lt * 0.3, H.z + 4.2), H.clone().add(V(0, 0, 1.2)), 46, 0.3);
  };
  // Bob standing at the side of Grandma's bed
  const bedside = (face, p = {}) => {
    place(bob, BEDROOM.x + 4.4, 0.2, BEDROOM.z + 0.2, -Math.PI / 2 + 0.5);
    pose(bob, p); setFace(bob, face); mailbag.visible = true;
  };
  const roomCam = (lt, d) => cam(V(BEDROOM.x + 4.4, 7.2, BEDROOM.z + lerp(14, 13, ease(lt / d))), V(BEDROOM.x + 2.4, 3.8, BEDROOM.z - 0.6), 46);
  const stakeout = face => {
    const b = bushes[0]; b.visible = true; b.position.set(WINDOW.x + 1, 0, -10.6);
    place(bob, WINDOW.x + 1, -0.6, -9.6, 0.35);
    pose(bob, { head: [-0.2, 0, 0], armR: [-1.2, 0, 0] }); setFace(bob, face);
  };
  const ticket = (lt, n, extra) => { overlays.ticket = { t: lt, reason: t0(n), ...extra }; };

  return [
    // 25 "The third bush..."
    { to: L(26).start - 0.04, sky: 'day', run(lt, d) {
      bushRow();
      place(grandmaCop, B3, 0.3, BUSH_Z + 4, Math.PI - 0.9);
      pose(grandmaCop, { armL: [-1.9, 0, 0.4], armR: [-1.9, 0, -0.4] }); setFace(grandmaCop, 'smug');
      bushes[2].rotation.z = Math.sin(lt * 30) * 0.04;
      cam(V(B3 + 5, 5.6, lerp(BUSH_Z + 14, BUSH_Z + 13, ease(lt / d))), V(B3 - 0.4, 4.2, BUSH_Z + 2.6), 46);
      fx.push({ text: '#3', x: 0.5, y: 0.17, size: 120, rot: -0.05, color: '#ffd23c', comic: true });
    } },
    // 26 "SQUEAK!"
    { to: L(27).start - 0.1, sky: 'day', shake: 0.5, run(lt) {
      bushRow();
      place(grandmaCop, B3, 0.3, BUSH_Z + 4, Math.PI - 0.9);
      pose(grandmaCop, { armL: [0, 0, -2.4], armR: [0, 0, 2.4] }); setFace(grandmaCop, 'shock');
      duck.visible = true; duck.position.set(B3, lerp(1.5, 3.6, ease(lt / 0.3)), BUSH_Z + 1.2); duck.rotation.set(0, -Math.PI / 2, 0);
      const on = lt < 0.6 ? 1 : 0;
      duck.userData.body.scale.set(1 + on * 0.25, 1 - on * 0.4, 1 + on * 0.25);
      cam(V(B3 + 5, 5.8, BUSH_Z + 13), V(B3 - 0.4, 4.4, BUSH_Z + 2.4), 48);
      honkText(fx, lt, { text: 'SQUEAK!', color: '#ffe066', size: 240 });
    } },
    // 27 Grandma: "Gotcha!"
    { to: L(28).start - 0.1, sky: 'day', run(lt) {
      bushRow();
      place(grandmaCop, B3, 0.3, BUSH_Z + 3.6, 0);
      const up = ease(lt / 0.3);
      pose(grandmaCop, { armL: [-2.9 * up, 0, 0.25], armR: [-2.9 * up, 0, -0.25] }); setFace(grandmaCop, 'happy');
      duck.visible = true; duck.position.set(B3, lerp(3.6, 8.4, up), BUSH_Z + 3.8); duck.rotation.set(0, -Math.PI / 2, 0);
      cam(V(B3 + 1, 6.2, BUSH_Z + 13), V(B3, 6.2, BUSH_Z + 3.6), 46);
      fx.push({ text: 'GOTCHA!', x: 0.5, y: 0.14, size: 140, rot: -0.06, color: '#ffd23c', comic: true });
    } },
    // 28 "But it was only the duck."
    { to: L(29).start - 0.1, sky: 'day', run(lt, d) {
      place(grandmaCop, B3, 0.3, BUSH_Z + 3.6, 0);
      pose(grandmaCop, { armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(grandmaCop, 'deadpan');
      duck.visible = true; duck.position.set(B3, 1.4, BUSH_Z + 6.0); duck.rotation.set(0, -Math.PI / 2, 0);
      cam(V(B3 + 0.6, 5.2, lerp(BUSH_Z + 12, BUSH_Z + 11, ease(lt / d))), V(B3, 4.8, BUSH_Z + 4.4), 42);
      fx.push({ text: '🦆', x: 0.66, y: 0.26, size: 100, rot: 0.1, color: '#ffffff' });
    } },
    // 29 "Bob was already gone."
    { to: L(30).start - 0.1, sky: 'day', run(lt) {
      bushRow();
      place(bob, B3 + 20 + lt * 8, 0.3, 4.8, Math.PI / 2); mailbag.visible = true;
      pose(bob, { walk: lt * 16, amp: 1.0 }); setFace(bob, 'happy');
      cam(V(B3 - 4, 6, 6), V(B3 + 18, 3.5, 2), 46);
      fx.push({ text: 'ZOOM!', x: 0.7, y: 0.4, size: 100, rot: -0.1, color: '#ffffff', comic: true });
    } },
    // 30 "He ran to the police station,"
    { to: L(31).start - 0.1, sky: 'day', run(lt) {
      const z = lerp(4, -9.8, ease(lt / 1.4));
      place(bob, S.x + 3, 0.3, z, Math.PI); mailbag.visible = true;
      pose(bob, { walk: lt * 16, amp: 1.0 }); setFace(bob, 'determined');
      cam(V(S.x + 12, 5.2, 4), V(S.x + 2, 5.0, -8), 46);
    } },
    // 31 "grabbed a ticket book,"
    { to: L(32).start - 0.1, sky: 'day', sparkle: true, run(lt) {
      place(bob, S.x + 0.6, 0.3, -9.8, 0); mailbag.visible = true;
      pose(bob, { armR: [0, 0, lerp(0.2, 2.8, ease(lt / 0.3))] }); setFace(bob, 'smug');
      cam(V(S.x + 0.8, 5.0, -3.4), V(S.x + 0.6, 5.6, -9.8), 44);
      if (lt > 0.3) fx.push({ text: '📒', x: 0.68, y: 0.24, size: 140, rot: 0.2, color: '#ffffff' });
    } },
    // 32 "and hid under Grandma's window. Again."
    { to: L(33).start - 0.1, sky: 'night', dark: true, run(lt, d) {
      stakeout('smug');
      cam(V(WINDOW.x + 9, 5.5, lerp(4.0, 2.0, ease(lt / d))), V(WINDOW.x + 0.5, 4.8, -11.5), 48);
      if (lt + t0(32) > W(32, 5) - 0.1) fx.push({ text: 'AGAIN!', x: 0.5, y: 0.17, size: 120, rot: -0.05, color: '#ffd23c', comic: true });
    } },
    // 33 "That night, Grandma came home exhausted."
    { to: L(34).start - 0.1, sky: 'night', run(lt) {
      const x = -10 + lt * 1.6;
      place(grandmaCop, x, 0.5, -6.4, Math.PI / 2);
      pose(grandmaCop, { walk: lt * 4, amp: 0.25, head: [0.3, 0, 0.1], armL: [0, 0, -0.05], armR: [0, 0, 0.05] }); setFace(grandmaCop, 'deadpan');
      cam(V(x + 5, 4.6, -1.0), V(x, 4.8, -6.4), 44);
      fx.push({ text: '😩', x: 0.62, y: 0.28, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 34 "She fell asleep in two seconds."
    { to: L(35).start - 0.1, sky: 'room', run(lt) {
      inBed(lt > 1.1 ? 'sleep' : 'deadpan'); bedCam(lt);
      fx.push({ text: lt < 0.6 ? '2...' : lt < 1.1 ? '1...' : '💤', x: 0.5, y: 0.16, size: 130, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 35 "And then..."
    { to: L(36).start - 0.04, sky: 'night', dark: true, run(lt, d) {
      stakeout('determined');
      cam(V(WINDOW.x + 1.3, 5.0, lerp(-4.6, -5.6, ease(lt / d))), V(WINDOW.x + 1, 4.6, -9.6), 40);
    } },
    // 36 "SNOOORE!"
    { to: L(37).start - 0.1, sky: 'room', shake: 0.7, run(lt) {
      inBed('sleep'); bedCam(lt, true);
      grandma.position.y += Math.abs(Math.sin(lt * 6)) * 0.25;
      honkText(fx, lt, { text: 'SNOOORE!', color: '#ffffff', size: 240 });
    } },
    // 37 "Bob jumped out with a ticket."
    { to: L(38).start - 0.1, sky: 'room', run(lt, d) {
      inBed('sleep');
      const k = Math.min(1, lt / 0.5);
      bedside('happy', { armR: [0, 0, 2.7], armL: [0, 0, -0.6] });
      bob.position.y += Math.sin(k * Math.PI) * 2;
      roomCam(lt, d);
      fx.push({ text: '📒', x: 0.72, y: 0.3, size: 120, rot: 0.2, color: '#ffffff' });
      if (lt > 0.4) fx.push({ text: 'TA-DA!', x: 0.5, y: 0.16, size: 120, rot: -0.05, color: '#ffd23c', comic: true });
    } },
    // 38 "For snoring too loud."  39 "The very same ticket from day one."
    { to: L(40).start - 0.1, sky: 'room', run(lt, d) {
      inBed('sleep'); bedside('smug', { armR: [-1.4, 0, 0] }); roomCam(lt, d);
      ticket(lt, 38, {});
      if (lt + t0(38) > t0(39)) fx.push({ text: '🔁 DAY ONE', x: 0.5, y: 0.08, size: 90, rot: 0, color: '#ffd23c', comic: true });
    } },
    // 40 "Grandma, four. Bob, three."
    { to: L(41).start - 0.1, sky: 'room', run(lt, d) {
      inBed('sleep');
      bedside('happy', { armL: [0, 0, -2.7 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.7 - Math.sin(lt * 8) * 0.15] });
      roomCam(lt, d);
      overlays.score = { g: 4, b: 3, t: lt };
    } },
    // 41 "But Grandma opened one eye..."
    { to: L(42).start - 0.1, sky: 'room', run(lt) {
      inBed(lt > 0.5 ? 'smug' : 'sleep'); bedCam(lt, true);
      if (lt > 0.5) fx.push({ text: '👁️', x: 0.66, y: 0.28, size: 90, rot: 0, color: '#ffffff' });
    } },
    // 42 "and pulled out her own ticket book."
    { to: L(43).start - 0.1, sky: 'room', sparkle: true, run(lt, d) {
      inBed('smug');
      pose(grandma, { armR: [0, 0, lerp(0.1, 2.6, ease(lt / 0.4))], armL: [0, 0, -0.1] });
      bedside('shock', { armL: [0, 0, -0.4], armR: [0, 0, 0.4] });
      roomCam(lt, d);
      if (lt > 0.4) fx.push({ text: '📒', x: 0.3, y: 0.3, size: 120, rot: -0.2, color: '#ffffff' });
    } },
    // 43 "For escaping from jail."
    { to: L(44).start - 0.1, sky: 'room', run(lt, d) {
      inBed('smug'); bedside('shock'); roomCam(lt, d);
      ticket(lt, 43, { name: 'BOB', why: ['ESCAPING', 'FROM JAIL 🏃'] });
    } },
    // 44 "Grandma, five. Bob, three."
    { to: L(45).start - 0.1, sky: 'room', run(lt, d) {
      inBed('happy');
      pose(grandma, { armL: [0, 0, -2.4], armR: [0, 0, 2.4] });
      bedside('deadpan');
      roomCam(lt, d);
      overlays.score = { g: 5, b: 3, t: lt };
    } },
    // 45 "Bob just sighed."
    { to: L(46).start - 0.1, sky: 'room', run(lt, d) {
      bedside('deadpan', { head: [0.25, 0, 0] });
      bob.scale.set(1, 1 - Math.sin(Math.min(1, lt / 1.2) * Math.PI) * 0.06, 1);
      cam(V(BEDROOM.x + 1.4, 5.0, BEDROOM.z + lerp(4.6, 4.0, ease(lt / d))), V(BEDROOM.x + 4.0, 5.0, BEDROOM.z + 0.2), 40);
      fx.push({ text: 'sigh...', x: 0.32, y: 0.3, size: 100, rot: -0.1, color: '#ffffff', comic: true });
    } },
    // 46 "And walked back to jail. By himself."
    { to: L(47).start - 0.1, sky: 'room', run(lt, d) {
      bars.rotation.x = Math.PI / 2;
      const k = ease(lt / (d * 0.7));
      const sit = lt > d * 0.75;
      place(bob, JAIL.x, sit ? 1.95 : 0.6, JAIL.z + (sit ? -3.4 : lerp(10, -2.6, k)), sit ? 0 : Math.PI);
      pose(bob, sit ? { sit: true } : { walk: lt * 8, amp: 0.5 }); setFace(bob, 'deadpan');
      cam(V(JAIL.x + 6, 6.2, JAIL.z + 16), V(JAIL.x, 3.8, JAIL.z + 2), 48);
    } },
    // 47 "Final score: Grandma, five. Bob, three."
    { to: tl.total, sky: 'room', run(lt, d) {
      bars.rotation.x = Math.PI / 2;
      place(bob, JAIL.x, 1.95, JAIL.z - 3.4, 0); pose(bob, { sit: true }); setFace(bob, 'deadpan');
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(11, 13, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 2), 48);
      overlays.score = { g: 5, b: 3, t: lt };
      if (lt + t0(47) > tl.lines[46].end + 0.2) fx.push({ text: 'TO BE CONTINUED...', x: 0.5, y: 0.82, size: 90, rot: -0.03, color: '#ffd23c', comic: true });
    } },
  ];
}
