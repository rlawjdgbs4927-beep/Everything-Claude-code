// Acts 1-2: the honking, Grandma's complaint, the bush trap, the chase.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION } from './world.js';

export default function actOneTwo(tl, A) {
  const { L, W, E, cam, ride, seat, place, squeeze, honkText } = makeKit(tl, A);
  const { bob, grandma, cop, driver, driver2, npcs, bike, car1, car2, police, sign, mailbox, letters, mailbag, fx, net, bushes, bushCops, flyingHat } = A;
  const horn = bike.userData.horn;
  const S = STATION;

  const grandmaFly = (lt, y0, sky) => ({
    run() {
      grandma.visible = true;
      const y = y0 + lt * 8;
      grandma.position.set(0, y, -30); grandma.rotation.set(0.2, lt * 1.2, Math.sin(lt * 5) * 0.3);
      pose(grandma, { armL: [0, 0, -2.7 + Math.sin(lt * 18) * 0.3], armR: [0, 0, 2.7 - Math.sin(lt * 18) * 0.3], legL: [0.5, 0, 0], legR: [-0.5, 0, 0] });
      setFace(grandma, 'shock');
      cam(V(1, y + 2.6, -18.5), V(0, y + 4.2, -30), 40);
    },
  });

  return [
    { to: W(1, 3) - 0.05, sky: 'day', run(lt, d) {
      const k = ease(lt / d);
      car1.visible = car2.visible = true;
      car1.position.set(-30 + lt * 7, 0, -2.2); car2.position.set(18 - lt * 6, 0, 2.2); car2.rotation.y = Math.PI;
      seat(driver, car1);
      for (const [i, n] of npcs.entries()) { place(n, -14 + i * 9 + lt * 1.2, 0.3, 7 - (i % 2) * 14, i % 2 ? 0 : Math.PI); pose(n, { walk: lt * 6 + i, amp: 0.5 }); }
      cam(V(lerp(-38, -18, k), lerp(52, 30, k), lerp(55, 34, k)), V(0, 3, -6), 46);
    } },
    { to: L(2).start - 0.12, sky: 'day', run(lt, d) {
      sign.visible = true;
      const k = ease(lt / d);
      cam(V(lerp(-2.2, -3.5, k), lerp(5.4, 6.0, k), lerp(1.2, -1.0, k)), V(-5, 6.2, -6.6), 40, 0.04);
    } },
    { to: W(2, 3) - 0.05, sky: 'day', run(lt) {
      car1.visible = car2.visible = true;
      car1.position.set(-22 + lt * 9, 0, -2.2); car2.position.set(-36 + lt * 9, 0, -2.2);
      seat(driver, car1); seat(driver2, car2); setFace(driver, 'calm'); setFace(driver2, 'calm');
      cam(V(6, 1.4, 7.5), V(-12, 2.6, -2), 38);
    } },
    { to: L(3).start - 0.1, sky: 'day', run(lt) {
      car1.visible = true; car1.position.set(lt * 6, 0, -2.2);
      seat(driver, car1); setFace(driver, 'calm');
      const p = car1.position;
      cam(V(p.x + 6.0, 4.6, p.z + 4.2), V(p.x - 0.5, 3.3, p.z + 0.7), 34);
    } },
    { to: W(3, 1) - 0.05, sky: 'day', run(lt) {
      for (const [i, n] of npcs.entries()) {
        place(n, -3.6 + i * 3.6, 0.3, 7, Math.PI);
        pose(n, { armL: [0, 0, -0.08], armR: [0, 0, 0.08], head: [0, Math.sin(lt * 2 + i) * 0.1, 0] });
        setFace(n, 'calm');
      }
      cam(V(-1 + lt * 1.2, 4.2, -6.5), V(lt * 1.2, 4.0, 7), 54);
    } },
    { to: L(4).start - 0.1, sky: 'day', run(lt, d) {
      place(bob, 0, 0.3, 6.6, Math.PI);
      pose(bob, { armL: [0, 0, -0.3], armR: [0, 0, 0.3], head: [0.08, 0, 0.06] });
      setFace(bob, 'smug');
      const k = ease(lt / d);
      cam(V(0.8, lerp(1.6, 2.2, k), lerp(-1.5, 0.4, k)), V(0, 4.9, 6.6), 40, -0.06);
    } },
    { to: L(5).start - 0.1, sky: 'day', run(lt, d) {
      bike.visible = true; bike.position.set(0, 0, 3); bike.rotation.y = 0;
      place(bob, -0.4, 0, 6.4, Math.PI * 1.08);
      const sq = Math.max(0, 1 - Math.abs(lt - (W(4, 4) - L(4).start)) * 4);
      horn.userData.bulb.scale.set(1.15 - sq * 0.4, 0.9 + sq * 0.2, 0.9 + sq * 0.2);
      pose(bob, { armR: [-1.0, 0, 0.3], armL: [0, 0, -0.1] });
      setFace(bob, sq > 0.2 ? 'happy' : 'smug');
      const a = lerp(0.5, 1.05, ease(lt / d));
      cam(V(1.2 + Math.sin(a) * 13, 5.2, 3 - Math.cos(a) * 13), V(0.6, 4.2, 4.5), 50);
      if (sq > 0.05) fx.push({ text: 'honk', x: 0.68, y: 0.38, size: 90 + sq * 40, rot: -0.15, color: '#ffd23c' });
    } },
    { to: W(5, 5) - 0.05, sky: 'morning', run(lt) {
      const x = -16 + lt * 7;
      ride(x, 1.8, 0, lt); setFace(bob, 'determined');
      cam(V(x + 11, 4.4, -3.2), V(x, 4.4, 1.8), 50);
    } },
    { to: L(6).start - 0.05, sky: 'room', run(lt) {
      grandma.visible = true;
      grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
      grandma.rotation.set(-Math.PI / 2, 0, 0);
      pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
      setFace(grandma, 'sleep');
      const h = BEDROOM.clone().add(V(0, 3.4, -4.1));
      cam(V(h.x + 3.6 - lt * 0.3, h.y + 8.5 - lt * 0.5, h.z + 4.0), h.clone().add(V(0, 0, 1.2)), 46, 0.35);
      fx.push({ text: 'z', x: 0.62, y: 0.36 - (lt % 1) * 0.06, size: 70, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
      fx.push({ text: 'Z', x: 0.7, y: 0.28 - ((lt + 0.5) % 1) * 0.06, size: 96, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
    } },
    { to: L(7).start - 0.1, sky: 'morning', shake: 0.35, run(lt) {
      ride(0, 1.8, 0, 0);
      squeeze(horn, lt < 0.5);
      pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] });
      setFace(bob, 'happy');
      cam(V(9.5, 6.6, 7.0), V(0.3, 5.6, 1.4), 48);
      honkText(fx, lt);
    } },
    { to: W(7, 3) - 0.05, sky: 'morning', shake: 0.15, run(lt) {
      grandma.visible = true; grandma.rotation.set(0, 0, lt * 6);
      grandma.position.set(Math.sin(lt * 3) * 0.5, 9 + lt * 26, -18);
      pose(grandma, { armL: [0, 0, -2.6], armR: [0, 0, 2.6], legL: [0.4, 0, 0], legR: [-0.4, 0, 0] });
      setFace(grandma, 'shock');
      cam(V(4, 3.0, 2), V(0, 12 + lt * 9, -18), 44);
      fx.push({ text: 'WHOOSH', x: 0.36, y: 0.42, size: 120, rot: -0.3, color: '#ffffff', comic: true, alpha: Math.max(0, 1 - lt * 1.5) });
    } },
    { to: L(8).start - 0.1, sky: 'day', speed: true, run(lt) { grandmaFly(lt, 60).run(); } },
    // "Every. Single. Morning." montage
    { to: W(8, 1) - 0.05, sky: 'day', shake: 0.2, run(lt) {
      grandma.visible = true; grandma.rotation.set(0, 0, -lt * 7);
      grandma.position.set(0, 10 + lt * 30, -18);
      pose(grandma, { armL: [0, 0, -2.6], armR: [0, 0, 2.6] });
      setFace(grandma, 'shock');
      cam(V(-14, 6 + lt * 22, 12), V(0, 12 + lt * 30, -18), 50);
      fx.push({ text: 'MONDAY', x: 0.5, y: 0.18, size: 110, rot: -0.05, color: '#ffffff', comic: true });
    } },
    { to: W(8, 2) - 0.05, sky: 'sunset', speed: true, run(lt) {
      grandmaFly(lt, 80).run();
      fx.push({ text: 'TUESDAY', x: 0.5, y: 0.18, size: 110, rot: 0.05, color: '#ffffff', comic: true });
    } },
    { to: L(9).start - 0.1, sky: 'day', run(lt) {
      // landed head-first in a bush
      const b = bushes[4]; b.visible = true; b.position.set(4, 0, -11.5);
      grandma.visible = true; grandma.position.set(4, 6.3 - Math.max(0, 0.25 - lt) * 8, -11.5); grandma.rotation.set(0, 0, Math.PI);
      pose(grandma, { legL: [0, 0, 0.25 + Math.sin(lt * 14) * 0.25], legR: [0, 0, -0.25 - Math.sin(lt * 14) * 0.25] });
      cam(V(7.5, 4, -2), V(4, 3.5, -11.5), 46);
      fx.push({ text: 'WEDNESDAY', x: 0.5, y: 0.18, size: 110, rot: -0.05, color: '#ffffff', comic: true });
    } },
    { to: L(10).start - 0.1, sky: 'day', run(lt, d) {
      place(grandma, 0, 0.3, -8.0, 0);
      pose(grandma, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] });
      setFace(grandma, 'angry');
      cam(V(0.5, lerp(3.4, 4.2, ease(lt / d)), lerp(1.5, -1.0, ease(lt / d))), V(0, 4.8, -8), 44, 0.05);
      fx.push({ text: '💢', x: 0.66, y: 0.3, size: 110 + Math.sin(lt * 12) * 12, rot: 0, color: '#ff4040' });
    } },
    { to: W(10, 4) - 0.05, sky: 'day', run(lt) {
      const x = 20 + lt * 6;
      place(grandma, x, 0.3, -6.2, Math.PI / 2);
      pose(grandma, { walk: lt * 12, amp: 0.8 });
      setFace(grandma, 'angry');
      cam(V(x + 4, 4.2, 3.5), V(x, 4.4, -6.2), 46);
    } },
    { to: L(11).start - 0.1, sky: 'day', run(lt) {
      place(grandma, S.x - 1, 0.3, -6 - lt * 4.5, Math.PI);
      pose(grandma, { walk: lt * 12, amp: 0.8 });
      setFace(grandma, 'angry');
      cam(V(S.x + 9, 5, 6), V(S.x, 5.5, -14), 52);
    } },
    { to: L(12).start - 0.1, sky: 'day', run(lt) {
      place(cop, S.x, 0.5, -13.3, 0);
      pose(cop, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] }); setFace(cop, 'neutral');
      place(grandma, S.x + 0.6, 0.3, -9.6, Math.PI);
      pose(grandma, { armL: [0, 0, -0.5], armR: [0, 0, 0.5] }); setFace(grandma, 'angry');
      cam(V(S.x + 6.5, 6.2, -5.5), V(S.x + 0.3, 4.8, -11.6), 48);
    } },
    { to: L(13).start - 0.1, sky: 'day', shake: 0.25, run(lt) {
      place(grandma, S.x + 0.6, 0.3, -9.6, Math.PI);
      pose(grandma, { armR: [-1.6, 0, 0], armL: [0, 0, -0.5], head: [0.05, 0, 0] });
      setFace(grandma, 'angry');
      cam(V(S.x + 0.2, 4.8, -13.4), V(S.x + 0.5, 4.9, -9.6), 46);
    } },
    { to: L(14).start - 0.1, sky: 'day', run(lt, d) {
      place(cop, 16, 0.3, -6.4, 0);
      pose(cop, { armR: [-0.9, 0, 0], armL: [-0.9, 0, 0] });
      setFace(cop, 'determined');
      net.visible = true; net.position.set(16.6, 1.2, -5.5); net.rotation.set(0.15, 0, -0.15); net.scale.setScalar(1);
      police.visible = true; police.position.set(8, 0, -2.2);
      cam(V(17.5, lerp(2.4, 2.9, ease(lt / d)), 1.5), V(16, 5.2, -6.4), 48);
    } },
    { to: L(15).start - 0.1, sky: 'day', run(lt) {
      bushCops.forEach((c, i) => {
        const b = bushes[i]; b.visible = true; b.position.set(10 + i * 4, 0, -10.6);
        const peek = Math.max(0, Math.sin(lt * 3 + i * 1.3));
        place(c, 10 + i * 4, -1.4 + peek * 1.0, -11.6, 0);
        setFace(c, 'determined');
        pose(c, { head: [0, Math.sin(lt * 4 + i) * 0.4, 0] });
      });
      cam(V(12 + lt * 2, 4.8, -2.5), V(15 + lt * 2, 3.8, -10.6), 48);
    } },
    { to: E(15) + 0.25, sky: 'day', run(lt) {
      const b = bushes[1]; b.visible = true; b.position.set(14, 0, -10.6);
      place(bushCops[1], 14, -0.4, -11.6, 0); setFace(bushCops[1], 'deadpan');
      pose(bushCops[1], { head: [0, Math.sin(lt * 2) * 0.3, 0] });
      cam(V(14.4, 4.6, -6.5), V(14, 4.4, -11.6), 40);
    } },
    { to: L(16).start - 0.1, sky: 'sunset', run(lt) {
      bushCops.forEach((c, i) => {
        const b = bushes[i]; b.visible = true; b.position.set(10 + i * 4, 0, -10.6);
        place(c, 10 + i * 4, 0.1, -11.6, 0); setFace(c, 'sleep');
        pose(c, { head: [0.2, 0, Math.sin(lt * 2 + i) * 0.15] });
      });
      cam(V(16, 6, -1.5), V(16, 4.4, -10.6), 50);
      fx.push({ text: '3 HOURS LATER...', x: 0.5, y: 0.16, size: 100, rot: -0.03, color: '#ffd23c', comic: true });
    } },
    { to: L(17).start - 0.1, sky: 'day', run(lt) {
      const x = -6 + lt * 6;
      ride(x, 1.8, 0, lt); setFace(bob, 'happy');
      cam(V(x + 11, 4.4, -4.0), V(x, 4.8, 1.8), 48);
      fx.push({ text: '♪', x: 0.62, y: 0.3 - (lt % 1) * 0.05, size: 90, rot: 0.2, color: '#ffffff' });
      fx.push({ text: '♫', x: 0.72, y: 0.24 - ((lt + 0.5) % 1) * 0.05, size: 80, rot: -0.2, color: '#ffffff' });
    } },
    { to: L(18).start - 0.04, sky: 'day', run(lt, d) {
      const k = Math.min(1, lt / 0.6);
      bushes[2].visible = true; bushes[2].position.set(18, 0, -10.6);
      place(cop, 18 + k * 4, 0.3 + Math.sin(k * Math.PI) * 4, -11.6 + k * 13.4, -k * Math.PI / 2);
      pose(cop, { armL: [0, 0, -2.6], armR: [0, 0, 2.6], legL: [-0.6 * (1 - k), 0, 0] });
      setFace(cop, 'angry');
      ride(9 + lt * 3, 1.8, 0, lt); setFace(bob, 'shock');
      cam(V(24, 5, 14), V(17, 4.5, -3), 52);
    } },
    { to: L(19).start - 0.1, sky: 'day', shake: 0.4, run(lt) {
      ride(14, 1.8, 0, 0);
      squeeze(horn, lt < 0.5);
      pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] }); setFace(bob, 'happy');
      place(cop, 22, 0.3, 1.8, -Math.PI / 2);
      pose(cop, { armL: [0, 0, -2.6], armR: [0, 0, 2.6] }); setFace(cop, 'shock');
      cam(V(25, 6.2, 5.5), V(15.2, 5.4, 1.6), 46);
      honkText(fx, lt);
    } },
    { to: L(20).start - 0.1, sky: 'day', run(lt) {
      place(cop, 22, 0.3, 1.8, -Math.PI / 2);
      pose(cop, { armL: [0, 0, -0.2], armR: [0, 0, 0.2] }); setFace(cop, 'shock');
      cop.userData.hat.visible = false; cop.userData.hat.userData.hair.visible = true;
      flyingHat.visible = true;
      flyingHat.position.set(22 - lt * 1.5, 5.9 + lt * 9, 1.8 - lt * 5); flyingHat.rotation.set(lt * 5, lt * 7, lt * 3);
      cam(V(13, 4.6, 6), V(21 - lt * 0.6, 5.6 + lt * 2.6, 0.8 - lt * 1.5), 54);
    } },
    { to: L(21).start - 0.1, sky: 'day', run(lt) {
      const x = -10 + lt * 10;
      ride(x, -1.2, 0, lt, 10); setFace(bob, 'happy');
      police.visible = true; police.position.set(x - 11 + Math.sin(lt * 2) * 0.6, 0, -1.6);
      seat(cop, police); setFace(cop, 'angry');
      const on = Math.floor(lt * 8) % 2;
      police.userData.lights[0].emissiveIntensity = on ? 3 : 0.1;
      police.userData.lights[1].emissiveIntensity = on ? 0.1 : 3;
      cam(V(x + 14, 3.0, -7.0), V(x - 4, 4.0, -1.3), 48);
    } },
    { to: L(22).start - 0.1, sky: 'day', run(lt, d) {
      place(cop, 0, 0, -1, 0);
      pose(cop, { head: [0, Math.sin(lt * 5) * 0.6, 0], armL: [0, 0, -0.3], armR: [-0.4, 0, 0.6] });
      setFace(cop, 'confused');
      police.visible = true; police.position.set(-9, 0, 2.5); police.rotation.y = -0.3;
      ride(-30 + Math.max(0, lt - d * 0.45) * 60, -6.5, 0, lt, 14); setFace(bob, 'happy');
      cam(V(0.5, 4.8, 9.5), V(0, 4.4, -1), 46);
      fx.push({ text: '?', x: 0.66, y: 0.3, size: 150, rot: 0.15, color: '#ffffff', comic: true });
    } },
    { to: L(23).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
      place(bob, 0, 0.3, 6.5, lerp(0, Math.PI, ease((lt - 0.3) / (d - 0.4))));
      setFace(bob, 'smug');
      cam(V(0.3, 4.6, lerp(-3.2, -1.5, ease(lt / d))), V(0, 4.6, 6.5), 40);
    } },
    { to: L(24).start - 0.1, sky: 'day', sparkle: true, run(lt, d) {
      place(bob, 0, 0.3, 6.5, Math.PI);
      mailbag.visible = true;
      const k = ease(lt / 0.35);
      pose(bob, { armR: [0, 0, lerp(0.1, 2.75, k)], armL: [0, 0, -0.15] });
      letters[0].visible = true;
      setFace(bob, 'happy');
      mailbox.visible = true; mailbox.position.set(-3.2, 0.3, 6.0); mailbox.rotation.y = Math.PI / 2;
      mailbox.userData.flag.rotation.x = k * -1.4;
      cam(V(0.6, 3.6, lerp(-5.0, -3.4, ease(lt / d))), V(-0.6, 5.2, 6.5), 56);
    } },
  ];
}
