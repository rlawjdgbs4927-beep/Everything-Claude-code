// EP5 acts 1-2: the forgotten birthday, Bob's plan, handing out the horns, Grandma wakes up.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION, JAIL } from './world.js';

export const DOOR = V(0, 0.7, -12.2); // Grandma on her porch, facing the street

/** The whole town gathered on the street in front of Grandma's house. */
export function makeCrowd(tl, A) {
  const { place } = makeKit(tl, A);
  const { bob, cop, npcs, driver, driver2, bushCops, townHorns, gHorn, bHorn, duck } = A;
  const members = [
    [npcs[0], -6, -6.4], [driver, -3, -6.4], [cop, 3, -6.4], [npcs[1], 6, -6.4],
    [bushCops[0], -7.5, -3.2], [npcs[2], -4.5, -3.2], [driver2, -1.5, -3.2],
    [bushCops[1], 1.5, -3.2], [bushCops[2], 4.5, -3.2], [bushCops[3], 7.5, -3.2],
  ];
  const horns = new Map([[npcs[0], townHorns[0]], [driver, townHorns[1]], [npcs[1], townHorns[2]], [npcs[2], townHorns[3]],
    [driver2, townHorns[4]], [bushCops[1], townHorns[5]], [cop, gHorn], [bushCops[2], bHorn]]);
  const hold = (ch, obj, s) => {
    ch.userData.armR.add(obj); obj.visible = true;
    obj.position.set(0.35, -2.0, 0.35); obj.rotation.set(0, 0, -Math.PI / 2); obj.scale.setScalar(s);
  };
  const squeezeHorn = (h, on) => h.userData.bulb.scale.set(1.15 - on * 0.5, 0.9 + on * 0.25, 0.9 + on * 0.25);
  /**
   * opts: { horns: 0..1 how many hold horns, raised, honk (0..1 squeeze), bounce (t), face, bob: bool, duckUp: 0..1, duckSq }
   */
  return (lt, o = {}) => {
    const n = Math.round((o.horns ?? 1) * horns.size);
    let given = 0;
    for (const [i, [ch, x, z]] of members.entries()) {
      place(ch, x, 0.3, z, Math.PI + (x > 0 ? 0.08 : -0.08));
      const b = o.bounce !== undefined ? Math.abs(Math.sin(o.bounce * 6 + i)) * 0.5 : 0;
      ch.position.y += b;
      const h = horns.get(ch);
      if (h && given < n) {
        given++;
        pose(ch, { armR: [o.raised ? -2.95 : -1.2, 0, 0], armL: [0, 0, -0.3] });
        hold(ch, h, ch === cop ? 0.9 : 0.8);
        squeezeHorn(h, o.honk || 0);
      } else {
        pose(ch, o.bounce !== undefined ? { armL: [0, 0, -2.6], armR: [0, 0, 2.6] } : { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
      }
      setFace(ch, o.face || 'happy');
    }
    if (o.bob !== false) {
      place(bob, 0, 0.3, -7.6, Math.PI);
      const up = o.duckUp || 0;
      pose(bob, { armL: [-2.9 * up - 1.2 * (1 - up), 0, 0.25], armR: [-2.9 * up - 1.2 * (1 - up), 0, -0.25] });
      setFace(bob, o.bobFace || 'happy');
      duck.visible = true;
      duck.position.set(0, lerp(3.0, 8.6, up), -9.4 + up * 1.6); duck.rotation.set(0, Math.PI / 2, 0);
      const sq = o.duckSq || 0;
      duck.userData.body.scale.set(1 + sq * 0.25, 1 - sq * 0.4, 1 + sq * 0.25);
    }
  };
}

export default function episodeFiveA(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, ride, place, honkText } = kit;
  const { bob, grandma, cop, npcs, fx, jail, grandmaCop, overlays, gHorn, bHorn, duck } = A;
  const crowd = makeCrowd(tl, A);
  const S = STATION;
  const t0 = n => L(n).start;
  const fallen = () => { jail.userData.bars.rotation.x = Math.PI / 2; };
  const cell = (face, p = { sit: true }) => {
    fallen();
    place(bob, JAIL.x, 1.95, JAIL.z - 3.4, 0); pose(bob, p); setFace(bob, face);
  };
  const jailCam = (lt, d, near = false) => near
    ? cam(V(JAIL.x, 4.8, JAIL.z + lerp(5.2, 4.4, ease(lt / d))), V(JAIL.x, 4.6, JAIL.z - 3.4), 40)
    : cam(V(JAIL.x, 5.5, JAIL.z + lerp(13, 11, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 2), 48);
  const porch = (who, face, p = {}) => { place(who, DOOR.x, DOOR.y, DOOR.z, 0); pose(who, p); setFace(who, face); };
  const porchCam = (lt, d) => cam(V(0.5, lerp(5.0, 5.6, ease(lt / d)), -5.5), V(0, 5.0, DOOR.z), 42);
  const inBed = face => {
    grandma.visible = true;
    grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
    grandma.rotation.set(-Math.PI / 2, 0, 0);
    pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
    setFace(grandma, face);
  };
  const H = BEDROOM.clone().add(V(0, 3.4, -4.1));
  const bedCam = (lt, near = false) => near
    ? cam(V(H.x + 1.6, H.y + 4.6, H.z + 2.4), H.clone().add(V(0, 0, 0.6)), 40, 0.3)
    : cam(V(H.x + 3.4 - lt * 0.2, H.y + 8.2 - lt * 0.3, H.z + 4.2), H.clone().add(V(0, 0, 1.2)), 46, 0.3);
  const holdBoth = (ch, s = 0.9) => {
    for (const [side, h] of [['L', gHorn], ['R', bHorn]]) {
      ch.userData[side === 'R' ? 'armR' : 'armL'].add(h); h.visible = true;
      h.position.set(side === 'R' ? 0.35 : -0.35, -2.0, 0.35); h.rotation.set(0, 0, -Math.PI / 2); h.scale.setScalar(s);
    }
  };

  return [
    // 1 "Bob was still in jail."
    { to: L(2).start - 0.1, sky: 'room', run(lt, d) {
      cell('deadpan'); jailCam(lt, d);
      overlays.score = { g: 5, b: 3, t: lt };
    } },
    // 2 "The door was still on the floor."
    { to: L(3).start - 0.1, sky: 'room', run(lt, d) {
      cell('deadpan');
      cam(V(JAIL.x + 6, lerp(3.2, 4.0, ease(lt / d)), JAIL.z + 15), V(JAIL.x, 0.6, JAIL.z + 8), 46);
      fx.push({ text: '⬇️', x: 0.5, y: 0.3, size: 110, rot: 0, color: '#ffffff' });
    } },
    // 3 "But Bob didn't leave."
    { to: L(4).start - 0.1, sky: 'room', run(lt, d) {
      cell('deadpan', { sit: true, armL: [-1.3, 0, 0.9], armR: [-1.3, 0, -0.9] }); jailCam(lt, d, true);
    } },
    // 4 "Because tomorrow was a very special day."
    { to: L(5).start - 0.1, sky: 'room', sparkle: true, run(lt, d) {
      cell(lt > 0.5 ? 'happy' : 'neutral', { sit: true, head: [-0.2, 0, 0] }); jailCam(lt, d, true);
    } },
    // 5 "It was Grandma's birthday."
    { to: L(6).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      porch(grandma, 'neutral'); porchCam(lt, d);
      const pop = Math.min(1, lt / 0.15);
      fx.push({ text: '🎂 DEC 20 🎂', x: 0.5, y: 0.17, size: 110 * (0.6 + 0.4 * pop), rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 6 "And nobody remembered."
    { to: L(7).start - 0.1, sky: 'dusk', dark: true, run(lt, d) {
      porch(grandma, 'deadpan', { head: [0.25, 0, 0] });
      cam(V(6, lerp(7, 8, ease(lt / d)), 2), V(0, 3.5, DOOR.z), 46);
    } },
    // 7 "Not the mailman."
    { to: L(8).start - 0.1, sky: 'morning', run(lt) {
      const x = -6 + lt * 6;
      ride(x, 1.8, 0, lt, 8, cop); setFace(cop, 'calm');
      cam(V(x + 10, 4.4, -4.0), V(x, 4.8, 1.8), 48);
      fx.push({ text: '♪', x: 0.62, y: 0.3 - (lt % 1) * 0.05, size: 90, rot: 0.2, color: '#ffffff' });
      fx.push({ text: '❌', x: 0.3, y: 0.2, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 8 "Not the neighbors."
    { to: L(9).start - 0.1, sky: 'morning', run(lt) {
      for (const [i, n] of npcs.entries()) { place(n, -4 + i * 3.6 + lt * 1.5, 0.3, 6.6, Math.PI / 2); pose(n, { walk: lt * 6 + i, amp: 0.4 }); setFace(n, 'calm'); }
      cam(V(0, 4.4, -2.5), V(0, 4.4, 7), 52);
      fx.push({ text: '❌', x: 0.5, y: 0.2, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 9 "Not even Grandma."
    { to: L(10).start - 0.1, sky: 'morning', run(lt) {
      place(grandmaCop, S.x, 0.5, -11.8, 0); setFace(grandmaCop, 'confused');
      pose(grandmaCop, { armR: [-1.5, 0, 0.9], head: [0, 0, 0.15] });
      cam(V(S.x + 0.4, 4.9, -6.4), V(S.x, 5.3, -11.8), 42);
      fx.push({ text: '📅❓', x: 0.64, y: 0.26, size: 100, rot: 0.1, color: '#ffffff' });
    } },
    // 10 "But Bob remembered."
    { to: L(11).start - 0.1, sky: 'room', sparkle: true, run(lt, d) {
      cell('smug'); jailCam(lt, d, true);
      fx.push({ text: '🎂', x: 0.64, y: 0.28, size: 120, rot: 0.1, color: '#ffffff' });
    } },
    // 11 "So he made a plan."
    { to: L(12).start - 0.1, sky: 'room', run(lt, d) {
      cell('smug', { sit: true, armR: [-0.4, 0, 0.9], head: [-0.15, 0, 0.08] }); jailCam(lt, d, true);
      if (lt > 0.3) fx.push({ text: '💡', x: 0.62, y: 0.26, size: 150 + Math.sin(lt * 10) * 10, rot: 0.1, color: '#ffffff' });
    } },
    // 12 "He called the mailman,"
    { to: L(13).start - 0.1, sky: 'room', run(lt, d) {
      fallen();
      place(bob, JAIL.x - 1, 0.3, JAIL.z + 1, 0.4);
      pose(bob, { armR: [0, 0, 2.6 + Math.sin(lt * 10) * 0.3] }); setFace(bob, 'happy');
      place(cop, JAIL.x + lerp(9, 3, ease(lt / d)), 0.3, JAIL.z + 6, -Math.PI / 2);
      pose(cop, { walk: lt * 10, amp: 0.6 }); setFace(cop, 'happy');
      cam(V(JAIL.x + 1, 5.6, JAIL.z + 17), V(JAIL.x + 1, 4.2, JAIL.z + 2), 48);
      fx.push({ text: 'PSST!', x: 0.32, y: 0.24, size: 100, rot: -0.1, color: '#ffffff', comic: true });
    } },
    // 13 "and the mailman brought back the horns."
    { to: L(14).start - 0.1, sky: 'room', sparkle: true, run(lt) {
      fallen();
      place(cop, JAIL.x + 1.6, 0.3, JAIL.z + 6, Math.PI);
      pose(cop, { armL: [-1.4, 0, 0], armR: [-1.4, 0, 0] }); setFace(cop, 'happy');
      holdBoth(cop);
      place(bob, JAIL.x - 1.6, 0.3, JAIL.z + 3.6, 0.5); setFace(bob, 'happy');
      pose(bob, { armL: [0, 0, -2.6], armR: [0, 0, 2.6] });
      cam(V(JAIL.x - 1.5, 5.6, JAIL.z + 14), V(JAIL.x, 4.6, JAIL.z + 5), 46);
    } },
    // 14 "Then Bob gave a horn to everyone in town."
    { to: L(15).start - 0.1, sky: 'day', run(lt, d) {
      crowd(lt, { horns: Math.min(1, lt / (d * 0.8)), bob: false, face: 'confused' });
      place(bob, lerp(-6, 6, ease(lt / d)), 0.3, -8.4, Math.PI / 2); pose(bob, { walk: lt * 10, amp: 0.5 }); setFace(bob, 'happy');
      cam(V(0, 16, -13), V(0, 3.0, -4), 56);
    } },
    // 15 "And he made one rule."
    { to: L(16).start - 0.1, sky: 'day', run(lt) {
      crowd(lt, { bob: false, face: 'neutral' });
      place(bob, 0, 0.3, -9.0, 0);
      pose(bob, { armR: [0, 0, lerp(0.1, 2.9, ease(lt / 0.4))] }); setFace(bob, 'determined');
      cam(V(0.5, 9.6, -0.5), V(0, 5.0, -9), 46);
    } },
    // 16 "Wait for the squeak."
    { to: L(17).start - 0.1, sky: 'day', run(lt) {
      crowd(lt, { bob: false, face: 'determined' });
      place(bob, 0, 0.3, -9.0, 0);
      pose(bob, { armL: [-2.9, 0, 0.25], armR: [-2.9, 0, -0.25] }); setFace(bob, 'smug');
      duck.visible = true; duck.position.set(0, 8.6, -8.0); duck.rotation.set(0, -Math.PI / 2, 0);
      cam(V(0.5, 10.0, -0.5), V(0, 6.0, -9), 50);
      fx.push({ text: '🤫', x: 0.68, y: 0.3, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 17 "The next morning, Grandma woke up."
    { to: L(18).start - 0.1, sky: 'room', run(lt) { inBed(lt < 0.6 ? 'sleep' : 'neutral'); bedCam(lt); } },
    // 18 "It was quiet."
    { to: L(19).start - 0.1, sky: 'morning', run(lt, d) {
      cam(V(lerp(-20, -10, ease(lt / d)), 24, 30), V(0, 3, -6), 46);
      fx.push({ text: '. . .', x: 0.5, y: 0.2, size: 150, rot: 0, color: '#ffffff', comic: true });
    } },
    // 19 "Too quiet."
    { to: L(20).start - 0.1, sky: 'room', run(lt) {
      inBed('confused'); bedCam(lt, true);
      grandma.userData.head.rotation.z = Math.sin(lt * 3) * 0.2;
      fx.push({ text: '🤨', x: 0.66, y: 0.28, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 20 "She opened her front door..."
    { to: L(21).start - 0.1, sky: 'morning', run(lt, d) {
      porch(grandma, 'confused'); porchCam(lt, d);
      fx.push({ text: 'CREAK...', x: 0.5, y: 0.2, size: 100, rot: -0.05, color: '#ffffff', comic: true });
    } },
    // 21 "and the whole town was standing outside."
    { to: L(22).start - 0.1, sky: 'morning', shake: 0.15, run(lt, d) {
      porch(grandma, 'shock', { armL: [0, 0, -0.6], armR: [0, 0, 0.6] });
      crowd(lt, { raised: true, face: 'happy' });
      const k = ease(lt / d);
      cam(V(lerp(12, 11, k), lerp(6.5, 7.5, k), lerp(-12, -11, k)), V(-0.5, 4.4, -5.5), 54);
    } },
    // 22 "Bob raised his duck."
    { to: L(23).start - 0.04, sky: 'morning', run(lt) {
      crowd(lt, { raised: true, duckUp: ease(lt / 0.6), bobFace: 'smug' });
      cam(V(0.6, 9.5, -12.6), V(0, 5.6, -5), 52);
    } },
    // 23 "SQUEAK!"
    { to: L(24).start - 0.04, sky: 'morning', shake: 0.4, run(lt) {
      crowd(lt, { raised: true, duckUp: 1, duckSq: lt < 0.6 ? 1 : 0, bobFace: 'happy' });
      cam(V(0.6, 9.8, -12.6), V(0, 6.0, -5), 54);
      honkText(fx, lt, { text: 'SQUEAK!', color: '#ffe066', size: 240 });
    } },
  ];
}
