// EP5 acts 3-4: the birthday honk, "Thank you, Bob", the point and the ticket, cake in jail.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { JAIL } from './world.js';
import { DOOR, makeCrowd } from './shots_ep5a.js';

export default function episodeFiveB(tl, A) {
  const kit = makeKit(tl, A);
  const { L, cam, place, honkText } = kit;
  const { bob, grandma, fx, bushes, jail, overlays, cake } = A;
  const crowd = makeCrowd(tl, A);
  const t0 = n => L(n).start;
  const song = tl.song;
  // index of the note playing at absolute time t, and how long ago it started
  const note = t => {
    let i = -1;
    for (let k = 0; k < song.length; k++) if (t >= song[k].t - 0.02) i = k;
    return { i, since: i >= 0 ? t - song[i].t : 99 };
  };
  const porch = (face, p = {}) => { place(grandma, DOOR.x, DOOR.y, DOOR.z, 0); pose(grandma, p); setFace(grandma, face); };
  const porchCam = (lt, d, near = true) => near
    ? cam(V(0.5, 5.2, lerp(-6.6, -7.2, ease(lt / d))), V(0, 5.0, DOOR.z), 42)
    : cam(V(4, 6.5, -4), V(0, 4.8, DOOR.z), 46);
  // Bob up front, turned to face Grandma on the porch
  const bobFront = (face, p = {}) => { place(bob, 0.6, 0.3, -8.2, Math.PI); pose(bob, p); setFace(bob, face); };
  const bobCam = (lt, d) => cam(V(0.8, 5.4, lerp(-12.8, -12.4, ease(lt / d))), V(0.6, 4.8, -8.2), 46);
  const songShot = (lt, n, view) => {
    const t = lt + t0(n);
    const { i, since } = note(t);
    const on = since < 0.22 ? 1 : 0;
    crowd(lt, { raised: true, honk: on, duckUp: 1, bounce: t, face: 'happy' });
    porch(i > 8 ? 'happy' : 'shock', { armL: [0, 0, -0.5], armR: [0, 0, 0.5] });
    view();
    if (i >= 0 && since < 0.3) honkText(fx, since, { size: 170 + (i % 3) * 30, rot: [-0.14, 0.1, -0.04][i % 3], color: ['#ffd23c', '#ff5a3c', '#7dff8a'][i % 3] });
    for (let k = 0; k < 4; k++) fx.push({ text: k % 2 ? '♫' : '♪', x: 0.15 + k * 0.23, y: 0.36 - ((t + k * 0.4) % 1.4) * 0.1, size: 90, rot: 0.2, color: '#ffffff', alpha: 1 - ((t + k * 0.4) % 1.4) / 1.4 });
  };
  const jailFallen = () => { jail.userData.bars.rotation.x = Math.PI / 2; };
  const benchPair = (gFace, bFace, cakeOn = true) => {
    jailFallen();
    place(grandma, JAIL.x - 1.8, 1.95, JAIL.z - 3.4, 0); pose(grandma, { sit: true }); setFace(grandma, gFace);
    place(bob, JAIL.x + 1.8, 1.95, JAIL.z - 3.4, 0); pose(bob, { sit: true }); setFace(bob, bFace);
    if (cakeOn) { cake.visible = true; cake.position.set(JAIL.x, 2.6, JAIL.z - 3.2); }
  };

  return [
    // 24 "HONK! HONK! HONK!" (the song's first notes)
    { to: L(25).start - 0.1, sky: 'morning', shake: 0.3, run(lt) {
      songShot(lt, 24, () => {
        const k = Math.min(1, lt / 4);
        cam(V(lerp(-12, -11, k), lerp(6.5, 7.5, k), lerp(-12, -11, k)), V(0.5, 4.6, -5.5), 54);
      });
    } },
    // 25 "Everybody honked Happy Birthday."
    { to: L(26).start - 0.1, sky: 'morning', sparkle: true, run(lt) {
      songShot(lt, 25, () => cam(V(1.0, 6.4, -12.4), V(0, 5.6, -5), 50));
      fx.push({ text: 'HAPPY BIRTHDAY! 🎂', x: 0.5, y: 0.13, size: 100, rot: -0.04, color: '#ff9ec2', comic: true });
    } },
    // 26 "The loudest song Honk Town had ever heard."
    { to: L(27).start - 0.1, sky: 'morning', run(lt, d) {
      songShot(lt, 26, () => {
        const k = ease(lt / d);
        cam(V(lerp(12, 26, k), lerp(14, 34, k), lerp(14, 40, k)), V(0, 3, -6), 48);
      });
    } },
    // 27 "Grandma didn't fly out of bed."
    { to: L(28).start - 0.1, sky: 'morning', run(lt, d) {
      porch('neutral', { armL: [0, 0, -0.2], armR: [0, 0, 0.2] }); porchCam(lt, d);
      fx.push({ text: '🚫 WHOOSH', x: 0.5, y: 0.17, size: 100, rot: -0.04, color: '#ffffff', comic: true });
    } },
    // 28 "She didn't land in a bush."
    { to: L(29).start - 0.1, sky: 'morning', run(lt) {
      const b = bushes[4]; b.visible = true; b.position.set(4, 0, -11.5);
      cam(V(7.5, 4, -2), V(4, 3.5, -11.5), 46);
      fx.push({ text: '❌', x: 0.5, y: 0.3, size: 140, rot: 0, color: '#ffffff' });
      fx.push({ text: 'EMPTY', x: 0.5, y: 0.18, size: 110, rot: 0.04, color: '#7dff8a', comic: true });
    } },
    // 29 "She just smiled."
    { to: L(30).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      porch(lt > 0.4 ? 'happy' : 'calm'); porchCam(lt, d);
    } },
    // 30 "And for the very first time..."
    { to: L(31).start - 0.1, sky: 'morning', run(lt, d) {
      crowd(lt, { raised: false, duckUp: 0, face: 'neutral', bob: false });
      bobFront('neutral', { armL: [-1.2, 0, 0.25], armR: [-1.2, 0, -0.25] });
      cam(V(0.6, 6.0, lerp(-12.6, -12.0, ease(lt / d))), V(0.3, 4.6, -6), 50);
    } },
    // 31 "Grandma said..."
    { to: L(32).start - 0.1, sky: 'morning', run(lt, d) { porch('neutral'); porchCam(lt, d); } },
    // 32 Grandma: "Thank you, Bob."
    { to: L(33).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      porch('calm', { armR: [-0.6, 0, 0.2] }); porchCam(lt, d);
      fx.push({ text: '💖', x: 0.66, y: 0.26, size: 110 + Math.sin(lt * 8) * 8, rot: 0, color: '#ffffff' });
    } },
    // 33 "Bob was so happy, he squeezed his duck."
    { to: L(34).start - 0.04, sky: 'morning', run(lt, d) {
      bobFront('happy', { armL: [-1.3, 0, 0.25], armR: [-1.3, 0, -0.25] });
      A.duck.visible = true; A.duck.position.set(0.6, 1.8, -9.3); A.duck.rotation.set(0, Math.PI / 2, 0);
      bobCam(lt, d);
      fx.push({ text: '🥹', x: 0.66, y: 0.26, size: 100, rot: 0, color: '#ffffff' });
    } },
    // 34 "SQUEAK!"
    { to: L(35).start - 0.1, sky: 'morning', shake: 0.35, run(lt, d) {
      bobFront('happy', { armL: [-1.3, 0, 0.25], armR: [-1.3, 0, -0.25] });
      const sq = lt < 0.6 ? 1 : 0;
      A.duck.visible = true; A.duck.position.set(0.6, 1.8, -9.3); A.duck.rotation.set(0, Math.PI / 2, 0);
      A.duck.userData.body.scale.set(1 + sq * 0.25, 1 - sq * 0.4, 1 + sq * 0.25);
      bobCam(lt, d);
      honkText(fx, lt, { text: 'SQUEAK!', color: '#ffe066', size: 230 });
    } },
    // 35 "So Grandma gave Bob a point."
    { to: L(36).start - 0.1, sky: 'morning', run(lt, d) {
      porch('happy', { armR: [-1.6, 0, 0] }); porchCam(lt, d);
      if (lt > 0.4) fx.push({ text: '+1', x: 0.5, y: 0.2, size: 170, rot: -0.06, color: '#7dff8a', comic: true });
    } },
    // 36 "Grandma, five. Bob, four."
    { to: L(37).start - 0.1, sky: 'morning', run(lt, d) {
      bobFront('happy', { armL: [0, 0, -2.7 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.7 - Math.sin(lt * 8) * 0.15] });
      bobCam(lt, d);
      overlays.score = { g: 5, b: 4, t: lt };
    } },
    // 37 "And a ticket."
    { to: L(38).start - 0.1, sky: 'morning', run(lt, d) {
      porch('smug', { armR: [0, 0, lerp(0.2, 2.7, ease(lt / 0.3))] }); porchCam(lt, d);
      if (lt > 0.3) fx.push({ text: '📒', x: 0.68, y: 0.24, size: 140, rot: 0.2, color: '#ffffff' });
    } },
    // 38 "For honking without a permit."
    { to: L(39).start - 0.1, sky: 'morning', run(lt, d) {
      bobFront('shock'); bobCam(lt, d);
      overlays.ticket = { t: lt, reason: t0(38), name: 'BOB', why: ['HONKING WITHOUT', 'A PERMIT 📯'] };
    } },
    // 39 "Grandma, six. Bob, four."
    { to: L(40).start - 0.1, sky: 'morning', run(lt, d) {
      bobFront('deadpan'); bobCam(lt, d);
      overlays.score = { g: 6, b: 4, t: lt };
    } },
    // 40 "Bob just laughed."
    { to: L(41).start - 0.1, sky: 'morning', run(lt, d) {
      bobFront('happy', { head: [-0.25, 0, Math.sin(lt * 12) * 0.08] });
      bob.position.y += Math.abs(Math.sin(lt * 12)) * 0.15;
      bobCam(lt, d);
      fx.push({ text: 'HA HA!', x: 0.5, y: 0.2, size: 130, rot: -0.06, color: '#ffd23c', comic: true });
    } },
    // 41 "So did Grandma."
    { to: L(42).start - 0.1, sky: 'morning', run(lt, d) {
      porch('happy', { head: [-0.25, 0, Math.sin(lt * 12) * 0.08] });
      grandma.position.y += Math.abs(Math.sin(lt * 12)) * 0.15;
      porchCam(lt, d);
      fx.push({ text: 'HO HO!', x: 0.5, y: 0.2, size: 130, rot: 0.06, color: '#ff9ec2', comic: true });
    } },
    // 42 "And so did the whole town."
    { to: L(43).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      crowd(lt, { raised: false, bounce: lt, face: 'happy', bob: false });
      bobFront('happy');
      porch('happy');
      cam(V(lerp(14, 18, ease(lt / d)), 11, 6), V(0, 3.5, -7), 50);
      fx.push({ text: 'HA HA HA!', x: 0.5, y: 0.17, size: 120, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 43 "That night, Bob went back to jail."
    { to: L(44).start - 0.1, sky: 'room', run(lt, d) {
      jailFallen();
      const k = ease(lt / (d * 0.7));
      const sit = lt > d * 0.75;
      place(bob, JAIL.x + (sit ? 1.8 : 0), sit ? 1.95 : 0.6, JAIL.z + (sit ? -3.4 : lerp(10, -2.6, k)), sit ? 0 : Math.PI);
      pose(bob, sit ? { sit: true } : { walk: lt * 8, amp: 0.5 }); setFace(bob, 'calm');
      cam(V(JAIL.x + 6, 6.2, JAIL.z + 16), V(JAIL.x, 3.8, JAIL.z + 2), 48);
    } },
    // 44 "But this time, he had company."
    { to: L(45).start - 0.1, sky: 'room', run(lt, d) {
      jailFallen();
      place(bob, JAIL.x + 1.8, 1.95, JAIL.z - 3.4, 0); pose(bob, { sit: true }); setFace(bob, lt > d * 0.5 ? 'shock' : 'calm');
      const k = ease(lt / d);
      place(grandma, JAIL.x - 3, 0.6, JAIL.z + lerp(10, 1, k), Math.PI); pose(grandma, { walk: lt * 8, amp: 0.4, armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] }); setFace(grandma, 'calm');
      cake.visible = true; cake.position.set(grandma.position.x, 3.3, grandma.position.z - 1.4);
      cam(V(JAIL.x + 4, 6.0, JAIL.z + 15), V(JAIL.x, 3.8, JAIL.z + 2), 48);
    } },
    // 45 "Grandma brought him birthday cake."
    { to: L(46).start - 0.1, sky: 'room', sparkle: true, run(lt, d) {
      benchPair('happy', 'happy');
      cam(V(JAIL.x, 5.0, JAIL.z + lerp(7.0, 6.0, ease(lt / d))), V(JAIL.x, 4.0, JAIL.z - 3.4), 44);
    } },
    // 46 "Final score: Grandma, six. Bob, four."
    { to: L(47).start - 0.1, sky: 'room', run(lt, d) {
      benchPair('happy', 'happy');
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(11, 12, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 2), 48);
      overlays.score = { g: 6, b: 4, t: lt };
    } },
    // 47 "Happy birthday, Grandma."
    { to: tl.total, sky: 'room', sparkle: true, run(lt, d) {
      benchPair('calm', 'happy');
      cam(V(JAIL.x, 5.5, JAIL.z + lerp(12, 14, ease(lt / d))), V(JAIL.x, 4.4, JAIL.z - 2), 48);
      fx.push({ text: 'HAPPY BIRTHDAY, GRANDMA! 🎂', x: 0.5, y: 0.16, size: 76, rot: -0.03, color: '#ff9ec2', comic: true });
      if (lt + t0(47) > tl.lines[46].end + 0.4) fx.push({ text: 'TO BE CONTINUED...', x: 0.5, y: 0.82, size: 90, rot: -0.03, color: '#ffd23c', comic: true });
    } },
  ];
}
