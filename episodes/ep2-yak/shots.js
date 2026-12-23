// PEMBA ASKS WHY, ep. 2: Why do yaks have such long hair? One shot per line; every pose is a pure function of time.
import * as THREE from 'three';
import { W, H, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { Critter } from './core/critter.js';
import { valley } from './core/night.js';
import { Yak, U, puffs, snow } from './core/yak.js';
import { label, pill } from './core/look2d.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lv = (a, b, k) => a.clone().lerp(b, k), sin = Math.sin, PI = Math.PI;
const rnd = (i) => { const x = sin(i * 57.3 + 11.1) * 43758.5453; return x - Math.floor(x); };
const BG = 'rgba(18,20,58,0.85)', YL = '#FFD43B';

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 600);
  const N = valley(E, { day: true }), P = new Critter({}), Y = new Yak(), SN = snow(N.scene);
  N.scene.add(P.group, Y.group); N.moon.position.set(0, -900, 0);
  // wool for the summer shot and Pemba's woolly coat at the end
  const pile = puffs(Array.from({ length: 70 }, (_, i) => { const a = rnd(i) * 6.28, r = 0.62 * Math.sqrt(rnd(i + 50)); return [r * Math.cos(a), 0.06 + 0.3 * (1 - r / 0.62) * rnd(i + 80), r * sin(a) * 0.8, 0.09 + 0.05 * rnd(i + 20)]; })); N.scene.add(pile);
  const fall = Array.from({ length: 16 }, (_, i) => { const m = puffs([[0, 0, 0, 0.08 + 0.05 * rnd(i)], [0.08, 0.03, 0, 0.07], [-0.07, 0.02, 0.03, 0.06]]); N.scene.add(m); return m; });
  const hat = puffs([[0, 0, 0, 0.13], [0.1, -0.03, 0, 0.09], [-0.1, -0.03, 0, 0.09], [0, 0.1, 0, 0.08]]); P.head.add(hat); hat.position.set(0, 0.42, 0.02);
  const coat = puffs(Array.from({ length: 74 }, (_, i) => { const a = i * 2.399, y = 0.015 + 0.27 * (i / 74), r = 0.175 - 0.045 * (i / 74); return [r * Math.cos(a), y, r * 0.95 * sin(a), 0.052 + 0.014 * rnd(i)]; })); P.spine.add(coat);
  const LOOK = { aperture: 0.0012, maxblur: 0.006, bloom: 0.10, bloomThreshold: 0.98, vignette: 0.22, grain: 0.006, warm: 0.02, exposure: 0.98 };
  const blinkAt = (t, k = 0.05, per = 2.9) => { const u = (t % per) / 0.16; return u < 1 ? Math.max(k, 1 - Math.abs(u * 2 - 1)) : k; };
  const place = (o, x, z, ry, y = 0) => { o.group.position.set(x, y, z); o.group.rotation.set(0, ry, 0); };
  const talk = (t, i, a = 0.8) => (t > L(i) && t < Le(i) ? a * (0.35 + 0.65 * Math.abs(sin(t * 15.5) * sin(t * 6.1 + 1))) : 0);
  const reset = (t) => { U.uT.value = t; U.uWind.value = 0; U.uPart.value = 0; U.uPX.value = 0; P.group.visible = Y.group.visible = true; P.group.scale.setScalar(1); pile.visible = hat.visible = coat.visible = SN.visible = false; fall.forEach((m) => (m.visible = false)); cam.fov = 32; cam.up.set(0, 1, 0); place(Y, 0, 0, 0); Y.pose({}); };
  const at = (x, y, z) => cam.lookAt(x, y, z), face = (x, y, z) => cam.position.distanceTo(V3(x, y, z));
  const go = (t, x, z, focus, blit, extra = {}) => { Y.sync(); N.follow(cam, x, z, t); E.render(N.scene, cam, { ...LOOK, focus, t, ...extra }); blit(); };
  const chew = (t) => ({ head: [3 * sin(t * 5), 0, 3 * sin(t * 2.5)] });

  // 1 · HOOK: a wall of hair; Pemba bursts out of it screaming, is swallowed again, bursts out higher up
  const duck = Le(0) + 0.12, again = duck + 0.36;
  add({ id: 'S01', at: 0, note: 'hook: Pemba bursts out of a wall of yak hair, screaming; sinks back; pops out again', draw(lt, d, t, blit) {
    reset(t); const o1 = eob(seg(t, 0, 0.2)), back = eio(seg(t, duck, duck + 0.2)), o2 = eob(seg(t, again, again + 0.25)), out = t < again ? lerp(0.35, 1, o1) * (1 - back) : o2, x = t < again ? 0 : 0.12, sh = sin(t * 34) * (t < duck ? 1 : 0.2);
    U.uPart.value = 0.62 * out + 0.1 * sin(t * 20) * out; U.uPX.value = x; U.uWind.value = 0.06 * sin(t * 12);
    place(P, x + 0.02 * sh, lerp(0.05, 0.56, out), 0.05 * sh, 0.28);
    P.pose({ spine: [14, 5 * sh, 4 * sh], head: [-8, 7 * sh, 6 * sh], armL: [-65 + 16 * sin(t * 27), 0, -70 + 24 * sin(t * 23)], armR: [-65 - 16 * sin(t * 27), 0, 70 + 24 * sin(t * 25)], mouth: t < Le(0) ? 0.55 + 0.5 * Math.abs(sin(t * 17)) : 0.12, lid: -0.28, pupil: 0.64, ear: -12, look: [t > again + 0.3 ? 18 * sin((t - again) * 9) : 0, 0] });
    cam.fov = 29; cam.position.set(0.05 * sin(t * 9), 0.98, lerp(3.35, 3.0, eo(seg(t, 0, 0.9)))); at(0.03, 0.86, 0.4); go(t, 0, 0.4, face(x, 0.8, 0.75), blit); } });
  cue(0.0, 'whoosh', { gain: 1.3 }); cue(0.06, 'pop'); cue(duck, 'slide', { dur: 0.3, gain: 1.4 }); cue(again + 0.05, 'boing', { gain: 1.1 });

  // 2 · "Why is he so hairy?" close-up, the title
  add({ id: 'S02', at: cut(1), note: 'close-up: "Why is he so hairy?"; title', draw(lt, d, t, blit) {
    reset(t); const k = eio(seg(lt, 0, 0.35)); U.uPart.value = 0.62; U.uPX.value = 0.05; place(P, 0.05, 0.58, 0, 0.28);
    P.pose({ spine: [10, 0, 0], head: [0, lerp(24, 0, k), 8 * sin(lt * 3)], armL: [-55, 0, -40], armR: [-55, 0, 40], lid: blinkAt(lt + 1.8, 0, 2.3), pupil: 0.95, mouth: talk(t, 1, 0.65), look: [0, 4] });
    cam.fov = 27; cam.position.copy(lv(V3(0.1, 1.0, 2.85), V3(0.05, 0.98, 2.5), eio(lt / d))); at(0.05, 0.92, 0.6); go(t, 0, 0.5, face(0.05, 0.85, 0.8), blit);
    pill('PEMBA ASKS WHY', 540, 170, eob(seg(lt, 0.3, 0.55)), YL, BG, 66); } });
  cue(cut(1) + 0.3, 'pop');

  // 3 · wide: a huge calm yak, only a ringed tail sticking out of him
  add({ id: 'S03', at: cut(2), note: 'wide: calm chewing yak on the mountain, only Pemba\'s tail sticking out of the hair', draw(lt, d, t, blit) {
    reset(t); U.uWind.value = 0.05; U.uPart.value = 0.2; U.uPX.value = -0.1; const turn = eio(seg(t, Wd('longest', 2), Wd('longest', 2) + 0.4)); Y.pose({ ...chew(t), lid: blinkAt(lt + 1, 0.32, 1.9), look: [-16 * turn, -4], head: [4 + 3 * sin(t * 5), -22 * turn, 3 * sin(t * 2.5)], tail: 14 * sin(t * 3) });
    place(Y, -0.1, -0.4, -0.92); { const q = Y.w(-0.1, 0, 0.36); place(P, q.x, q.z, PI - 0.92, 0.22); } P.pose({ legL: [18 * sin(t * 14), 0, 0], legR: [-18 * sin(t * 14), 0, 0], tail: { up: 24, curl: 2, wag: 30 * sin(t * 10) } });
    cam.fov = 36; cam.position.copy(lv(V3(0.3, 1.25, 8.0), V3(0.2, 1.25, 7.2), eio(lt / d))); at(0.2, 1.2, 0); go(t, 0, 0, face(0, 1, 0.5), blit); } });
  cue(cut(2), 'whoosh', { gain: 0.8 }); cue(Wd('longest', 2) + 0.1, 'boing', { gain: 0.6 });

  // 4 · the skirt: low camera glides along the hem, Pemba peeks up at it
  add({ id: 'S04', at: cut(3), note: 'low glide along the woolly skirt; the hair nearly touches the ground', draw(lt, d, t, blit) {
    reset(t); U.uWind.value = 0.10 + 0.06 * sin(t * 3); Y.pose({ ...chew(t), lid: 0.35 }); const k = eio(lt / d), tch = seg(t, Wd('touch', 3), Wd('touch', 3) + 0.3);
    place(P, lerp(-0.72, 0.45, k), 0.95, lerp(2.0, 0.55, tch)); const wk = t * 9 * (1 - tch); P.pose({ head: [lerp(-26, 0, tch), 0, 0], mouth: 0.4 * tch, lid: 0, armL: [-20, 0, lerp(-14, -86, tch)], armR: [-20, 0, lerp(14, -24, tch)], legL: [22 * sin(wk), 0, 0], legR: [-22 * sin(wk), 0, 0], tail: { up: 30, wag: 14 * sin(t * 5) } });
    cam.fov = 34; cam.position.copy(lv(V3(-1.5, 0.5, 5.3), V3(0.7, 0.55, 5.0), k)); at(lerp(-0.45, 0.15, k), 0.86, 0.3); go(t, 0, 0.3, face(0, 0.5, 0.7), blit);
    label('SKIRT OF HAIR', 540, 330, 470, 700, eob(seg(t, Wd('woolly', 3), Wd('woolly', 3) + 0.25))); } });
  cue(Wd('woolly', 3), 'pop'); cue(Wd('touch', 3), 'sparkle', { dur: 0.6, gain: 0.7 });

  // 5 · high up: a freezing gale; Pemba is blown flat like a flag, the yak does not care
  add({ id: 'S05', at: cut(4), note: 'freezing wind and snow; Pemba hangs on like a flag, the yak just chews', draw(lt, d, t, blit) {
    reset(t); const g = eio(seg(t, Wd('wind', 4) - 0.35, Wd('wind', 4) + 0.05)); U.uWind.value = lerp(0.15, 1.0, g) + 0.08 * sin(t * 7); SN.visible = true; SN.at(0, 0, 1, t, 1, lerp(0.8, 6.5, g), 0.9); place(Y, 0.0, -0.5, -0.95); Y.pose({ head: [6 + 2 * sin(t * 5), -18, 0], lid: blinkAt(lt + 0.6, 0.45, 2.2), look: [-8, 0], ear: -20 * g, roll: 1.2 * sin(t * 9) * g });
    place(P, -0.1, 0.85, -0.35); if (g < 0.5) P.pose({ head: [-10, 0, 0], armL: [-30, 0, 24], armR: [-30, 0, -24], lid: 0.1, y: 0.01 * sin(t * 40), tail: { up: 40, wag: 5 * sin(t * 30) }, scarf: 20 });
    else { P.group.rotation.set(0, 0, 0); P.group.position.set(-0.9, 1.0 + 0.05 * sin(t * 13), 0.95); P.group.rotation.z = -PI / 2 * 0.95 + 0.10 * sin(t * 15); P.group.scale.setScalar(0.9); P.pose({ armL: [0, 0, -172], armR: [0, 0, 172], legL: [16 * sin(t * 24), 0, -8], legR: [-16 * sin(t * 24), 0, 8], head: [0, 0, -14], mouth: 0.75, lid: -0.2, pupil: 0.68, tail: { up: -60, curl: -3, wag: 16 * sin(t * 18) }, scarf: -40 }); }
    cam.fov = 36; cam.position.set(0.1 + 0.02 * sin(t * 21) * g, 1.1 + 0.015 * sin(t * 27) * g, lerp(7.6, 7.1, eio(lt / d))); at(0.16, 1.18, 0); go(t, 0, 0.3, face(0.2, 0.9, 0.9), blit, { exposure: 0.92, warm: -0.05, aperture: 0.0005 }); } });
  cue(cut(4), 'whoosh', { gain: 0.6 }); cue(Wd('wind', 4) - 0.3, 'slide', { dur: 1.7, gain: 2.2 }); cue(Wd('wind', 4), 'whoosh', { dur: 0.9, gain: 1.3 });

  // 6 · two coats: face to face with the yak
  add({ id: 'S06', at: cut(5), note: 'yak face to camera, proud; Pemba on his back holds up two', draw(lt, d, t, blit) {
    reset(t); place(Y, 0, -0.3, -PI / 2 + 0.22); const n = sin(PI * seg(t, Wd('two', 5), Wd('two', 5) + 0.35)); Y.pose({ head: [6 - 9 * n, 0, 5 * sin(lt * 3)], lid: blinkAt(lt + 1.4, 0.15, 2.0), look: [0, 6], ear: 16 * n }); U.uWind.value = 0.05;
    place(P, 0.72, 1.25, -0.4); P.pose({ armR: [-20, 0, 60 + 80 * eob(seg(t, Wd('two', 5) - 0.1, Wd('two', 5) + 0.15))], armL: [0, 0, -20], head: [-6, -20, 8], mouth: 0.4, lid: blinkAt(lt + 0.7, 0, 2), look: [-14, 12], tail: { up: 40, wag: 14 * sin(t * 6) }, y: 0.05 * n });
    cam.fov = 34; cam.position.copy(lv(V3(0.36, 1.15, 6.6), V3(0.36, 1.18, 6.2), eio(lt / d))); at(0.34, 1.16, 0.5); go(t, 0, 0.8, face(0.1, 1.2, 1.1), blit);
    pill('2 COATS', 540, 250, eob(seg(t, Wd('two', 5), Wd('two', 5) + 0.22)), YL, BG, 96); } });
  cue(Wd('two', 5), 'pop'); cue(Wd('coats', 5), 'pop', { gain: 0.8 });

  // 7 · coat 1: close on the long hair, snow slides past it; Pemba shelters on the calm side
  add({ id: 'S07', at: cut(6), note: 'coat 1: cold snowy weather outside the long hair', draw(lt, d, t, blit) {
    reset(t); SN.visible = true; SN.at(-0.2, 0, 1.0, t, 1, 2.6, 1.3); U.uWind.value = 0.34 + 0.10 * sin(t * 4); Y.pose({ ...chew(t), lid: 0.4 }); const k = eio(lt / d);
    place(P, -0.42, 0.95, 0.45); P.pose({ armR: [-88, 0, 34], armL: [-20, 0, -14], head: [-8, 34, 0], lid: blinkAt(lt + 0.9, 0, 2), mouth: 0.3, look: [14, 8], tail: { up: 36, wag: 10 * sin(t * 6) }, scarf: 24 });
    cam.fov = 33; cam.position.copy(lv(V3(-0.45, 0.95, 5.2), V3(-0.18, 0.95, 4.9), k)); at(lerp(-0.15, -0.18, k), 0.95, 0.4); go(t, 0, 0.4, face(0, 0.9, 0.7), blit);
    pill('COAT 1: LONG HAIR', 540, 250, eob(seg(t, Wd('long', 6), Wd('long', 6) + 0.22)), YL, BG, 72); } });
  cue(Wd('long', 6), 'pop'); cue(Wd('helps', 6) - 0.1, 'whoosh', { gain: 0.9 }); cue(Wd('cold', 6), 'sparkle', { dur: 0.5, gain: 0.6 });

  // 8 · coat 2: Pemba opens the hair like curtains; soft wool inside
  { const op = Wd('underneath', 7) - 0.1;
    add({ id: 'S08', at: cut(7), note: 'Pemba parts the hair like curtains: fluffy cream wool inside', draw(lt, d, t, blit) {
      reset(t); const o = eob(seg(t, op, op + 0.45)), pet = seg(t, Wd('fluffy', 7), Wd('fluffy', 7) + 0.3); U.uPart.value = 1.55 * o; U.uPX.value = 0; Y.pose({ lid: 0.4 }); place(P, -0.34, 0.95, lerp(PI, 0.7, eio(seg(t, Wd('soft', 7) - 0.1, Wd('soft', 7) + 0.25))));
      const f = t > Wd('soft', 7); P.pose({ head: f ? [-4, 0, 6] : [-6, 0, 0], armL: f ? [0, 0, -18] : [-85, 0, lerp(20, -45, o)], armR: f ? [-80, 0, 50 + 10 * sin(t * 9) * pet] : [-85, 0, lerp(-20, 45, o)], mouth: f ? 0.45 : 0, lid: f ? blinkAt(lt, 0, 2.2) : 0, look: [10, 6], tail: { up: 34, wag: 18 * sin(t * 6) }, y: 0.05 * sin(PI * seg(t, op, op + 0.3)) });
      cam.fov = 31; cam.position.copy(lv(V3(-0.1, 0.9, 5.3), V3(-0.18, 0.9, 4.75), eio(lt / d))); at(-0.18, 0.88, 0.4); go(t, 0, 0.5, face(0, 0.8, 0.6), blit);
      pill('COAT 2: SOFT WOOL', 540, 250, eob(seg(t, Wd('fluffy', 7), Wd('fluffy', 7) + 0.22)), YL, BG, 72); } });
    cue(op, 'zip', { gain: 1.1 }); cue(op + 0.25, 'sparkle', { dur: 0.8 }); cue(Wd('fluffy', 7), 'pop'); }

  // 9 · cosy
  add({ id: 'S09', at: cut(8), note: 'Pemba snuggled into the wool, bliss', draw(lt, d, t, blit) {
    reset(t); U.uPart.value = 1.35; U.uPX.value = 0; const r = sin(lt * 2.6); place(P, 0, 0.52, 0, 0.26); const m = talk(t, 8, 0.7); P.pose({ head: [2, 0, 13 * r], spine: [0, 0, 5 * r], armL: [-62, 0, 34], armR: [-62, 0, -34], lid: lt < 0.55 ? 0.0 : lerp(0, 0.96, eio(seg(lt, 0.55, 0.85))), mouth: m, ear: 6, look: [0, 6] });
    cam.fov = 27; cam.position.copy(lv(V3(0.0, 0.98, 3.0), V3(0.0, 0.97, 2.55), eio(lt / d))); at(0, 0.88, 0.5); go(t, 0, 0.5, face(0, 0.85, 0.75), blit, { warm: 0.05, exposure: 1.02 }); } });
  cue(cut(8) + 0.1, 'sparkle', { dur: 0.9, gain: 0.8 });

  // 10 · summer: the wool falls out in lumps and buries Pemba
  { const f0 = Wd('fluffy', 9) - 0.1, f1 = Wd('drops', 9);
    add({ id: 'S10', at: cut(9), note: 'summer: lumps of wool drop off the yak onto Pemba; he ends up with a wool hat', draw(lt, d, t, blit) {
      reset(t); place(Y, 0.0, -0.55, -0.95); const sk = seg(t, f0, f0 + 0.15) * (1 - seg(t, f1 + 0.9, f1 + 1.2)); Y.pose({ head: [4, -8, 10 * sin(t * 16) * sk], shake: 3.2 * sin(t * 30) * sk, lid: sk > 0.2 ? 0.85 : blinkAt(lt, 0.2, 2), look: [-10, -6], ear: 24 * sin(t * 22) * sk }); U.uWind.value = 0.22 * sin(t * 24) * sk;
      const b = eob(seg(t, f1 + 0.1, f1 + 0.55)); pile.visible = b > 0.01; pile.position.set(-0.35, 0, 0.95); pile.scale.set(1, Math.max(0.01, b), 1); hat.visible = t > f1 + 0.5; hat.scale.setScalar(Math.max(0.01, eob(seg(t, f1 + 0.5, f1 + 0.7))));
      fall.forEach((m, i) => { const s = f0 + 0.05 + i * 0.085, u = (t - s) / 0.7; m.visible = u > 0 && u < 1; m.position.set(-0.35 + (rnd(i) - 0.5) * 1.0 + 0.08 * sin(u * 7), lerp(1.15, 0.12, u * u), 0.72 + 0.4 * rnd(i + 4)); m.rotation.set(u * 3, i, u * 2); });
      place(P, -0.35, 0.95, 0.05); const hit = seg(t, f1, f1 + 0.2); P.pose({ head: [lerp(-24, 2, eio(seg(t, f1 + 0.2, f1 + 0.5))), 0, 5 * sin(lt * 4)], armL: [-20, 0, lerp(-20, -80, hit)], armR: [-20, 0, lerp(20, 80, hit)], lid: t > f1 + 0.5 ? blinkAt(t - f1, 0.05, 0.9) : -0.15, mouth: hit > 0.3 ? 0.35 : 0.5, look: [0, t > f1 + 0.7 ? 24 : 8], y: 0.02 });
      cam.fov = 35; cam.position.copy(lv(V3(0.25, 1.15, 7.6), V3(0.12, 1.1, 6.9), eio(lt / d))); at(0.15, 1.15, 0.2); go(t, 0.3, 0.4, face(0.5, 0.7, 0.9), blit, { warm: 0.07, exposure: 1.06 });
      pill('SUMMER', 540, 250, eob(seg(t, Wd('summer', 9), Wd('summer', 9) + 0.22)) * (1 - seg(t, f1 + 1.6, f1 + 1.8)), YL, BG, 90); } });
    cue(Wd('summer', 9), 'pop'); for (let i = 0; i < 7; i++) cue(f0 + 0.6 + i * 0.16, 'plop', { gain: 0.6 }); cue(f1 + 0.5, 'boing', { gain: 0.8 }); }

  // 11 · thank you: nose to nose
  add({ id: 'S11', at: cut(10), note: 'Pemba hugs the yak\'s big nose', draw(lt, d, t, blit) {
    reset(t); place(Y, 0, -0.55, -PI / 2 + 0.12); const n = eio(seg(lt, 0.15, 0.6)); Y.pose({ head: [22 * n, 0, 4 * sin(lt * 3)], lid: lerp(0.25, 0.98, eio(seg(lt, 0.7, 1.0))), look: [0, -14], ear: 10 * sin(lt * 6) }); U.uWind.value = 0.05;
    place(P, 0.5, 1.22, -0.55); P.pose({ armL: [-80, 0, -26], armR: [-40, 0, 120 + 16 * sin(t * 12)], head: [-14, -22, 6], mouth: talk(t, 10, 0.8), lid: t > Le(10) ? 0.95 : blinkAt(lt + 0.4, 0, 2), look: [-14, 16], tail: { up: 44, wag: 24 * sin(t * 9) }, y: 0.05 * Math.abs(sin(t * 6)) });
    cam.fov = 31; cam.position.copy(lv(V3(0.55, 0.92, 5.2), V3(0.45, 0.92, 4.8), eio(lt / d))); at(0.34, 0.95, 0.8); go(t, 0, 0.9, face(0.2, 0.9, 1.2), blit); } });
  cue(cut(10) + 0.2, 'pop'); cue(Le(10), 'sparkle', { dur: 0.6, gain: 0.7 });

  // 12 · another coat: Pemba in a wool coat, snow falling; the yak sneezes him back into the hair: loops
  { const a = cut(11), on = Wd('put', 11), ah = Le(11) + 0.15, cho = ah + 0.75, gone = cho + 0.42;
    add({ id: 'S12', at: a, note: 'cold Pemba pulls on a woolly coat', draw(lt, d, t, blit) {
      reset(t); SN.visible = true; SN.at(0, 0, 1.4, t, 0.8, 0.5, 0.8); const c = eob(seg(t, on, on + 0.35)); place(Y, 0.0, -0.6, -0.95); Y.pose({ head: [5, -10, 3 * sin(t * 2.5)], lid: blinkAt(lt + 0.8, 0.3, 2.3), look: [-12, -8] }); coat.visible = c > 0.02; coat.scale.setScalar(Math.max(0.02, c));
      const sh = (1 - c) * 0.014 * sin(t * 46); place(P, -0.38 + sh, 1.3, 0.1); P.pose({ armL: [c > 0.5 ? -10 : -58, 0, c > 0.5 ? -46 - 10 * sin(t * 8) : 26], armR: [c > 0.5 ? -10 : -58, 0, c > 0.5 ? 46 + 10 * sin(t * 8) : -26], head: [0, 0, c > 0.5 ? 7 * sin(t * 5) : 0], lid: c > 0.5 ? blinkAt(lt, 0.02, 2.1) : 0.35, mouth: c > 0.5 ? 0.5 : 0.12, y: 0.10 * sin(PI * seg(t, on, on + 0.35)), tail: { up: 34, wag: 12 * sin(t * 6) } });
      cam.fov = 34; cam.position.copy(lv(V3(0.2, 1.1, 7.6), V3(0.14, 1.05, 7.0), eio(lt / d))); at(0.14, 1.12, 0.4); go(t, 0.3, 0.7, face(0.45, 0.6, 1.4), blit); } });
    cue(on + 0.05, 'zip'); cue(on + 0.25, 'boing', { gain: 0.7 });
    add({ id: 'S13', at: ah - 0.05, note: 'the yak goes ah... CHOO: Pemba flies into the hair and bursts out: loops to the hook', draw(lt, d, t, blit) {
      reset(t); SN.visible = true; SN.at(0, 0, 1.4, t, 0.8, 0.5, 0.8); const up = eio(seg(t, ah, cho - 0.08)), z = eo(seg(t, cho - 0.06, cho + 0.06)); const tw = eio(seg(t, cho + 0.15, gone + 0.25)); place(Y, 0, lerp(-0.6, 0, tw), lerp(-0.95, 0, tw)); Y.pose({ head: [lerp(-30 * up, 26, z), -5, 5 * sin(t * 40) * (1 - z) * up], mouth: z > 0.1 ? 1.1 * (1 - seg(t, cho + 0.3, cho + 0.5)) : 0.55 * up, lid: lerp(0.3, 1, up), ear: -30 * z, y: 0.03 * up }); U.uWind.value = 0.7 * z * (1 - seg(t, cho + 0.1, cho + 0.6));
      const fl = seg(t, cho, gone), into = t > gone; U.uPX.value = 0; U.uPart.value = 0.9 * seg(t, cho + 0.2, gone) * (1 - seg(t, gone, gone + 0.2)); coat.visible = t < cho + 0.2; P.group.visible = !into; place(P, lerp(-0.38, 0, fl), lerp(1.3, 0.15, fl), lerp(0.4, -4.5, fl), 0.75 * sin(PI * fl) + 0.28 * fl);
      P.pose(fl > 0 ? { armL: [0, 0, -130], armR: [0, 0, 130], legL: [-30, 0, 0], legR: [30, 0, 0], mouth: 0.9, lid: -0.28, pupil: 0.64 } : { head: [-14, 34, 0], look: [18, 16], lid: -0.05, armL: [0, 0, -40], armR: [0, 0, 40] });
      cam.fov = lerp(34, 29, eio(seg(t, gone - 0.1, T.dur))); cam.position.copy(lv(V3(0.14, 1.05, 7.0), V3(0, 0.98, 3.35), eio(seg(t, cho + 0.1, T.dur)))); at(lerp(0.14, 0.03, eio(seg(t, cho + 0.1, T.dur))), lerp(1.08, 0.86, eio(seg(t, cho + 0.1, T.dur))), 0.4); go(t, 0.2, 0.6, face(0.3, 0.8, 0.9), blit); } });
    cue(ah, 'inhale', { dur: 0.65, gain: 1.2 }); cue(cho, 'slam', { gain: 0.8 }); cue(cho + 0.02, 'whoosh', { dur: 0.5, gain: 1.6 }); cue(gone, 'plop', { gain: 1.2 }); }
  return { shots: S, cues: CUES };
}
