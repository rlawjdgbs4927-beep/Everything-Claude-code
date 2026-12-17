// EP3 acts 1-2: the snoring ban, the night stake-out, Bob's giant snore, Bob's ticket.
import { ease, lerp, V, pose, setFace, makeKit } from './shotkit.js';
import { BEDROOM, STATION } from './world.js';

export const WINDOW = V(3.4, 6.0, -13.5); // Grandma's upstairs window (front of the pink house)

export default function episodeThreeA(tl, A) {
  const kit = makeKit(tl, A);
  const { L, W, cam, ride, place, honkText } = kit;
  const { grandma, bike, fx, bushes, duck, bobCop, grandmaCop, overlays, houses } = A;
  const S = STATION;
  const t0 = n => L(n).start;
  const zz = (x, y, lt, big = false) => {
    const s = big ? 1.6 : 1;
    fx.push({ text: 'z', x, y: y - (lt % 1) * 0.06, size: 70 * s, rot: 0.2, color: '#ffffff', alpha: 1 - (lt % 1) });
    fx.push({ text: 'Z', x: x + 0.08, y: y - 0.08 - ((lt + 0.5) % 1) * 0.06, size: 96 * s, rot: 0.2, color: '#ffffff', alpha: 1 - ((lt + 0.5) % 1) });
  };
  const inBed = face => {
    grandma.visible = true;
    grandma.position.copy(BEDROOM).add(V(0, 2.75, 0.6));
    grandma.rotation.set(-Math.PI / 2, 0, 0);
    pose(grandma, { armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
    setFace(grandma, face);
  };
  const bedCam = (lt, near = false) => {
    const h = BEDROOM.clone().add(V(0, 3.4, -4.1));
    if (near) cam(V(h.x + 1.6, h.y + 4.6, h.z + 2.4), h.clone().add(V(0, 0, 0.6)), 40, 0.3);
    else cam(V(h.x + 3.4 - lt * 0.2, h.y + 8.2 - lt * 0.3, h.z + 4.2), h.clone().add(V(0, 0, 1.2)), 46, 0.3);
  };
  // Bob (in uniform) crouched in the bush below Grandma's window, looking up at it
  const stakeout = (face, peek = 1) => {
    const b = bushes[0]; b.visible = true; b.position.set(WINDOW.x + 1, 0, -10.6);
    place(bobCop, WINDOW.x + 1, lerp(-1.6, -0.6, peek), -9.6, 0.35);
    pose(bobCop, { head: [-0.2, 0, 0], armR: [-1.2, 0, 0] }); setFace(bobCop, face);
  };
  const atWindow = (face, pose_ = {}) => {
    place(grandma, WINDOW.x, 1.9, WINDOW.z + 0.45, 0);
    pose(grandma, pose_); setFace(grandma, face);
  };
  const duckOnBike = () => {
    bike.userData.horn.visible = false;
    duck.visible = true;
    const f = V(2.7, 0, 0).applyAxisAngle(V(0, 1, 0), bike.rotation.y);
    duck.position.set(bike.position.x + f.x, 3.0, bike.position.z + f.z);
    duck.rotation.set(0, bike.rotation.y, 0);
  };
  const sleepyRide = (x, lt, speed) => {
    ride(x, 1.8, 0, lt, speed, bobCop); duckOnBike();
    bike.rotation.x = Math.sin(lt * 2.2) * 0.05;
    pose(bobCop, { ride: lt * speed * 0.9, head: [0.45, 0, 0.3 + Math.sin(lt * 2.2) * 0.1] });
    setFace(bobCop, 'sleep');
  };
  const ticketCard = (lt, n, name, why) => {
    overlays.ticket = { t: lt, reason: L(n).start, name, why };
  };

  return [
    // 1 "Bob and Grandma are the new police in Honk Town."
    { to: L(2).start - 0.1, sky: 'morning', sparkle: true, run(lt, d) {
      place(grandmaCop, S.x - 1.8, 0.5, -11.8, 0); setFace(grandmaCop, 'smug');
      place(bobCop, S.x + 1.8, 0.5, -11.8, 0); setFace(bobCop, 'happy');
      pose(bobCop, { armR: [0, 0, 2.6] });
      cam(V(S.x + 0.5, 5.6, lerp(4.0, 1.0, ease(lt / d))), V(S.x, 5.0, -11.8), 46);
      overlays.score = { g: 2, b: 1, t: lt };
    } },
    // 2 "And Bob's first rule was simple."
    { to: L(3).start - 0.1, sky: 'morning', run(lt, d) {
      place(bobCop, S.x + 1.8, 0.5, -11.8, 0);
      pose(bobCop, { armR: [0, 0, lerp(0.1, 2.9, ease(lt / 0.4))] }); setFace(bobCop, 'smug');
      cam(V(S.x + 2.4, 4.8, lerp(-6.4, -7.2, ease(lt / d))), V(S.x + 1.8, 5.2, -11.8), 40);
    } },
    // 3 "No snoring."
    { to: L(4).start - 0.1, sky: 'morning', shake: 0.2, run(lt) {
      place(grandmaCop, S.x - 1.8, 0.5, -11.8, 0.2); setFace(grandmaCop, 'shock');
      place(bobCop, S.x + 1.8, 0.5, -11.8, 0); setFace(bobCop, 'smug'); pose(bobCop, { armR: [0, 0, 2.9] });
      cam(V(S.x + 0.5, 5.0, -3.0), V(S.x, 5.0, -11.8), 46);
      const pop = Math.min(1, lt / 0.15);
      fx.push({ text: '🚫 NO SNORING 😴', x: 0.5, y: 0.18, size: 110 * (0.6 + 0.4 * pop), rot: -0.05, color: '#ff5a3c', comic: true });
    } },
    // 4 "But Grandma has snored every night for fifty years."
    { to: L(5).start - 0.1, sky: 'room', run(lt) {
      inBed('sleep'); bedCam(lt);
      grandma.position.y += Math.abs(Math.sin(lt * 3)) * 0.15;
      fx.push({ text: 'SNOOORE', x: 0.62, y: 0.3 + Math.sin(lt * 6) * 0.01, size: 100 + Math.abs(Math.sin(lt * 2.9)) * 40, rot: -0.12, color: '#ffffff', comic: true });
      if (lt + t0(4) > W(4, 6) - 0.1) fx.push({ text: '50 YEARS!', x: 0.5, y: 0.16, size: 120, rot: 0.04, color: '#ffd23c', comic: true });
    } },
    // 5 "So that night, Bob hid outside her window,"
    { to: L(6).start - 0.1, sky: 'night', dark: true, run(lt, d) {
      stakeout('determined', ease(lt / 0.6));
      cam(V(WINDOW.x + 9, 5.5, lerp(4.0, 2.0, ease(lt / d))), V(WINDOW.x + 0.5, 4.8, -11.5), 48);
      fx.push({ text: '🌙', x: 0.78, y: 0.1, size: 110, rot: 0, color: '#ffffff' });
    } },
    // 6 "with a ticket book."
    { to: L(7).start - 0.1, sky: 'night', dark: true, sparkle: true, run(lt) {
      stakeout('smug');
      pose(bobCop, { armR: [-1.9, 0, 0.2] });
      cam(V(WINDOW.x + 1.8, 5.2, -4.4), V(WINDOW.x + 1, 4.6, -9.6), 44);
      fx.push({ text: '📒', x: 0.36, y: 0.36, size: 140 + Math.sin(lt * 8) * 8, rot: -0.2, color: '#ffffff' });
    } },
    // 7 "Grandma got into bed..."
    { to: L(8).start - 0.1, sky: 'room', run(lt) { inBed('calm'); bedCam(lt); } },
    // 8 "closed her eyes..."
    { to: L(9).start - 0.1, sky: 'room', run(lt) { inBed(lt < 0.4 ? 'neutral' : 'calm'); bedCam(lt, true); } },
    // 9 "and..."
    { to: L(10).start - 0.1, sky: 'night', dark: true, run(lt, d) {
      stakeout('determined');
      cam(V(WINDOW.x + 1.3, 5.0, lerp(-4.6, -5.6, ease(lt / d))), V(WINDOW.x + 1, 4.6, -9.6), 40);
    } },
    // 10 "Nothing."
    { to: L(11).start - 0.1, sky: 'room', run(lt) {
      inBed('calm'); bedCam(lt, true);
      fx.push({ text: '. . .', x: 0.5, y: 0.2, size: 150, rot: 0, color: '#ffffff', comic: true });
    } },
    // 11 "Not a single sound."
    { to: L(12).start - 0.1, sky: 'night', dark: true, run(lt) {
      stakeout('confused');
      pose(bobCop, { head: [-0.2, Math.sin(lt * 3) * 0.3, 0.15] });
      cam(V(WINDOW.x + 1.3, 5.0, -4.8), V(WINDOW.x + 1, 4.6, -9.6), 42);
      fx.push({ text: '?', x: 0.66, y: 0.3, size: 150, rot: 0.15, color: '#ffffff', comic: true });
    } },
    // 12 "Bob waited all night long."
    { to: L(13).start - 0.1, sky: 'night', dark: true, run(lt, d) {
      stakeout(lt % 1.2 < 0.6 ? 'deadpan' : 'determined');
      bobCop.userData.head.rotation.x = -0.2 + Math.max(0, Math.sin(lt * 2.5)) * 0.4;
      cam(V(WINDOW.x + 8, 5.0, 1), V(WINDOW.x + 1, 4.4, -10), 46);
      const hours = ['11 PM', '2 AM', '4 AM', '6 AM'];
      fx.push({ text: `🕒 ${hours[Math.min(3, Math.floor((lt / d) * 4))]}`, x: 0.5, y: 0.16, size: 110, rot: -0.03, color: '#ffd23c', comic: true });
    } },
    // 13 "Grandma slept like a rock."
    { to: L(14).start - 0.1, sky: 'room', run(lt) {
      inBed('calm'); bedCam(lt);
      fx.push({ text: '🪨', x: 0.38, y: 0.3, size: 120, rot: 0, color: '#ffffff' });
      fx.push({ text: 'shhh...', x: 0.64, y: 0.32, size: 80, rot: 0.1, color: '#ffffff', comic: true });
    } },
    // 14 "By morning, Bob was so tired,"
    { to: L(15).start - 0.1, sky: 'morning', run(lt, d) {
      stakeout(lt % 0.9 < 0.5 ? 'sleep' : 'deadpan', 1);
      pose(bobCop, { head: [0.05, 0, 0.25], armR: [0, 0, 0.1] });
      cam(V(WINDOW.x + 1.3, 4.2, lerp(-4.4, -5.0, ease(lt / d))), V(WINDOW.x + 1, 4.6, -9.6), 42);
      fx.push({ text: '🥱', x: 0.66, y: 0.3, size: 110, rot: 0.1, color: '#ffffff' });
    } },
    // 15 "he fell asleep on his bike."
    { to: L(16).start - 0.1, sky: 'morning', run(lt) {
      const x = -12 + lt * 3;
      sleepyRide(x, lt, 4);
      cam(V(x + 9, 4.2, -5.5), V(x + 0.5, 4.6, 1.8), 48);
      zz(0.58, 0.3, lt);
    } },
    // 16 "And then..."
    { to: L(17).start - 0.04, sky: 'morning', run(lt, d) {
      sleepyRide(-1, 0, 0);
      bobCop.userData.head.rotation.x = lerp(0.45, -0.2, ease(lt / d));
      cam(V(4.5, 7.4, lerp(-3.0, -2.2, ease(lt / d))), V(-1.7, 6.6, 1.8), 40);
    } },
    // 17 "SNOOORE!"
    { to: L(18).start - 0.1, sky: 'morning', shake: 0.6, run(lt) {
      sleepyRide(-1, 0, 0);
      pose(bobCop, { ride: 0, head: [-0.25, 0, 0] });
      cam(V(4.5, 7.2, -2.4), V(-1.7, 6.6, 1.8), 46);
      honkText(fx, lt, { text: 'SNOOORE!', color: '#ffffff', size: 230 });
    } },
    // 18 "The loudest snore Honk Town had ever heard."
    { to: L(19).start - 0.1, sky: 'morning', shake: 0.35, run(lt, d) {
      sleepyRide(-1, 0, 0);
      const k = ease(lt / d);
      cam(V(lerp(10, 26, k), lerp(8, 30, k), lerp(14, 40, k)), V(0, 3, -4), 48);
      fx.push({ text: '📢 LOUDEST EVER', x: 0.5, y: 0.17, size: 96, rot: -0.04, color: '#ffd23c', comic: true });
    } },
    // 19a "Windows shook."
    { to: W(19, 2) - 0.05, sky: 'morning', shake: 0.9, run(lt) {
      const h = houses[6]; h.position.x += Math.sin(lt * 70) * 0.25;
      cam(V(h.position.x + 6, 6, -6), V(h.position.x, 6.5, h.position.z), 50);
      fx.push({ text: 'RATTLE', x: 0.5, y: 0.2, size: 110, rot: 0.08, color: '#ffffff', comic: true });
    } },
    // 19b "Birds flew away."
    { to: L(20).start - 0.1, sky: 'morning', run(lt) {
      cam(V(12, 5.8, -3), V(8, 6.4, -13), 40);
      for (let i = 0; i < 4; i++) fx.push({ text: '🐦', x: 0.3 + i * 0.13, y: 0.42 - lt * (0.18 + i * 0.03), size: 90, rot: -0.2, color: '#ffffff' });
    } },
    // 20 "Grandma opened her window."
    { to: L(21).start - 0.1, sky: 'morning', run(lt, d) {
      atWindow(lt < 0.4 ? 'angry' : 'smug', { armL: [0, 0, -0.4], armR: [0, 0, 0.4] });
      sleepyRide(-1, 0, 0);
      cam(V(WINDOW.x - 1.0, lerp(5.6, 6.2, ease(lt / d)), -5.4), V(WINDOW.x, 6.6, WINDOW.z), 42);
    } },
    // 21 "She had a ticket book too."
    { to: L(22).start - 0.1, sky: 'morning', sparkle: true, run(lt) {
      atWindow('smug', { armR: [0, 0, lerp(0.2, 2.7, ease(lt / 0.4))], armL: [0, 0, -0.3] });
      cam(V(WINDOW.x - 0.6, 6.4, -6.4), V(WINDOW.x, 6.8, WINDOW.z), 42);
      if (lt > 0.4) fx.push({ text: '📒', x: 0.68, y: 0.22, size: 140, rot: 0.2, color: '#ffffff' });
    } },
    // 22 "Bob got a ticket."  23 "For snoring."
    { to: L(24).start - 0.1, sky: 'morning', run(lt) {
      sleepyRide(-1, 0, 0);
      setFace(bobCop, lt + t0(22) > t0(23) ? 'shock' : 'deadpan');
      pose(bobCop, { ride: 0 });
      cam(V(4.5, 7.2, -2.8), V(-1.7, 6.4, 1.8), 46);
      ticketCard(lt, 23, 'BOB', ['SNORING', 'ON DUTY 😴']);
    } },
    // 24 "Grandma, three. Bob, one."
    { to: L(25).start - 0.1, sky: 'morning', run(lt) {
      atWindow('happy', { armL: [0, 0, -2.6 + Math.sin(lt * 8) * 0.15], armR: [0, 0, 2.6 - Math.sin(lt * 8) * 0.15] });
      sleepyRide(-1, 0, 0); setFace(bobCop, 'deadpan'); pose(bobCop, { ride: 0 });
      cam(V(10, 6.4, 6), V(1.6, 5.0, -7), 48);
      overlays.score = { g: 3, b: 1, t: lt };
    } },
  ];
}
