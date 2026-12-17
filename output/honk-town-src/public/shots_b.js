// Acts 3-4: the ticket, Grandma's revenge, the honk battle, jail.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { JAIL } from './world.js';

export default function actThreeFour(tl, A) {
  const { L, W, E, cam, ride, parkBike, place, squeeze, honkText } = makeKit(tl, A);
  const { bob, grandma, cop, npcs, bike, car1, letters, mailbag, fx, net, bushes, gHorn, overlays, houses } = A;
  const horn = bike.userData.horn;
  const bigHorn = () => { horn.scale.setScalar(1.5); horn.position.set(1.8, 4.4, 1.45); };

  const coverEars = ch => pose(ch, { armL: [-2.75, 0, 0.35], armR: [-2.75, 0, -0.35] });
  const grandmaHorn = (gx, gz, ry, on) => {
    gHorn.visible = true;
    const fwd = V(Math.sin(ry), 0, Math.cos(ry));
    gHorn.position.set(gx + 2.4 + fwd.x * 0.6, 4.3, gz + fwd.z * 0.6);
    gHorn.rotation.set(0, ry - Math.PI / 2, 0);
    squeeze(gHorn, on);
  };
  const jail = (lt, gFace, bFace, gTilt = 0) => {
    place(grandma, JAIL.x - 1.6, 1.95, JAIL.z - 3.4, 0);
    pose(grandma, { sit: true, head: [gTilt * 0.4, 0, gTilt * 0.5] }); setFace(grandma, gFace);
    place(bob, JAIL.x + 1.6, 1.95, JAIL.z - 3.4, 0);
    pose(bob, { sit: true }); setFace(bob, bFace);
  };

  return [
    { to: L(25).start - 0.1, sky: 'day', run(lt) {
      place(grandma, 0, 0.7, -12.2, 0); pose(grandma, { armR: [-0.6 * ease(lt - 1), 0, 0] }); setFace(grandma, 'neutral');
      place(bob, 0.5, 0.3, -9.4, Math.PI); mailbag.visible = true;
      pose(bob, { armR: [-1.45, 0, 0] }); setFace(bob, 'happy');
      letters[0].visible = true;
      cam(V(9, 5.2, -9.5), V(0.2, 4.8, -10.8), 46);
    } },
    { to: L(26).start - 0.1, sky: 'day', run(lt, d) {
      place(grandma, 0, 0.7, -12.2, 0);
      pose(grandma, { armR: [-1.25, 0, -0.35], armL: [-1.25, 0, 0.35], head: [0.25, 0, 0] });
      letters[1].visible = true; setFace(grandma, 'neutral');
      cam(V(0.4, 6.0, lerp(-6.8, -7.8, ease(lt / d))), V(0, 4.7, -12.2), 44);
    } },
    { to: L(28).start - 0.1, sky: 'day', run(lt) {
      place(grandma, 0, 0.7, -12.2, 0);
      pose(grandma, { armR: [-1.25, 0, -0.35], armL: [-1.25, 0, 0.35] });
      letters[1].visible = true; setFace(grandma, lt > L(27).start - L(26).start ? 'shock' : 'neutral');
      cam(V(0.4, 5.6, -7.0), V(0, 5.2, -12.2), 44);
      overlays.ticket = { reason: tl.lines[26].words[0].t, t: lt };
    } },
    { to: L(29).start - 0.1, sky: 'day', sparkle: true, run(lt, d) {
      place(bob, 0.5, 0.3, -9.4, 0); mailbag.visible = true;
      pose(bob, { armL: [0, 0, -0.3], armR: [0, 0, 0.3] }); setFace(bob, 'smug');
      cam(V(0.9, 4.9, lerp(-4.4, -5.4, ease(lt / d))), V(0.5, 5.0, -9.4), 40);
    } },
    { to: L(30).start - 0.04, sky: 'day', run(lt) {
      parkBike(0, -3.4, 0); mailbag.visible = true;
      place(bob, -0.94, 2.44, -3.4, Math.PI / 2); pose(bob, { ride: 0 }); setFace(bob, 'smug');
      const k = ease(lt / 0.8);
      place(grandma, lerp(4, 2.4, k), 0.3, -6.4, 0);
      pose(grandma, { armR: [lerp(0, -1.5, k), 0, lerp(0, 0.2, k)] }); setFace(grandma, 'determined');
      cam(V(8.5, 5.2, 2.5), V(1.4, 4.4, -4.6), 46);
    } },
    { to: L(31).start - 0.1, sky: 'day', shake: 0.45, run(lt) {
      parkBike(0, -3.4, 0); mailbag.visible = true;
      place(bob, -0.94, 2.44, -3.4, Math.PI / 2); pose(bob, { ride: 0 }); setFace(bob, 'shock');
      squeeze(horn, lt < 0.6);
      place(grandma, 2.4, 0.3, -6.4, 0); pose(grandma, { armR: [-1.5, 0, 0.2] }); setFace(grandma, 'happy');
      cam(V(7, 5.6, -0.2), V(1.6, 5.2, -4.6), 48);
      honkText(fx, lt, { color: '#ff5a3c', size: 270 });
    } },
    { to: L(32).start - 0.1, sky: 'day', speed: true, run(lt) {
      const y = 60 + lt * 8;
      place(bob, 0, y, -30, 0); bob.rotation.set(0.2, lt * 1.4, Math.sin(lt * 5) * 0.3);
      mailbag.visible = true;
      pose(bob, { armL: [0, 0, -2.7 + Math.sin(lt * 18) * 0.3], armR: [0, 0, 2.7 - Math.sin(lt * 18) * 0.3], legL: [0.5, 0, 0], legR: [-0.5, 0, 0] });
      setFace(bob, 'shock');
      cam(V(1, y + 2.6, -18.5), V(0, y + 4.2, -30), 40);
    } },
    { to: L(33).start - 0.1, sky: 'day', run(lt) {
      place(grandma, 0, 0.3, -6.2, 0);
      pose(grandma, { armL: [0, 0, -2.7 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.7 - Math.sin(lt * 8) * 0.15] }); setFace(grandma, 'happy');
      const b = bushes[4]; b.visible = true; b.position.set(3.5, 0, -11.5);
      place(bob, 3.5, 6.3, -11.5, 0); bob.rotation.set(0, 0, Math.PI); mailbag.visible = true;
      pose(bob, { legL: [0, 0, 0.3 + Math.sin(lt * 12) * 0.25], legR: [0, 0, -0.3 - Math.sin(lt * 12) * 0.25] });
      cam(V(1.2, 4.6, 3.2), V(1.2, 4.6, -8), 50);
      overlays.score = { g: 1, b: 0, t: lt };
    } },
    { to: L(34).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
      place(bob, 0, 0.3, 6.6, Math.PI); mailbag.visible = true;
      pose(bob, { armL: [0, 0, -0.35], armR: [0, 0, 0.35] }); setFace(bob, 'angry');
      cam(V(0.4, 2.0, lerp(-0.6, 1.6, ease(lt / d))), V(0, 5.0, 6.6), 40, 0.05);
    } },
    { to: L(35).start - 0.1, sky: 'morning', run(lt) {
      const x = -10 + lt * 5;
      ride(x, 1.8, 0, lt); bigHorn(); mailbag.visible = true; setFace(bob, 'determined');
      cam(V(x + 11, 3.4, -7.5), V(x + 0.5, 5.2, 1.8), 50);
      fx.push({ text: 'EVEN BIGGER', x: 0.5, y: 0.17, size: 100, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    { to: L(36).start - 0.1, sky: 'morning', run(lt, d) {
      place(grandma, 0, 0.7, -12.2, 0);
      pose(grandma, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] }); setFace(grandma, 'smug');
      cam(V(0.5, lerp(2.6, 3.4, ease(lt / d)), -4.5), V(0, 5.2, -12.2), 44);
    } },
    { to: L(37).start - 0.1, sky: 'morning', sparkle: true, run(lt) {
      place(grandma, 0, 0.7, -12.2, 0);
      pose(grandma, { armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(grandma, 'determined');
      gHorn.visible = true; gHorn.position.set(2.3, 4.0 + Math.min(1, lt * 2) * 0.8, -10.8); gHorn.rotation.set(0, -Math.PI / 2, 0.25);
      cam(V(-4.5, 5.8, -4.6), V(0.8, 5.0, -11.4), 46);
    } },
    { to: L(39).start - 0.1, sky: 'morning', shake: 0.5, run(lt) {
      const honk = lt >= L(38).start - L(37).start;
      ride(0, -1.0, Math.PI / 2, 0); bigHorn(); mailbag.visible = true;
      pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] }); setFace(bob, honk ? 'happy' : 'determined');
      squeeze(horn, honk);
      cam(V(10.5, 6.4, -3.6), V(-0.2, 5.2, -1.4), 46);
      if (honk) honkText(fx, lt - (L(38).start - L(37).start), { size: 290 });
    } },
    { to: L(41).start - 0.1, sky: 'morning', shake: 0.7, run(lt) {
      const honk = lt >= L(40).start - L(39).start;
      place(grandma, 0, 0.3, -6.4, 0);
      pose(grandma, { armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(grandma, honk ? 'happy' : 'determined');
      grandmaHorn(0, -6.4, 0, honk);
      gHorn.scale.setScalar(1.3);
      cam(V(-3.0, 5.6, 4.0), V(0.6, 5.0, -6.4), 44);
      if (honk) honkText(fx, lt - (L(40).start - L(39).start), { size: 330, color: '#ff5a3c', rot: 0.1, text: 'HOOONK!' });
    } },
    // "Windows shook. Cars jumped. The whole town woke up."
    { to: W(41, 2) - 0.05, sky: 'morning', shake: 0.9, run(lt) {
      const h = houses[13]; h.position.x += Math.sin(lt * 70) * 0.25;
      cam(V(h.position.x + 6, 6, 2), V(h.position.x, 6.5, h.position.z), 50);
      fx.push({ text: 'RATTLE', x: 0.5, y: 0.2, size: 110, rot: 0.08, color: '#ffffff', comic: true });
    } },
    { to: W(41, 4) - 0.05, sky: 'morning', run(lt) {
      car1.visible = true; car1.position.set(10, Math.abs(Math.sin(lt * 9)) * 2.2, -2.4); car1.rotation.set(0, 0.2, Math.sin(lt * 9) * 0.12);
      cam(V(17, 3, 5), V(10, 2.5, -2.4), 48);
      fx.push({ text: 'BOING!', x: 0.5, y: 0.2, size: 120, rot: -0.08, color: '#ffd23c', comic: true });
    } },
    { to: L(42).start - 0.1, sky: 'morning', run(lt) {
      for (const [i, n] of npcs.entries()) {
        place(n, -3.6 + i * 3.6, 0.3, 7, Math.PI); coverEars(n); setFace(n, 'shock');
        n.position.y += Math.abs(Math.sin(lt * 10 + i)) * 0.4;
      }
      cam(V(0, 4.4, -6.5), V(0, 4.6, 7), 56);
    } },
    { to: L(43).start - 0.1, sky: 'morning', run(lt, d) {
      ride(0, -1.6, Math.PI / 2, 0); bigHorn(); mailbag.visible = true; setFace(bob, 'angry');
      pose(bob, { ride: 0, armR: [-1.6, 0, -0.2] });
      place(grandma, 0, 0.3, -6.6, 0); pose(grandma, { armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(grandma, 'angry');
      grandmaHorn(0, -6.6, 0, false); gHorn.scale.setScalar(1.3);
      const k = ease(lt / d);
      place(cop, lerp(-14, -8, k), 0.3, -4, Math.PI / 2); pose(cop, { walk: lt * 6, amp: 0.3 }); setFace(cop, 'smug');
      cam(V(17, 10, 12), V(-3, 3.8, -4), 50);
      fx.push({ text: '🤫', x: 0.28, y: 0.32, size: 90, rot: 0, color: '#ffffff' });
    } },
    { to: L(44).start - 0.1, sky: 'morning', shake: 0.25, run(lt) {
      ride(0, -1.6, Math.PI / 2, 0); bigHorn(); mailbag.visible = true; setFace(bob, 'shock');
      place(grandma, 0, 0.3, -6.6, 0); setFace(grandma, 'shock'); pose(grandma, { armL: [0, 0, -2.4], armR: [0, 0, 2.4] });
      place(cop, 0, 0.3, 8.0, Math.PI); pose(cop, { armL: [-2.6, 0, 0], armR: [-2.6, 0, 0] }); setFace(cop, 'happy');
      const h = lerp(10, 4.2, ease(lt / 0.35));
      net.visible = true; net.scale.setScalar(2.4);
      net.rotation.set(-Math.PI / 2, 0, 0); net.position.set(0, h, -4.1 + 5.3 * 2.4);
      cam(V(17, 10, 12), V(0, 4, -3.5), 48);
      if (lt > 0.35) fx.push({ text: 'GOTCHA!', x: 0.5, y: 0.2, size: 140, rot: -0.06, color: '#ffd23c', comic: true });
    } },
    { to: L(45).start - 0.1, sky: 'room', run(lt, d) {
      jail(lt, 'angry', 'angry');
      cam(V(JAIL.x + lerp(-3, 0, ease(lt / d)), 5.2, JAIL.z + 11), V(JAIL.x, 4.2, JAIL.z - 3), 46);
    } },
    { to: L(46).start - 0.1, sky: 'room', run(lt, d) {
      jail(lt, 'deadpan', 'deadpan');
      cam(V(JAIL.x, 4.8, JAIL.z + lerp(7.5, 6.2, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 3.4), 42);
    } },
    { to: L(47).start - 0.1, sky: 'room', run(lt) {
      const sleep = lt > 1.2;
      jail(lt, sleep ? 'sleep' : 'deadpan', sleep ? 'angry' : 'deadpan', sleep ? 1 : 0);
      if (sleep) coverEars(bob);
      cam(V(JAIL.x, 4.8, JAIL.z + 6.2), V(JAIL.x, 4.6, JAIL.z - 3.4), 42);
      if (sleep) fx.push({ text: 'SNOOORE', x: 0.32, y: 0.24 + Math.sin(lt * 6) * 0.01, size: 100 + Math.abs(Math.sin(lt * 2.9)) * 40, rot: -0.12, color: '#ffffff', comic: true });
    } },
    { to: L(48).start - 0.1, sky: 'room', run(lt, d) {
      jail(lt, 'sleep', 'angry', 1); coverEars(bob);
      cam(V(JAIL.x + 1.8, 5.0, JAIL.z + lerp(3.2, 2.2, ease(lt / d))), V(JAIL.x + 1.6, 5.2, JAIL.z - 3.4), 40);
      fx.push({ text: 'z', x: 0.25, y: 0.32 - (lt % 1) * 0.06, size: 80, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
      fx.push({ text: 'Z', x: 0.18, y: 0.24 - ((lt + 0.5) % 1) * 0.06, size: 110, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
    } },
    { to: tl.total, sky: 'room', run(lt, d) {
      jail(lt, 'sleep', 'deadpan', 1);
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(11, 13, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 2), 48);
      overlays.score = { g: 2, b: 0, t: lt };
    } },
  ];
}
