// EP2 acts 3-4: the suspect line-up, the rooftop honker, the arrest, the new police.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { STATION, JAIL } from './world.js';

export default function episodeTwoB(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, ride, parkBike, place, squeeze, honkText } = kit;
  const { bob, grandma, cop, npcs, bike, mailbag, fx, net, gHorn, bHorn, duck, bobCop, grandmaCop, overlays, houses } = A;
  const S = STATION;
  const ROOF = 9.6;
  const LOOK = -1.0; // head yaw that turns Grandma toward Bob (Bob uses the negative)
  const at = (lt, n) => lt + L(n).start;
  const coverEars = ch => pose(ch, { armL: [-2.75, 0, 0.35], armR: [-2.75, 0, -0.35] });
  const hold = (ch, obj, side = 'R', s = 1) => {
    const arm = ch.userData[side === 'R' ? 'armR' : 'armL'];
    arm.add(obj); obj.visible = true;
    obj.position.set(side === 'R' ? 0.35 : -0.35, -2.0, 0.35);
    obj.rotation.set(0, 0, -Math.PI / 2); obj.scale.setScalar(s);
  };
  // the officer on the station roof with both horns raised
  const rooftop = (honkL, honkR, face) => {
    place(cop, S.x, ROOF, -15.6, 0);
    pose(cop, { armL: [-2.5, 0, 0.3], armR: [-2.5, 0, -0.3] }); setFace(cop, face);
    hold(cop, gHorn, 'L', 0.8); hold(cop, bHorn, 'R', 0.8);
    squeeze(gHorn, honkL); squeeze(bHorn, honkR);
  };
  const stationPair = (gFace, bFace) => {
    place(grandma, S.x - 1.8, 0.3, -9.2, Math.PI); setFace(grandma, gFace);
    place(bob, S.x + 1.8, 0.3, -9.2, Math.PI); setFace(bob, bFace); mailbag.visible = true;
  };
  const newPolice = (gFace, bFace) => {
    place(grandmaCop, S.x - 1.8, 0.5, -11.8, 0); setFace(grandmaCop, gFace);
    place(bobCop, S.x + 1.8, 0.5, -11.8, 0); setFace(bobCop, bFace);
  };

  return [
    // 24 "The officer looked at Grandma."
    { to: L(25).start - 0.1, sky: 'day', run(lt, d) {
      place(cop, S.x, 0.5, -13.0, lerp(0, -0.55, ease(lt / 0.5)));
      pose(cop, { armL: [0, 0, -0.2], armR: [0, 0, 0.2] }); setFace(cop, 'angry');
      place(grandma, S.x - 2.4, 0.3, -8.8, Math.PI * 1.08); setFace(grandma, 'neutral');
      cam(V(S.x - 10, 5.2, lerp(-11.5, -10.5, ease(lt / d))), V(S.x - 1.2, 4.6, -10.6), 46);
    } },
    // 25 "Grandma was asleep."
    { to: L(26).start - 0.1, sky: 'day', run(lt, d) {
      place(grandma, S.x - 2.4, 0.3, -8.8, Math.PI * 1.08);
      pose(grandma, { head: [0.35, 0, 0.35 + Math.sin(lt * 2) * 0.05], armL: [0, 0, -0.05], armR: [0, 0, 0.05] });
      grandma.rotation.z = Math.sin(lt * 1.6) * 0.04;
      setFace(grandma, 'sleep');
      cam(V(S.x - 2.6, 5.0, lerp(-14.0, -13.4, ease(lt / d))), V(S.x - 2.4, 5.0, -8.8), 48);
      fx.push({ text: 'z', x: 0.62, y: 0.32 - (lt % 1) * 0.06, size: 70, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
      fx.push({ text: 'Z', x: 0.7, y: 0.24 - ((lt + 0.5) % 1) * 0.06, size: 96, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
    } },
    // 26 "So who took the horns?"
    { to: L(27).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
      place(cop, S.x, 0.5, -13.0, 0);
      pose(cop, { armR: [-1.5, 0, 0.9], head: [0, 0, 0.18] }); setFace(cop, 'confused');
      cam(V(S.x + 0.4, 4.8, lerp(-6.2, -7.2, ease(lt / d))), V(S.x, 5.2, -13), 42);
      fx.push({ text: '?', x: 0.66, y: 0.27, size: 160 + Math.sin(lt * 6) * 10, rot: 0.15, color: '#ffffff', comic: true });
    } },
    // 27 "That night, the whole town heard it..."
    { to: L(28).start - 0.04, sky: 'night', dark: true, run(lt, d) {
      const k = ease(lt / d);
      cam(V(lerp(-20, -8, k), lerp(34, 22, k), lerp(46, 34, k)), V(0, 4, -6), 46);
      fx.push({ text: '🌙', x: 0.78, y: 0.1, size: 120, rot: 0, color: '#ffffff' });
    } },
    // 28 "HONK!"  (a mystery silhouette on the roof)
    { to: L(29).start - 0.1, sky: 'night', dark: true, shake: 0.4, run(lt) {
      rooftop(lt < 0.6, false, 'happy');
      cop.rotation.y = Math.PI;
      cam(V(S.x - 6, 3, 6), V(S.x, 11.5, -15.6), 50);
      honkText(fx, lt, { size: 260 });
    } },
    // 29 "From the police station roof."
    { to: L(30).start - 0.1, sky: 'night', dark: true, run(lt, d) {
      rooftop(false, false, 'happy');
      cop.rotation.y = Math.PI;
      const k = ease(lt / d);
      cam(V(S.x + 8, lerp(3, 7, k), 12), V(S.x, lerp(6, 11.5, k), -15), 46);
    } },
    // 30 "It was the officer."
    { to: L(31).start - 0.1, sky: 'night', dark: true, run(lt) {
      rooftop(false, false, 'smug');
      cop.rotation.y = lerp(Math.PI, 0, ease(lt / 0.5));
      cam(V(S.x + 3.0, ROOF + 3.6, -6.4), V(S.x, ROOF + 5.0, -15.6), 44);
      if (lt > 0.5) fx.push({ text: '😱', x: 0.24, y: 0.22, size: 110, rot: -0.1, color: '#ffffff' });
    } },
    // 31 "He had never honked in his whole life."
    { to: L(32).start - 0.1, sky: 'night', dark: true, sparkle: true, run(lt, d) {
      rooftop(lt % 1.2 < 0.25, false, 'calm');
      cam(V(S.x + 3.6, ROOF + 3.4, lerp(-7.0, -6.2, ease(lt / d))), V(S.x, ROOF + 5.0, -15.6), 44);
    } },
    // 32 "And he loved it."
    { to: L(33).start - 0.04, sky: 'night', dark: true, run(lt) {
      rooftop(false, false, 'happy');
      cam(V(S.x - 3.0, ROOF + 3.6, -6.6), V(S.x, ROOF + 5.0, -15.6), 44);
      for (let i = 0; i < 3; i++) fx.push({ text: '❤️', x: 0.3 + i * 0.2, y: 0.26 - ((lt + i * 0.3) % 1) * 0.08, size: 80, rot: 0, color: '#ffffff', alpha: 1 - ((lt + i * 0.3) % 1) });
    } },
    // 33 "HONK! HONK! HONK!"
    { to: L(34).start - 0.1, sky: 'night', dark: true, shake: 0.6, run(lt) {
      const t = at(lt, 33);
      const ws = tl.lines[32].words.map(w => w.t);
      const idx = ws.reduce((n, w, i) => (t >= w - 0.02 ? i : n), -1);
      const since = idx >= 0 ? t - ws[idx] : 0;
      rooftop(idx % 2 === 0 && since < 0.5, idx % 2 === 1 && since < 0.5, 'happy');
      const views = [[S.x - 5, ROOF + 3, -8], [S.x + 5, ROOF + 6, -9], [S.x, ROOF + 2, -7.5]];
      const v = views[Math.max(0, idx)];
      cam(V(...v), V(S.x, ROOF + 4.6, -15.6), 48);
      if (idx >= 0) honkText(fx, since, { size: 250 + idx * 40, rot: [-0.12, 0.1, -0.05][idx], color: ['#ffd23c', '#ff5a3c', '#ffd23c'][idx] });
    } },
    // 34 "Now the whole town was awake."
    { to: L(35).start - 0.1, sky: 'night', run(lt) {
      for (const [i, n] of npcs.entries()) {
        place(n, -3.6 + i * 3.6, 0.3, 7, Math.PI); coverEars(n); setFace(n, i === 1 ? 'angry' : 'shock');
        n.position.y += Math.abs(Math.sin(lt * 10 + i)) * 0.3;
      }
      cam(V(0, 4.4, -6.5), V(0, 4.6, 7), 56);
      fx.push({ text: 'AWAKE!', x: 0.5, y: 0.18, size: 120, rot: 0.05, color: '#ffffff', comic: true });
    } },
    // 35 "Grandma looked at Bob."
    { to: L(36).start - 0.1, sky: 'night', run(lt) {
      place(grandma, -1.8, 0.3, 6.6, Math.PI); pose(grandma, { head: [0, LOOK * ease(lt / 0.5), 0] }); setFace(grandma, 'deadpan');
      place(bob, 1.8, 0.3, 6.6, Math.PI); setFace(bob, 'deadpan'); mailbag.visible = true;
      cam(V(-0.4, 5.2, -5.6), V(0, 4.6, 6.6), 46);
    } },
    // 36 "Bob looked at Grandma."
    { to: L(37).start - 0.1, sky: 'night', run(lt) {
      place(grandma, -1.8, 0.3, 6.6, Math.PI); pose(grandma, { head: [0, LOOK, 0] }); setFace(grandma, 'deadpan');
      place(bob, 1.8, 0.3, 6.6, Math.PI); pose(bob, { head: [0, -LOOK * ease(lt / 0.5), 0] }); setFace(bob, 'deadpan'); mailbag.visible = true;
      cam(V(0.4, 5.2, -5.6), V(0, 4.6, 6.6), 46);
    } },
    // 37 "For the first time ever... they had the same idea."
    { to: L(38).start - 0.1, sky: 'night', sparkle: true, run(lt, d) {
      const turn = ease((lt - d * 0.5) / 0.4);
      place(grandma, -1.8, 0.3, 6.6, Math.PI); pose(grandma, { head: [0, LOOK * (1 - turn), 0] }); setFace(grandma, turn > 0.5 ? 'smug' : 'deadpan');
      place(bob, 1.8, 0.3, 6.6, Math.PI); pose(bob, { head: [0, -LOOK * (1 - turn), 0] }); setFace(bob, turn > 0.5 ? 'smug' : 'deadpan'); mailbag.visible = true;
      cam(V(0, 5.0, lerp(-6.0, -4.6, ease(lt / d))), V(0, 4.6, 6.6), 46);
      if (turn > 0.5) {
        fx.push({ text: '💡', x: 0.32, y: 0.27, size: 120, rot: -0.1, color: '#ffffff' });
        fx.push({ text: '💡', x: 0.68, y: 0.27, size: 120, rot: 0.1, color: '#ffffff' });
      }
    } },
    // 38 "Together, they marched to the station."
    { to: L(39).start - 0.1, sky: 'night', run(lt) {
      const z = -1.0 - lt * 3.2;
      place(grandma, S.x - 1.8, 0.3, z, Math.PI); pose(grandma, { walk: lt * 12, amp: 0.8 }); setFace(grandma, 'determined');
      place(bob, S.x + 1.8, 0.3, z, Math.PI); pose(bob, { walk: lt * 12 + Math.PI, amp: 0.8 }); setFace(bob, 'determined'); mailbag.visible = true;
      cam(V(S.x + 0.5, 6.2, z + 12), V(S.x, 6.0, z - 5), 50);
    } },
    // 39 Grandma: "Catch that man!"
    { to: L(40).start - 0.1, sky: 'night', shake: 0.25, run(lt) {
      stationPair('angry', 'determined');
      pose(grandma, { armR: [-2.6, 0, 0], armL: [0, 0, -0.5] });
      rooftop(false, false, 'shock');
      cam(V(S.x - 6.5, 3.4, -2.0), V(S.x - 0.8, 8.6, -12), 52);
    } },
    // 40 "Bob raced in on his bike with a net."
    { to: L(41).start - 0.1, sky: 'night', speed: true, run(lt) {
      const x = S.x - 22 + lt * 12;
      ride(x, 1.8, 0, lt, 12); mailbag.visible = true; bike.userData.horn.visible = false;
      setFace(bob, 'determined');
      pose(bob, { ride: lt * 11, armR: [-2.6, 0, 0] });
      net.visible = true; net.scale.setScalar(1.2);
      net.position.set(x - 0.6, 5.0, 2.7); net.rotation.set(0.6, 0, 0);
      cam(V(x + 9, 4.0, 10), V(x, 5.0, 1.8), 50);
    } },
    // 41 "And caught the officer."
    { to: L(42).start - 0.1, sky: 'night', shake: 0.3, run(lt) {
      rooftop(false, false, 'shock');
      const h = lerp(ROOF + 12, ROOF + 3.4, ease(lt / 0.35));
      net.visible = true; net.scale.setScalar(2.4);
      net.rotation.set(-Math.PI / 2, 0, 0); net.position.set(S.x, h, -15.6 + 5.3 * 2.4);
      cam(V(S.x + 6, ROOF + 5.5, -6.5), V(S.x, ROOF + 4.2, -15.6), 48);
      if (lt > 0.35) fx.push({ text: 'GOTCHA!', x: 0.5, y: 0.2, size: 140, rot: -0.06, color: '#ffd23c', comic: true });
    } },
    // 42 "Now the officer is in jail."
    { to: L(43).start - 0.1, sky: 'room', run(lt, d) {
      place(cop, JAIL.x, 1.95, JAIL.z - 3.4, 0);
      cop.userData.hat.visible = false; cop.userData.hat.userData.hair.visible = true;
      pose(cop, { sit: true, armL: [-0.9, 0, 0.2], armR: [-0.9, 0, -0.2], head: [0.2, 0, 0] }); setFace(cop, 'deadpan');
      cam(V(JAIL.x + lerp(-2, 0, ease(lt / d)), 5.0, JAIL.z + 10.5), V(JAIL.x, 4.0, JAIL.z - 3), 44);
    } },
    // 43 "And Bob and Grandma are the new police."
    { to: L(44).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      newPolice('smug', 'happy');
      pose(grandmaCop, { armL: [0, 0, -0.3], armR: [-0.8, 0, 0.9] });
      pose(bobCop, { armR: [0, 0, 2.6], armL: [0, 0, -0.3] });
      cam(V(S.x + 0.5, 5.4, lerp(0.5, -1.5, ease(lt / d))), V(S.x, 5.0, -11.8), 46);
    } },
    // 44 "And the first new rule of Honk Town?"
    { to: L(45).start - 0.1, sky: 'morning', run(lt, d) {
      newPolice('neutral', 'smug');
      pose(bobCop, { armR: [0, 0, lerp(0.1, 2.9, ease(lt / 0.4))] });
      cam(V(S.x + 2.4, 4.8, lerp(-6.4, -7.2, ease(lt / d))), V(S.x + 1.8, 5.2, -11.8), 40);
    } },
    // 45 "No snoring."
    { to: L(46).start - 0.1, sky: 'morning', shake: 0.25, run(lt) {
      newPolice('shock', 'smug');
      pose(bobCop, { armR: [0, 0, 2.9] });
      cam(V(S.x + 0.5, 5.0, -3.0), V(S.x, 5.0, -11.8), 46);
      const pop = Math.min(1, lt / 0.15);
      fx.push({ text: '🚫 NO SNORING 😴', x: 0.5, y: 0.18, size: 110 * (0.6 + 0.4 * pop), rot: -0.05, color: '#ff5a3c', comic: true });
    } },
    // 46 "Grandma was not happy."
    { to: L(47).start - 0.1, sky: 'morning', run(lt, d) {
      place(grandmaCop, S.x - 1.8, 0.5, -11.8, 0.25);
      pose(grandmaCop, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] }); setFace(grandmaCop, 'angry');
      cam(V(S.x - 1.2, lerp(4.4, 4.9, ease(lt / d)), -7.0), V(S.x - 1.8, 5.2, -11.8), 40, 0.05);
      fx.push({ text: '💢', x: 0.66, y: 0.28, size: 110 + Math.sin(lt * 12) * 12, rot: 0, color: '#ff4040' });
    } },
    // 47 "Final score: Grandma, two. Bob, one."
    { to: tl.total, sky: 'morning', run(lt, d) {
      newPolice('angry', 'happy');
      pose(bobCop, { armL: [0, 0, -2.7 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.7 - Math.sin(lt * 8) * 0.15] });
      pose(grandmaCop, { armL: [0, 0, -0.55], armR: [0, 0, 0.55] });
      parkBike(S.x + 6, -8.5, Math.PI / 2); bike.userData.horn.visible = false;
      duck.visible = true; duck.position.set(S.x + 6, 3.0, -6.0); duck.rotation.set(0, Math.PI / 2, 0);
      cam(V(S.x + 1, 5.6, lerp(2.0, 4.0, ease(lt / d))), V(S.x + 0.8, 4.8, -10), 48);
      overlays.score = { g: 2, b: 1, t: lt };
    } },
  ];
}
