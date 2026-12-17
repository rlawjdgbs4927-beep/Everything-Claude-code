// EP2 acts 1-2: release from jail, the confiscated horns, the quiet week, the duck.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION, JAIL } from './world.js';

export default function episodeTwoA(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, E, cam, ride, parkBike, place, squeeze } = kit;
  const { bob, grandma, cop, npcs, bike, car1, car2, police, mailbox, letters, mailbag, fx, bushes, bushCops, gHorn, bHorn, duck, overlays } = A;
  const S = STATION;
  const coverEars = ch => pose(ch, { armL: [-2.75, 0, 0.35], armR: [-2.75, 0, -0.35] });
  const zz = (x, y, lt) => {
    fx.push({ text: 'z', x, y: y - (lt % 1) * 0.06, size: 70, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
    fx.push({ text: 'Z', x: x + 0.08, y: y - 0.08 - ((lt + 0.5) % 1) * 0.06, size: 96, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
  };
  // Hold a prop in a character's hand (bell pointing forward when the arm is raised).
  const hold = (ch, obj, side = 'R', s = 1) => {
    const arm = ch.userData[side === 'R' ? 'armR' : 'armL'];
    arm.add(obj); obj.visible = true;
    obj.position.set(side === 'R' ? 0.35 : -0.35, -2.0, 0.35);
    obj.rotation.set(0, 0, -Math.PI / 2); obj.scale.setScalar(s);
  };
  const duckOnBike = (on = 0) => {
    bike.userData.horn.visible = false;
    duck.visible = true;
    const dir = bike.rotation.y;
    const f = V(2.7, 0, 0).applyAxisAngle(V(0, 1, 0), dir);
    duck.position.set(bike.position.x + f.x, 3.0, bike.position.z + f.z);
    duck.rotation.set(0, dir, 0);
    duck.userData.body.scale.set(1 + on * 0.25, 1 - on * 0.4, 1 + on * 0.25);
  };
  const jailPair = (gFace, bFace, standing = false) => {
    const y = standing ? 0.3 : 1.95;
    place(grandma, JAIL.x - 1.6, y, JAIL.z - (standing ? 1.5 : 3.4), 0);
    pose(grandma, standing ? {} : { sit: true, head: [gFace === 'sleep' ? 0.4 : 0, 0, gFace === 'sleep' ? 0.5 : 0] }); setFace(grandma, gFace);
    place(bob, JAIL.x + 1.6, y, JAIL.z - (standing ? 1.5 : 3.4), 0);
    pose(bob, standing ? {} : { sit: true }); setFace(bob, bFace);
  };
  // cop at the station door, Bob and Grandma on the sidewalk facing him
  const stationTrio = () => {
    place(cop, S.x, 0.5, -13.0, 0);
    place(bob, S.x + 2.6, 0.3, -8.6, Math.PI * 0.92); mailbag.visible = true;
    place(grandma, S.x - 2.4, 0.3, -8.8, Math.PI * 1.08);
  };

  return [
    // 1 "Remember Bob and Grandma?"
    { to: L(2).start - 0.1, sky: 'room', run(lt, d) {
      jailPair('sleep', 'deadpan');
      cam(V(JAIL.x, 5.2, JAIL.z + lerp(13, 10.5, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 2.5), 46);
      overlays.score = { g: 2, b: 0, t: lt };
      zz(0.28, 0.42, lt);
    } },
    // 2 "After one night in jail, the police let them go."
    { to: L(3).start - 0.1, sky: 'room', run(lt, d) {
      jailPair('neutral', 'neutral', true);
      place(cop, JAIL.x + 3.2, 0.3, JAIL.z + 6.8, -Math.PI / 2);
      pose(cop, { armR: [0, 0, lerp(0.1, 1.5, ease(lt / 0.6))] });
      setFace(cop, 'deadpan');
      cam(V(JAIL.x - 1, 6.0, JAIL.z + 17), V(JAIL.x + 0.8, 4.2, JAIL.z + 2), 46);
    } },
    // 3 "Not because they were sorry."
    { to: L(4).start - 0.1, sky: 'day', run(lt) {
      const z = -11.5 + lt * 2.4;
      place(grandma, S.x - 1.4, 0.3, z, 0); pose(grandma, { walk: lt * 9, amp: 0.5 }); setFace(grandma, 'smug');
      place(bob, S.x + 1.4, 0.3, z, 0); pose(bob, { walk: lt * 9 + 1, amp: 0.5 }); setFace(bob, 'smug');
      mailbag.visible = true;
      cam(V(S.x + 0.5, 5.4, z + 12), V(S.x, 4.4, z), 46);
    } },
    // 4 "Because nobody in the station could sleep."
    { to: L(5).start - 0.1, sky: 'room', dark: true, run(lt) {
      place(grandma, JAIL.x - 1.6, 1.95, JAIL.z - 3.4, 0);
      pose(grandma, { sit: true, head: [0.4, 0, 0.5] }); setFace(grandma, 'sleep');
      [cop, bushCops[0]].forEach((c, i) => {
        place(c, JAIL.x + [-4.4, 4.4][i], 0.3, JAIL.z + 7.0, Math.PI + [0.5, -0.5][i]);
        coverEars(c); setFace(c, i === 1 ? 'angry' : 'deadpan');
        c.position.y += Math.abs(Math.sin(lt * 3 + i)) * 0.15;
      });
      cam(V(JAIL.x, 5.6, JAIL.z + 17), V(JAIL.x - 0.8, 3.8, JAIL.z - 1), 46);
      fx.push({ text: 'SNOOORE', x: 0.5, y: 0.2 + Math.sin(lt * 6) * 0.01, size: 110 + Math.abs(Math.sin(lt * 2.9)) * 40, rot: -0.08, color: '#ffffff', comic: true });
    } },
    // 5 "But there was one rule."
    { to: L(6).start - 0.1, sky: 'day', run(lt, d) {
      place(cop, S.x, 0.5, -13.0, 0);
      pose(cop, { armR: [0, 0, lerp(0.1, 2.9, ease(lt / 0.4))] });
      setFace(cop, 'determined');
      cam(V(S.x + 0.6, lerp(3.6, 4.2, ease(lt / d)), -6.2), V(S.x, 5.4, -13), 42, 0.04);
      if (lt > 0.4) fx.push({ text: '☝️', x: 0.66, y: 0.28, size: 110, rot: 0, color: '#ffffff' });
    } },
    // 6 "The police took both horns."
    { to: L(7).start - 0.1, sky: 'day', run(lt) {
      stationTrio();
      parkBike(S.x + 6, -4.0, Math.PI); bike.userData.horn.visible = false;
      const up = ease(lt / 0.5);
      pose(cop, { armL: [-1.4 * up, 0, 0], armR: [-1.4 * up, 0, 0] }); setFace(cop, 'smug');
      hold(cop, gHorn, 'L', 0.9); hold(cop, bHorn, 'R', 0.9);
      pose(bob, { armL: [0, 0, -0.2], armR: [0, 0, 0.2] }); setFace(bob, 'shock');
      pose(grandma, { armL: [0, 0, -0.4], armR: [0, 0, 0.4] }); setFace(grandma, 'shock');
      cam(V(S.x - 0.6, 5.6, -3.4), V(S.x, 4.8, -12.0), 48);
    } },
    // 7 "No horns. No honking. No more trouble."
    { to: L(8).start - 0.1, sky: 'day', run(lt) {
      place(cop, S.x, 0.5, -13.0, 0);
      pose(cop, { armR: [0, 0, 2.6 + Math.sin(lt * 14) * 0.25] }); setFace(cop, 'determined');
      cam(V(S.x + 0.8, 4.4, -5.8), V(S.x, 5.2, -13), 44);
      const t = lt + L(7).start;
      const items = [[W(7, 0), 'NO HORNS'], [W(7, 2), 'NO HONKING'], [W(7, 4), 'NO MORE TROUBLE']];
      items.forEach(([at, text], i) => {
        if (t < at - 0.05) return;
        const pop = Math.min(1, (t - at) / 0.12);
        fx.push({ text: `🚫 ${text}`, x: 0.5, y: 0.13 + i * 0.075, size: 84 * (0.6 + 0.4 * pop), rot: (i - 1) * 0.04, color: i === 2 ? '#ff5a3c' : '#ffffff', comic: true });
      });
    } },
    // 8 "And for one whole week, Honk Town was quiet."
    { to: L(9).start - 0.1, sky: 'morning', run(lt, d) {
      const k = ease(lt / d);
      car1.visible = car2.visible = true;
      car1.position.set(-24 + lt * 4, 0, -2.2); car2.position.set(20 - lt * 4, 0, 2.2); car2.rotation.y = Math.PI;
      for (const [i, n] of npcs.entries()) { place(n, -10 + i * 8 + lt, 0.3, 7 - (i % 2) * 14, i % 2 ? 0 : Math.PI); pose(n, { walk: lt * 5 + i, amp: 0.4 }); setFace(n, 'calm'); }
      cam(V(lerp(30, 12, k), lerp(46, 26, k), lerp(52, 36, k)), V(0, 3, -4), 46);
      fx.push({ text: '1 WEEK LATER...', x: 0.5, y: 0.15, size: 96, rot: -0.03, color: '#ffd23c', comic: true });
    } },
    // 9a "Birds sang."
    { to: W(9, 2) - 0.05, sky: 'morning', run(lt) {
      cam(V(12, 5.8, -3), V(8, 5.6, -13), 40);
      fx.push({ text: '♪', x: 0.42, y: 0.3 - (lt % 1) * 0.05, size: 100, rot: 0.2, color: '#ffffff' });
      fx.push({ text: '♫', x: 0.58, y: 0.24 - ((lt + 0.5) % 1) * 0.05, size: 90, rot: -0.2, color: '#ffffff' });
      fx.push({ text: '🐦', x: 0.5, y: 0.36 + Math.sin(lt * 8) * 0.01, size: 120, rot: 0, color: '#ffffff' });
    } },
    // 9b "Babies slept."
    { to: L(10).start - 0.1, sky: 'morning', run(lt) {
      cam(V(-8, 7, 4), V(-16, 6.2, -13.5), 38);
      zz(0.5, 0.36, lt);
      fx.push({ text: '👶', x: 0.42, y: 0.42, size: 110, rot: -0.1, color: '#ffffff' });
    } },
    // 10 "Grandma slept like a baby too."
    { to: L(11).start - 0.1, sky: 'room', run(lt) {
      grandma.visible = true;
      grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
      grandma.rotation.set(-Math.PI / 2, 0, 0);
      pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
      setFace(grandma, 'sleep');
      const h = BEDROOM.clone().add(V(0, 3.4, -4.1));
      cam(V(h.x + 3.2 - lt * 0.2, h.y + 7.8 - lt * 0.3, h.z + 4.0), h.clone().add(V(0, 0, 1.2)), 46, 0.3);
      zz(0.62, 0.36, lt);
      fx.push({ text: '🍼', x: 0.36, y: 0.3, size: 90, rot: 0.2, color: '#ffffff' });
    } },
    // 11 "Bob delivered the mail... in total silence."
    { to: L(12).start - 0.1, sky: 'morning', run(lt) {
      const x = -14 + lt * 5;
      ride(x, 1.8, 0, lt, 6); bike.userData.horn.visible = false; mailbag.visible = true;
      setFace(bob, 'deadpan');
      cam(V(x + 10, 4.4, -4.5), V(x, 4.6, 1.8), 48);
      if (lt + L(11).start > W(11, 4)) fx.push({ text: '. . .', x: 0.5, y: 0.22, size: 140, rot: 0, color: '#ffffff', comic: true });
    } },
    // 12 "He was miserable."
    { to: L(13).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
      place(bob, 0, 0.3, 6.6, Math.PI); mailbag.visible = true;
      pose(bob, { armL: [0, 0, -0.1], armR: [0, 0, 0.1], head: [0.15, 0, 0] }); setFace(bob, 'deadpan');
      cam(V(0.3, 4.4, lerp(-1.2, 0.6, ease(lt / d))), V(0, 4.8, 6.6), 40);
      fx.push({ text: '🌧️', x: 0.5, y: 0.2, size: 170, rot: 0, color: '#ffffff' });
    } },
    // 13 "So Bob came up with a plan."
    { to: L(14).start - 0.1, sky: 'day', sparkle: true, run(lt, d) {
      place(bob, 0, 0.3, 6.6, Math.PI); mailbag.visible = true;
      pose(bob, { armR: [-0.4, 0, 0.9], head: [-0.15, 0, 0.08] }); setFace(bob, 'smug');
      cam(V(0.5, 4.8, lerp(-0.2, 1.2, ease(lt / d))), V(0, 5.2, 6.6), 40);
      if (lt + L(13).start > W(13, 6) - 0.1) fx.push({ text: '💡', x: 0.62, y: 0.26, size: 150 + Math.sin(lt * 10) * 10, rot: 0.1, color: '#ffffff' });
    } },
    // 14 "If he couldn't honk..."
    { to: L(15).start - 0.1, sky: 'morning', run(lt) {
      const x = -6 + lt * 6;
      ride(x, 1.8, 0, lt); bike.userData.horn.visible = false; mailbag.visible = true;
      setFace(bob, 'determined');
      cam(V(x + 9, 3.2, -6.5), V(x + 1.5, 4.8, 1.8), 48);
    } },
    // 15 "he would squeak."
    { to: L(16).start - 0.04, sky: 'morning', sparkle: true, run(lt) {
      ride(0, 1.8, 0, 0); mailbag.visible = true; duckOnBike(0);
      pose(bob, { ride: 0 }); setFace(bob, 'happy');
      const a = lerp(0.2, 0.7, ease(lt / 1.2));
      cam(V(2.4 + Math.sin(a) * 10, 5.0, 1.8 - Math.cos(a) * 10), V(2.0, 4.2, 1.8), 46);
      fx.push({ text: 'DUCK MODE', x: 0.5, y: 0.17, size: 100, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 16 "SQUEAK!"
    { to: L(17).start - 0.1, sky: 'morning', shake: 0.35, run(lt) {
      ride(0, 1.8, 0, 0); mailbag.visible = true;
      const on = lt < 0.6 ? 1 : 0;
      duckOnBike(on);
      pose(bob, { ride: 0, armR: [-1.7, 0, -0.1] }); setFace(bob, 'happy');
      cam(V(9.5, 6.4, 7.0), V(1.2, 5.2, 1.6), 48);
      kit.honkText(fx, lt, { text: 'SQUEAK!', color: '#ffe066', size: 240 });
    } },
    // 17 "Grandma flew right out of bed. Again."
    { to: W(17, 6) - 0.05, sky: 'morning', shake: 0.15, run(lt) {
      grandma.visible = true; grandma.rotation.set(0, 0, lt * 6);
      grandma.position.set(Math.sin(lt * 3) * 0.5, 9 + lt * 22, -18);
      pose(grandma, { armL: [0, 0, -2.6], armR: [0, 0, 2.6], legL: [0.4, 0, 0], legR: [-0.4, 0, 0] });
      setFace(grandma, 'shock');
      cam(V(4, 3.0, 2), V(0, 12 + lt * 8, -18), 44);
      fx.push({ text: 'WHOOSH', x: 0.36, y: 0.42, size: 120, rot: -0.3, color: '#ffffff', comic: true, alpha: Math.max(0, 1 - lt * 1.5) });
    } },
    { to: L(18).start - 0.1, sky: 'day', speed: true, run(lt) {
      const y = 70 + lt * 8;
      grandma.visible = true; grandma.position.set(0, y, -30); grandma.rotation.set(0.2, lt * 1.2, Math.sin(lt * 5) * 0.3);
      pose(grandma, { armL: [0, 0, -2.7 + Math.sin(lt * 18) * 0.3], armR: [0, 0, 2.7 - Math.sin(lt * 18) * 0.3], legL: [0.5, 0, 0], legR: [-0.5, 0, 0] });
      setFace(grandma, 'deadpan');
      cam(V(1, y + 2.6, -18.5), V(0, y + 4.2, -30), 40);
      fx.push({ text: 'AGAIN?!', x: 0.5, y: 0.2, size: 140, rot: 0.06, color: '#ffd23c', comic: true });
    } },
    // 18 "But this time, Grandma didn't call the police."
    { to: L(19).start - 0.1, sky: 'day', run(lt, d) {
      const b = bushes[4]; b.visible = true; b.position.set(4, 0, -11.5);
      place(grandma, 1.2, 0.3, -7.4, 0.3);
      pose(grandma, { armL: [0, 0, -0.5], armR: [0, 0, 0.5], head: [0, Math.sin(lt * 2) * 0.2, 0] });
      setFace(grandma, lt > d * 0.5 ? 'smug' : 'angry');
      cam(V(1.8, lerp(4.0, 4.6, ease(lt / d)), lerp(-1.2, -2.4, ease(lt / d))), V(1.2, 4.9, -7.4), 44);
      fx.push({ text: '📞❌', x: 0.68, y: 0.28, size: 100, rot: 0.08, color: '#ffffff' });
    } },
    // 19 "Because the police were busy."
    { to: L(20).start - 0.1, sky: 'day', run(lt) {
      const x = S.x - 40 + lt * 16;
      police.visible = true; police.position.set(x, 0, -2.2);
      kit.seat(cop, police); setFace(cop, 'shock');
      const on = Math.floor(lt * 8) % 2;
      police.userData.lights[0].emissiveIntensity = on ? 3 : 0.1;
      police.userData.lights[1].emissiveIntensity = on ? 0.1 : 3;
      cam(V(x + 13, 3.2, 8), V(x - 1, 3.0, -2.2), 48);
    } },
    // 20 "Someone had stolen the horns."
    { to: L(21).start - 0.1, sky: 'day', shake: 0.25, run(lt, d) {
      place(cop, S.x, 0.5, -13.0, 0);
      pose(cop, { armL: [0, 0, -2.5], armR: [0, 0, 2.5] }); setFace(cop, 'shock');
      cam(V(S.x + 0.4, 4.9, lerp(-5.8, -7.4, ease(lt / d))), V(S.x, 5.2, -13), 42);
      if (lt > 0.3) fx.push({ text: 'STOLEN!', x: 0.5, y: 0.2, size: 170, rot: -0.07, color: '#ff5a3c', comic: true });
    } },
    // 21 "The station was empty. The horns were gone."
    { to: L(22).start - 0.1, sky: 'day', run(lt) {
      place(cop, S.x - 2 + Math.sin(lt * 1.4) * 2, 0.5, -11.8, Math.sin(lt * 2) * 1.2);
      pose(cop, { walk: lt * 6, amp: 0.3, head: [0, Math.sin(lt * 4) * 0.5, 0] }); setFace(cop, 'confused');
      bushCops.slice(0, 2).forEach((c, i) => {
        place(c, S.x + 4 + i * 3.5, 0.3, -10.8 + i, Math.PI + Math.sin(lt * 3 + i));
        pose(c, { head: [0.3, Math.sin(lt * 5 + i) * 0.5, 0] }); setFace(c, 'confused');
      });
      cam(V(S.x + 3, 8.5, 4), V(S.x + 1, 4.0, -11), 50);
      fx.push({ text: '?', x: 0.3, y: 0.3, size: 130, rot: -0.15, color: '#ffffff', comic: true });
      fx.push({ text: '?', x: 0.72, y: 0.32, size: 110, rot: 0.15, color: '#ffffff', comic: true });
    } },
    // 22 "The officer looked at Bob."
    { to: L(23).start - 0.1, sky: 'day', run(lt, d) {
      stationTrio();
      grandma.visible = false;
      cop.rotation.y = lerp(0, 0.55, ease(lt / 0.5));
      pose(cop, { armL: [0, 0, -0.2], armR: [0, 0, 0.2] }); setFace(cop, 'angry');
      parkBike(S.x + 2.9, -7.0, Math.PI / 2); duckOnBike(0); place(bob, S.x + 2.2, 0.3, -8.6, Math.PI * 0.92);
      setFace(bob, 'shock');
      cam(V(S.x + 10, 5.2, lerp(-11.5, -10.5, ease(lt / d))), V(S.x + 1.0, 4.6, -10.6), 46);
    } },
    // 23 "Bob held up his duck. He had an alibi."
    { to: L(24).start - 0.1, sky: 'day', sparkle: true, run(lt) {
      place(bob, S.x + 2.2, 0.3, -8.6, 0.15); mailbag.visible = true;
      const up = ease(lt / 0.5);
      pose(bob, { armL: [-2.9 * up, 0, 0.25], armR: [-2.9 * up, 0, -0.25] }); setFace(bob, 'happy');
      const t = lt + L(23).start;
      const sq = Math.max(0, 1 - Math.abs(t - W(23, 4)) * 5);
      duck.visible = true; duck.position.set(S.x + 2.2, lerp(4.0, 8.6, up), -8.4); duck.rotation.set(0, -Math.PI / 2, 0);
      duck.userData.body.scale.set(1 + sq * 0.25, 1 - sq * 0.4, 1 + sq * 0.25);
      cam(V(S.x + 1.0, 6.4, 4.0), V(S.x + 2.2, 6.4, -8.6), 48);
      if (t > W(23, 5) - 0.1) fx.push({ text: 'ALIBI ✅', x: 0.5, y: 0.16, size: 120, rot: -0.05, color: '#7dff8a', comic: true });
    } },
  ];
}
