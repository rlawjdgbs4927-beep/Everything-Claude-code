// EP3 acts 3-4: the jailbreak deal, the honk wake-up call, Grandma's ticket, Bob fired.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION, JAIL } from './world.js';
import { WINDOW } from './shots_ep3a.js';

export default function episodeThreeB(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, ride, place, squeeze, honkText } = kit;
  const { bob, grandma, cop, bike, fx, bushes, gHorn, bobCop, grandmaCop, overlays, flyingHat } = A;
  const S = STATION;
  const t0 = n => L(n).start;
  const hold = (ch, obj, side = 'R', s = 1) => {
    const arm = ch.userData[side === 'R' ? 'armR' : 'armL'];
    arm.add(obj); obj.visible = true;
    obj.position.set(side === 'R' ? 0.35 : -0.35, -2.0, 0.35);
    obj.rotation.set(0, 0, -Math.PI / 2); obj.scale.setScalar(s);
  };
  const noHat = ch => { ch.userData.hat.visible = false; ch.userData.hat.userData.hair.visible = true; };
  // inside the jail set: the officer behind bars, Bob outside them
  const jailCell = (copFace, out = 0) => {
    place(cop, JAIL.x + lerp(0, 2.2, out), out > 0 ? 0.3 : 1.95, JAIL.z + lerp(-3.4, 6.0, out), out > 0.5 ? Math.PI : 0);
    noHat(cop);
    pose(cop, out > 0 && out < 1 ? { walk: out * 14, amp: 0.6 } : out ? {} : { sit: true }); setFace(cop, copFace);
  };
  const bush = () => { const b = bushes[4]; b.visible = true; b.position.set(4, 0, -11.5); };

  return [
    // 25 "But Bob had one last idea."
    { to: L(26).start - 0.1, sky: 'dusk', dark: true, sparkle: true, run(lt, d) {
      place(bobCop, 0, 0.3, 6.6, Math.PI);
      pose(bobCop, { armR: [-0.4, 0, 0.9], head: [-0.15, 0, 0.08] }); setFace(bobCop, lt > d * 0.5 ? 'smug' : 'deadpan');
      cam(V(0.5, 4.8, lerp(-0.6, 0.8, ease(lt / d))), V(0, 5.2, 6.6), 40);
      if (lt > d * 0.5) fx.push({ text: '💡', x: 0.62, y: 0.26, size: 150 + Math.sin(lt * 10) * 10, rot: 0.1, color: '#ffffff' });
    } },
    // 26 "He went to the jail,"
    { to: L(27).start - 0.1, sky: 'room', run(lt, d) {
      jailCell('deadpan');
      const x = JAIL.x + lerp(9, 3.2, ease(lt / d));
      place(bobCop, x, 0.5, JAIL.z + 6.8, -Math.PI / 2); pose(bobCop, { walk: lt * 10, amp: 0.6 }); setFace(bobCop, 'determined');
      cam(V(JAIL.x + 1, 5.6, JAIL.z + 17), V(JAIL.x + 1, 4.2, JAIL.z + 2), 48);
    } },
    // 27 "and let the officer out."
    { to: L(28).start - 0.1, sky: 'room', run(lt, d) {
      const out = ease((lt - 0.2) / (d - 0.4));
      jailCell(out > 0.3 ? 'happy' : 'shock', Math.max(0.001, out));
      place(bobCop, JAIL.x + 3.2, 0.5, JAIL.z + 6.8, -Math.PI / 2 - 0.4); pose(bobCop, { armL: [0, 0, -1.2] }); setFace(bobCop, 'smug');
      cam(V(JAIL.x + 1, 5.6, JAIL.z + 17), V(JAIL.x + 1.4, 4.2, JAIL.z + 2), 48);
      if (lt + t0(27) > W(27, 3)) fx.push({ text: 'CLANK!', x: 0.5, y: 0.2, size: 120, rot: -0.06, color: '#ffffff', comic: true });
    } },
    // 28 "On one condition."
    { to: L(29).start - 0.1, sky: 'room', run(lt) {
      place(cop, JAIL.x - 0.8, 0.3, JAIL.z + 7.6, Math.PI / 2); noHat(cop); setFace(cop, 'neutral');
      place(bobCop, JAIL.x + 1.8, 0.5, JAIL.z + 7.6, -Math.PI / 2);
      pose(bobCop, { armR: [0, 0, lerp(0.1, 2.9, ease(lt / 0.4))] }); setFace(bobCop, 'determined');
      cam(V(JAIL.x + 0.6, 5.0, JAIL.z + 14.5), V(JAIL.x + 0.5, 5.0, JAIL.z + 7.6), 44);
      if (lt > 0.4) fx.push({ text: '☝️', x: 0.68, y: 0.3, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 29 "Bob whispered something in his ear."
    { to: L(30).start - 0.1, sky: 'room', run(lt, d) {
      place(cop, JAIL.x - 0.8, 0.3, JAIL.z + 7.6, Math.PI / 2); noHat(cop); setFace(cop, 'confused');
      place(bobCop, JAIL.x + lerp(1.8, 0.6, ease(lt / 0.5)), 0.5, JAIL.z + 7.6, -Math.PI / 2);
      pose(bobCop, { armR: [-1.0, 0, -0.9], head: [0, 0, -0.2] }); setFace(bobCop, 'smug');
      cam(V(JAIL.x - 0.1, 5.6, lerp(JAIL.z + 12.5, JAIL.z + 11.5, ease(lt / d))), V(JAIL.x - 0.1, 5.3, JAIL.z + 7.6), 40);
      fx.push({ text: 'psst...', x: 0.5, y: 0.24, size: 100, rot: -0.05, color: '#ffffff', comic: true });
      fx.push({ text: '🤫', x: 0.62, y: 0.34, size: 90, rot: 0, color: '#ffffff' });
    } },
    // 30 "The officer smiled."
    { to: L(31).start - 0.1, sky: 'room', sparkle: true, run(lt, d) {
      place(cop, JAIL.x - 0.8, 0.3, JAIL.z + 7.6, Math.PI / 2 - 0.5); noHat(cop);
      setFace(cop, lt > 0.5 ? 'happy' : 'smug');
      cam(V(JAIL.x + 2.2, 5.0, lerp(JAIL.z + 12.4, JAIL.z + 11.6, ease(lt / d))), V(JAIL.x - 0.8, 5.0, JAIL.z + 7.6), 38);
    } },
    // 31 "The next morning, Grandma woke up to a very familiar sound."
    { to: L(32).start - 0.04, sky: 'room', run(lt) {
      grandma.visible = true;
      grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
      grandma.rotation.set(-Math.PI / 2, 0, 0);
      pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
      const late = lt + t0(31) > W(31, 9);
      setFace(grandma, late ? 'shock' : 'sleep');
      const h = BEDROOM.clone().add(V(0, 3.4, -4.1));
      cam(V(h.x + 3.4 - lt * 0.2, h.y + 8.2 - lt * 0.3, h.z + 4.2), h.clone().add(V(0, 0, 1.2)), 46, 0.3);
      if (!late) fx.push({ text: 'Z', x: 0.68, y: 0.3 - (lt % 1) * 0.06, size: 96, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
    } },
    // 32 "HONK! HONK!"
    { to: L(33).start - 0.1, sky: 'morning', shake: 0.5, run(lt) {
      const t = lt + t0(32);
      const ws = tl.lines[31].words.map(w => w.t);
      const idx = ws.reduce((n, w, i) => (t >= w - 0.02 ? i : n), -1);
      const since = idx >= 0 ? t - ws[idx] : 0;
      place(cop, WINDOW.x, 0.3, -9.4, Math.PI);
      pose(cop, { armR: [-2.4, 0, 0], armL: [0, 0, -0.4] }); setFace(cop, 'happy');
      hold(cop, gHorn, 'R', 1.0); squeeze(gHorn, idx >= 0 && since < 0.5);
      const v = [[WINDOW.x + 7, 3.6, -3], [WINDOW.x - 6, 2.8, -2.5]][Math.max(0, idx)];
      cam(V(...v), V(WINDOW.x, 5.6, -11.5), 50);
      if (idx >= 0) honkText(fx, since, { size: 250 + idx * 50, rot: idx ? 0.1 : -0.12, color: idx ? '#ff5a3c' : '#ffd23c' });
    } },
    // 33 "Grandma flew right out of bed."
    { to: L(34).start - 0.1, sky: 'morning', shake: 0.15, run(lt) {
      grandma.visible = true; grandma.rotation.set(0, 0, lt * 6);
      grandma.position.set(Math.sin(lt * 3) * 0.5, 9 + lt * 24, -18);
      pose(grandma, { armL: [0, 0, -2.6], armR: [0, 0, 2.6], legL: [0.4, 0, 0], legR: [-0.4, 0, 0] });
      setFace(grandma, 'shock');
      cam(V(4, 3.0, 2), V(0, 12 + lt * 9, -18), 44);
      fx.push({ text: 'WHOOSH', x: 0.36, y: 0.42, size: 120, rot: -0.3, color: '#ffffff', comic: true, alpha: Math.max(0, 1 - lt * 1.5) });
    } },
    // 34 "And landed in a bush. Again."
    { to: L(35).start - 0.1, sky: 'day', run(lt) {
      bush();
      grandma.visible = true; grandma.position.set(4, 6.3 - Math.max(0, 0.25 - lt) * 8, -11.5); grandma.rotation.set(0, 0, Math.PI);
      pose(grandma, { legL: [0, 0, 0.25 + Math.sin(lt * 14) * 0.25], legR: [0, 0, -0.25 - Math.sin(lt * 14) * 0.25] });
      cam(V(7.5, 4, -2), V(4, 3.5, -11.5), 46);
      if (lt + t0(34) > W(34, 4) - 0.1) fx.push({ text: 'AGAIN!', x: 0.5, y: 0.18, size: 130, rot: -0.05, color: '#ffd23c', comic: true });
    } },
    // 35 "Bob was ready."
    { to: L(36).start - 0.1, sky: 'day', sparkle: true, run(lt, d) {
      bush();
      grandma.visible = true; grandma.position.set(4, 6.3, -11.5); grandma.rotation.set(0, 0, Math.PI);
      place(bobCop, 0.6, 0.5, -8.0, 0.5);
      pose(bobCop, { armR: [-1.9, 0, 0.2] }); setFace(bobCop, 'smug');
      cam(V(-1.2, 5.0, lerp(-1.0, -2.0, ease(lt / d))), V(1.6, 4.8, -9), 46);
      fx.push({ text: '📒', x: 0.4, y: 0.36, size: 120, rot: -0.2, color: '#ffffff' });
    } },
    // 36 "He gave her a ticket."  37 "For flying without a license."
    { to: L(38).start - 0.1, sky: 'day', run(lt) {
      bush();
      place(grandma, 3.2, 0.3, -8.4, -0.4);
      pose(grandma, { armL: [0, 0, -0.5], armR: [0, 0, 0.5] }); setFace(grandma, lt + t0(36) > t0(37) ? 'shock' : 'confused');
      cam(V(2.6, 4.9, -3.0), V(3.2, 5.0, -8.4), 44);
      overlays.ticket = { t: lt, reason: t0(37), name: 'GRANDMA', why: ['FLYING WITHOUT', 'A LICENSE ✈️'] };
    } },
    // 38 "Grandma, three. Bob, two."
    { to: L(39).start - 0.1, sky: 'day', run(lt) {
      place(bobCop, 0.6, 0.5, -8.0, 0.2);
      pose(bobCop, { armL: [0, 0, -2.7 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.7 - Math.sin(lt * 8) * 0.15] }); setFace(bobCop, 'happy');
      place(grandma, 3.6, 0.3, -8.6, -0.4); setFace(grandma, 'deadpan');
      cam(V(2.0, 5.2, 1.5), V(2.0, 4.8, -8.4), 48);
      overlays.score = { g: 3, b: 2, t: lt };
    } },
    // 39 "Grandma was furious."
    { to: L(40).start - 0.1, sky: 'day', run(lt, d) {
      place(grandma, 3.6, 0.3, -8.6, -0.4);
      pose(grandma, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] }); setFace(grandma, 'angry');
      cam(V(2.6, lerp(4.2, 4.9, ease(lt / d)), lerp(-4.4, -5.0, ease(lt / d))), V(3.6, 5.0, -8.6), 42, 0.05);
      fx.push({ text: '💢', x: 0.66, y: 0.28, size: 110 + Math.sin(lt * 12) * 12, rot: 0, color: '#ff4040' });
    } },
    // 40 Grandma: "That's not fair!"
    { to: L(41).start - 0.1, sky: 'day', shake: 0.3, run(lt) {
      place(grandma, 3.6, 0.3, -8.6, -0.4);
      pose(grandma, { armR: [-1.6, 0, 0], armL: [0, 0, -0.5], head: [0.05, 0, 0] }); setFace(grandma, 'angry');
      cam(V(3.0, 4.9, -5.6), V(3.6, 5.0, -8.6), 46);
    } },
    // 41 "She took Bob's police hat,"
    { to: L(42).start - 0.1, sky: 'day', run(lt) {
      const k = ease(lt / 0.5);
      place(bobCop, 0.6, 0.5, -8.0, 0.4); setFace(bobCop, 'shock');
      noHat(bobCop);
      place(grandma, 2.4, 0.3, -8.4, -1.1);
      pose(grandma, { armR: [0, 0, lerp(0.3, 2.8, k)] }); setFace(grandma, 'smug');
      flyingHat.visible = true;
      flyingHat.position.set(lerp(0.6, 2.0, k), lerp(5.6, 7.6, k), lerp(-8.0, -8.0, k));
      flyingHat.rotation.set(0, 0, lerp(0, 0.3, k));
      cam(V(1.4, 5.6, -1.6), V(1.4, 6.0, -8.2), 46);
    } },
    // 42 "and kicked him off the force."
    { to: L(43).start - 0.1, sky: 'day', speed: true, run(lt) {
      const y = 60 + lt * 8;
      place(bobCop, 0, y, -30, 0); noHat(bobCop); bobCop.rotation.set(0.2, lt * 1.4, Math.sin(lt * 5) * 0.3);
      pose(bobCop, { armL: [0, 0, -2.7 + Math.sin(lt * 18) * 0.3], armR: [0, 0, 2.7 - Math.sin(lt * 18) * 0.3], legL: [0.5, 0, 0], legR: [-0.5, 0, 0] });
      setFace(bobCop, 'shock');
      cam(V(1, y + 2.6, -18.5), V(0, y + 4.2, -30), 40);
      fx.push({ text: 'YOU\'RE FIRED!', x: 0.5, y: 0.2, size: 120, rot: 0.05, color: '#ff5a3c', comic: true });
    } },
    // 43 "Now Grandma is the only police in Honk Town."
    { to: L(44).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      place(grandmaCop, S.x, 0.5, -11.8, 0); setFace(grandmaCop, 'smug');
      pose(grandmaCop, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] });
      cam(V(S.x + 0.5, 5.4, lerp(2.0, -1.0, ease(lt / d))), V(S.x, 5.4, -11.8), 44);
      fx.push({ text: '👑', x: 0.5, y: 0.22, size: 120, rot: 0, color: '#ffffff' });
    } },
    // 44 "And the officer? He's the new mailman."
    { to: L(45).start - 0.1, sky: 'morning', run(lt) {
      const x = -10 + lt * 6;
      ride(x, 1.8, 0, lt, 8, cop); setFace(cop, 'happy'); noHat(cop);
      const sq = lt + t0(44) > W(44, 3) && lt + t0(44) < W(44, 3) + 0.5;
      squeeze(bike.userData.horn, sq);
      cam(V(x + 10, 4.4, -4.0), V(x, 4.8, 1.8), 48);
      fx.push({ text: '✉️', x: 0.36, y: 0.3 - (lt % 1) * 0.05, size: 90, rot: -0.2, color: '#ffffff' });
      if (sq) fx.push({ text: 'honk', x: 0.68, y: 0.36, size: 110, rot: -0.15, color: '#ffd23c' });
    } },
    // 45 "And Bob? He's back in jail."
    { to: L(46).start - 0.1, sky: 'room', run(lt, d) {
      place(bob, JAIL.x, 1.95, JAIL.z - 3.4, 0); pose(bob, { sit: true }); setFace(bob, 'deadpan');
      cam(V(JAIL.x + lerp(-3, 0, ease(lt / d)), 5.2, JAIL.z + 11), V(JAIL.x, 4.2, JAIL.z - 3), 46);
    } },
    // 46 "For letting a prisoner out."
    { to: L(47).start - 0.1, sky: 'room', run(lt, d) {
      place(bob, JAIL.x, 1.95, JAIL.z - 3.4, 0);
      pose(bob, { sit: true, armR: [-2.4, 0, -0.5], head: [0.15, 0, 0] }); setFace(bob, 'deadpan');
      cam(V(JAIL.x, 4.8, JAIL.z + lerp(4.6, 3.8, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 3.4), 40);
      fx.push({ text: '🤦', x: 0.66, y: 0.28, size: 110, rot: 0, color: '#ffffff' });
    } },
    // 47 "Final score: Grandma, four. Bob, two."
    { to: tl.total, sky: 'room', run(lt, d) {
      place(bob, JAIL.x, 1.95, JAIL.z - 3.4, 0); pose(bob, { sit: true }); setFace(bob, 'deadpan');
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(11, 13, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 2), 48);
      overlays.score = { g: 4, b: 2, t: lt };
      if (lt + t0(47) > tl.lines[46].end + 0.2) fx.push({ text: 'TO BE CONTINUED...', x: 0.5, y: 0.82, size: 90, rot: -0.03, color: '#ffd23c', comic: true });
    } },
  ];
}
