// PEMBA ASKS WHY, ep. 1: Why does the Moon follow me? One shot per line; every pose is a pure function of time.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { Critter } from './core/critter.js';
import { valley, space } from './core/night.js';
import { label, pill } from './core/look2d.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lv = (a, b, k) => a.clone().lerp(b, k), sin = Math.sin;
function screen(p, cam) { cam.updateMatrixWorld(); const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 600);
  const N = valley(E), X = space(E), P = new Critter({}), F = new Critter({ base: '#8E9BBE', dark: '#23263F', cream: '#FFFFFF', stripe: '#9AA6C8', scarf: '#FF7FA8', iris: '#2F7FD0', spots: true });
  N.scene.add(P.group, F.group); F.group.visible = false;
  const LOOK = { aperture: 0.0016, maxblur: 0.007, bloom: 0.16, bloomThreshold: 0.97, vignette: 0.28, grain: 0.008, warm: 0.01, exposure: 1.18 };
  const RUN = 3.3, CYC = 2.5;                                                                   // metres / s, run cycles / s
  const blinkAt = (t, k = 0.05, per = 2.9) => { const u = (t % per) / 0.16; return u < 1 ? Math.max(k, 1 - Math.abs(u * 2 - 1)) : k; };
  const place = (c, x, z, ry) => { c.group.position.set(x, 0, z); c.group.rotation.set(0, ry, 0); };
  const go = (t, x, z, focus, blit, extra = {}) => { N.follow(cam, x, z, t); E.render(N.scene, cam, { ...LOOK, focus, t, ...extra }); blit(); };
  const reset = () => { if (P.group.parent !== N.scene) N.scene.add(P.group); P.group.scale.setScalar(1); F.group.visible = false; N.tiny.visible = false; P.group.visible = true; cam.fov = 32; cam.up.set(0, 1, 0); };
  const talk = (t, i, a = 0.8) => (t > L(i) && t < Le(i) ? a * (0.35 + 0.65 * Math.abs(sin(t * 15.5) * sin(t * 6.1 + 1))) : 0);
  const at = (x, y, z) => cam.lookAt(x, y, z);
  const face = (x, y, z) => cam.position.distanceTo(V3(x, y, z));

  // 1 · HOOK: sprinting at the camera, a giant Moon bouncing after him; skid; step; boop; gulp
  const skid = Le(0) + 0.02, step = skid + 0.62, zEnd = 0.2, z0 = zEnd - skid * RUN;
  { add({ id: 'S01', at: 0, note: 'hook: Pemba sprints at us, giant Moon chasing; skids, one step, the Moon steps too', draw(lt, d, t, blit) {
      reset(); const run = t < skid, k = eo(seg(t, skid, skid + 0.32)), z = run ? z0 + t * RUN : zEnd + 0.42 * k, st = eio(seg(t, step, step + 0.22)), x = -0.0 + 0.34 * st;
      place(P, x, z, 0);
      const ph = t * CYC;
      if (run) P.run(ph, 1, { mouth: 0.65 + 0.45 * Math.abs(sin(t * 19)), lid: -0.25, pupil: 0.66, ear: -14, head: [-6 + 4 * Math.abs(sin(ph * 6.28)), 5 * sin(ph * 6.28), 5 * sin(ph * 6.28)] });
      else { const s2 = seg(t, step, step + 0.22), hop = sin(Math.PI * s2);
        P.pose({ spine: [lerp(-16, 2, seg(t, skid + 0.25, skid + 0.5)), 0, 0], head: [6, 0, 0], armL: [-20, 0, lerp(-95, -20, seg(t, skid + 0.2, skid + 0.5))], armR: [-20, 0, lerp(95, 20, seg(t, skid + 0.2, skid + 0.5))], legL: [lerp(-34, 0, seg(t, skid + 0.25, skid + 0.45)), 0, -14 * hop], legR: [lerp(-34, 0, seg(t, skid + 0.25, skid + 0.45)), 0, 26 * hop], y: 0.05 * hop, squash: 0.1 * sin(Math.PI * seg(t, skid, skid + 0.3)), lid: -0.15, pupil: 0.72, look: [t > step + 0.28 ? 26 : t > skid + 0.35 ? -20 : 0, 12], mouth: 0, tail: { up: 52, curl: 2, wag: 3 * sin(t * 30) } }); }
      const zc = run ? z : zEnd + 0.42 * k; cam.fov = 27; cam.position.set(0.12 * sin(t * 9) * (run ? 1 : 0), 0.42 + 0.02 * sin(t * 23) * (run ? 1 : 0), zc + lerp(6.2, 4.7, eo(seg(t, 0, 1.2)))); at(0.0, 1.0, zc);
      const ms = eio(seg(t, step + 0.24, step + 0.44)), bob = run ? Math.abs(sin(ph * Math.PI * 1)) * 0.022 : 0.012 * sin(Math.PI * seg(t, skid + 0.02, skid + 0.25));
      N.moon.face({ eye: run ? 1 : t > step + 0.24 ? 1 : blinkAt(t - skid, 0.95, 5), look: [0, -0.6], mouth: run ? 'smile' : 'o' });
      N.moon.place(cam, 0.5 + 0.11 * ms, 0.225 - bob - 0.018 * sin(Math.PI * ms), lerp(0.36, 0.43, eo(seg(t, 0, skid))), 45, run ? 0.09 * sin(ph * 3.14) : 0);
      go(t, x, z, face(0, 0.6, z), blit); } });
    cue(0.02, 'whoosh', { dur: 0.5, gain: 1.2 }); for (let i = 0; i < skid * CYC * 2; i++) cue(0.08 + i / (CYC * 2), 'tock', { gain: 0.6 });
    cue(skid, 'slide', { dur: 0.4, gain: 1.6 }); cue(step + 0.12, 'pop', { gain: 0.8 }); cue(step + 0.34, 'boing', { gain: 1.1 }); }

  // 2 · "Why is it doing that?" big close-up, whisper to camera
  add({ id: 'S02', at: cut(1), note: 'close-up: slow turn to camera, "Why is it doing that?"; title', draw(lt, d, t, blit) {
    reset(); place(P, 0.1, 0.62, 0.1); const k = eio(seg(lt, 0, 0.3));
    P.pose({ head: [2, lerp(38, 0, k), 7 * k], spine: [4, 0, 0], armL: [-45, 0, 14], armR: [-45, 0, -14], lid: blinkAt(lt + 1.85, 0.0, 2.4), look: [0, lt > 0.9 ? 18 * eio(seg(lt, 0.9, 1.05)) : 0], pupil: 0.95, mouth: talk(t, 1, 0.6), tail: { up: 50, curl: 6, wag: 10 * sin(lt * 5) } });
    cam.fov = 28; cam.position.copy(lv(V3(0.0, 0.62, 2.95), V3(0.04, 0.64, 2.55), eio(lt / d))); at(0.06, 0.70, 0.62);
    N.moon.face({ eye: 1, look: [0, -0.8] }); N.moon.place(cam, 0.72, 0.225, 0.22, 45);
    go(t, 0.1, 0.62, face(0.1, 0.6, 0.78), blit);
    pill('PEMBA ASKS WHY', 540, 140, eob(seg(lt, 0.45, 0.7)), '#FFD43B', 'rgba(18,20,58,0.85)', 66); } });
  cue(cut(1) + 0.45, 'pop'); 

  // side-on running view: camera tracks along +x, the Moon stays put in the picture
  const side = (t, t0, x0, { speed = RUN, camZ = 4.6, dx = 0.0, y = 0.62, pan = 0, fov = 34, lookY = 0.86 } = {}) => { const x = x0 + (t - t0) * speed; cam.fov = fov; cam.position.set(x + dx, y, camZ); at(x + dx + pan, lookY, 0); return x; };
  // 3 · "every time he runs, the Moon runs too"
  add({ id: 'S03', at: cut(2), note: 'side-on run: trees fly past, Moon keeps pace', draw(lt, d, t, blit) {
    reset(); const x = side(t, cut(2), -32, { dx: 0.15 + 0.1 * sin(lt), camZ: lerp(4.9, 4.3, eio(lt / d)) }); place(P, x, 0, Math.PI / 2 - 0.5);
    P.run(t * CYC, 1, { mouth: 0.35, lid: -0.1, pupil: 0.8, head: [-4, -20 + 6 * sin(t * 15), 0], look: [-14, 6] });
    const b = Math.abs(sin(t * CYC * 3.14)); N.moon.face({ eye: 1, look: [0.5, -0.5] }); N.moon.place(cam, 0.5, 0.235 - 0.016 * b, 0.27, 45, 0.08 * sin(t * CYC * 3.14)); go(t, x, 0, face(x, 0.5, 0.1), blit); } });
  cue(cut(2), 'whoosh'); for (let t = cut(2) + 0.1; t < cut(3) - 0.1; t += 1 / CYC / 2) cue(t, 'tock', { gain: 0.35 });

  // 4 · "When he stops, it stops."
  { const st = Wd('stops', 3), x0 = -32 + (cut(3) - cut(2)) * RUN, xs = x0 + (st - cut(3)) * RUN;
    add({ id: 'S04', at: cut(3), note: 'he brakes, the Moon brakes too', draw(lt, d, t, blit) {
      reset(); const go1 = t < st, k = eo(seg(t, st, st + 0.35)), x = go1 ? x0 + lt * RUN : xs + 0.4 * k; place(P, x, 0, Math.PI / 2 - 0.55);
      if (go1) P.run(t * CYC, 1, { mouth: 0.3, lid: -0.1, pupil: 0.8 }); else P.pose({ spine: [lerp(-18, 0, seg(t, st + 0.2, st + 0.5)), 0, 0], head: [lerp(0, -14, seg(t, st + 0.45, st + 0.7)), lerp(0, 25, seg(t, st + 0.45, st + 0.7)), 0], legL: [lerp(-35, 0, seg(t, st + 0.2, st + 0.45)), 0, 0], legR: [lerp(-20, 0, seg(t, st + 0.2, st + 0.45)), 0, 0], armL: [0, 0, lerp(-90, -15, seg(t, st + 0.2, st + 0.5))], armR: [0, 0, lerp(90, 15, seg(t, st + 0.2, st + 0.5))], lid: -0.12, pupil: 0.8, look: [15, 20], tail: { up: 45, wag: 4 * sin(t * 20) } });
      cam.position.set(x - 0.02, 0.62, 4.5); at(x - 0.02, 0.86, 0); const s2 = Wd('it', 3) + 0.12, m = eob(seg(t, s2, s2 + 0.3));
      N.moon.face({ eye: 1, look: [0, -0.6], mouth: t > s2 ? 'o' : 'smile' }); N.moon.place(cam, 0.5 + (t > st && t < s2 ? 0.05 * seg(t, st, s2) : t >= s2 ? 0.05 * (1 - m) : 0), 0.235, 0.27, 45, t < s2 ? 0.08 * sin(t * CYC * 3.14) : 0.14 * (1 - m)); go(t, x, 0, face(x, 0.5, 0.1), blit); } });
    cue(st, 'slide', { dur: 0.35, gain: 1.6 }); cue(Wd('it', 3) + 0.15, 'boing', { gain: 0.8 }); }

  // 5 · hides behind a tree far too small for him; the Moon rises over it
  { const f = Wd('finds', 4) - 0.25;
    add({ id: 'S05', at: cut(4), note: 'hides behind a tiny tree, tail and ears sticking out; the Moon pops up', draw(lt, d, t, blit) {
      reset(); N.tiny.visible = true; N.tiny.position.set(0.02, 0, 0.62); const k = eo(seg(lt, -0.12, 0.45)); place(P, lerp(-1.3, 0, k), 0.12, lerp(0.9, 0.0, k)); const c = seg(lt, 0.4, 0.7), up = eio(seg(t, f + 0.35, f + 0.6));
      if (k < 0.97) P.run(t * CYC, 0, { lid: -0.1 }); else P.pose({ y: -0.05 * c, spine: [10 * c, 0, 0], head: [8 * c - 26 * up, 0, 5 * sin(lt * 7) * (1 - up)], armL: [-70, 0, 26], armR: [-70, 0, -26], legL: [0, 0, 5], legR: [0, 0, -5], lid: up > 0.05 ? -0.2 : 0.95, look: [0, 26 * up], pupil: 0.75, tail: { up: 60, curl: 3, wag: 26 * sin(lt * 9) }, ear: -10 });
      cam.fov = 30; cam.position.copy(lv(V3(0.35, 0.62, 4.6), V3(0.0, 0.5, 4.0), eio(lt / d))); at(0, 0.84, 0);
      const r = eob(seg(t, f, f + 0.45)); N.moon.face({ eye: 1, look: [0, -0.9] }); N.moon.place(cam, 0.5, lerp(0.95, 0.215, r), 0.32, 45); go(t, 0, 0.1, face(0, 0.5, 0.5), blit); } });
    cue(cut(4), 'whoosh'); cue(f, 'boing', { gain: 1.2 }); }

  // 6 · "Moon! Are you following me?" from the Moon's side: he shouts up at us, then the Moon shakes its head
  { const m1 = Le(5) + 0.02;
    add({ id: 'S06', at: cut(5), note: 'high angle: Pemba shouts up at the sky', draw(lt, d, t, blit) {
      reset(); place(P, 0, 0.3, 0); const w = talk(t, 5, 1.05); P.pose({ head: [-30, 0, 5 * sin(lt * 3)], spine: [-7, 0, 0], armL: [-25, 0, -152 - 8 * sin(t * 12)], armR: [-25, 0, 152 + 8 * sin(t * 12)], mouth: w, lid: 0, look: [0, 8], tail: { up: 30, wag: 14 * sin(lt * 6) }, y: 0.03 * w });
      cam.fov = 30; cam.position.copy(lv(V3(0.35, 2.35, 3.1), V3(0.1, 2.15, 2.6), eio(lt / d))); at(0, 0.62, 0.3); N.moon.position.set(0, -500, 0); go(t, 0, 0.3, face(0, 0.75, 0.45), blit); } });
    add({ id: 'S07', at: m1, note: 'the Moon shakes its head: no', draw(lt, d, t, blit) {
      reset(); place(P, 0, 0, Math.PI); P.pose({ head: [-26, 0, 0], armL: [0, 0, -24], armR: [0, 0, 24], tail: { up: 18, curl: 5, wag: 14 * sin(t * 5) } });
      cam.fov = 34; const e = seg(t, m1, L(7)); cam.position.copy(lv(V3(0.0, 0.42, 3.9), V3(0.0, 0.5, 3.3), eio(e))); at(0, 1.02, 0); const no = 0.045 * sin((t - m1) * 9) * seg(t, m1 + 0.1, m1 + 0.3) * (1 - seg(t, m1 + 2.0, m1 + 2.3));
      N.moon.face({ eye: blinkAt(lt + 0.9, 1, 2.2) === 1 ? 1 : 0.1, look: [no * 24, -0.7] }); N.moon.place(cam, 0.5 + no * 0.5, 0.245, 0.33, 45, -no * 1.6); go(t, 0, 0, face(0, 0.5, 0), blit); } });
    cue(m1 + 0.15, 'pop', { gain: 0.7 }); }

  // 8 · trees whoosh past (foreground trees between us and him)
  add({ id: 'S08', at: cut(7), note: 'parallax: close trees whoosh past', draw(lt, d, t, blit) {
    reset(); const x = side(t, cut(7), -38, { camZ: 5.4, speed: 4.3, lookY: 0.95 }); place(P, x, 0, Math.PI / 2 - 0.45); P.run(t * CYC * 1.1, 0, { mouth: 0.25, head: [0, -18, 0], lid: 0 });
    N.moon.face({ eye: 1, look: [0, -0.6] }); N.moon.place(cam, 0.72, 0.17, 0.15); go(t, x, 0, face(x, 0.5, 0.1), blit);
    const k = eob(seg(t, Wd('close', 7) - 0.05, Wd('close', 7) + 0.2)); if (k > 0) pill('CLOSE = FAST', 370, 250, k, '#FFD43B', 'rgba(18,20,58,0.85)', 62); } });
  cue(cut(7), 'whoosh'); for (let i = 0; i < 4; i++) cue(Wd('whooshing', 7) - 0.3 + i * 0.27, 'whoosh', { dur: 0.3, gain: 0.8 });

  // 9 · mountains hardly move: higher camera, long lens, he is small below
  add({ id: 'S09', at: cut(8), note: 'parallax: the far mountains hardly move', draw(lt, d, t, blit) {
    reset(); const x = side(t, cut(8), -12, { camZ: 11.5, speed: 2.6, y: 2.9, lookY: 2.3, fov: 34 }); place(P, x, 0.1, Math.PI / 2 - 0.4); P.run(t * CYC, 0, { lid: 0 });
    N.moon.face({ eye: 1, look: [0, -0.6] }); N.moon.place(cam, 0.24, 0.105, 0.115); go(t, x, 0.1, 40, blit, { aperture: 0 });
    const k = eob(seg(t, Wd('mountains', 8), Wd('mountains', 8) + 0.25)); label('FAR = SLOW', 690, 640, 790, 460, k); } });
  cue(Wd('mountains', 8), 'pop');

  // 10-11 · the space road trip
  const D9 = cut(9), D10 = cut(10), D11 = cut(11);
  const drive = (t) => { X.car.wheels.forEach((w) => (w.rotation.x = t * 14)); X.car.position.y = 0.012 * Math.abs(sin(t * 16)); X.rt.offset.y = t * 2.2; };
  const seat = (on) => { if (on) { X.car.add(P.group); P.group.position.set(0, 0.13, -0.14); P.group.rotation.set(0, 0, 0); P.group.scale.setScalar(0.92); } };
  add({ id: 'S10', at: D9, note: 'Pemba drives a toy car along a road through space', draw(lt, d, t, blit) {
    reset(); seat(true); drive(t); X.long.visible = false; X.road.visible = true; X.car.scale.setScalar(1); X.car.position.x = 0; X.car.position.z = 0; X.car.rotation.set(0, 0.06 * sin(t * 2), 0.015 * sin(t * 11));
    P.pose({ legL: [-88, 0, 0], legR: [-88, 0, 0], armL: [-62, 0, 14 + 8 * sin(t * 4)], armR: [-62, 0, -14 + 8 * sin(t * 4)], head: [0, 12 * sin(t * 1.6), 5 * sin(t * 3.2)], mouth: 0.35 + 0.2 * sin(t * 6), lid: blinkAt(lt, 0.02, 2.1), scarf: 60 + 12 * sin(t * 22), tail: { up: 72, curl: 4, wag: 10 * sin(t * 6) }, look: [0, 0] }); X.car.steer.rotation.z = 0.25 * sin(t * 4);
    cam.fov = 32; const k = eio(lt / d); cam.position.copy(lv(V3(-1.9, 1.15, 4.2), V3(1.0, 1.0, 4.6), k)); at(0, 0.86, 0);
    X.sky.position.copy(cam.position); X.earth.visible = true; X.earth.position.set(lerp(3.5, -1.5, k), 3.4, -34); X.earth.scale.setScalar(lerp(7.5, 4.8, k)); X.earth.rotation.set(0.3, 1.2 + t * 0.06, 0); X.moon.position.set(0, -900, 0);
    E.render(X.scene, cam, { ...LOOK, focus: face(0, 0.8, 0.1), aperture: 0.0008, t }); blit(); } });
  cue(D9, 'whoosh', { dur: 0.6 }); cue(Wd('car', 9), 'pop', { gain: 0.6 });
  add({ id: 'S11', at: D10, note: 'wide: the long road from Earth to the Moon, day counter runs to 160', draw(lt, d, t, blit) {
    reset(); seat(true); drive(t); X.long.visible = true; X.road.visible = false; const k = eio(seg(lt, 0, d - 0.25)), u = lerp(0.2, 0.86, k), p = X.curve.getPoint(u), q = X.curve.getTangent(u);
    X.car.position.set(p.x, p.y, 0.05); X.car.rotation.set(0, 0, 0); X.car.scale.setScalar(0.82); const f0 = q.clone().normalize(), up = V3(0, 0.62, 0.78).addScaledVector(f0, 0); const fw = f0.clone().addScaledVector(up, -f0.dot(up) / up.lengthSq()).normalize(), un = up.normalize(), rt = un.clone().cross(fw).normalize(); X.car.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, un, fw)); X.car.scale.setScalar(1.05);
    P.pose({ legL: [-88, 0, 0], legR: [-88, 0, 0], armL: [-62, 0, 14], armR: [-62, 0, -14], scarf: 60, tail: { up: 60, wag: 10 * sin(t * 8) } });
    cam.fov = 34; cam.position.set(0, lerp(-1.1, 0.5, k), 21); at(0, lerp(-1.1, 0.5, k), 0); X.sky.position.copy(cam.position);
    X.earth.visible = true; X.earth.position.set(-2.4, -6.6, -1.5); X.earth.scale.setScalar(2.7); X.earth.rotation.set(0.35, 1.6 + t * 0.1, 0); X.moon.position.set(1.6, 5.9, -1); X.moon.quaternion.identity(); X.moon.scale.setScalar(1.55); X.moon.face({ eye: 1, look: [-0.4, -0.8], mouth: k > 0.8 ? 'o' : 'smile' });
    E.render(X.scene, cam, { ...LOOK, aperture: 0, t }); blit();
    const n = Math.round(160 * k); pill(`DAY ${n}`, 300, 420, eob(seg(lt, 0.05, 0.3)), '#FFD43B', 'rgba(18,20,58,0.88)', 84); if (k > 0) label('384,400 km', 300, 610, 300, 612, eob(seg(lt, 0.3, 0.55))); } });
  for (let i = 0; i < 9; i++) cue(D10 + 0.1 + i * (D11 - D10 - 0.4) / 9, 'tock', { gain: 0.6 }); cue(D11 - 0.45, 'sparkle', { dur: 0.7 });

  // 12 · back home: a happy skip, no panic now, the Moon gliding along
  add({ id: 'S12', at: D11, note: 'happy skipping, Moon coming along', draw(lt, d, t, blit) {
    reset(); const x = side(t, D11, 7, { speed: 1.9, camZ: 4.5, dx: 0.1 }); place(P, x, 0, Math.PI / 2 - 0.7); const a = t * 1.7 * 6.283, b = Math.abs(sin(a / 2));
    P.pose({ y: 0.16 * b, squash: 0.05 * (1 - b), legL: [-34 * sin(a / 2), 0, 0], legR: [34 * sin(a / 2), 0, 0], armL: [38 * sin(a / 2), 0, -28], armR: [-38 * sin(a / 2), 0, 28], head: [-8, -12, 9 * sin(a / 2)], lid: blinkAt(lt + 0.5, 0.1, 1.9), mouth: 0.45, look: [-4, 10], tail: { up: 35, wag: 20 * sin(a / 2) }, scarf: 20 });
    N.moon.face({ eye: blinkAt(lt, 1, 1.7) === 1 ? 1 : 0.1, look: [0, -0.7] }); N.moon.place(cam, 0.5, 0.235, 0.27, 45, 0.05 * sin(a / 2)); go(t, x, 0, face(x, 0.5, 0.1), blit); } });
  // 13 · everybody: his friend sees it too
  add({ id: 'S13', at: cut(12), note: 'his snow-leopard friend has the Moon following her too; they wave', draw(lt, d, t, blit) {
    reset(); F.group.visible = true; const k = eio(lt / d); place(F, 0.44, 0.3, -0.25); place(P, -0.46, 0.1, 0.3); P.group.scale.setScalar(0.95);
    const w = 18 * sin(t * 13); F.pose({ armR: [-55, 0, 128 + w], armL: [0, 0, -16], head: [-4, -12, 7 * sin(lt * 4)], mouth: 0.5, lid: blinkAt(lt + 1.2, 0.02, 2), look: [-8, 6], tail: { up: 40, wag: 14 * sin(lt * 5) } }); P.pose({ armL: [-55, 0, -128 + w], armR: [0, 0, 16], head: [-4, 14, -6 * sin(lt * 4)], mouth: 0.45, lid: blinkAt(lt + 0.7, 0.02, 2), look: [8, 6], tail: { up: 40, wag: 14 * sin(lt * 6) } });
    cam.fov = 33; cam.position.copy(lv(V3(0.5, 0.6, 5.3), V3(-0.1, 0.66, 5.0), k)); at(-0.04, 0.95, 0); N.moon.face({ eye: 1, look: [0, -0.8] }); N.moon.place(cam, 0.5, 0.21, 0.29, 45); go(t, 0, 0.2, face(0.3, 0.5, 0.5), blit); } });
  cue(cut(12) + 0.1, 'pop'); cue(cut(12) + 0.3, 'pop', { gain: 0.7 });
  // 14 · goodnight
  add({ id: 'S14', at: cut(13), note: 'hugging his tail: goodnight, Moon; it goes sleepy', draw(lt, d, t, blit) {
    reset(); place(P, 0, 0.4, 0.1); const y = eio(seg(t, Le(13), Le(13) + 0.3)); P.pose({ armR: [-10, 0, 135 + 14 * sin(t * 11)], armL: [-30, 0, -8], head: [-3, 0, 8], mouth: talk(t, 13, 0.7), lid: lerp(0.18, 1, y), tail: { up: 30, wag: 10 * sin(lt * 4) } });
    cam.fov = 28; cam.position.copy(lv(V3(0, 0.6, 3.7), V3(0, 0.64, 3.3), eio(lt / d))); at(0, 0.82, 0.4); N.moon.face({ eye: lerp(1, 0, eio(seg(t, Wd('moon', 13), Wd('moon', 13) + 0.35))), look: [0, -0.8] }); N.moon.place(cam, 0.5, 0.2, 0.30, 45); go(t, 0, 0.4, face(0, 0.5, 0.55), blit); } });
  cue(Wd('moon', 13), 'sparkle', { dur: 0.8 });
  // 15 · tiptoes home; the Moon tiptoes after him; he turns; runs at us again (loops into shot 1)
  { const a = cut(14), look = Le(14) + 0.12, run = look + 0.62, zr = -1.2;
    add({ id: 'S15', at: a, note: 'tiptoe home, the Moon creeps after him; he spots it and bolts: loops to the hook', draw(lt, d, t, blit) {
      reset(); const wk = Math.min(t, look) - a, z = -4.6 + wk * (3.4 / (look - a)); const tn = eio(seg(t, look, look + 0.22)) * (1 - eio(seg(t, run - 0.14, run))), rz = t > run ? zr + (t - run) * RUN : z;
      place(P, 0, rz, 0); const s = sin(wk * 6.5);
      if (t < run) P.pose({ spine: [8, 60 * tn, 0], y: 0.03 * Math.abs(s), legL: [t < look ? -30 * s : 0, 0, 0], legR: [t < look ? 30 * s : 0, 0, 0], armL: [-35, 0, -20 + 10 * s], armR: [-35, 0, 20 + 10 * s], head: [4 - 12 * tn, 75 * tn, 0], lid: t > look + 0.2 ? -0.25 : 0.3, pupil: t > look + 0.2 ? 0.65 : 1, look: [20 * tn, 10 * tn], mouth: t > run - 0.16 ? 0.8 : 0, tail: { up: t > look ? 58 : 32, wag: 10 * s } });
      else P.run((t - run) * CYC, 1, { mouth: 0.65 + 0.45 * Math.abs(sin(t * 19)), lid: -0.25, pupil: 0.66, ear: -14 });
      const zc = t > run ? rz : -1.2; cam.fov = 27; cam.position.set(0, 0.42, zc + lerp(4.7, 6.2, seg(t, look, T.dur))); at(0, 1.0, zc);
      const hop = t < look ? Math.abs(sin((t - a) * 5)) : 0; N.moon.face({ eye: t < look ? 0.75 : 1, look: [0, -0.7], mouth: t > look && t < run ? 'o' : 'smile' });
      N.moon.place(cam, t < look ? 0.5 + 0.05 * sin((t - a) * 5) : 0.5, 0.225 - 0.02 * hop - (t > run ? 0.022 * Math.abs(sin((t - run) * CYC * 3.14)) : 0), t > run ? 0.36 : lerp(0.2, 0.36, eio(seg(t, a, look))), 45, 0.06 * sin((t - a) * 5) * (t < look ? 1 : 0)); go(t, 0, rz, face(0, 0.5, Math.min(rz, zc)), blit); } });
    for (let t = a + 0.2; t < look; t += 0.48) cue(t, 'pop', { gain: 0.35 }); cue(look, 'thud', { gain: 0.8 }); cue(run, 'whoosh', { gain: 1.2 }); for (let t = run + 0.1; t < T.dur; t += 0.2) cue(t, 'tock', { gain: 0.5 }); }
  return { shots: S, cues: CUES };
}
